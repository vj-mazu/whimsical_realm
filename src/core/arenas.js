// The battle grounds as plain data (also read by the server): where each team starts [x, y, z] and the paths the computer fighters know (n: places, e: pairs that are connected).
const C = Math.cos(33 * Math.PI / 180), S = Math.sin(33 * Math.PI / 180), c = (u, v, y = 8.2) => [-6 + u * C - v * S, y, 6 + u * S + v * C];
export const ARENAS = {
  himalaya: {
    name: 'Himalaya', kn: 'ಹಿಮಾಲಯ', line: 'Snow, temples and rivers', heart: [-6, 6],
    a: [[-51, 7.4, 18], [-54, 7.4, 21], [-56, 7.4, 24], [-57, 7.2, 20], [-58, 7, 25], [-60, 7, 28]], b: [[50.5, 6.6, 17], [53, 6.4, 20.5], [54, 6.2, 23], [51.5, 6.5, 19], [56, 6, 26], [57, 6, 30]],
    heal: [c(-4, -4), [30, 7.2, 38], [44, 6, 41], c(3, -27, 16.3)],
    n: { a0: [-52, 7.4, 18.6], a1: c(-20, 14), sw: c(-14, 14), s: c(-2.2, 13.4), se: c(15, 9), w: c(-16.8, 3.9), nw: c(-4.6, 3.6), q: c(-4, -4), n: c(4.4, -10.9), ne: c(16, -18), e: c(12.5, -.4), b1: c(26, -20), b0: [50.5, 6.6, 17], up: c(3, -27, 16.3), up2: c(9, -33, 16), up3: c(23, -50, 16), f0: c(20, 9), f1: [30, 7.2, 38], f2: [44, 6, 41], f3: [52, 6, 50], f4: [58, 6, 38], f5: [56, 6, 26], v1: [-56, 7, 24], v2: [-62, 7, 28] },
    e: 'v2-v1 v1-a0 a0-a1 a1-sw sw-s s-se se-f0 sw-w w-nw nw-q q-n n-ne ne-e e-se ne-b1 b1-b0 b0-f5 f5-f4 f4-f3 f3-f2 f2-f1 f1-f0 n-up up-up2 up2-up3',
  },
  badami: {
    name: 'Badami', kn: 'ಬಾದಾಮಿ', line: 'Red cliffs, cave temples and a lake', heart: [0, 11],
    a: [[-65, 2.6, 11], [-67, 2.6, 8], [-67, 2.6, 14], [-70, 2.6, 11], [-65, 2.6, 5.5], [-65, 2.6, 16.5]], b: [[65, 2.6, 11], [67, 2.6, 8], [67, 2.6, 14], [70, 2.6, 11], [65, 2.6, 5.5], [65, 2.6, 16.5]],
    heal: [[0, 2.5, 11], [0, 10.6, -50.5], [-1.2, 4.5, 48], [-47, 2.5, 11], [47, 2.5, 11]],
    n: (() => { const o = { mid: [0, 2.5, 15], n0: [0, 2.5, -38.8], d: [0, 10.6, -43.8], t3: [0, 10.6, -50.5], c3: [0, 11.4, -61], hn: [-1.2, 3.1, 31], h: [-1.2, 4.5, 48], hs: [-1.2, 3.1, 65.5], he: [16.3, 3.1, 48], cn: [0, 3.1, 21], s: [0, 3.1, 71], vn: [-24, 3.1, 35.5], vs: [-24, 3.1, 60.5], hne: [17.5, 3.1, 36], hse: [17.5, 3.1, 60], kn: [31.8, 3.1, 39.5], ks: [31.8, 3.1, 56.5], cen: [33.5, 3.1, 21.5], cwn: [-33.5, 3.1, 21.5], cw: [-33.5, 3.1, 48], e: [47, 2.5, 11], w: [-47, 2.5, 11] };
      for (const [k, s] of [['w', -1], ['e', 1]]) Object.assign(o, { [k + 0]: [s * 61, 2.6, 11], [k + 1]: [s * 14, 2.5, 9], [k + 2]: [s * 62.5, 2.5, -14], [k + 3]: [s * 63, 2.5, -45], [k + 4]: [s * 64, 2.5, -51.6], [k + 5]: [s * 47.5, 7.6, -51.6], [k + 6]: [s * 32, 7.6, -51.4], [k + 7]: [s * 24, 7.6, -50.6], [k + 8]: [s * 15.5, 10.6, -50.6], [k + 9]: [s * 32, 8.4, -61], [k + 'l']: [s * 30, 2.5, -38.8], [k + 'd']: [s * 19.4, 2.5, -43.2] }); return o; })(),
    e: 'w0-w w-w1 w1-mid mid-e1 e1-e e-e0 w0-w2 w2-w3 w3-w4 w4-w5 w5-w6 w6-w7 w7-w8 w8-t3 t3-e8 e8-e7 e7-e6 e6-e5 e5-e4 e4-e3 e3-e2 e2-e0 w6-w9 e6-e9 t3-c3 t3-d w3-wl wl-n0 n0-el el-e3 wl-wd wd-d d-ed ed-el mid-cn cn-hn hn-h h-he h-hs hs-s hn-vn vn-vs vs-hs hn-hne hne-he hne-kn he-hse hse-hs hse-ks w-cwn cwn-cw cw-vn cwn-cn cn-cen cen-e cen-kn',
  },
  hampi: {
    name: 'Hampi', kn: 'ಹಂಪಿ', line: 'Stone chariot, bazaar and boulder hills', heart: [4, -20],
    a: [[-58.5, 3.2, -34], [-59, 3.2, -30.5], [-59, 3.2, -37.5], [-56.5, 3.2, -31.5], [-56.5, 3.2, -36.5], [-60, 3.2, -42]], b: [[73, 3.2, -34], [71, 3.2, -31], [71, 3.2, -37], [75, 3.2, -31], [75, 3.2, -37], [70, 3.2, -26]],
    heal: [[-14, 3.2, -34], [-30, -.5, 24], [10, 4.1, 22], [44, 4.5, -34], [51, 8.6, 21]],
    n: { a0: [-59.5, 3.1, -34], rm: [-60, 3.1, -46], lne: [18.6, 3.1, -40.5], lse: [18.6, 3.1, -27.5], g1: [-56.5, 3.1, -34], g2: [-39.5, 3.1, -34], b1: [-27, 3.1, -34], b2: [-14, 3.1, -34], b3: [3, 3.1, -34], ln: [12.5, 3.1, -40.5], ls: [12.5, 3.1, -27.5], w: [19, 3.1, -34], v1: [24.4, 3.1, -34], vn: [27, 3.1, -46], vs: [27, 3.1, -24], hn: [44, 3.1, -47], hs: [44, 3.1, -21.5], h: [44, 4.5, -34], he: [55, 3.1, -34], cn: [61, 3.1, -40], cs: [61, 3.1, -28], e0: [73, 3.1, -34],
      sg: [52, 3.1, -15.5], s1: [52, 3.1, -6], c0: [-14, 3.1, -21], c1: [-14, 3.1, -4], tn: [-30, 3.1, 8.5], te: [-14, 3.1, 24], ts: [-30, 3.1, 40], tw: [-45, 3.1, 24], t: [-30, -.5, 24], l: [10, 4, 22], lw: [-1, 3.1, 22], le: [22, 3.1, 22], ln2: [10, 3.1, 9], ls2: [10, 3.1, 36], d: [54, 8.5, 24], dw: [39, 3.1, 24], dn: [54, 3.1, 7.5], f0: [-10, 3.1, 48], f1: [12, 3.1, 48], f2: [36, 3.1, 48], ag: [-68, 3.1, -16], a1: [-68, 3.1, -9], k: [-73, 9, 15], ke: [-52, 3.1, 17], na: [-50, 3.1, 48], r0: [30, 3.1, -4], rn: [-70, 3.1, -48] },
    e: 'a0-g1 g1-g2 g2-b1 b1-b2 b2-b3 b3-ln b3-ls ln-lne lne-w ls-lse lse-w w-v1 v1-vn v1-vs vn-hn vs-hs hn-h hs-h h-he hn-cn hs-cs he-cn he-cs cn-e0 cs-e0 hs-sg sg-cs sg-s1 s1-dn s1-r0 r0-c1 r0-ln2 r0-dn b2-c0 c0-c1 c1-tn c1-ln2 c1-te tn-tw tn-te te-ts ts-tw tn-t t-ts tw-t t-te te-lw lw-l l-le l-ln2 l-ls2 le-dw dw-d d-dn dw-ln2 ls2-f1 f0-f1 f1-f2 f2-dw ts-f0 te-ls2 te-f0 a0-ag ag-a1 a1-k k-ke ke-tw a1-tn ke-na na-ts tw-na a0-rm rm-rn',
  },
};
/** the path [a, b] that somebody at (x, y, z) stands on, or the nearest one */
export function pathAt(ar, x, y, z) { ar.E ??= ar.e.split(' ').map(q => q.split('-')); let b = null, d = 1e9; for (const e of ar.E) { const p = ar.n[e[0]], q = ar.n[e[1]], u = q[0] - p[0], w = q[2] - p[2], t = Math.min(1, Math.max(0, ((x - p[0]) * u + (z - p[2]) * w) / (u * u + w * w))), k = Math.hypot(p[0] + u * t - x, p[2] + w * t - z) + Math.max(0, Math.abs(p[1] + (q[1] - p[1]) * t - y) - 1) * 2; if (k < d) { d = k; b = e; } } return b; }
/** the places to pass on the way from p to t ({ x, y, z }). Empty: both are on the same path, go straight */
export function way(ar, p, t) {
  const A = pathAt(ar, p.x, p.y, p.z), Z = pathAt(ar, t.x, t.y, t.z); if (A === Z) return []; const far = (k, q) => Math.hypot(ar.n[k][0] - q.x, ar.n[k][1] - q.y, ar.n[k][2] - q.z); let best = [], c = 1e9;
  for (const a of A) for (const z of Z) { const L = route(ar, a, z); let d = far(a, p) + far(z, t); for (let i = 1; i < L.length; i++) d += Math.hypot(...[0, 1, 2].map(j => ar.n[L[i]][j] - ar.n[L[i - 1]][j])); if (d < c) { c = d; best = L; } } return best;
}
/** shortest way between two places */
export function route(ar, from, to) {
  ar.g ??= (() => { const g = {}; for (const k in ar.n) g[k] = []; for (const q of ar.e.split(' ')) { const [a, b] = q.split('-'), d = Math.hypot(...[0, 1, 2].map(i => ar.n[a][i] - ar.n[b][i])); g[a].push([b, d]); g[b].push([a, d]); } return g; })();
  const D = { [from]: 0 }, P = {}, open = new Set([from]); while (open.size) { let k = null; for (const q of open) if (k === null || D[q] < D[k]) k = q; open.delete(k); if (k === to) break; for (const [q, d] of ar.g[k]) if (D[k] + d < (D[q] ?? 1e9)) { D[q] = D[k] + d; P[q] = k; open.add(q); } }
  const out = [to]; while (out[0] !== from && P[out[0]]) out.unshift(P[out[0]]); return out;
}
export const nearest = (ar, x, y, z) => { let b = null, d = 1e9; for (const k in ar.n) { const [a, h, c] = ar.n[k], e = Math.hypot(a - x, c - z) + Math.abs(h - y) * 2.5; if (e < d) { d = e; b = k; } } return b; };
