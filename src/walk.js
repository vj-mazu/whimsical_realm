// The player on foot: the follow camera (or through the character's eyes), and handing the character everything it needs to move. The body itself is in body.js, the fighting in fight.js, keys and touch in web/input.js, what is written on the screen in web/hud.js.
import * as THREE from 'three';
import { makeWorld, makeBody } from './body.js';
import { ground } from './terrain.js';
import { START } from './layout.js';
import { uSky } from './sky.js';
import { uCut, uRes } from './materials.js';
import { HEROES_SPEED } from './core/combat.js';
const V = THREE.Vector3, EYE = 1.68;
export function makeWalk({ scene, camera, controls, canvas, heroes, fx, snd, bells, view }) {
  const W = makeWorld(scene), { cast, floorAt, near } = W, B = makeBody(W, { splash(p, k) { fx.splash(p.x, p.z, k); snd?.play('splash', { vol: .35 + k * .65, rate: 1.15 - k * .25 }); }, out(p) { fx.splash(p.x, p.z, .12); snd?.play('out', { vol: .7 }); } }), { pos, vel, safe } = B;
  let on = false, saved = null, yaw = 0, pitch = 0, eye = EYE, bob = 0, third = true, zoom = 4.4, camD = 4.4, camY = null, tick = 0, fight = null, pun = 0; /** what the player wants: f, s -1..1 (forward, right), run, low, block, board */ const ctl = { f: 0, s: 0, run: false, low: false, block: false, board: false }, enters = [], nrm = new V(0, 1, 0), st = { pos, vel, look: [0, 0], normal: nrm, fell: 0 }, inp = { f: 0, s: 0, yaw: 0 };
  function enter(x, z, y, yw = 0) {
    W.prepare(); if (!on) saved = { p: camera.position.clone(), t: controls.target.clone(), near: camera.near, fov: camera.fov }; on = true; controls.enabled = false; B.place(x, y, z); camY = null; camD = zoom; yaw = yw; pitch = -.16; camera.near = .12; camera.fov = 60; heroes.cur.reset(yw + Math.PI); heroes.cur.revive(); heroes.show(true, third); fx.show(true); camera.updateProjectionMatrix();
    view.enter(third); Object.assign(ctl, { f: 0, s: 0, run: false, low: false, block: false, board: false }); enters.forEach(f => f());
  }
  function leave() { if (!on) return; on = false; fight?.quit(); heroes.show(false); fx.show(false); uCut.value.x = 0; controls.enabled = true; camera.near = saved.near; camera.fov = saved.fov; camera.up.set(0, 1, 0); camera.updateProjectionMatrix(); camera.position.copy(saved.p); controls.target.copy(saved.t); controls.update(); view.leave(); }
  const start = () => { const [x, z, y, a] = START; enter(x, z, y, a); };
  const look = (dx, dy) => { yaw -= dx; pitch = Math.max(-1.45, Math.min(1.45, pitch - dy)); };
  const jump = () => { if (fight && !fight.free()) return; B.jump(); };
  /** camera behind the character, kept out of walls, ground and water */
  const piv = new V(), back = new V(); function follow(dt) {
    const py = B.swim ? .42 : pos.y + (ctl.low && !B.air ? 1.0 : 1.38) - (heroes.cur.down > .5 ? .5 : 0); camY = camY === null || Math.abs(camY - py) > 6 ? py : camY + (py - camY) * (1 - Math.exp(-dt * (B.air ? 16 : 9))); piv.set(pos.x, camY, pos.z); const c = Math.cos(pitch), dist = zoom; back.set(Math.sin(yaw) * c, -Math.sin(pitch), Math.cos(yaw) * c); let d = dist; const sx = Math.cos(yaw) * .22, sz = -Math.sin(yaw) * .22;
    for (const k of [0, -1, 1]) { const h = cast(piv.x + sx * k, piv.y, piv.z + sz * k, back, dist + .3); if (h) d = Math.min(d, h.distance - .28); } for (let t = .5; t < d; t += .3) { const px = piv.x + back.x * t, pz = piv.z + back.z * t, py2 = piv.y + back.y * t; let hit = false; near(px, pz, (p, q, r, top) => { const e = Math.hypot(p - px, q - pz); if (r > .62 && py2 < top + r * .5 && e < r * 1.25 + .15 && e < Math.hypot(p - piv.x, q - piv.z)) hit = true; }); if (hit) { d = Math.max(.35, t - .3); break; }
      if (Math.max(ground(piv.x + back.x * t, piv.z + back.z * t) + .22, .2) > piv.y + back.y * t + (t < 1 ? .4 : 0)) { if (piv.y + back.y * t < .25 && ground(piv.x + back.x * t, piv.z + back.z * t) < 0) break; d = t - .25; break; } }
    d = Math.max(.35, d); camD = d < camD ? camD + (d - camD) * (1 - Math.exp(-dt * 30)) : camD + (d - camD) * (1 - Math.exp(-dt * 4)); if (camD > d + .5) camD = d + .5; camera.position.copy(piv).addScaledVector(back, camD); camera.position.y = Math.max(camera.position.y, .2, Math.max(0, ground(camera.position.x, camera.position.z)) + .16); { const k = heroes.cur.shake; camera.rotation.set(pitch + (k > .02 ? Math.sin(performance.now() * .07) * k * .012 : 0), yaw, k > .02 ? Math.sin(performance.now() * .05) * k * .006 : 0, 'YXZ'); } heroes.show(true, camD > .75); uCut.value.set(Math.max(0, camD - .7), uRes.value.x, uRes.value.y);
  }
  return {
    get on() { return on; }, get swimming() { return B.swim; }, get climbing() { return !!B.climb; }, get third() { return third; }, set third(v) { third = v; }, set dist(v) { zoom = camD = v; }, get yaw() { return yaw; }, jump, /** the picture jumps closer (+) or away (-) for a moment */ punch(v) { pun = v; }, safe, inRock: B.inRock, pos, vel, world: W, body: B, st, warm: W.prepare, start, enter, leave, ctl, look, onenter(f) { enters.push(f); }, get fighting() { return !!fight?.on; },
    act(k) { fight?.input(k); }, ring() { bells?.ring(pos); }, zoom(k) { if (third) zoom = Math.max(1.8, Math.min(9, zoom * k)); }, turnView() { third = !third; uCut.value.x = 0; heroes.show(true, third); view.aim(!third); }, /** back to dry land */ back() { if (fight?.on) return; B.place(safe.x, safe.y, safe.z); heroes.cur.reset(); },
    setYaw: (y, p = 0) => { yaw = y; pitch = p; }, set fight(f) { fight = f; },
    update(dt) {
      if (!on) return; let sd = 0; const n = Math.max(1, Math.ceil(dt / .017)); B.speed = HEROES_SPEED[heroes.cur.key]; B.face = heroes.cur.face;
      inp.f = ctl.f; inp.s = ctl.s; inp.yaw = yaw; inp.low = ctl.low; inp.fast = ctl.run; inp.slow = 1; inp.dash = null; st.aim = B.climb ? B.climb.yaw : undefined; st.guard = false; fight?.before(dt, inp, st, ctl);
      for (let i = 0; i < n; i++) sd = B.step(dt / n, inp); const b = Math.min(1, sd / 5) * .035; eye += ((inp.low ? 1.0 : EYE) - eye) * (1 - Math.exp(-dt * 12)); if (!B.air) bob += sd * dt * 1.9;
      st.mode = B.mode; st.speed = Math.hypot(vel.x, vel.z); st.crouch = !!inp.low; st.vy = B.vy; st.climb = B.climb ? B.climb.t : 0; st.look[0] = yaw + Math.PI; st.look[1] = pitch; st.floor = B.floor; st.hard = B.hard;
      if (!B.swim && (tick = (tick + 1) % 8) === 0) { const e = .3, a = floorAt(pos.x + e, pos.y, pos.z) - floorAt(pos.x - e, pos.y, pos.z), b2 = floorAt(pos.x, pos.y, pos.z + e) - floorAt(pos.x, pos.y, pos.z - e); if (Math.abs(a) < .7 && Math.abs(b2) < .7) nrm.set(-a, 2 * e, -b2).normalize(); else nrm.set(0, 1, 0); heroes.cur.lit = cast(pos.x, pos.y + 1, pos.z, uSky.sun.value, 90) ? .25 : 1; }
      heroes.cur.update(dt * (fight?.slow() ?? 1), st); if (third) follow(dt); else { camera.position.set(pos.x + Math.cos(yaw) * Math.sin(bob) * b * .5, (B.swim ? .3 + Math.sin(performance.now() * .002) * .04 : pos.y + eye) - Math.abs(Math.sin(bob)) * b, pos.z - Math.sin(yaw) * Math.sin(bob) * b * .5); camera.rotation.set(pitch, yaw, 0, 'YXZ'); } controls.target.set(pos.x - Math.sin(yaw) * 5, pos.y, pos.z - Math.cos(yaw) * 5);
      const fv = (inp.fast && sd > 5.5 ? 6 : 0) + (third ? 60 : 66) - pun * 9; pun *= Math.exp(-dt * 6); if (Math.abs(camera.fov - fv) > .05) { camera.fov += (fv - camera.fov) * (1 - Math.exp(-dt * (Math.abs(pun) > .1 ? 22 : 7))); camera.updateProjectionMatrix(); } fight?.after(dt);
      view.walk(dt, !!fight?.on, { speed: sd, height: pos.y, swim: B.swim, bell: () => !!bells?.near(pos) });
    } };
}
