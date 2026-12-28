// First-person exploring: walk, sprint, crouch and jump, with collision against buildings, rocks and trees. No character is drawn.
import * as THREE from 'three';
import { computeBoundsTree, acceleratedRaycast } from 'three-mesh-bvh';
import { ground } from './terrain.js';
import { cl, H_LOW } from './layout.js';
const V = THREE.Vector3, R = .38, EYE = 1.68, KNEE = .72;
export function makeWalk({ scene, camera, controls, canvas }) {
  const hud = document.getElementById('hud'), keysEl = document.getElementById('keys'), aim = document.getElementById('aim'), sp = document.getElementById('sp'), el = document.getElementById('el');
  let on = false, solids = null, posts = null, saved = null, yaw = 0, pitch = 0, vy = 0, air = false, eye = EYE, bob = 0, drag = null; const keys = {}, pos = new V(), vel = new V(), safe = new V(), dir = new V(), o = new V(), rc = new THREE.Raycaster(); rc.firstHitOnly = true;
  /** built on first use so the map itself still loads quickly */
  function prepare() {
    if (solids) return; solids = []; posts = new Map(); const m = new THREE.Matrix4(), p = new V(), s = new V(), q = new THREE.Quaternion();
    const post = (x, z, r, top) => { const k = `${Math.floor(x / 6)},${Math.floor(z / 6)}`; posts.get(k)?.push([x, z, r, top]) ?? posts.set(k, [[x, z, r, top]]); };
    scene.traverse(c => { if (!c.isMesh) return; if (c.isInstancedMesh) { const kind = /Trunk/.test(c.name) ? 1 : c.name === 'Rocks_Cut' ? 2 : 0; if (!kind) return; for (let i = 0; i < c.count; i++) { c.getMatrixAt(i, m); m.decompose(p, q, s); if (kind === 1) post(p.x, p.z, .34 * s.x, p.y + 9); else if (s.x > .55) post(p.x, p.z, Math.min(s.x, s.z) * .72, p.y + s.y * .62); } return; }
      if (c.name === 'Kailash_Alcove' || !c.geometry.attributes.aMat && !/Gold/.test(c.name) || /Garland|Rangoli|Lantern/.test(c.name)) return; c.geometry.computeBoundsTree = computeBoundsTree; c.geometry.computeBoundsTree({ indirect: true }); c.raycast = acceleratedRaycast; c.updateMatrixWorld(); c.geometry.computeBoundingSphere(); solids.push(c); });
  }
  const cast = (x, y, z, d, far) => { rc.set(o.set(x, y, z), d); rc.near = 0; rc.far = far; return rc.intersectObjects(solids, false)[0]; };
  const DOWN = new V(0, -1, 0), UP = new V(0, 1, 0);
  const floorAt = (x, y, z) => { const g = ground(x, z), h = cast(x, y + KNEE, z, DOWN, KNEE + 30); return h ? Math.max(g, h.point.y) : g; };
  /** can the body move from pos by (dx, dz)? */
  function open(dx, dz) {
    const l = Math.hypot(dx, dz); if (l < 1e-6) return true; dir.set(dx / l, 0, dz / l); const sx = -dir.z * R * .8, sz = dir.x * R * .8;
    for (const h of [KNEE, 1.35]) for (const s of [-1, 0, 1]) if (cast(pos.x + sx * s, pos.y + h, pos.z + sz * s, dir, R + l)) return false;
    const x = pos.x + dx, z = pos.z + dz, g = ground(x, z); if (g > pos.y + KNEE) return false; if (g > pos.y + .02 && !air) { const e = .45, rise = ground(pos.x + dir.x * e, pos.z + dir.z * e) - pos.y; if (rise > e * 1.5 && floorAt(x, pos.y, z) <= g + .02) return false; }
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [a, b, r, top] of posts.get(`${Math.floor(x / 6) + i},${Math.floor(z / 6) + j}`) ?? []) { const d = Math.hypot(a - x, b - z); if (top > pos.y + .5 && d < r + R && d < Math.hypot(a - pos.x, b - pos.z)) return false; }
    return true;
  }
  function enter(x, z, y, yw = 0) {
    prepare(); if (!on) saved = { p: camera.position.clone(), t: controls.target.clone(), near: camera.near, fov: camera.fov }; on = true; controls.enabled = false; pos.set(x, y ?? ground(x, z), z); pos.y = floorAt(x, pos.y + .6, z); safe.copy(pos); vel.set(0, 0, 0); vy = 0; yaw = yw; pitch = -.02; camera.near = .12; camera.fov = 66; camera.updateProjectionMatrix();
    document.body.classList.add('walking'); hud.hidden = keysEl.hidden = aim.hidden = false; for (const k in keys) keys[k] = false;
  }
  function leave() { if (!on) return; on = false; controls.enabled = true; camera.near = saved.near; camera.fov = saved.fov; camera.up.set(0, 1, 0); camera.updateProjectionMatrix(); camera.position.copy(saved.p); controls.target.copy(saved.t); controls.update(); document.body.classList.remove('walking'); hud.hidden = keysEl.hidden = aim.hidden = true; if (document.pointerLockElement) document.exitPointerLock(); }
  const start = () => { const [x, z] = cl(3.3, 18.3); enter(x, z, H_LOW + .3, -.5); };
  const look = (dx, dy, k = .0021) => { yaw -= dx * k; pitch = Math.max(-1.45, Math.min(1.45, pitch - dy * k)); };
  const lock = () => { try { canvas.requestPointerLock()?.catch?.(() => { }); } catch { } };
  canvas.addEventListener('pointerdown', e => { if (!on) return; if (e.pointerType === 'mouse' && document.pointerLockElement !== canvas) lock(); drag = [e.clientX, e.clientY]; });
  addEventListener('pointerup', () => drag = null);
  addEventListener('pointermove', e => { if (!on) return; if (document.pointerLockElement === canvas) look(Math.max(-200, Math.min(200, e.movementX)), Math.max(-200, Math.min(200, e.movementY))); else if (drag) { look(e.clientX - drag[0], e.clientY - drag[1], .004); drag = [e.clientX, e.clientY]; } });
  addEventListener('keydown', e => { if (!on) return; if (e.code === 'Escape' && !document.pointerLockElement) return leave(); keys[e.code] = true; if (/Space|Arrow/.test(e.code)) e.preventDefault(); if (e.code === 'Space' && !air && !e.repeat) { vy = 5.4; air = true; } });
  addEventListener('keyup', e => keys[e.code] = false); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  function sub(dt) {
    const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), n = Math.hypot(f, s) || 1, low = keys.KeyC, v = low ? 1.9 : keys.ShiftLeft || keys.ShiftRight ? 9 : 4.6, sn = Math.sin(yaw), cs = Math.cos(yaw);
    const k = 1 - Math.exp(-dt * (air ? 3 : 11)); vel.x += ((-sn * f + cs * s) / n * v - vel.x) * k; vel.z += ((-cs * f - sn * s) / n * v - vel.z) * k;
    const dx = vel.x * dt, dz = vel.z * dt; if (open(dx, dz)) { pos.x += dx; pos.z += dz; } else if (open(dx, 0)) { pos.x += dx; vel.z = 0; } else if (open(0, dz)) { pos.z += dz; vel.x = 0; } else vel.set(0, 0, 0);
    pos.x = Math.max(-138, Math.min(148, pos.x)); pos.z = Math.max(-112, Math.min(113, pos.z)); const fl = floorAt(pos.x, pos.y, pos.z);
    if (air || pos.y > fl + .55) { air = true; vy -= 15 * dt; if (vy > 0 && cast(pos.x, pos.y + 1.2, pos.z, UP, .65 + vy * dt)) vy = 0; pos.y += vy * dt; if (pos.y <= fl) { pos.y = fl; vy = 0; air = false; } } else { pos.y += (fl - pos.y) * (1 - Math.exp(-dt * 18)); vy = 0; }
    if (pos.y < -1.05) { pos.copy(safe); vel.set(0, 0, 0); vy = 0; air = false; } else if (!air && pos.y > .15 && fl > .15 && Math.hypot(pos.x - safe.x, pos.z - safe.z) > 3) safe.copy(pos); // deep water puts you back on the bank
    eye += ((low ? 1.0 : EYE) - eye) * (1 - Math.exp(-dt * 12)); const sd = Math.hypot(vel.x, vel.z); if (!air) bob += sd * dt * 1.9; return sd;
  }
  let shown = 0; return { get on() { return on; }, pos, vel, start, enter, leave, keys, setYaw: (y, p = 0) => { yaw = y; pitch = p; }, lock,
    update(dt) { if (!on) return; let sd = 0; const n = Math.max(1, Math.ceil(dt / .017)); for (let i = 0; i < n; i++) sd = sub(dt / n); const b = Math.min(1, sd / 5) * .035; camera.position.set(pos.x + Math.cos(yaw) * Math.sin(bob) * b * .5, pos.y + eye - Math.abs(Math.sin(bob)) * b, pos.z - Math.sin(yaw) * Math.sin(bob) * b * .5); camera.rotation.set(pitch, yaw, 0, 'YXZ'); controls.target.set(pos.x - Math.sin(yaw) * 5, pos.y, pos.z - Math.cos(yaw) * 5);
      const want = keys.ShiftLeft && sd > 5.5 ? 72 : 66; if (Math.abs(camera.fov - want) > .05) { camera.fov += (want - camera.fov) * (1 - Math.exp(-dt * 7)); camera.updateProjectionMatrix(); } if ((shown += dt) > .12) { shown = 0; sp.textContent = sd.toFixed(1); el.textContent = pos.y.toFixed(1) + ' m'; } } };
}
