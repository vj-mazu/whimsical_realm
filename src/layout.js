// Single source of truth for the map. Units = metres. +x east, +z south (towards default camera), river surface y = 0.
export const WATER = 0, SUN = [-118, 100, 92];
const A = 33 * Math.PI / 180, CA = Math.cos(A), SA = Math.sin(A);
export const CENTER = { x: -6, z: 6, rot: -A };
/** centre-complex local (u right, v down the stairs) -> world */
export const cl = (u, v) => [CENTER.x + u * CA - v * SA, CENTER.z + u * SA + v * CA];
export const toLocal = (x, z) => { x -= CENTER.x; z -= CENTER.z; return [x * CA + z * SA, -x * SA + z * CA]; };
export const H_LOW = 8, H_UP = 16;

// ---- deterministic noise
export function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export function noise3(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let a = x - i, b = y - j, c = z - k;
  a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c); const L = (p, q, t) => p + (q - p) * t;
  return L(L(L(h3(i, j, k), h3(i + 1, j, k), a), L(h3(i, j + 1, k), h3(i + 1, j + 1, k), a), b), L(L(h3(i, j, k + 1), h3(i + 1, j, k + 1), a), L(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), a), b), c) * 2 - 1;
}
export const noise = (x, z) => noise3(x, 0.5, z);
export const fbm = (x, z, o = 4) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise(x, z); x = x * 2.03 + 17; z = z * 2.03 - 9; a *= .5; } return s; };
const ridged = (x, z, o = 5) => { let s = 0, a = .55, w = 1; for (let i = 0; i < o; i++) { let n = 1 - Math.abs(noise(x, z)); n *= n * w; w = Math.min(1, n * 1.6); s += n * a; x = x * 2.07 + 31; z = z * 2.07 + 11; a *= .48; } return s; };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const mix = (a, b, t) => a + (b - a) * t;

// ---- shapes
const segDist = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); return [Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t), t]; };
/** signed distance to polygon, negative inside */
function polyD(p, x, z) { let d = 1e9, inside = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { d = Math.min(d, segDist(x, z, p[j], p[i])[0]); if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) inside = !inside; } return inside ? -d : d; }
const rect = (u0, v0, u1, v1) => [cl(u0, v0), cl(u1, v0), cl(u1, v1), cl(u0, v1)];
const box = (cx, cz, w, d) => [[cx - w / 2, cz - d / 2], [cx + w / 2, cz - d / 2], [cx + w / 2, cz + d / 2], [cx - w / 2, cz + d / 2]];

// ---- plateaus, applied in order. e = cliff run in metres, j = edge jitter
export const PLATEAUS = {
  snowVillage: { p: [[-92, 20], [-60, 10], [-46, 24], [-40, 44], [-46, 66], [-72, 80], [-104, 70], [-108, 36]], h: 7, e: 9, j: 4 },
  team1: { p: box(-92, -4, 38, 32), h: 13, e: 5, j: 2 },
  pass: { p: [[-84, -74], [-44, -68], [-38, -50], [-39, -28], [-50, -17], [-64, -22], [-80, -40]], h: 26, e: 6, j: 5 },
  passNorth: { p: [[-14, -92], [26, -98], [27, -76], [12, -67], [-8, -66]], h: 30, e: 6, j: 5 },
  grove: { p: [[34, 38], [46, 14], [62, 8], [76, 20], [92, 40], [94, 60], [74, 80], [42, 82], [35, 58]], h: 6, e: 8, j: 4 },
  red: { p: [[64, -66], [63, -8], [70, 0], [79, 8], [92, 17], [132, 22], [150, -90], [80, -96]], h: 18, e: 5, j: 4 },
  frontIsle: { p: [[-20, 56], [2, 52], [15, 62], [17, 78], [6, 96], [-22, 96], [-30, 78]], h: 2, e: 6, j: 3 },
};
const ISLE_LOW = rect(-23, -30, 26, 23), ISLE_UP = rect(-25.5, -63, 25.5, -31);
export const RIVERS = [
  { p: [[-16, -112], [-24, -80], [-27, -58], [-27, -42], [-35, -16], [-46, 8], [-42, 26], [-28, 40], [-20, 46], [-30, 60], [-40, 84], [-48, 130], [-52, 220]], w: 6.5 },
  { p: [[74, -112], [66, -64], [57, -36], [48, -12], [38, 8], [26, 26], [8, 42], [-8, 45], [-20, 46]], w: 6.5 },
  { p: [[6, 42], [20, 50], [26, 64], [25, 85], [30, 130], [26, 220]], w: 6 },
];
// ---- walkable routes: [x, y, z]; terrain is conformed to these. s:true => built stairs
const P = (u, v, y) => { const [x, z] = cl(u, v); return [x, y, z]; };
export const PATHS = [
  { w: 3, pts: [[-76, 13, 2], [-71, 13, 6], [-66, 7, 18], [-62, 7, 28], [-56, 7, 24], [-51, 7.4, 18]], stairs: [1] },            // T1 -> west bridge
  { w: 3, pts: [[-62, 7, 28], [-58, 7, 42], [-50, 6, 52], [-44, 5, 57]], stairs: [] },                                         // village -> front bridge
  { w: 2.6, pts: [[-76, 13, -8], [-68, 15, -9], [-58, 26, -22], [-52, 26, -34], [-48, 26, -50], [-42, 26.5, -55]], stairs: [1] }, // T1 -> pass
  { w: 2.6, pts: [[-13, 30.3, -77], [0, 30, -80], [12, 30, -74], P(-10, -62, 16)], stairs: [2] },                                 // pass north -> plaza
  { w: 2.6, pts: [[-14, 3.6, 62], [-4, 2.5, 60], [6, 2, 64], [16, 1, 68]], stairs: [] },                                        // front isle
  { w: 2.8, pts: [[36, 1.4, 68], [43, 6, 62], [52, 6, 50], [44, 6, 41], [31, 7.2, 38.6]], stairs: [0] },                          // ford -> grove -> SE bridge
  { w: 2.8, pts: [[50, 6.6, 16.5], [56, 6, 26], [58, 6, 38], [52, 6, 50]], stairs: [] },                                        // E bridge -> grove
  { w: 2.8, pts: [[58, 6, 38], [70, 6, 32], [73, 6, 26], [82, 18, 10], [81.5, 18, 6], [87, 18, 5]], stairs: [2] },                              // grove -> T2
  { w: 3.4, pts: [[87, 18, 5], [79, 18, 1], [73, 18, -5], [68, 18.2, -13]], stairs: [] },                                      // T2 -> upper bridge
  { w: 3.4, pts: [[73, 18, -5], [72.5, 18, -16], [84, 18, -30], [98, 18, -42]], stairs: [] },                                                   // -> Kailash
];
/** bridges: [from, to, arch rise, width, kind] */
export const BRIDGES = [
  { a: [...P(-20, 14, 8)], b: [-52, 7.4, 18.6], rise: 2.2, w: 4 },
  { a: P(20, 9, 8), b: [30, 7.2, 38], rise: 2.2, w: 4 },
  { a: P(26, -20, 8), b: [50.5, 6.6, 17], rise: 2.4, w: 4 },
  { a: P(24, -50, 16), b: [68.5, 18.2, -13], rise: 2, w: 4.4 },
  { a: [-45, 5, 56.6], b: [-13, 3.6, 62.2], rise: 2.4, w: 3.6 },
  { a: [-42.5, 26.5, -54.7], b: [-12.5, 30.3, -77], rise: -3, w: 2.4, rope: true },
];
export const STALLS = [[39, 35], [40.5, 57.5], [42, 45.5], [45, 51.5]], TENTS = [[-60, -44, .7], [-64, -40, .1], [-59, -38, 1.7]];
export const POINTS = { // exported for future gameplay
  team1Spawn: [-81, 13.2, 5.5], team2Spawn: [97, 18.4, 7], objective: [...P(0, -44, H_UP)], highGround: [-52, 26, -40], eastFlank: [98, 18, -42], grove: [58, 6, 38], ford: [26, .5, 68],
};
export const riverD = (x, z) => { let best = 1e9, fx = 0, fz = 1; for (const r of RIVERS) for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i], d = segDist(x, z, a, b)[0] - r.w; if (d < best) { best = d; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); fx = (b[0] - a[0]) / l; fz = (b[1] - a[1]) / l; } } return [best, fx, fz]; };
export const MAP = { x0: -150, x1: 160, z0: -125, z1: 125 };

/** skyline of the Kailash cliff */
export const cliffTop = x => 84 + noise(x * .045 + 9, 3) * 15 + (Math.floor(noise(x * .11, 8) * 4) / 4) * 9;
function rawHeight(x, z) {
  const n = fbm(x * .035, z * .035), nf = fbm(x * .16 + 40, z * .16, 3), jag = n * 1.6 + nf * .9;
  const west = smooth(-30, -70, x), east = smooth(50, 80, x);
  let h = 7 + n * 3 + west * 2;
  h += smooth(-104, -170, x) * 34 + smooth(-60, -130, x) * smooth(0, -70, z) * 30;     // west snow slopes
  h += smooth(-92, -135, z) * 16 * (1 - smooth(-10, 20, x) * .6);
  h = mix(h, 5 + n * 3 + smooth(95, 170, z) * 12, smooth(70, 110, z) * (1 - west * .4));
  { const m = Math.max(smooth(-108, -124, x), smooth(-84, -104, z) * smooth(60, 34, x)); if (m > .001) { const c = ridged(x * .031 + 2, z * .031 + 5, 4), q = c * c * 34, t = q / 7, f = Math.floor(t); h += m * mix(q, (f + smooth(.35, 1, t - f)) * 7, .7); } }  // rugged snow crags
  for (const k in PLATEAUS) { const q = PLATEAUS[k], d = polyD(q.p, x, z) + jag * q.j * .55; if (d < q.e) h = mix(q.h + n * .5, h, smooth(-q.e * .25, q.e, d)); }
  // Kailash cliff: horseshoe of red rock
  if (x > 40 && z < 40) {
    const cave = 24 * smooth(36, 27, Math.abs(x - 100)), back = smooth(-78 - cave, -88 - cave, z + jag * 4) * smooth(60, 74, x + jag * 5), sideE = smooth(127, 140, x + jag * 6) * smooth(32, 8, z), sideW = smooth(-64, -76, z + jag * 3) * smooth(64, 70, x + jag * 3) * smooth(80, 74, x + jag * 3);
    const terr = q => { const t = q / 11, f = Math.floor(t); return (f + smooth(.55, 1, t - f)) * 11; };
    const up = (m, H) => m > .001 ? Math.min(1, m * 6) * 18 + terr(m * H) : 0; h = Math.max(h, up(back, cliffTop(x)), up(sideW, 58 + n * 22), up(sideE, 26 + n * 26 + smooth(0, -80, z) * 40));
  }
  const [rd] = riverD(x, z), rr = rd + nf * 2.2;
  if (rr < 7) h = mix(-3.2 + nf * .6, h, smooth(-3.2, 4.2, rr));
  for (const [p, H] of [[ISLE_LOW, H_LOW], [ISLE_UP, H_UP]]) { const d = polyD(p, x, z) + nf * 2.4; if (d < 4) { const v = mix(H - .12, h, smooth(-.6, 4, d)); h = d < 0 ? Math.max(h * 0 + v, h > H + 6 ? H : -9) : Math.max(h, v); } }
  // routes
  for (const q of PATHS) for (let i = 1; i < q.pts.length; i++) { const a = q.pts[i - 1], b = q.pts[i], [d, t] = segDist(x, z, [a[0], a[2]], [b[0], b[2]]); if (d < q.w + 4) { const st = q.stairs.includes(i - 1); h = mix(mix(a[1], b[1], t) - (st ? .5 : 0) , h, smooth(q.w * .62, q.w + (st ? 1.6 : 3.4), d + nf * .5)); } }
  { const q = Math.max(Math.abs(x + 3) - 7.4, 47 - z, z - 57.5), line = 2.1 - Math.max(0, 54.8 - z) * .5; if (q < 1) h = mix(Math.min(h, line), h, smooth(0, 1, q)); } // ghat steps
  // built floors stay dead flat
  for (const [p, H] of FLOORS) { const d = polyD(p, x, z); if (d < 1.6) h = mix(H - .15, h, smooth(.2, 1.6, d)); }
  return h;
}
const FLOORS = [[box(-92, -4, 30, 25), 13], [box(105, -3, 40, 30), 18], [box(100, -60, 40, 30), 18], [rect(-20, -20, 20, 20), H_LOW], [rect(-23, -60, 23, -28.5), H_UP]];
function farHeight(x, z) {
  const r = Math.hypot(x, z * 1.1), up = smooth(280, 640, r), n = ridged(x * .0042 + 3 + fbm(x * .006, z * .006, 3) * .5, z * .0042 + 8, 7), north = smooth(60, -260, z), west = smooth(0, -260, x) * .55, k = Math.max(north, west);
  let h = 10 - 16 * smooth(130, 230, r) * north + up * k * (n * n * 120 + n * 20) + n * 20 * smooth(130, 260, r) + fbm(x * .02, z * .02) * 10 * smooth(130, 200, r);
  { const px = x + 150, pz = z + 560, a = Math.hypot(px, pz * 1.15), w = Math.max(0, 1 - a / 215 + (n - .55) * .22 * smooth(0, 90, a)); h += 225 * Math.pow(w, 1.3) * (.82 + n * .3); }  // signature peak
  { const m = smooth(56, 70, x + fbm(x * .03, z * .03) * 14) * smooth(215, 160, x) * smooth(-84, -100, z) * smooth(-250, -190, z); if (m > .001) h = Math.max(h, m * (cliffTop(x) + n * 14)); }  // back of the Kailash cliff
  h += smooth(150, 230, x) * smooth(120, -40, z) * 34 * (1 - smooth(300, 460, x));
  return h;
}
export function height(x, z) {
  const m = Math.max(MAP.x0 + 28 - x, x - MAP.x1 + 22, MAP.z0 + 22 - z, z - MAP.z1 + 24);
  if (m > 28) return farHeight(x, z); if (m < 0) return rawHeight(x, z);
  return mix(rawHeight(x, z), farHeight(x, z), smooth(0, 28, m));
}
export const pathD = (x, z) => { let d = 1e9; for (const q of PATHS) for (let i = 1; i < q.pts.length; i++) d = Math.min(d, segDist(x, z, [q.pts[i - 1][0], q.pts[i - 1][2]], [q.pts[i][0], q.pts[i][2]])[0] - q.w / 2); return d; };
export const floorD = (x, z) => Math.min(...FLOORS.map(f => polyD(f[0], x, z)));
export const redD = (x, z) => polyD(PLATEAUS.red.p, x, z);
export const isleD = (x, z) => Math.min(polyD(ISLE_LOW, x, z), polyD(ISLE_UP, x, z));
