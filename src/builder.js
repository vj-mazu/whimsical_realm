import * as THREE from 'three';
import { L, buildMat, tiny } from './materials.js';
const M4 = THREE.Matrix4, V = THREE.Vector3, col = new THREE.Color();
let seed = 99; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
// face templates: vertices as [sign xyz, inset xyz]
const quad = (o, a, b, c, d, n) => { const p = [a, b, c, a, c, d], e = i => [0, 1, 2].map(k => (p[i][k] - p[i][k + 3] * .1) - (p[0][k] - p[0][k + 3] * .1)), u = e(1), v = e(2), cr = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] < 0) p.reverse(); const l = Math.hypot(...n); o.push([p, n[0] / l, n[1] / l, n[2] / l]); };
const template = soft => { const o = [], I = soft ? 1 : 0, P = (s, flat) => [...s, ...s.map((v, i) => i === flat ? 0 : v * I)]; for (let a = 0; a < 3; a++) for (const q of [-1, 1]) { const b = (a + 1) % 3, c = (a + 2) % 3, v = (i, j) => { const s = [0, 0, 0]; s[a] = q; s[b] = i; s[c] = j; return P(s, a); }, n = [0, 0, 0]; n[a] = q; quad(o, v(-1, -1), v(1, -1), v(1, 1), v(-1, 1), n); if (soft) for (const r of [-1, 1]) { const e = (t, f) => { const s = [0, 0, 0]; s[a] = q; s[b] = r; s[c] = t; return P(s, f); }, m = [0, 0, 0]; m[a] = q; m[b] = r; quad(o, e(-1, a), e(1, a), e(1, b), e(-1, b), m); } } if (soft) for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { const s = [x, y, z], A = P(s, 0), B = P(s, 1), C = P(s, 2); quad(o, A, B, C, C, s); o[o.length - 1][0].splice(o[o.length - 1][0][0] === A ? 3 : 0, 3); } return o; };
const SOFT = template(true), HARD = template(false);
/** growing float buffer, 3 values at a time */
class Buf { constructor() { this.a = new Float32Array(3072); this.n = 0; } push(x, y, z) { if (this.n + 3 > this.a.length) { const o = this.a; this.a = new Float32Array(o.length * 2); this.a.set(o); } const a = this.a; a[this.n++] = x; a[this.n++] = y; a[this.n++] = z; } done() { return this.a.slice(0, this.n); } }
/** Collects many primitives into a single mesh per structure. style: {l: layer, s: uv scale, c: tint, snow} */
export class Builder {
  constructor(snow = 0) { this.p = new Buf(); this.n = new Buf(); this.c = new Buf(); this.m = new Buf(); this.stack = [new M4()]; this.snow = snow; }
  get mat() { return this.stack[this.stack.length - 1]; }
  at(x, y, z, ry, fn, s = 1, rx = 0, rz = 0) { this.stack.push(this.mat.clone().multiply(new M4().compose(new V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new V(s, s, s)))); fn(this); this.stack.pop(); return this; }
  add(g, st = {}, flat = false) {
    if (g.index) g = g.toNonIndexed(); if (flat || !g.attributes.normal) g.computeVertexNormals();
    const P = g.attributes.position, N = g.attributes.normal, v = new V(), nm = new THREE.Matrix3().getNormalMatrix(this.mat), l = L[st.l ?? 'blocks'], s = st.s ?? .3, sn = st.snow ?? this.snow; col.set(st.c ?? 0xffffff); const k = st.k ?? 1;
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(this.mat); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(col.r * k, col.g * k, col.b * k); this.m.push(l, s, sn); } return this;
  }
  /** box with worn (chamfered) edges, so edges catch light. Phones: plain edges, a third of the triangles, the same walls and floors */
  box(w, h, d, x, y, z, st, ry = 0, rx = 0, rz = 0) {
    const m = Math.min(w, h, d), c = st?.e ?? Math.min(.045, m * .14); return this.at(x, y, z, ry, () => {
      const M = this.mat.elements, sc = 1 / Math.hypot(M[0], M[1], M[2]), l = L[st.l ?? 'blocks'], s = st.s ?? .3, sn = st.snow ?? this.snow, k = st.k ?? 1, H = [w / 2, h / 2, d / 2]; col.set(st.c ?? 0xffffff); const r = col.r * k, g = col.g * k, b = col.b * k;
      for (const [q, nx, ny, nz] of tiny || m < .13 ? HARD : SOFT) { const X = (M[0] * nx + M[4] * ny + M[8] * nz) * sc, Y = (M[1] * nx + M[5] * ny + M[9] * nz) * sc, Z = (M[2] * nx + M[6] * ny + M[10] * nz) * sc; for (const v of q) { const a = v[0] * H[0] - v[3] * c, e = v[1] * H[1] - v[4] * c + H[1], f = v[2] * H[2] - v[5] * c; this.p.push(M[0] * a + M[4] * e + M[8] * f + M[12], M[1] * a + M[5] * e + M[9] * f + M[13], M[2] * a + M[6] * e + M[10] * f + M[14]); this.n.push(X, Y, Z); this.c.push(r, g, b); this.m.push(l, s, sn); } }
    }, 1, rx, rz);
  }
  /** one step: riser block plus separate hand-laid tread slabs. top = tread height, f = direction the step faces along z */
  step(w, h, d, x, top, z, st, f = 1) {
    this.box(w - .06, h - .13, d, x, top - h, z, { ...st, k: (st.k ?? 1) * .84 }); const n = Math.max(2, Math.round(w / 1.45)), W = []; let t = 0; for (let i = 0; i < n; i++) { const q = .7 + rnd() * .6; W.push(q); t += q; } let u = x - w / 2;
    for (const q of W) { const sw = q / t * w; this.box(sw - .025, .15, d + .07, u + sw / 2, top - .15 + (rnd() - .5) * .022, z + f * (.035 + (rnd() - .5) * .025), { ...st, k: (st.k ?? 1) * (.88 + rnd() * .26), e: .022 + rnd() * .02 }, (rnd() - .5) * .008, 0, (rnd() - .5) * .008); u += sw; }
  }
  cyl(rt, rb, h, x, y, z, st, seg = 12) { const g0 = seg; if (tiny) seg = Math.min(seg, 9); const g = new THREE.CylinderGeometry(rt, rb, h, seg); g.translate(x, y + h / 2, z); return this.add(g, st, g0 < 9); }
  lathe(pts, x, y, z, st, seg = 20) { if (tiny && seg > 12) seg = Math.max(10, seg >> 1); const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg); g.translate(x, y, z); return this.add(g, st); }
  /** loft polygon plan ([x,z] ccw) through levels [y, scale] */
  loft(plan, levels, st, x = 0, y = 0, z = 0, cap = true) {
    const o = [], n = plan.length, P = (i, l) => [x + plan[i % n][0] * l[1], y + l[0], z + plan[i % n][1] * l[1]];
    for (let k = 1; k < levels.length; k++) for (let i = 0; i < n; i++) { const a = P(i, levels[k - 1]), b = P(i + 1, levels[k - 1]), c = P(i, levels[k]), d = P(i + 1, levels[k]); o.push(...a, ...c, ...b, ...b, ...c, ...d); }
    if (cap) { const l = levels[levels.length - 1]; for (let i = 0; i < n; i++) o.push(x, y + l[0], z, ...P(i + 1, l), ...P(i, l)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o, 3)); g.computeVertexNormals(); return this.add(g, st);
  }
  beam(a, b, r, st, seg = 6, r2 = r) { const A = new V(...a), D = new V(...b).sub(A), g = new THREE.CylinderGeometry(r2, r, D.length(), seg, 1); g.translate(0, D.length() / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), D.normalize())); g.translate(...a); return this.add(g, st); }
  /** solid gable roof: ridge along x */
  gable(w, h, d, x, y, z, st, th = .35) {
    const sl = Math.hypot(h, d / 2), a = Math.atan2(h, d / 2); for (const s of [1, -1]) this.at(x, y + h, z, 0, () => this.add(new THREE.BoxGeometry(w, th, sl + .1).translate(0, 0, s * sl / 2), st), 1, s * a); return this;
  }
  gableEnd(w, h, d, x, y, z, st) { const o = []; for (const s of [1, -1]) { const X = x + s * w / 2; o.push(X, y, z - d / 2, X, y + h, z, X, y, z + d / 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o, 3)); g.computeVertexNormals(); return this.add(g, st); }
  /** a modelled door, window or bell (see props.js): remembered here, placed once the building stands. w, h: opening in metres */
  prop(kind, x, y, z, w = 1, h = 1, ry = 0, d = 1) { this.at(x, y, z, ry, () => (this.props ??= []).push({ kind, m: this.mat.clone().scale(new V(w, h, d)) })); return this; }
  mesh(name, mat = buildMat) { const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', this.p], ['normal', this.n], ['color', this.c], ['aMat', this.m]]) g.setAttribute(k, new THREE.BufferAttribute(a.done(), 3)); const m = new THREE.Mesh(g, mat); this.p = this.n = this.c = this.m = null; m.name = name; m.castShadow = m.receiveShadow = true; return m; }
}
export const SQ = [[-1, -1], [1, -1], [1, 1], [-1, 1]].reverse();
const side = [[-.8, .8], [-.56, .8], [-.56, .9], [-.26, .9], [-.26, 1], [.26, 1], [.26, .9], [.56, .9], [.56, .8]];
export const RATHA = [0, 1, 2, 3].flatMap(k => side.map(([x, z]) => { for (let i = 0; i < k; i++)[x, z] = [z, -x]; return [x, z]; }));
const LP = tiny ? 2 : 4; export const lobes = (n, d) => Array.from({ length: n * LP }, (_, i) => { const a = -i / (n * LP) * Math.PI * 2, r = 1 - d * (.5 - .5 * Math.cos(i / LP * Math.PI * 2)); return [Math.cos(a) * r, Math.sin(a) * r]; });
const LOB = lobes(20, .16);
/** Indian temple vocabulary */
export function kalash(g, x, y, z, s) { g.lathe([[0, 0], [.32, .02], [.2, .16], [.46, .42], [.5, .62], [.36, .84], [.14, .92], [.26, 1.02], [.12, 1.12], [.07, 1.5], [0, 1.9]].map(p => [p[0] * s, p[1] * s]), x, y, z, { c: 0xffffff }, 16); }
export function amalaka(b, x, y, z, r, st) { b.cyl(r * .62, r * .7, r * .3, x, y, z, st, 16); b.loft(LOB, [[0, r * .72], [r * .14, r * .95], [r * .3, r], [r * .46, r * .95], [r * .6, r * .7]], st, x, y + r * .25, z); }
export function shikhara(b, g, x, y, z, r, h, st, o = {}) { // curved nagara tower
  const n = o.n ?? Math.round(h / .55), lv = [], pw = o.pw ?? 2.1, tp = o.top ?? .4, S = t => r * (1 - (1 - tp) * Math.pow(t, pw));
  for (let i = 0; i < n; i++) { const t = i / n, s = S(t), y0 = t * h, d = h / n, e = i % 5 === 4 ? 1.035 : 1; lv.push([y0, s * e], [y0 + d * .7, S((i + .7) / n) * e], [y0 + d * .72, s * .93], [y0 + d, s * .93]); }
  b.loft(RATHA, lv, st, x, y, z); amalaka(b, x, y + h, z, r * tp * 1.12, st); if (g) kalash(g, x, y + h + r * tp * .95, z, r * .3);
}
export function mould(b, w, d, h, x, y, z, st) { // moulded plinth
  const P = SQ.map(([a, c]) => [a * w / 2, c * d / 2]), k = .5 / Math.max(w, d); b.loft(P, [[0, 1 + 1.6 * k], [h * .22, 1 + 1.6 * k], [h * .3, 1 + .8 * k], [h * .5, 1 + .8 * k], [h * .56, 1], [h * .78, 1], [h * .84, 1 + 1.4 * k], [h, 1 + 1.4 * k]], st, x, y, z);
}
export function pillar(b, x, y, z, h, r, st) {
  b.box(r * 3, h * .09, r * 3, x, y, z, st); b.box(r * 2.3, h * .14, r * 2.3, x, y + h * .09, z, st); b.cyl(r * .86, r, h * .5, x, y + h * .23, z, st, 8);
  b.lathe([[r * .9, 0], [r * 1.3, h * .02], [r * 1.3, h * .045], [r * .9, h * .07]], x, y + h * .46, z, st, 12); b.lathe([[r * .85, 0], [r * 1.45, h * .07], [r * 1.45, h * .1], [r * .9, h * .13]], x, y + h * .73, z, st, 12);
  b.box(r * 4.4, h * .07, r * 1.7, x, y + h * .86, z, st); b.box(r * 1.7, h * .07, r * 4.4, x, y + h * .86, z, st); b.box(r * 2.9, h * .07, r * 2.9, x, y + h * .93, z, st);
}
export function phamsana(b, g, w, d, h, n, x, y, z, st) { // stepped pyramid roof
  const P = SQ.map(([a, c]) => [a * w / 2, c * d / 2]), lv = []; for (let i = 0; i < n; i++) { const s = 1 - i / n * .84, y0 = i / n * h, H = h / n; lv.push([y0, s * 1.0], [y0 + H * .32, s * 1.0], [y0 + H * .62, s * .9], [y0 + H, s * .9]); }
  b.loft(P, lv, st, x, y, z); amalaka(b, x, y + h, z, w * .1, st); if (g) kalash(g, x, y + h + w * .08, z, w * .055);
}
export function chajja(b, w, d, o, x, y, z, st) { b.loft(SQ.map(([a, c]) => [a, c]).map(([a, c]) => [a * (w / 2 + o), c * (d / 2 + o)]), [[0, 1], [.14, 1], [.6, 1 - o / (Math.max(w, d) / 2 + o)]], st, x, y, z); }
export function mandapa(b, g, { w, d, h, nx, nz, roof, st, plinth = 1.2, tiers = 6, stairs = true }) {
  mould(b, w + 2, d + 2, plinth, 0, 0, 0, st); const r = h * .065;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const edge = i === 0 || j === 0 || i === nx - 1 || j === nz - 1; if (edge) pillar(b, (i / (nx - 1) - .5) * (w - 1), plinth, (j / (nz - 1) - .5) * (d - 1), h, r, st); }
  b.box(w + .3, h * .14, d + .3, 0, plinth + h, 0, st); chajja(b, w, d, h * .24, 0, plinth + h * 1.05, 0, st); phamsana(b, g, w * .98, d * .98, roof, tiers, 0, plinth + h * 1.14 + .3, 0, st);
  if (stairs) { const n = Math.round(plinth / .24); for (let i = 0; i < n; i++) b.step(w * .34, plinth - i * plinth / n, .42, 0, plinth - i * plinth / n, d / 2 + 1.1 + i * .42, st); for (const s of [-1, 1]) b.box(.5, plinth * 1.1, n * .42, s * (w * .17 + .3), 0, d / 2 + 1 + n * .21, st); }
}
export function chhatri(b, g, r, h, st, n = 8) {
  const O = Array.from({ length: n }, (_, i) => { const a = -(i + .5) / n * Math.PI * 2; return [Math.cos(a), Math.sin(a)]; }); b.loft(O, [[0, r * 1.45], [.3, r * 1.45], [.3, r * 1.28], [.7, r * 1.28]], st);
  for (const [x, z] of O) pillar(b, x * r, .7, z * r, h, h * .055, st); b.loft(O, [[0, r * 1.12], [.3, r * 1.12], [.3, r * 1.5], [.42, r * 1.5], [.85, r * 1.02], [1.1, r * 1.02]], st, 0, h + .7, 0);
  const D = lobes(16, .06); b.loft(D, Array.from({ length: 10 }, (_, i) => { const t = i / 9 * 1.45; return [Math.sin(t) * r * .95, Math.cos(t) * r * 1.0 + .02]; }), st, 0, h + 1.75, 0); amalaka(b, 0, h + 1.7 + r * .93, 0, r * .26, st); kalash(g, 0, h + 1.7 + r * 1.12, 0, r * .3);
}
export function stairs(b, a, c, w, st, cheek = true) { // world a(low or high) -> c
  if (a[1] > c[1])[a, c] = [c, a]; const dx = c[0] - a[0], dz = c[2] - a[2], len = Math.hypot(dx, dz), H = c[1] - a[1], n = Math.max(2, Math.round(H / .3)), ry = Math.atan2(dx, dz), run = len / n;
  b.at(a[0], a[1], a[2], ry, () => { for (let i = -3; i < n; i++) b.step(w, H / n + 1.4, run + .04, 0, (i + 1) * H / n, (i + .5) * run, st, -1); if (cheek) for (const s of [-1, 1]) { const m = Math.max(2, Math.round(len / .8)); for (let i = 0; i < m; i++) b.box(.5, 2.4 + H / m * .5, len / m + .05, s * (w / 2 + .25), (i + 1) * H / m - 1.9 - H / m * .5, (i + .5) * len / m, st); } });
}
