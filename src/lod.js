// Lighter triangle lists for things that are far away: same points, same pictures, fewer triangles. Made once while the map loads.
import * as THREE from 'three'; import { MeshoptSimplifier as S } from 'meshoptimizer'; import { lite, tiny } from './materials.js';
const D = lite ? 9 : 28, D2 = tiny ? 15 : lite ? 26 : 75, list = [], v = new THREE.Vector3();
/** a lighter copy of a geometry that shares its points (part: share of triangles to keep, err: largest change, as a part of its size) */
export async function lighter(g, part = .2, err = .03, flags = []) {
  await S.ready; const P = g.attributes.position, p = P.array instanceof Float32Array && !P.isInterleavedBufferAttribute ? P.array : Float32Array.from({ length: P.count * 3 }, (_, i) => P.getComponent(i / 3 | 0, i % 3)), ix = g.index ? new Uint32Array(g.index.array) : Uint32Array.from({ length: P.count }, (_, i) => i), U = g.attributes.uv;
  const n = Math.max(12, Math.round(ix.length * part / 3) * 3), [o] = U ? S.simplifyWithAttributes(ix, p, 3, Float32Array.from({ length: U.count * 2 }, (_, i) => U.getComponent(i >> 1, i & 1)), 2, [.3, .3], null, n, err, flags) : S.simplify(ix, p, 3, n, err, flags);
  const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(new THREE.BufferAttribute(P.count < 65536 ? new Uint16Array(o) : new Uint32Array(o), 1)); q.boundingSphere = g.boundingSphere; q.boundingBox = g.boundingBox; q.userData.far = g.userData.far; return q;
}
/** for shapes that are small on the screen: seams may open a little, so many more triangles can go. Kept with the light copy, farther() uses it by itself */
export async function lightest(lo, part = tiny ? .16 : .3, err = tiny ? .3 : .12) { const q = await lighter(lo, part, err, ['Permissive', 'Prune']); if (q.index.count < lo.index.count * .75) lo.userData.far = q; return lo; }
/** show the light version of an instanced mesh when all its copies are far from the camera */
export const farther = (o, lo) => { if (!o.boundingSphere) o.computeBoundingSphere(); if (tiny) o.geometry = lo; /* phones never load the full shape */ list.push({ o, hi: o.geometry, lo, lo2: lo.userData.far, far: 0 }); return o; };
let n = 0; export function lodUpdate(camera) { if (n++ % 8) return; if (n > 9) for (const q of gone) { const d = v.copy(q.c.center).distanceTo(camera.position) - q.c.radius; q.o.visible = d < q.far + (q.o.visible ? 1.5 : 0); } for (const q of list) { const d = v.copy(q.o.boundingSphere.center).distanceTo(camera.position) - q.o.boundingSphere.radius, f = q.lo2 && d > D2 + (q.far > 1 ? -2 : 2) ? 2 : d > D + (q.far ? -1.5 : 1.5) ? 1 : 0; if (f !== q.far) { q.far = f; q.o.geometry = f > 1 ? q.lo2 : f ? q.lo : q.hi; } } }
/** groups things by place, so that parts of the map behind you are not drawn and far ones can be light */
export const cells = (L, at, size = 48) => { if (tiny && size > 40) size *= 1.5; /* fewer, larger groups: less work for a phone's processor */ const c = {}; for (const q of L) { const [x, z] = at(q); (c[Math.floor(x / size) + ',' + Math.floor(z / size)] ??= []).push(q); } return Object.values(c); };
/** the ground in square tiles: tiles behind you are skipped, far ones use fewer triangles (their edges stay the same, so no gaps) */
export async function tiles(m, nx, nz, S1 = 60) {
  await S.ready; const g = m.geometry, I = g.index.array, P = g.attributes.position.array, T = {}, W = nx - 1; for (let k = 0; k < I.length; k += 6) { const c = k / 6; (T[(c % W / S1 | 0) + ',' + ((c / W | 0) / S1 | 0)] ??= []).push(k); }
  return Object.values(T).map(L => {
    const id = new Map(), at = [], ix = new Uint32Array(L.length * 6); let n = 0; for (const k of L) for (let j = 0; j < 6; j++) { const v = I[k + j]; let q = id.get(v); if (q === undefined) { id.set(v, q = at.length); at.push(v); } ix[n++] = q; }
    const hi = new THREE.BufferGeometry(); for (const k in g.attributes) { const a = g.attributes[k], s = a.itemSize, o = new a.array.constructor(at.length * s); at.forEach((v, i) => { for (let j = 0; j < s; j++) o[i * s + j] = a.array[v * s + j]; }); hi.setAttribute(k, new THREE.BufferAttribute(o, s, a.normalized)); }
    hi.setIndex(new THREE.BufferAttribute(at.length < 65536 ? new Uint16Array(ix) : ix, 1)); hi.computeBoundingSphere(); const w = hi.attributes.aW, wf = Float32Array.from(w.array, v => v / 255), [o] = S.simplifyWithAttributes(ix, hi.attributes.position.array, 3, wf, 4, [.5, .5, .5, .5], null, 0, tiny ? .3 : lite ? .08 : .05, ['LockBorder', 'ErrorAbsolute']); if (tiny) { const [n] = S.simplifyWithAttributes(ix, hi.attributes.position.array, 3, wf, 4, [.5, .5, .5, .5], null, 0, .035, ['LockBorder', 'ErrorAbsolute']); hi.setIndex(new THREE.BufferAttribute(at.length < 65536 ? new Uint16Array(n) : new Uint32Array(n), 1)); }
    const lo = new THREE.BufferGeometry(); for (const k in hi.attributes) lo.setAttribute(k, hi.attributes[k]); lo.setIndex(new THREE.BufferAttribute(at.length < 65536 ? new Uint16Array(o) : new Uint32Array(o), 1)); lo.boundingSphere = hi.boundingSphere;
    const q = new THREE.Mesh(hi, m.material); q.castShadow = m.castShadow; q.receiveShadow = true; q.renderOrder = m.renderOrder; q.boundingSphere = hi.boundingSphere; list.push({ o: q, hi, lo, far: 0 }); return q;
  });
}
/** phones: the land around the map, with triangles only where it is not flat */
export async function plain(m, hid) { if (!tiny) return; await S.ready; const g = m.geometry, w = g.attributes.aW, P = g.attributes.position.array, I = g.index.array, ix = new Uint32Array(I.length); let n = 0; for (let k = 0; k < I.length; k += 3) if (!(hid(P[I[k] * 3], P[I[k] * 3 + 2]) && hid(P[I[k + 1] * 3], P[I[k + 1] * 3 + 2]) && hid(P[I[k + 2] * 3], P[I[k + 2] * 3 + 2]))) { ix[n++] = I[k]; ix[n++] = I[k + 1]; ix[n++] = I[k + 2]; }
  const [o] = S.simplifyWithAttributes(ix.slice(0, n), P, 3, Float32Array.from(w.array, v => v / 255), 4, [.3, .3, .3, .3], null, 60000, 4, ['LockBorder', 'ErrorAbsolute']); g.setIndex(new THREE.BufferAttribute(new Uint32Array(o), 1)); }
/** foliage made of single cards: fewer, larger ones */
function thin(g, keep) {
  const P = g.attributes.position, I = g.index; if (!I || I.count !== P.count * 1.5) return g; const p = P.array.slice(), k = 1 / Math.sqrt(keep), ix = []; let acc = 0;
  for (let q = 0; q < P.count; q += 4) { acc += keep; if (acc < 1) continue; acc--; for (let a = 0; a < 3; a++) { const c = (p[q * 3 + a] + p[q * 3 + 3 + a] + p[q * 3 + 6 + a] + p[q * 3 + 9 + a]) / 4; for (let i = 0; i < 4; i++) p[(q + i) * 3 + a] = c + (p[(q + i) * 3 + a] - c) * k; } for (let i = 0; i < 6; i++) ix.push(I.getX(q * 1.5 + i)); }
  const o = new THREE.BufferGeometry(); for (const n in g.attributes) o.setAttribute(n, g.attributes[n]); o.setAttribute('position', new THREE.BufferAttribute(p, 3)); o.setIndex(ix); return o;
}
/** phones: small things are not drawn beyond so many metres */
const GONE = [[/Grass/, 24], [/Flowers|Ferns|Petal|Marigold/, 28], [/Shrubs/, 42], [/Carved_(ganas|beasts|kudu|lionseat|jali|couple|vishnu|linga|nataraja)/, 50], [/Prop_(window|chain|bell)|Temple_Bell|Coracle/, 55], [/Carved_(guardian|towergods)/, 75], [/^Rocks$|^Moss/, 60], [/Pit$|Pits$|Logs$|Lotus_Pads/, 60]], gone = [];
const BEAD = new THREE.IcosahedronGeometry(1, 0);
/** everything a phone can do without. Walls, ground and places stay, so that phone and PC players share a room */
export async function slim(root) {
  if (!tiny) return; const G = new Map(), L = []; root.traverse(o => { if (o.isMesh) L.push(o); }); const swap = async (o, f) => { if (!G.has(o.geometry)) G.set(o.geometry, await f(o.geometry)); o.geometry = G.get(o.geometry); };
  for (const o of L) if (o.name === 'Garlands' && o.isInstancedMesh) o.geometry = BEAD; else if (!Object.values(o.geometry.attributes).some(a => a.isInstancedBufferAttribute)) { if (/Trees|Shrubs|Banyan_Leaves/.test(o.name)) await swap(o, g => thin(g, .42)); else if (/Trunk|Ferns|Flowers|Fire_Pits|^Rocks$|Bell/.test(o.name) && !o.userData.solid && !list.some(q => q.o === o)) await swap(o, g => lighter(g, Math.min(.5, Math.max(.12, 300 / (g.index?.count / 3 || 1000))), .06, ['Permissive'])); else if (o.name === 'Kailash_Alcove') await swap(o, g => lighter(g, .25, .01)); }
}
/** things that never move: their places are not worked out again for every picture */
const still = o => { o.updateMatrix(); o.matrixAutoUpdate = false; };
export const rest = () => { for (const q of list) still(q.o); };
/** after split: which parts may disappear when far away */
export function fade(root) { if (tiny) root.traverse(o => { const g = o.isMesh && !o.userData.solid && GONE.find(q => q[0].test(o.name)); if (g) { if (!o.boundingSphere) o.isInstancedMesh ? o.computeBoundingSphere() : o.geometry.computeBoundingSphere(); gone.push({ o, far: g[1], c: o.isInstancedMesh ? o.boundingSphere : o.geometry.boundingSphere.clone().applyMatrix4((o.updateWorldMatrix(true, false), o.matrixWorld)) }); } }); }
/** trees and bushes, cut into areas after the map is built */
export function split(root) {
  const L = []; root.traverse(o => { if (o.isInstancedMesh && (tiny ? /Trees|Cedars|Shrubs|Ferns|Flowers|Palms|Trunk|Garlands/ : /Trees|Cedars|Shrubs|Ferns|Flowers|Palms|Trunk/).test(o.name) && o.count > 6 && !Object.values(o.geometry.attributes).some(a => a.isInstancedBufferAttribute)) L.push(o); }); const M = new THREE.Matrix4();
  for (const o of L) { const C = cells(Array.from({ length: o.count }, (_, i) => i), i => [o.instanceMatrix.array[i * 16 + 12], o.instanceMatrix.array[i * 16 + 14]], 44); if (C.length < 2) continue; for (const c of C) { const q = new THREE.InstancedMesh(o.geometry, o.material, c.length); c.forEach((i, j) => { o.getMatrixAt(i, M); q.setMatrixAt(j, M); }); if (o.instanceColor) q.instanceColor = new THREE.InstancedBufferAttribute(Float32Array.from({ length: c.length * 3 }, (_, k) => o.instanceColor.array[c[k / 3 | 0] * 3 + k % 3]), 3); Object.assign(q, { name: o.name, castShadow: o.castShadow, receiveShadow: o.receiveShadow, renderOrder: o.renderOrder, frustumCulled: true, userData: o.userData, customDepthMaterial: o.customDepthMaterial }); q.position.copy(o.position); q.quaternion.copy(o.quaternion); q.scale.copy(o.scale); q.computeBoundingSphere(); q.boundingSphere.radius += .6; o.parent.add(q); still(q); } o.removeFromParent(); o.dispose(); }
}
