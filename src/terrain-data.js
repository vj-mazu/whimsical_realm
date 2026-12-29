// Pure terrain computation (no three.js). Runs at build time through tools/bake-terrain.mjs.
import { height, weights, MAP, clamp, riverD } from './layout.js';
export const STEP = .72, NX = Math.round((MAP.x1 - MAP.x0) / STEP) + 1, NZ = Math.round((MAP.z1 - MAP.z0) / STEP) + 1, FAR = 361, FLOW = 256;
export const farAxis = i => { const s = i / (FAR - 1) * 2 - 1; return Math.sign(s) * (Math.abs(s) * 330 + Math.abs(s) ** 3 * 720); };
export function compute() {
  const n = NX * NZ, H = new Float32Array(n), A = new Uint8Array(n), W = new Uint8Array(n * 4), m = FAR * FAR, FH = new Float32Array(m), FW = new Uint8Array(m * 4), FL = new Uint8Array(FLOW * FLOW * 2);
  for (let j = 0, k = 0; j < NZ; j++) for (let i = 0; i < NX; i++, k++) { const x = MAP.x0 + i * STEP, z = MAP.z0 + j * STEP; H[k] = height(x, z); W.set(weights(x, H[k], z).map(v => v * 255), k * 4); }
  const R = []; for (const r of [2, 5, 11, 20]) for (let a = 0; a < 8; a++) { const t = (a + r * .3) / 8 * 6.283; R.push([Math.round(Math.cos(t) * r), Math.round(Math.sin(t) * r)]); }
  for (let j = 0, k = 0; j < NZ; j++) for (let i = 0; i < NX; i++, k++) { let o = 0; for (let a = 0; a < 8; a++) { let s = 0; for (let r = 0; r < 4; r++) { const [p, q] = R[r * 8 + a], x = clamp(i + p, 0, NX - 1), y = clamp(j + q, 0, NZ - 1); s = Math.max(s, (H[y * NX + x] - H[k]) / (Math.hypot(p, q) * STEP)); } o += s / Math.hypot(1, s); } A[k] = 255 * Math.max(.22, 1 - o / 8 * 1.05); }
  for (let j = 0, k = 0; j < FAR; j++) for (let i = 0; i < FAR; i++, k++) { const x = farAxis(i), z = farAxis(j), inn = Math.min(x - MAP.x0, MAP.x1 - x, z - MAP.z0, MAP.z1 - z), y = height(x, z); FH[k] = inn > 0 ? y - Math.min(40, inn * 2.5) - .5 : y; FW.set(weights(x, y, z).map(v => v * 255), k * 4); }
  for (let j = 0, k = 0; j < FLOW; j++) for (let i = 0; i < FLOW; i++, k++) { const [, a, b] = riverD(MAP.x0 + (i + .5) / FLOW * (MAP.x1 - MAP.x0), MAP.z0 + (j + .5) / FLOW * (MAP.z1 - MAP.z0)); FL[k * 2] = a * 127 + 128; FL[k * 2 + 1] = b * 127 + 128; }
  return [H, FH, A, W, FW, FL];
}
export function unpack(buf) { let o = 0; const n = NX * NZ, m = FAR * FAR, f = (T, c) => { const a = new T(buf, o, c); o += a.byteLength; return a; }; return { H: f(Float32Array, n), FH: f(Float32Array, m), A: f(Uint8Array, n), W: f(Uint8Array, n * 4), FW: f(Uint8Array, m * 4), FL: f(Uint8Array, FLOW * FLOW * 2) }; }
