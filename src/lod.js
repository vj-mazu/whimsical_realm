// Lighter triangle lists for things that are far away: same points, same pictures, fewer triangles. Made once while the map loads.
import * as THREE from 'three'; import { MeshoptSimplifier as S } from 'meshoptimizer'; import { lite } from './materials.js';
const D = lite ? 9 : 28, D2 = lite ? 26 : 75, list = [], v = new THREE.Vector3();
/** a lighter copy of a geometry that shares its points (part: share of triangles to keep, err: largest change, as a part of its size) */
export async function lighter(g, part = .2, err = .03, flags = []) {
  await S.ready; const P = g.attributes.position, p = P.array instanceof Float32Array && !P.isInterleavedBufferAttribute ? P.array : Float32Array.from({ length: P.count * 3 }, (_, i) => P.getComponent(i / 3 | 0, i % 3)), ix = g.index ? new Uint32Array(g.index.array) : Uint32Array.from({ length: P.count }, (_, i) => i), U = g.attributes.uv;
  const n = Math.max(12, Math.round(ix.length * part / 3) * 3), [o] = U ? S.simplifyWithAttributes(ix, p, 3, Float32Array.from({ length: U.count * 2 }, (_, i) => U.getComponent(i >> 1, i & 1)), 2, [.3, .3], null, n, err, flags) : S.simplify(ix, p, 3, n, err, flags);
  const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(new THREE.BufferAttribute(P.count < 65536 ? new Uint16Array(o) : new Uint32Array(o), 1)); q.boundingSphere = g.boundingSphere; q.boundingBox = g.boundingBox; q.userData.far = g.userData.far; return q;
}
/** for shapes that are small on the screen: seams may open a little, so many more triangles can go. Kept with the light copy, farther() uses it by itself */
export async function lightest(lo, part = .3, err = .12) { const q = await lighter(lo, part, err, ['Permissive', 'Prune']); if (q.index.count < lo.index.count * .75) lo.userData.far = q; return lo; }
/** show the light version of an instanced mesh when all its copies are far from the camera */
export const farther = (o, lo) => { if (!o.boundingSphere) o.computeBoundingSphere(); list.push({ o, hi: o.geometry, lo, lo2: lo.userData.far, far: 0 }); return o; };
let n = 0; export function lodUpdate(camera) { if (n++ % 8) return; for (const q of list) { const d = v.copy(q.o.boundingSphere.center).distanceTo(camera.position) - q.o.boundingSphere.radius, f = q.lo2 && d > D2 + (q.far > 1 ? -2 : 2) ? 2 : d > D + (q.far ? -1.5 : 1.5) ? 1 : 0; if (f !== q.far) { q.far = f; q.o.geometry = f > 1 ? q.lo2 : f ? q.lo : q.hi; } } }
/** groups things by place, so that parts of the map behind you are not drawn and far ones can be light */
export const cells = (L, at, size = 48) => { const c = {}; for (const q of L) { const [x, z] = at(q); (c[Math.floor(x / size) + ',' + Math.floor(z / size)] ??= []).push(q); } return Object.values(c); };
/** the ground in square tiles: tiles behind you are skipped, far ones use fewer triangles (their edges stay the same, so no gaps) */
export async function tiles(m, nx, nz, S1 = 60) {
  await S.ready; const g = m.geometry, I = g.index.array, P = g.attributes.position.array, T = {}, W = nx - 1; for (let k = 0; k < I.length; k += 6) { const c = k / 6; (T[(c % W / S1 | 0) + ',' + ((c / W | 0) / S1 | 0)] ??= []).push(k); }
  return Object.values(T).map(L => {
    const id = new Map(), at = [], ix = new Uint32Array(L.length * 6); let n = 0; for (const k of L) for (let j = 0; j < 6; j++) { const v = I[k + j]; let q = id.get(v); if (q === undefined) { id.set(v, q = at.length); at.push(v); } ix[n++] = q; }
    const hi = new THREE.BufferGeometry(); for (const k in g.attributes) { const a = g.attributes[k], s = a.itemSize, o = new a.array.constructor(at.length * s); at.forEach((v, i) => { for (let j = 0; j < s; j++) o[i * s + j] = a.array[v * s + j]; }); hi.setAttribute(k, new THREE.BufferAttribute(o, s, a.normalized)); }
    hi.setIndex(new THREE.BufferAttribute(at.length < 65536 ? new Uint16Array(ix) : ix, 1)); hi.computeBoundingSphere(); const w = hi.attributes.aW, wf = Float32Array.from(w.array, v => v / 255), [o] = S.simplifyWithAttributes(ix, hi.attributes.position.array, 3, wf, 4, [.5, .5, .5, .5], null, 0, lite ? .08 : .05, ['LockBorder', 'ErrorAbsolute']);
    const lo = new THREE.BufferGeometry(); for (const k in hi.attributes) lo.setAttribute(k, hi.attributes[k]); lo.setIndex(new THREE.BufferAttribute(at.length < 65536 ? new Uint16Array(o) : new Uint32Array(o), 1)); lo.boundingSphere = hi.boundingSphere;
    const q = new THREE.Mesh(hi, m.material); q.castShadow = m.castShadow; q.receiveShadow = true; q.renderOrder = m.renderOrder; q.boundingSphere = hi.boundingSphere; list.push({ o: q, hi, lo, far: 0 }); return q;
  });
}
/** trees and bushes, cut into areas after the map is built */
export function split(root) {
  const L = []; root.traverse(o => { if (o.isInstancedMesh && /Trees|Cedars|Shrubs|Ferns|Flowers|Palms|Trunk/.test(o.name) && o.count > 6 && !Object.values(o.geometry.attributes).some(a => a.isInstancedBufferAttribute)) L.push(o); }); const M = new THREE.Matrix4();
  for (const o of L) { const C = cells(Array.from({ length: o.count }, (_, i) => i), i => [o.instanceMatrix.array[i * 16 + 12], o.instanceMatrix.array[i * 16 + 14]], 44); if (C.length < 2) continue; for (const c of C) { const q = new THREE.InstancedMesh(o.geometry, o.material, c.length); c.forEach((i, j) => { o.getMatrixAt(i, M); q.setMatrixAt(j, M); }); if (o.instanceColor) q.instanceColor = new THREE.InstancedBufferAttribute(Float32Array.from({ length: c.length * 3 }, (_, k) => o.instanceColor.array[c[k / 3 | 0] * 3 + k % 3]), 3); Object.assign(q, { name: o.name, castShadow: o.castShadow, receiveShadow: o.receiveShadow, renderOrder: o.renderOrder, frustumCulled: true, userData: o.userData, customDepthMaterial: o.customDepthMaterial }); q.position.copy(o.position); q.quaternion.copy(o.quaternion); q.scale.copy(o.scale); q.computeBoundingSphere(); q.boundingSphere.radius += .6; o.parent.add(q); } o.removeFromParent(); o.dispose(); }
}
