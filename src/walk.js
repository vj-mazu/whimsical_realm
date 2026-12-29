// The player on foot: keys and mouse, the follow camera (V: through the character's eyes), and handing the character everything it needs to move. The body itself is in body.js, the fighting in fight.js.
import * as THREE from 'three';
import { makeWorld, makeBody } from './body.js';
import { ground } from './terrain.js';
import { START } from './layout.js';
import { uSky } from './sky.js';
import { uCut } from './materials.js';
import { HEROES_SPEED } from './combat.js';
const V = THREE.Vector3, EYE = 1.68;
export function makeWalk({ scene, camera, controls, canvas, heroes, fx, snd, bells }) {
  const $ = id => document.getElementById(id), hud = $('hud'), keysEl = $('keys'), aim = $('aim'), tip = $('tip'), sp = $('sp'), el = $('el');
  const W = makeWorld(scene), { cast, floorAt, near } = W, B = makeBody(W, { splash(p, k) { fx.splash(p.x, p.z, k); snd?.play('splash', { vol: .35 + k * .65, rate: 1.15 - k * .25 }); }, out(p) { fx.splash(p.x, p.z, .12); snd?.play('out', { vol: .7 }); } }), { pos, vel, safe } = B;
  let on = false, saved = null, yaw = 0, pitch = 0, eye = EYE, bob = 0, drag = null, third = true, zoom = 4.4, help = 0, camD = 4.4, camY = null, tick = 0, fight = null, shown = 0; const keys = {}, nrm = new V(0, 1, 0), st = { pos, vel, look: [0, 0], normal: nrm, fell: 0 }, inp = { f: 0, s: 0, yaw: 0 };
  function enter(x, z, y, yw = 0) {
    W.prepare(); if (!on) saved = { p: camera.position.clone(), t: controls.target.clone(), near: camera.near, fov: camera.fov }; on = true; controls.enabled = false; B.place(x, y, z); camY = null; camD = zoom; yaw = yw; pitch = -.16; camera.near = .12; camera.fov = 60; heroes.cur.reset(yw + Math.PI); heroes.cur.revive(); heroes.show(true, third); fx.show(true); camera.updateProjectionMatrix();
    document.body.classList.add('walking'); hud.hidden = keysEl.hidden = false; aim.hidden = third; for (const k in keys) keys[k] = false;
  }
  function leave() { if (!on) return; on = false; fight?.quit(); heroes.show(false); fx.show(false); uCut.value.x = 0; controls.enabled = true; camera.near = saved.near; camera.fov = saved.fov; camera.up.set(0, 1, 0); camera.updateProjectionMatrix(); camera.position.copy(saved.p); controls.target.copy(saved.t); controls.update(); document.body.classList.remove('walking'); hud.hidden = keysEl.hidden = aim.hidden = tip.hidden = true; if (document.pointerLockElement) document.exitPointerLock(); }
  const start = () => { const [x, z, y, a] = START; enter(x, z, y, a); };
  const look = (dx, dy, k = .0021) => { yaw -= dx * k; pitch = Math.max(-1.45, Math.min(1.45, pitch - dy * k)); };
  const lock = () => { try { canvas.requestPointerLock()?.catch?.(() => { }); } catch { } }, jump = () => { if (fight && !fight.free()) return; B.jump(); }, act = k => fight?.input(k);
  const typing = e => /INPUT|SELECT|TEXTAREA/.test(e.target?.tagName ?? '');
  canvas.addEventListener('pointerdown', e => { if (!on) return; snd?.start(); if (e.pointerType === 'mouse' && document.pointerLockElement !== canvas) lock(); else if (e.pointerType !== 'mouse') act('light'); drag = [e.clientX, e.clientY]; });
  // mouse buttons one by one: pointer events would not report the left button while the right one is held
  canvas.addEventListener('mousedown', e => { if (!on || document.pointerLockElement !== canvas) return; if (e.button === 0) act('light'); if (e.button === 1) { act('heavy'); e.preventDefault(); } if (e.button === 2) keys.Block = true; }); addEventListener('mouseup', e => { if (e.button === 2) keys.Block = false; }); canvas.addEventListener('contextmenu', e => on && e.preventDefault());
  addEventListener('pointerup', () => drag = null);
  addEventListener('pointermove', e => { if (!on) return; if (document.pointerLockElement === canvas) look(Math.max(-200, Math.min(200, e.movementX)), Math.max(-200, Math.min(200, e.movementY))); else if (drag) { look(e.clientX - drag[0], e.clientY - drag[1], .004); drag = [e.clientX, e.clientY]; } });
  const ACT = { KeyQ: 'kick', KeyR: 'heavy', KeyX: 'dodge', KeyJ: 'light', KeyK: 'kick', KeyL: 'heavy' };
  addEventListener('keydown', e => { if (!on || typing(e)) return; if (e.code === 'Escape' && !document.pointerLockElement && !fight?.on) return leave(); keys[e.code] = true; if (/Space|Arrow|Tab/.test(e.code)) e.preventDefault(); if (e.repeat) return; if (e.code === 'Space') jump(); if (ACT[e.code]) act(ACT[e.code]); if (e.code === 'KeyE') bells?.ring(pos); if (e.code === 'KeyH') { keysEl.classList.toggle('less'); help = 1e9; } if (e.code === 'KeyV') { third = !third; uCut.value.x = 0; heroes.show(true, third); aim.hidden = third; } if (e.code === 'KeyT' && !fight?.on) { B.place(safe.x, safe.y, safe.z); heroes.cur.reset(); } });
  canvas.addEventListener('wheel', e => { if (on && third) zoom = Math.max(1.8, Math.min(9, zoom * Math.exp(Math.sign(e.deltaY) * .12))); }, { passive: true });
  addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  /** camera behind the character, kept out of walls, ground and water */
  const piv = new V(), back = new V(); function follow(dt) {
    const py = B.swim ? .42 : pos.y + (keys.KeyC && !B.air ? 1.0 : 1.38) - (heroes.cur.down > .5 ? .5 : 0); camY = camY === null || Math.abs(camY - py) > 6 ? py : camY + (py - camY) * (1 - Math.exp(-dt * (B.air ? 16 : 9))); piv.set(pos.x, camY, pos.z); const c = Math.cos(pitch), dist = zoom; back.set(Math.sin(yaw) * c, -Math.sin(pitch), Math.cos(yaw) * c); let d = dist; const sx = Math.cos(yaw) * .22, sz = -Math.sin(yaw) * .22;
    for (const k of [0, -1, 1]) { const h = cast(piv.x + sx * k, piv.y, piv.z + sz * k, back, dist + .3); if (h) d = Math.min(d, h.distance - .28); } for (let t = .5; t < d; t += .3) { const px = piv.x + back.x * t, pz = piv.z + back.z * t, py2 = piv.y + back.y * t; let hit = false; near(px, pz, (p, q, r, top) => { const e = Math.hypot(p - px, q - pz); if (r > .62 && py2 < top + r * .5 && e < r * 1.25 + .15 && e < Math.hypot(p - piv.x, q - piv.z)) hit = true; }); if (hit) { d = Math.max(.35, t - .3); break; }
      if (Math.max(ground(piv.x + back.x * t, piv.z + back.z * t) + .22, .2) > piv.y + back.y * t + (t < 1 ? .4 : 0)) { if (piv.y + back.y * t < .25 && ground(piv.x + back.x * t, piv.z + back.z * t) < 0) break; d = t - .25; break; } }
    d = Math.max(.35, d); camD = d < camD ? camD + (d - camD) * (1 - Math.exp(-dt * 30)) : camD + (d - camD) * (1 - Math.exp(-dt * 4)); if (camD > d + .5) camD = d + .5; camera.position.copy(piv).addScaledVector(back, camD); camera.position.y = Math.max(camera.position.y, .2, Math.max(0, ground(camera.position.x, camera.position.z)) + .16); { const k = heroes.cur.shake; camera.rotation.set(pitch + (k > .02 ? Math.sin(performance.now() * .07) * k * .012 : 0), yaw, k > .02 ? Math.sin(performance.now() * .05) * k * .006 : 0, 'YXZ'); } heroes.show(true, camD > .75); uCut.value.set(Math.max(0, camD - .7), canvas.width, canvas.height);
  }
  return {
    get on() { return on; }, get swimming() { return B.swim; }, get climbing() { return !!B.climb; }, get third() { return third; }, set third(v) { third = v; }, set dist(v) { zoom = camD = v; }, get yaw() { return yaw; }, jump, safe, inRock: B.inRock, pos, vel, world: W, body: B, st, warm: W.prepare, start, enter, leave, keys, setYaw: (y, p = 0) => { yaw = y; pitch = p; }, lock, set fight(f) { fight = f; },
    update(dt) {
      if (!on) return; { const h = fight?.on ? 14 : 25; if (help < h && (help += dt) >= h) keysEl.classList.add('less'); } let sd = 0; const n = Math.max(1, Math.ceil(dt / .017)); B.speed = HEROES_SPEED[heroes.cur.key]; B.face = heroes.cur.face;
      inp.f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0); inp.s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0); inp.yaw = yaw; inp.low = keys.KeyC; inp.fast = keys.ShiftLeft || keys.ShiftRight; inp.slow = 1; inp.dash = null; st.aim = B.climb ? B.climb.yaw : undefined; st.guard = false; fight?.before(dt, inp, st, keys);
      for (let i = 0; i < n; i++) sd = B.step(dt / n, inp); const b = Math.min(1, sd / 5) * .035; eye += ((inp.low ? 1.0 : EYE) - eye) * (1 - Math.exp(-dt * 12)); if (!B.air) bob += sd * dt * 1.9;
      st.mode = B.mode; st.speed = Math.hypot(vel.x, vel.z); st.crouch = !!inp.low; st.vy = B.vy; st.climb = B.climb ? B.climb.t : 0; st.look[0] = yaw + Math.PI; st.look[1] = pitch; st.floor = B.floor; st.hard = B.hard;
      if (!B.swim && (tick = (tick + 1) % 8) === 0) { const e = .3, a = floorAt(pos.x + e, pos.y, pos.z) - floorAt(pos.x - e, pos.y, pos.z), b2 = floorAt(pos.x, pos.y, pos.z + e) - floorAt(pos.x, pos.y, pos.z - e); if (Math.abs(a) < .7 && Math.abs(b2) < .7) nrm.set(-a, 2 * e, -b2).normalize(); else nrm.set(0, 1, 0); heroes.cur.lit = cast(pos.x, pos.y + 1, pos.z, uSky.sun.value, 90) ? .25 : 1; }
      heroes.cur.update(dt * (fight?.slow() ?? 1), st); if (third) follow(dt); else { camera.position.set(pos.x + Math.cos(yaw) * Math.sin(bob) * b * .5, (B.swim ? .3 + Math.sin(performance.now() * .002) * .04 : pos.y + eye) - Math.abs(Math.sin(bob)) * b, pos.z - Math.sin(yaw) * Math.sin(bob) * b * .5); camera.rotation.set(pitch, yaw, 0, 'YXZ'); } controls.target.set(pos.x - Math.sin(yaw) * 5, pos.y, pos.z - Math.cos(yaw) * 5);
      const fv = (inp.fast && sd > 5.5 ? 6 : 0) + (third ? 60 : 66); if (Math.abs(camera.fov - fv) > .05) { camera.fov += (fv - camera.fov) * (1 - Math.exp(-dt * 7)); camera.updateProjectionMatrix(); } fight?.after(dt);
      if ((shown += dt) > .12) { shown = 0; tip.hidden = B.swim || !bells?.near(pos); sp.textContent = sd.toFixed(1); el.textContent = B.swim ? '0 m, swimming' : pos.y.toFixed(1) + ' m'; }
    } };
}
