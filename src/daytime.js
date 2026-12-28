// Morning / sunset / night. Lights are blended, and the static shadow map is refreshed only when the sun has moved.
import * as THREE from 'three';
import { SUN } from './layout.js';
import { uAmb, uNight } from './materials.js';
import { uSky } from './sky.js';
const C = h => new THREE.Color(h);
export const TIMES = {
  Morning: { pos: SUN, sun: C(0xffd9ab), i: 5.2, env: .95, hemi: [C(0x000000), C(0x000000), 0], fog: C(0x9dbde4), fd: .0008, amb: C(0xffffff), night: 0, tint: C(0xffffff), glow: C(0x000000), exp: 1.58 },
  Sunset: { pos: [-150, 52, 70], sun: C(0xffb070), i: 5, env: .68, hemi: [C(0x8f9fd0), C(0x6a5a4c), .5], fog: C(0xc9a48e), fd: .0009, amb: C(0xffd2b0), night: .45, tint: C(0xb8a0b0), glow: C(0xff7a2e), exp: 1.4 },
  Night: { pos: [-60, 130, 95], sun: C(0x9dbbff), i: .95, env: .1, hemi: [C(0x5a7cc4), C(0x2a3448), 1.1], fog: C(0x0e1829), fd: .0013, amb: C(0x3c4d74), night: 1, tint: C(0x0b1730), glow: C(0x000000), exp: 1.5 },
};
export function makeDaytime({ renderer, scene, sun }) {
  const hemi = new THREE.HemisphereLight(0, 0, 0); scene.add(hemi); let cur = 'Morning', k = 1, from = null, last = 0; const p = new THREE.Vector3();
  const snap = () => ({ pos: sun.position.toArray(), sun: sun.color.clone(), i: sun.intensity, env: scene.environmentIntensity, hemi: [hemi.color.clone(), hemi.groundColor.clone(), hemi.intensity], fog: scene.fog.color.clone(), fd: scene.fog.density, amb: uAmb.value.clone(), night: uNight.value, tint: uSky.tint.value.clone(), glow: uSky.glow.value.clone(), exp: renderer.toneMappingExposure });
  const apply = t => { const a = from, b = TIMES[cur], m = (x, y) => x + (y - x) * t; sun.position.fromArray(a.pos).lerp(p.fromArray(b.pos), t); sun.color.lerpColors(a.sun, b.sun, t); sun.intensity = m(a.i, b.i); scene.environmentIntensity = m(a.env, b.env); hemi.color.lerpColors(a.hemi[0], b.hemi[0], t); hemi.groundColor.lerpColors(a.hemi[1], b.hemi[1], t); hemi.intensity = m(a.hemi[2], b.hemi[2]); scene.fog.color.lerpColors(a.fog, b.fog, t); scene.fog.density = m(a.fd, b.fd); uAmb.value.lerpColors(a.amb, b.amb, t); uNight.value = m(a.night, b.night); uSky.tint.value.lerpColors(a.tint, b.tint, t); uSky.glow.value.lerpColors(a.glow, b.glow, t); uSky.sun.value.copy(sun.position).normalize(); renderer.toneMappingExposure = m(a.exp, b.exp); };
  return { get name() { return cur; }, set(n, now) { if (!TIMES[n]) return; from = snap(); cur = n; k = now ? .999 : 0; last = 0; }, next() { const N = Object.keys(TIMES); this.set(N[(N.indexOf(cur) + 1) % N.length]); return cur; },
    update(dt) { if (k >= 1) return; k = Math.min(1, k + dt / 2.5); apply(k * k * (3 - 2 * k)); if (k === 1 || k - last > .12) { last = k; renderer.shadowMap.needsUpdate = true; } } };
}
