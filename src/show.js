// The chosen fighter standing in the world, for the home page: a slow camera in front, the figure can be turned.
import * as THREE from 'three';
import { ground } from './terrain.js'; import { START } from './layout.js'; import { WEAPONS } from './core/combat.js';
export function makeShow({ heroes, walk, camera, fx }) {
  const pos = new THREE.Vector3(), look = new THREE.Vector3(), st = { pos, vel: new THREE.Vector3(), speed: 0, mode: 'ground', crouch: false, vy: 0, climb: 0, floor: 0, normal: new THREE.Vector3(0, 1, 0), look: [0, 0], fell: 0 }; let on = false, turn = 0, spin = 0, t = 0, side = 0, saved = null, next = 5, face = 0, near = 0, d = 5.7;
  const api = {
    get on() { return on; }, enter() { if (on) return; on = true; walk.world.prepare(); const [x, z, y, a] = START; face = a; pos.set(x, y ?? ground(x, z), z); pos.y = st.floor = walk.world.floorAt(x, pos.y + .6, z); saved = { fov: camera.fov, near: camera.near, p: camera.position.clone() }; camera.near = .12; camera.fov = 30; turn = spin = 0; heroes.cur.reset(face); heroes.cur.revive(); heroes.show(true); fx.show(true); },
    leave() { if (!on) return; on = false; camera.clearViewOffset(); camera.near = saved.near; camera.fov = saved.fov; camera.position.copy(saved.p); camera.updateProjectionMatrix(); heroes.show(false); fx.show(false); },
    /** dragged by dx (radians) */ turn(dx) { turn += dx; spin = dx * 20; }, /** where the figure stands on the screen: -1 left .. 1 right; close: weapon pictures need a nearer look */ frame(x, close) { side = x; near = close ? 1 : 0; }, /** shows a blow with the weapon */ flourish() { next = .15; },
    update(dt) {
      if (!on) return; t += dt; spin *= Math.exp(-dt * 4); turn += spin * dt; const h = heroes.cur; d += ((near ? 5.1 : 5.7) - d) * (1 - Math.exp(-dt * 4)); if (!h.group.visible) h.group.visible = true; next -= dt; if (next < 0) { next = 6 + Math.random() * 5; const w = WEAPONS[h.weapon]; h.act(w.light[Math.random() * 3 | 0]); }
      st.aim = face + turn; st.look[0] = face; h.lit = 1; h.update(dt, st); const a = face + Math.sin(t * .13) * .16 + .12; camera.position.set(pos.x + Math.sin(a) * d, pos.y + 1.35, pos.z + Math.cos(a) * d); camera.position.y = Math.max(camera.position.y, ground(camera.position.x, camera.position.z) + .4); look.set(pos.x, pos.y + 1.06, pos.z); camera.up.set(0, 1, 0); camera.lookAt(look); { const w = 1000 * camera.aspect; camera.setViewOffset(w, 1000, -side * w / 2, 0, w, 1000); } fx.update(dt, 900);
    } };
  return api;
}
