// Broken, angular rock that dresses every river bank, cliff face and crag. Convex plane-cut boulders share the terrain textures.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { MAP, BRIDGES, H_LOW, rng, noise, noise3, mix, smooth, clamp, pathD, floorD, isleD, redD, riverD } from './core/maps/himalaya.js';
import { ground, slope } from './terrain.js';
import { rockMat, tiny } from './materials.js'; import { lighter, lightest, farther, cells } from './lod.js';
const V = THREE.Vector3;
/** boulder cut out of a sphere by random planes; k blends the cuts a little so edges look worn */
function cutRock(seed, detail, tall) {
  const R = rng(seed), pl = []; for (let i = 0; i < 11; i++) { const a = i * 2.39996 + R() * 1.1, y = clamp(1 - 2 * (i + .5) / 11 + (R() - .5) * .4, -1, 1), r = Math.sqrt(1 - y * y); pl.push([new V(Math.cos(a) * r, y * (tall ? .5 : 1), Math.sin(a) * r).normalize(), .5 + R() * .36]); }
  const g = mergeVertices(new THREE.IcosahedronGeometry(1, detail).deleteAttribute('uv').deleteAttribute('normal'), 1e-4), P = g.attributes.position, v = new V();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).normalize(); let s = 0; for (const [n, d] of pl) { const c = v.dot(n); if (c > .05) s += Math.exp(-75 * d / c); } let r = Math.min(1.1, -Math.log(s + 1e-30) / 75); r *= 1 + noise3(v.x * 2.3 + seed, v.y * 5, v.z * 2.3) * .05 + noise3(v.x * 6, v.y * 9 + seed, v.z * 6) * .03; P.setXYZ(i, v.x * r, v.y * r, v.z * r); }
  g.computeVertexNormals(); return g;
}
export async function buildRocks(st) {
  const group = new THREE.Group(); group.name = 'Rock_Dressing'; const R = rng(404), G = [0, 1, 2, 3, 4, 5].map(i => cutRock(31 + i * 17, i < 3 ? 5 : 3, i < 3)), L = G.map(() => []);
  const near = (x, z, r) => st.blocks.some(b => Math.hypot(x - b[0], z - b[1]) < b[2] * .8 + r) || BRIDGES.some(q => [q.a, q.b].some(e => Math.hypot(e[0] - x, e[2] - z) < 3.2 + r)) || Math.max(Math.abs(x + 3) - 9.6, 44 - z, z - 58) < r || Math.hypot(x - 25.7, z - 51.2) < 4.4 + r || Math.hypot(x + 37, z + 39) < 2 + r * .5 || (Math.abs(z - 68) < 2.4 + r && x > 14 && x < 38);
  const put = (x, y, z, w, h, big) => { const r = Math.max(w, 0); if (pathD(x, z) < .5 + r || floorD(x, z) < .5 + r || near(x, z, r)) return; const snow = x < -40 + noise(x * .05, z * .05) * 8 || (z < -64 && x < 40) ? 1 : 0, red = redD(x, z) < 7 && !snow ? 1 : 0; L[(big ? 0 : 3) + (R() * 3 | 0)].push({ x, y, z, w, h, d: w * (.75 + R() * .5), ry: R() * 6.283, rx: (R() - .5) * (big ? .22 : .7), rz: (R() - .5) * (big ? .22 : .7), a: [red, snow, .78 + R() * .42] }); };
  const st0 = 2.05; for (let gx = MAP.x0 + 8; gx < MAP.x1 - 8; gx += st0) for (let gz = MAP.z0 + 8; gz < MAP.z1 - 8; gz += st0) {
    const x = gx + (R() - .5) * 1.9, z = gz + (R() - .5) * 1.9, y = ground(x, z), sl = slope(x, z), rd = riverD(x, z)[0], isl = isleD(x, z), k = R();
    if (y < -1.7 || isl < -1) continue;
    if (sl > .85) { // cliff face: upright blocks standing out of the slope
      const red = redD(x, z) < 7; if (red && (y > 21 || k > .5)) continue; const bank = rd < 9, crag = !bank && y > 12; if (k > (bank ? .8 : red ? .5 : .2)) continue; const w = bank || red ? 1.3 + R() * 1.7 : 2.2 + R() * R() * 4.4, h = w * (1.05 + R() * .9); put(x, y - w * (crag ? .35 : .12) + (R() - .5) * w * .3, z, w, h, true);
    } else if (rd > -2.2 && rd < 2.6 && y < 2) { if (k < .42) { const w = .45 + R() * R() * 1.7; put(x, y + w * .1, z, w, w * (.6 + R() * .4)); } }
    else if (sl > .42) { if (k < .1) { const w = .5 + R() * R() * 2.4; put(x, y + w * .1, z, w, w * (.6 + R() * .5)); } }
    else if (k < .012) { const w = .4 + R() * 1.1; put(x, y, z, w, w * .7); }
  }
  // clusters of midstream boulders that break the current
  for (let i = 0; i < 150; i++) { const x = mix(-55, 80, R()), z = mix(-90, 118, R()), rd = riverD(x, z)[0]; if (rd > -1.2 || rd < -4.6 || noise(x * .11, z * .11) < .12) continue; const w = .5 + R() * 1.1; put(x, -.25, z, w, w * .75); }
  const D = new THREE.Object3D(); let n = 0; for (const [i, G0] of G.entries()) { if (!L[i].length) continue; const l0 = await lighter(G0, .2, .05); if (tiny) await lightest(l0); for (const C of cells(L[i], q => [q.x, q.z])) { const share = o => { const g = new THREE.BufferGeometry(); for (const k in o.attributes) g.setAttribute(k, o.attributes[k]); g.setIndex(o.index); return g; }, g = share(G0), lo = share(l0), l2 = l0.userData.far && share(l0.userData.far), m = new THREE.InstancedMesh(g, rockMat, C.length), a = new Float32Array(C.length * 3); C.forEach((q, j) => { D.position.set(q.x, q.y, q.z); D.rotation.set(q.rx, q.ry, q.rz); D.scale.set(q.w, q.h, q.d); D.updateMatrix(); m.setMatrixAt(j, D.matrix); a.set(q.a, j * 3); }); const ar = new THREE.InstancedBufferAttribute(a, 3); g.setAttribute('aR', ar); lo.setAttribute('aR', ar); if (l2) { l2.setAttribute('aR', ar); lo.userData.far = l2; } m.name = 'Rocks_Cut'; m.castShadow = m.receiveShadow = true; group.add(farther(m, lo)); } n += L[i].length; }
  console.info('cut rocks', n); return group;
}
