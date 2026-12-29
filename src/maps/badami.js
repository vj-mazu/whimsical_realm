// Single source of truth for the Badami & Pattadakal map (Karnataka). Units = metres. +x east, +z south, lake surface y = 0.
// North: the red sandstone cliff with the cave temples. Middle: Agastya lake with its ghats and the Bhutanatha temple. South: the temple court of Pattadakal.
import { rng, noise3, noise, fbm, ridged, clamp, smooth, mix, segDist, polyD, box } from './noise.js';
export { rng, noise3, noise, fbm, clamp, smooth, mix };
export const NAME = 'badami', WATER = 0, SUN = [-118, 100, 92], MAP = { x0: -150, x1: 160, z0: -125, z1: 125 };
export const Y = 2.4, COURT = 3, T1 = 7.5, T3 = 10.5, FACE = -58; // promenade, temple court, terraces of the lower caves and of cave 3, front of the cliff
export const LAKE = { x0: -36, x1: 36, z0: -30, z1: 0, w: 6 }; // water's edge of the deep part; w = width of the steps around it
export const START = [0, 13, Y + .1, 0], POINTS = { team1Spawn: [-64, Y, 11], team2Spawn: [64, Y, 11], objective: [0, Y, 11], caves: [0, T3, -52], court: [0, COURT, 24] };
export const SOUND = { falls: [], wheel: [999, 0, 999], high: [9, 60], birds: [60, 20] }, FLOW = .07;
export const BANKS = 'rc=mix(vec3(.40,.17,.09),vec3(.16,.17,.06),step(.62,k)*step(p.y,7.));', LAKE_COL = ['.020,.070,.030', '.13,.19,.075'];
/** the caves: middle x, floor height, bays, bay width, height, depth of the hall */
export const CAVES = [{ x: -32, y: T1, n: 5, w: 3.3, h: 3.7, d: 11, id: 1 }, { x: 0, y: T3, n: 7, w: 3.4, h: 4.6, d: 14, id: 3 }, { x: 32, y: T1, n: 5, w: 3.1, h: 3.6, d: 10, id: 2 }];
/** foot of the cliff, west to east */
export const CLIFF = [[-113, 6], [-99, -28], [-80, -54], [-62, FACE - 1], [62, FACE - 1], [80, -54], [99, -28], [113, 6]];
export const FLOORS = [[box(0, -52, 100, 12.6), T1], [box(0, -52, 34, 12.6), T3], [box(0, 48, 122, 62), COURT]];
const LEN = CLIFF.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - CLIFF[i - 1][0], p[1] - CLIFF[i - 1][1]) : 0), 0);
const PLAY = [[-74, -40], [-58, -50], [58, -50], [74, -40], [78, 20], [72, 84], [-72, 84], [-78, 20]];
const cliffD = (x, z) => { let d = 1e9, t = 0, s = 0, L = 0; for (let i = 1; i < CLIFF.length; i++) { const a = CLIFF[i - 1], b = CLIFF[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), [q, u] = segDist(x, z, a, b); if (q < d) { d = q; t = L + u * l; s = (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]); } L += l; } return [s < 0 ? d : -d, t]; }; // > 0 behind the face
export { cliffD };
/** skyline of the cliff, by x */
export const cliffTop = (x, z = FACE) => 36 + noise(x * .05 + 3, 7 + z * .03) * 9 + Math.floor(noise(x * .13, 2 + z * .06) * 3) * 2.2 - 8 * smooth(66, 104, Math.abs(x));
/** how far behind the face the ground stays low (room for the caves) */
export const hollow = x => 5 + 17 * smooth(60, 52, Math.abs(x));
export const lakeD = (x, z) => { const c = 5, qx = Math.max(LAKE.x0 + c - x, x - LAKE.x1 + c), qz = Math.max(LAKE.z0 + c - z, z - LAKE.z1 + c); return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(0, Math.max(qx, qz)) - c; };
export const riverD = (x, z) => [lakeD(x, z) - 3.4, 0, 0];
export const playD = (x, z) => polyD(PLAY, x, z);
function rawHeight(x, z) {
  const n = fbm(x * .035, z * .035), nf = fbm(x * .16 + 40, z * .16, 3), p = playD(x, z);
  let h = Y - .12 + (n * 3.2 + nf * .8 + 1.2) * smooth(-2, 24, p) + Math.max(0, z - 84) * .02;
  // hills of piled boulders east and west
  { const e = smooth(84, 122, Math.abs(x) + n * 9), r = ridged(x * .035 + 5, z * .035, 4), q = r * r * 34 + 5, t = q / 6, f = Math.floor(t); h += e * mix(q, (f + smooth(.45, 1, t - f)) * 6, .8); }
  { const d = Math.hypot((x - 92) / 13, (z - 44) / 11); h = Math.max(h, 13.5 * smooth(1.25, .72, d + nf * .12) + 1); } // the rock of Malegitti Shivalaya
  const [cd, ct] = cliffD(x, z), hw = hollow(x), end = smooth(4, 40, Math.min(ct, LEN - ct)), top = mix(h, cliffTop(x, z) + n * 3, end);
  if (cd > -1) { const low = Math.abs(x) < 18 ? T3 - .3 : T1 - .3; h = cd < hw ? (Math.abs(x) < 56 ? low : mix(h, 9, smooth(0, hw, cd) * end)) : mix(Math.abs(x) < 56 ? low : mix(h, 9, end), top + end * smooth(20, 70, cd) * (ridged(x * .02, z * .02, 4) * 16 - 4), smooth(hw, hw + 3.5, cd)); }
  const ld = lakeD(x, z) + nf * .25; if (ld < LAKE.w + .4) h = Math.min(h, mix(-3.3 + nf * .4, Y - 1.1, smooth(-4, LAKE.w, ld)));
  for (const [q, H] of FLOORS) { const d = polyD(q, x, z); if (d < 1.4 && z > FACE - .5) h = d < .35 ? H - .16 : H > 5 && z > -47 ? h : mix(H - .16, h, smooth(.35, 1.4, d)); }
  return h;
}
function farHeight(x, z) { // the Deccan: a wide dry plain with flat-topped red hills
  const r = Math.hypot(x, z), up = smooth(170, 420, r), m = fbm(x * .0045 + 4, z * .0045 + 9, 4) + .18 * smooth(80, -300, z), mesa = smooth(.06, .15, m) * 34 + smooth(.24, .31, m) * 26;
  return 5 + fbm(x * .02, z * .02) * 5 + up * mesa * (.9 + .2 * noise(x * .03, z * .03)) + smooth(20, -120, z) * smooth(330, 150, r) * 30 + smooth(100, 170, Math.abs(x)) * smooth(380, 190, r) * smooth(130, 40, z) * 10;
}
export function height(x, z) {
  const m = Math.max(MAP.x0 + 28 - x, x - MAP.x1 + 26, MAP.z0 + 26 - z, z - MAP.z1 + 24);
  if (m > 28) return farHeight(x, z); if (m < 0) return rawHeight(x, z); return mix(rawHeight(x, z), farHeight(x, z), smooth(0, 28, m));
}
/** lawns of the temple court */
export const lawnD = (x, z) => Math.max(polyD(FLOORS[2][0], x, z) + 2.4, 2.6 - Math.max(Math.abs(x) - 24.5, 2 - (z - 34.5), z - 61.5 + 0) , 0) > 0 && polyD(FLOORS[2][0], x, z) + 2.4 > 0 ? 1 : -1;
/** ground cover: snow, red soil, green, path */
export function weights(x, y, z) {
  const nn = fbm(x * .05, z * .05), nf = fbm(x * .3, z * .3, 2), inC = polyD(FLOORS[2][0], x, z) < 0, p = playD(x, z);
  let red = inC ? 0 : smooth(-.12, .16, nn + nf * .3 + .1 - smooth(4, 40, p) * .12 + smooth(150, 260, Math.hypot(x, z)) * .1); if (lakeD(x, z) < 9) red = 1; if (cliffD(x, z)[0] > -4 && Math.abs(x) < 110) red = Math.max(red, .9);
  return [0, red, 1 - red, inC ? 0 : smooth(6, -4, p) * .5];
}
