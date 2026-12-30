import * as THREE from 'three';
import { height, MAP, NAME } from './layout.js';
import { NX, NZ, STEP, FAR, FLOW, farAxis, unpack } from './terrain-data.js';
import { terrainMat } from './materials.js'; import { tiles, plain } from './lod.js';
let D;
export async function loadTerrain() { const r = await fetch(import.meta.env.BASE_URL + `terrain-${NAME}.bin`); if (!r.ok) throw new Error('terrain'); D = unpack(await r.arrayBuffer()); }
export async function buildTerrain() {
  const g = new THREE.Group(); g.name = 'Terrain'; const xs = i => MAP.x0 + i * STEP, zs = j => MAP.z0 + j * STEP;
  g.add(...await tiles(mesh(NX, NZ, xs, zs, D.H, D.W, D.A), NX, NZ)); const far = mesh(FAR, FAR, farAxis, farAxis, D.FH, D.FW, null); far.castShadow = false; await plain(far, (x, z) => x > MAP.x0 + 6 && x < MAP.x1 - 6 && z > MAP.z0 + 6 && z < MAP.z1 - 6); g.add(far); return g;
}
function mesh(nx, nz, fx, fz, H, W, A) {
  const n = nx * nz, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Uint8Array(n * 3).fill(255), idx = new Uint32Array((nx - 1) * (nz - 1) * 6), X = Float32Array.from({ length: nx }, (_, i) => fx(i)), Z = Float32Array.from({ length: nz }, (_, i) => fz(i));
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { const a = i ? i - 1 : 0, b = i < nx - 1 ? i + 1 : i, c = j ? j - 1 : 0, d = j < nz - 1 ? j + 1 : j, x = -(H[j * nx + b] - H[j * nx + a]) / (X[b] - X[a]), z = -(H[d * nx + i] - H[c * nx + i]) / (Z[d] - Z[c]), l = 1 / Math.hypot(x, 1, z), q = k * 3; pos[q] = X[i]; pos[q + 1] = H[k]; pos[q + 2] = Z[j]; nor[q] = x * l; nor[q + 1] = l; nor[q + 2] = z * l; if (A) col[q] = col[q + 1] = col[q + 2] = A[k]; }
  for (let j = 0, k = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; if (Math.abs(H[a] - H[d]) < Math.abs(H[b] - H[c])) { idx[k++] = a; idx[k++] = c; idx[k++] = d; idx[k++] = a; idx[k++] = d; idx[k++] = b; } else { idx[k++] = a; idx[k++] = c; idx[k++] = b; idx[k++] = b; idx[k++] = c; idx[k++] = d; } }
  const g = new THREE.BufferGeometry(), at = (k, a, s, nrm) => g.setAttribute(k, new THREE.BufferAttribute(a, s, nrm)); at('position', pos, 3); at('normal', nor, 3); at('color', col, 3, true); at('aW', W, 4, true); g.setIndex(new THREE.BufferAttribute(idx, 1));
  const m = new THREE.Mesh(g, terrainMat); m.receiveShadow = m.castShadow = true; m.renderOrder = .5; return m;
}
/** ground height on the rendered mesh */
export function ground(x, z) { const u = (x - MAP.x0) / STEP, v = (z - MAP.z0) / STEP, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= NX - 1 || j >= NZ - 1) return height(x, z); const a = u - i, b = v - j, H = D.H, k = j * NX + i; return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + NX] * (1 - a) + H[k + NX + 1] * a) * b; }
export const slope = (x, z) => Math.hypot(ground(x + 1, z) - ground(x - 1, z), ground(x, z + 1) - ground(x, z - 1)) / 2;
export function hydroTexture() { // rg = flow, b = depth
  const n = 512, d = new Float32Array(n * n * 4); for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k += 4) { const f = ((j >> 1) * FLOW + (i >> 1)) * 2; d[k] = D.FL[f] / 127 - 1; d[k + 1] = D.FL[f + 1] / 127 - 1; d[k + 2] = -ground(MAP.x0 + (i + .5) / n * (MAP.x1 - MAP.x0), MAP.z0 + (j + .5) / n * (MAP.z1 - MAP.z0)); }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
