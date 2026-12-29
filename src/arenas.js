// The battle grounds as plain data (also read by the server): where each team starts [x, y, z] and the paths the computer fighters know (n: places, e: pairs that are connected).
const C = Math.cos(33 * Math.PI / 180), S = Math.sin(33 * Math.PI / 180), c = (u, v, y = 8.2) => [-6 + u * C - v * S, y, 6 + u * S + v * C];
export const ARENAS = {
  himalaya: {
    name: 'Himalaya', line: 'Snow, temples and rivers', heart: [-6, 6],
    a: [[-51, 7.4, 18], [-54, 7.4, 21], [-56, 7.4, 24], [-57, 7.2, 20], [-58, 7, 25], [-60, 7, 28]], b: [[50.5, 6.6, 17], [53, 6.4, 20.5], [54, 6.2, 23], [51.5, 6.5, 19], [56, 6, 26], [57, 6, 30]],
    n: { a0: [-52, 7.4, 18.6], a1: c(-20, 14), sw: c(-14, 14), s: c(-2.2, 13.4), se: c(15, 9), w: c(-16.8, 3.9), nw: c(-4.6, 3.6), q: c(-4, -4), n: c(4.4, -10.9), ne: c(16, -18), e: c(12.5, -.4), b1: c(26, -20), b0: [50.5, 6.6, 17], up: c(3, -27, 16.3), up2: c(9, -33, 16), up3: c(23, -50, 16), f0: c(20, 9), f1: [30, 7.2, 38], f2: [44, 6, 41], f3: [52, 6, 50], f4: [58, 6, 38], f5: [56, 6, 26], v1: [-56, 7, 24], v2: [-62, 7, 28] },
    e: 'v2-v1 v1-a0 a0-a1 a1-sw sw-s s-se se-f0 sw-w w-nw nw-q q-n n-ne ne-e e-se ne-b1 b1-b0 b0-f5 f5-f4 f4-f3 f3-f2 f2-f1 f1-f0 n-up up-up2 up2-up3',
  },
  badami: {
    name: 'Badami & Pattadakal', line: 'Red cliffs, cave temples, lake', heart: [0, 11],
    a: [[-65, 2.6, 11], [-67, 2.6, 8], [-67, 2.6, 14], [-70, 2.6, 11], [-65, 2.6, 5.5], [-65, 2.6, 16.5]], b: [[65, 2.6, 11], [67, 2.6, 8], [67, 2.6, 14], [70, 2.6, 11], [65, 2.6, 5.5], [65, 2.6, 16.5]],
    n: (() => { const o = { mid: [0, 2.5, 15], n0: [0, 2.5, -38.8], d: [0, 10.6, -43.8], t3: [0, 10.6, -50.5], c3: [0, 11.4, -61], hn: [-1.2, 3.1, 31], h: [-1.2, 4.5, 48], hs: [-1.2, 3.1, 65.5], he: [16.3, 3.1, 48], cn: [0, 3.1, 21], s: [0, 3.1, 71], vn: [-24, 3.1, 35.5], vs: [-24, 3.1, 60.5], hne: [17.5, 3.1, 36], hse: [17.5, 3.1, 60], kn: [31.8, 3.1, 39.5], ks: [31.8, 3.1, 56.5], cen: [33.5, 3.1, 21.5], cwn: [-33.5, 3.1, 21.5], cw: [-33.5, 3.1, 48], e: [47, 2.5, 11], w: [-47, 2.5, 11] };
      for (const [k, s] of [['w', -1], ['e', 1]]) Object.assign(o, { [k + 0]: [s * 61, 2.6, 11], [k + 1]: [s * 14, 2.5, 9], [k + 2]: [s * 62.5, 2.5, -14], [k + 3]: [s * 63, 2.5, -45], [k + 4]: [s * 64, 2.5, -51.6], [k + 5]: [s * 47.5, 7.6, -51.6], [k + 6]: [s * 32, 7.6, -51.4], [k + 7]: [s * 24, 7.6, -50.6], [k + 8]: [s * 15.5, 10.6, -50.6], [k + 9]: [s * 32, 8.4, -61], [k + 'l']: [s * 30, 2.5, -38.8], [k + 'd']: [s * 19.4, 2.5, -43.2] }); return o; })(),
    e: 'w0-w w-w1 w1-mid mid-e1 e1-e e-e0 w0-w2 w2-w3 w3-w4 w4-w5 w5-w6 w6-w7 w7-w8 w8-t3 t3-e8 e8-e7 e7-e6 e6-e5 e5-e4 e4-e3 e3-e2 e2-e0 w6-w9 e6-e9 t3-c3 t3-d w3-wl wl-n0 n0-el el-e3 wl-wd wd-d d-ed ed-el mid-cn cn-hn hn-h h-he h-hs hs-s hn-vn vn-vs vs-hs hn-hne hne-he hne-kn he-hse hse-hs hse-ks w-cwn cwn-cw cw-vn cwn-cn cn-cen cen-e cen-kn',
  },
};
/** shortest way between two places */
export function route(ar, from, to) {
  ar.g ??= (() => { const g = {}; for (const k in ar.n) g[k] = []; for (const q of ar.e.split(' ')) { const [a, b] = q.split('-'), d = Math.hypot(...[0, 1, 2].map(i => ar.n[a][i] - ar.n[b][i])); g[a].push([b, d]); g[b].push([a, d]); } return g; })();
  const D = { [from]: 0 }, P = {}, open = new Set([from]); while (open.size) { let k = null; for (const q of open) if (k === null || D[q] < D[k]) k = q; open.delete(k); if (k === to) break; for (const [q, d] of ar.g[k]) if (D[k] + d < (D[q] ?? 1e9)) { D[q] = D[k] + d; P[q] = k; open.add(q); } }
  const out = [to]; while (out[0] !== from && P[out[0]]) out.unshift(P[out[0]]); return out;
}
export const nearest = (ar, x, y, z) => { let b = null, d = 1e9; for (const k in ar.n) { const [a, h, c] = ar.n[k], e = Math.hypot(a - x, c - z) + Math.abs(h - y) * 2.5; if (e < d) { d = e; b = k; } } return b; };
