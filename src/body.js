// The solid world and the bodies that move through it: walking, jumping, swimming, climbing out of the water, being knocked back. Used by the player and by the computer fighters.
import * as THREE from 'three';
import { computeBoundsTree, acceleratedRaycast } from 'three-mesh-bvh';
import { ground } from './terrain.js';
import { riverD, MAP } from './layout.js';
const V = THREE.Vector3; export const R = .38, KNEE = .72, FLOAT = -1; // FLOAT: height of the feet when floating
const SIDES = [[.11, 0], [-.11, 0], [0, .11], [0, -.11]], DOWN = new V(0, -1, 0), UP = new V(0, 1, 0);
export function makeWorld(scene) {
  let solids = null, posts = null; const o = new V(), rc = new THREE.Raycaster(); rc.firstHitOnly = true;
  /** built on first use so the map itself still loads quickly */
  function prepare() {
    if (solids) return; solids = []; posts = new Map(); const m = new THREE.Matrix4(), p = new V(), s = new V(), q = new THREE.Quaternion();
    const post = (x, z, r, top, low = -99) => { const k = `${Math.floor(x / 6)},${Math.floor(z / 6)}`; posts.get(k)?.push([x, z, r, top, low]) ?? posts.set(k, [[x, z, r, top, low]]); };
    scene.traverse(c => { if (!c.isMesh) return; if (c.isInstancedMesh) { const kind = /Trunk/.test(c.name) ? 1 : c.name === 'Rocks_Cut' ? 2 : /Pillar/.test(c.name) ? 3 : 0; if (!kind) return; for (let i = 0; i < c.count; i++) { c.getMatrixAt(i, m); m.decompose(p, q, s); if (kind === 1) post(p.x, p.z, .34 * s.x, p.y + 9); else if (kind === 3) post(p.x, p.z, .36 * Math.max(s.x, s.z), p.y + 3 * s.y, p.y - 1); else if (s.x > .55) post(p.x, p.z, Math.min(s.x, s.z) * .72, p.y + s.y * .62); } return; }
      if (!c.userData.solid && (c.name === 'Kailash_Alcove' || !c.geometry.attributes.aMat && !/Gold/.test(c.name) || /Garland|Rangoli|Lantern/.test(c.name))) return; c.geometry.computeBoundsTree = computeBoundsTree; c.geometry.computeBoundsTree({ indirect: true }); c.raycast = acceleratedRaycast; c.updateMatrixWorld(); c.geometry.computeBoundingSphere(); solids.push(c); });
  }
  /** only the few buildings whose box the ray passes through are asked; m remembers where a moving one was */
  const boxes = [], some = [], hits = [], box = c => { const q = { c, m: c.matrixWorld.clone(), b: new THREE.Box3().copy(c.geometry.boundingBox ?? (c.geometry.computeBoundingBox(), c.geometry.boundingBox)).applyMatrix4(c.matrixWorld).expandByScalar(.01) }; return q; };
  const meets = (b, x, y, z, d, far) => { let a = 0, e = far; const lo = b.min, hi = b.max; for (let i = 0; i < 3; i++) { const p = i ? i > 1 ? z : y : x, v = i ? i > 1 ? d.z : d.y : d.x, l = i ? i > 1 ? lo.z : lo.y : lo.x, h = i ? i > 1 ? hi.z : hi.y : hi.x; if (Math.abs(v) < 1e-9) { if (p < l || p > h) return false; continue; } let s = (l - p) / v, t = (h - p) / v; if (s > t) { const k = s; s = t; t = k; } if (s > a) a = s; if (t < e) e = t; if (a > e) return false; } return true; };
  const cast = (x, y, z, d, far) => {
    if (!boxes.length) for (const c of solids) boxes.push(box(c)); some.length = hits.length = 0; for (let i = 0; i < boxes.length; i++) { let q = boxes[i]; if (!q.m.equals(q.c.matrixWorld)) q = boxes[i] = box(q.c); if (meets(q.b, x, y, z, d, far)) some.push(q.c); }
    if (!some.length) return; rc.set(o.set(x, y, z), d); rc.near = 0; rc.far = far; return rc.intersectObjects(some, false, hits)[0];
  };
  const W = { prepare, cast, hard: false, floorAt(x, y, z) { const g = ground(x, z); let h = cast(x, y + KNEE, z, DOWN, KNEE + 30); if ((h ? h.point.y : g) < y - .25 && g < y - .25) for (const [u, w] of SIDES) { /* a gap between two planks is no hole: a foot is wider */ const q = cast(x + u, y + KNEE, z + w, DOWN, KNEE + 1.3); if (q && (!h || q.point.y > h.point.y)) h = q; } W.hard = !!h && h.point.y > g + .015; return h ? Math.max(g, h.point.y) : g; }, near(x, z, fn) { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of posts.get(`${Math.floor(x / 6) + i},${Math.floor(z / 6) + j}`) ?? []) fn(...p); } };
  return W;
}
/** on: { splash(x, z, k, rate), out() }   get face(): where the body looks */
export function makeBody(W, on = {}) {
  const pos = new V(), vel = new V(), safe = new V(), dir = new V(), cur = new V(), want = new V(), { cast, floorAt, near } = W; let push = 0, hurry = 0;
  const B = { pos, vel, safe, vy: 0, air: false, swim: false, climb: null, floor: 0, hard: false, face: 0, stun: 0, slide: 0, speed: 1 };
  /** can the body move by (dx, dz)? */
  function open(dx, dz) {
    const l = Math.hypot(dx, dz); if (l < 1e-6) return true; dir.set(dx / l, 0, dz / l); const sx = -dir.z * R * .8, sz = dir.x * R * .8;
    for (const h of [KNEE, 1.35]) for (const s of [-1, 0, 1]) if (cast(pos.x + sx * s, pos.y + h, pos.z + sz * s, dir, R + l)) return false;
    const x = pos.x + dx, z = pos.z + dz, g = ground(x, z); if (g > pos.y + KNEE) return false; if (g > pos.y + .02 && !B.air) { const e = .45, rise = ground(pos.x + dir.x * e, pos.z + dir.z * e) - pos.y; if (rise > e * 1.5 && floorAt(x, pos.y, z) <= g + .02) return false; }
    let ok = true; near(x, z, (a, b, r, top, low) => { const d = Math.hypot(a - x, b - z); if (top > pos.y + .5 && low < pos.y + 1.6 && d < r + R && d < Math.hypot(a - pos.x, b - pos.z)) ok = false; }); return ok;
  }
  B.place = (x, y, z) => { pos.set(x, y ?? ground(x, z), z); pos.y = floorAt(x, pos.y + .6, z); safe.copy(pos); vel.set(0, 0, 0); cur.set(0, 0, 0); B.vy = 0; B.air = B.swim = false; B.climb = null; B.stun = B.slide = 0; B.floor = pos.y; };
  B.jump = () => { if (B.climb || B.stun > 0) return false; if (B.swim) { hurry = .5; if (!mount(1.9)) B.vy = Math.max(B.vy, 1.6); } else if (!B.air) { B.vy = 5.4; B.air = true; return true; } return false; };
  /** thrown by a blow */
  B.throw = (kx, ky, kz, stun) => { if (B.climb) return; vel.x = kx; vel.z = kz; if (ky > 0 && !B.swim) { B.vy = ky; B.air = true; } B.stun = Math.max(B.stun, stun); B.slide = Math.min(.45, stun + .1); };
  /** pull yourself out of the water onto a ledge in front, up to `lim` above the surface */
  function mount(lim) {
    const l = Math.hypot(vel.x, vel.z), f = B.face, w = want.x || want.z, dx = l > .5 ? vel.x / l : Math.sin(w ? Math.atan2(want.x, want.z) : f), dz = l > .5 ? vel.z / l : Math.cos(w ? Math.atan2(want.x, want.z) : f);
    for (const a of [0, .5, -.5]) for (const e of [.55, .8, 1.1]) { const c = Math.cos(a), s = Math.sin(a), ux = dx * c - dz * s, uz = dx * s + dz * c, x = pos.x + ux * e, z = pos.z + uz * e, h0 = cast(x, 3.2, z, DOWN, 4), y = Math.max(ground(x, z), h0 ? h0.point.y : -9); if (y < -.75 || y > lim) continue; if (Math.max(ground(x + ux * .35, z + uz * .35), y) - y > .6 || cast(x, y + .1, z, UP, 1.6)) continue; let hit = false; near(x, z, (p, q, r, top) => { if (top > y + .5 && Math.hypot(p - x, q - z) < r + R) hit = true; }); if (hit) continue;
      B.climb = { a: pos.clone(), b: new V(x, y, z), t: 0, d: .45 + Math.max(0, y + .6) * .32, yaw: Math.atan2(ux, uz) }; B.swim = false; vel.set(0, 0, 0); B.vy = 0; on.out?.(pos); return true; } return false;
  }
  /** one small step. i: { f, s (forward, sideways -1..1), yaw (camera), low, fast, slow, weak (tired: part of the speed), sink (metres deeper in the water), dash: [vx, vz] } */
  B.step = (dt, i) => {
    if (B.climb) { const c = B.climb; c.t = Math.min(1, c.t + dt / c.d); const u = Math.min(1, c.t / .62), f = Math.max(0, (c.t - .35) / .65); pos.set(c.a.x + (c.b.x - c.a.x) * f * f * (3 - 2 * f), c.a.y + (c.b.y + .04 - c.a.y) * u * (2 - u), c.a.z + (c.b.z - c.a.z) * f * f * (3 - 2 * f)); if (c.t === 1) { pos.y = c.b.y; B.climb = null; B.air = false; } return 0; }
    B.stun = Math.max(0, B.stun - dt); B.slide = Math.max(0, B.slide - dt); const free = B.stun <= 0, f = free ? i.f : 0, s = free ? i.s : 0, n = Math.max(1, Math.hypot(f, s)), v = (i.weak ?? 1) * (B.swim ? (i.fast ? 3.7 : 2.4) : (i.low ? 1.9 : i.fast ? 9 : 4.6) * B.speed * (i.slow ?? 1) * (pos.y < -.15 ? 1 - .5 * Math.min(1, -pos.y) : 1)), sn = Math.sin(i.yaw), cs = Math.cos(i.yaw);
    want.set(-sn * f + cs * s, 0, -cs * f - sn * s); let tx = (-sn * f + cs * s) / n * v, tz = (-cs * f - sn * s) / n * v; if (i.dash && free && !B.swim) { tx = i.dash[0]; tz = i.dash[1]; } const k = 1 - Math.exp(-dt * (B.swim ? 3.2 : B.slide > 0 ? 2.2 : B.air ? 3 : i.dash ? 20 : 11)); vel.x += (tx - vel.x) * k; vel.z += (tz - vel.z) * k;
    if (B.swim) { const [rd, fx0, fz0] = riverD(pos.x, pos.z), c = .75 * Math.min(1, Math.max(0, -rd / 4)), e = 1 - Math.exp(-dt * 1.5); cur.x += (fx0 * c - cur.x) * e; cur.z += (fz0 * c - cur.z) * e; } else cur.multiplyScalar(Math.exp(-dt * 6)); let held = false;
    const dx = (vel.x + cur.x) * dt, dz = (vel.z + cur.z) * dt; if (open(dx, dz)) { pos.x += dx; pos.z += dz; } else { held = true; if (open(dx, 0)) { pos.x += dx; if (!B.swim) vel.z = 0; } else if (open(0, dz)) { pos.z += dz; if (!B.swim) vel.x = 0; } else vel.set(0, 0, 0); } B.held = held;
    pos.x = Math.max(MAP.x0 + 12, Math.min(MAP.x1 - 12, pos.x)); pos.z = Math.max(MAP.z0 + 13, Math.min(MAP.z1 - 12, pos.z)); const fl = floorAt(pos.x, pos.y, pos.z); B.floor = fl; B.hard = W.hard;
    near(pos.x, pos.z, (a, b, q, top, low) => { const d = Math.hypot(pos.x - a, pos.z - b), m = q + R - d; if (top <= pos.y + .5 || low > pos.y + 1.6 || m <= .02) return; const s2 = Math.min(m, dt * 7) / (d || 1); pos.x += (pos.x - a || .01) * s2; pos.z += (pos.z - b) * s2; });
    if (B.swim) { hurry -= dt; push = held && (f || s) ? push + dt : 0; if ((push > .22 && mount(.8)) || (hurry > 0 && held && mount(1.9))) { push = hurry = 0; return 0; } B.vy += ((FLOAT - (i.sink ?? 0) - pos.y) * 17 - B.vy * 5.2) * dt; pos.y += B.vy * dt; if (pos.y < fl) { pos.y = fl; B.vy = Math.max(0, B.vy); } if (fl > -.86) { B.swim = B.air = false; B.vy = 0; } }
    else if (B.air || pos.y > fl + .55) { B.air = true; B.vy -= 15 * dt; if (B.vy > 0 && cast(pos.x, pos.y + 1.2, pos.z, UP, .65 + B.vy * dt)) B.vy = 0; pos.y += B.vy * dt; if (pos.y <= fl) { pos.y = fl; B.vy = 0; B.air = false; } } else { pos.y += (fl - pos.y) * (1 - Math.exp(-dt * 18)); B.vy = 0; }
    if (!B.swim && pos.y < -.9 && fl < -.95) { const hit = Math.min(1, Math.max(.12, -B.vy / 13)); B.swim = true; B.air = false; B.vy *= .62; on.splash?.(pos, hit); } else if (!B.swim && !B.air && pos.y > .15 && fl > .15 && Math.hypot(pos.x - safe.x, pos.z - safe.z) > 3) safe.copy(pos); // T brings you back here
    return Math.hypot(vel.x, vel.z);
  };
  /** squeezed aside by another fighter */
  B.nudge = (dx, dz) => { if (!B.climb && open(dx, dz)) { pos.x += dx; pos.z += dz; } };
  B.inRock = () => { let m = 0; near(pos.x, pos.z, (a, b, q, top) => { if (top > pos.y + .5) m = Math.max(m, q + R - Math.hypot(pos.x - a, pos.z - b)); }); return m; };
  Object.defineProperty(B, 'mode', { get: () => B.climb ? 'climb' : B.swim ? 'swim' : B.air ? 'air' : 'ground' }); return B;
}
