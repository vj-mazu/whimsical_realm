// Single source of truth for the Hampi map (Vijayanagara, Karnataka). Units = metres. +x east, +z south, river surface y = 0.
// Laid out like the real place, drawn closer together. North: the Tungabhadra. West: Virupaksha temple and its great gopuram, then the bazaar street running east to the Nandi.
// North-east by the river: the Vittala temple with the stone chariot. South: Hemakuta hill, the stepped tank, Lotus Mahal, elephant stables, the royal platform. East: Matanga hill.
import { rng, noise3, noise, fbm, ridged, clamp, smooth, mix, segDist, polyD, box } from './noise.js';
export { rng, noise3, noise, fbm, clamp, smooth, mix };
export const NAME = 'hampi', WATER = 0, SUN = [112, 98, -64], MAP = { x0: -150, x1: 160, z0: -125, z1: 125 }, Y = 3;
export const START = [-30, -34, Y + .1, 0], POINTS = { team1Spawn: [-59, Y, -34], team2Spawn: [73, Y, -34], objective: [4, Y, -8], bazaar: [-14, Y, -34], royal: [10, Y, 40] };
export const SOUND = { falls: [], wheel: [999, 0, 999], high: [9, 60], birds: [40, 30] }, FLOW = .4;
export const BANKS = 'rc=mix(vec3(.34,.27,.20),vec3(.15,.18,.06),step(.58,k)*step(p.y,8.));', LAKE_COL = ['.022,.066,.046', '.15,.19,.10'];
/** where the monuments stand (middle x, z) */
export const AT = { gopuram: [-48, -34], shrine: [-77, -34], nandi: [13, -34], sanctum: [31, -34], hall: [44, -34], chariot: [61, -34], tank: [-30, 24], lotus: [10, 22], dibba: [54, 24], stables: [12, 59], hill: [-73, 15], ganesha: [-51, 6], narasimha: [-60, 52], ferry: [30, -62], bridge: [-4, -78] };
export const TANK = { r: 12, n: 6, run: 1.3, rise: .6 }; // half size at the top, tiers, depth and height of one tier
export const FLOORS = [box(-14, -34, 60, 24), box(-69, -34, 42, 42), box(50, -34, 62, 46), box(4, 26, 116, 50), box(12, 56, 60, 18)];
export const PLAY = [[-92, -57], [84, -57], [84, 8], [76, 46], [46, 70], [-22, 70], [-72, 64], [-94, 30]];
export const riverC = x => -78 + Math.sin(x * .021 + .6) * 3.2;
export const riverD = (x, z) => { const c = riverC(x), dz = Math.cos(x * .021 + .6) * .067, l = Math.hypot(1, dz); return [Math.abs(z - c) - 12.5 + noise(x * .07, z * .05) * 1.4, 1 / l, dz / l]; };
export const playD = (x, z) => polyD(PLAY, x, z);
export const tankQ = (x, z) => Math.max(Math.abs(x - AT.tank[0]), Math.abs(z - AT.tank[1]));
/** bare granite back of Hemakuta: 0 outside, 1 on the top */
export const hillK = (x, z) => smooth(1.25, .5, Math.hypot((x - AT.hill[0]) / 19, (z - AT.hill[1]) / 16) + fbm(x * .09, z * .09, 2) * .1);
/** the two big hills, also seen from far away: Matanga in the east, Anjanadri across the river */
const peak = (x, z, cx, cz, r, h) => { const d = Math.hypot(x - cx, z - cz) / r + fbm(x * .05, z * .05, 3) * .5; if (d > 1.3) return 0; const q = h * smooth(1.2, .08, d) / 5, f = Math.floor(q); return mix(q, f + smooth(.4, 1, q - f), .6) * 5; };
const peaks = (x, z) => Math.max(peak(x, z, 122, 22, 34, 40), peak(x, z, 46, -128, 34, 34));
function rawHeight(x, z) {
  const n = fbm(x * .035 + 7, z * .035), nf = fbm(x * .16 + 40, z * .16, 3), p = playD(x, z), [rd] = riverD(x, z), out = smooth(-3, 20, p) * smooth(1, 16, rd);
  let h = Y - .12 + (n * 2.6 + nf * .7 + .9) * out + (1 - out) * nf * .1;
  { const e = smooth(9, 44, p + n * 14) * smooth(5, 30, rd), r = ridged(x * .034 + 2, z * .034 + 8, 4), q = (r * r * 30 + 4) / 5, f = Math.floor(q); h += e * mix(q, f + smooth(.45, 1, q - f), .7) * 5; }
  h = Math.max(h, peaks(x, z) + 1); const k = hillK(x, z); h = mix(h, Y + 6 + nf * .25, k);
  if (rd < 7.5) h = Math.min(h, mix(-3.4 + nf * .5, Y - .12, smooth(-6, 7.5, rd)));
  const q = tankQ(x, z); if (q < TANK.r + .3) h = Math.min(h, Math.max(-1.3, Y - 1 - (TANK.r - q) * TANK.rise / TANK.run)); else if (k < .01) for (const f of FLOORS) { const d = polyD(f, x, z); if (d < 1.6) h = mix(Y - .16, h, smooth(.2, 1.6, d)); }
  return h;
}
function farHeight(x, z) { // plain of the Tungabhadra: paddy fields, and everywhere low hills of piled granite
  const r = Math.hypot(x, z), up = smooth(150, 330, r), m = fbm(x * .007 + 4, z * .007 + 2, 4), hill = smooth(.02, .3, m), c = ridged(x * .03, z * .03, 3), rd = riverD(clamp(x, -400, 400), z)[0];
  return Math.max(mix(-3, 3.4 + fbm(x * .02, z * .02) * 3 + up * hill * (26 + 34 * c * c) + smooth(90, 170, r) * smooth(420, 200, r) * smooth(-.1, .25, m) * 12, smooth(-6, 9, rd)), peaks(x, z) + 1);
}
export function height(x, z) {
  const m = Math.max(MAP.x0 + 28 - x, x - MAP.x1 + 26, MAP.z0 + 26 - z, z - MAP.z1 + 24);
  if (m > 28) return farHeight(x, z); if (m < 0) return rawHeight(x, z); return mix(rawHeight(x, z), farHeight(x, z), smooth(0, 28, m));
}
/** ground cover: snow, red soil, green, path */
export function weights(x, y, z) {
  const nn = fbm(x * .05, z * .05), nf = fbm(x * .3, z * .3, 2), inF = FLOORS.some(f => polyD(f, x, z) < .6), p = playD(x, z), [rd] = riverD(x, z);
  let red = smooth(-.1, .18, nn + nf * .35 + (inF ? .08 : 0) - smooth(4, 40, p) * .1); if (rd < 5) red *= .4; if (hillK(x, z) > .1) red = 0;
  return [0, red, 1 - red, (inF ? .35 : .5 * smooth(6, -4, p)) * (rd > 6 ? 1 : 0)];
}
