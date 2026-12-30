import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Builder, SQ, RATHA, kalash, amalaka, shikhara, mould, pillar, phamsana, chajja, mandapa, chhatri, stairs } from './builder.js';
import { cliffTop, BRIDGES, CENTER, PATHS, H_LOW, H_UP, STALLS, TENTS, cl, rng, noise3, smooth, mix, pathD } from './core/maps/himalaya.js';
import { ground } from './terrain.js';
import { terrainMat, tiny } from './materials.js'; import { lighter } from './lod.js';
import { buildProps } from './props.js';
const gltf = new GLTFLoader(); export const loadModel = n => gltf.loadAsync(`${import.meta.env.BASE_URL}models/${n}.glb`).then(g => { g.scene.updateMatrixWorld(true); return g.scene; });
export const goldMat = new THREE.MeshStandardMaterial({ color: 0xf0ae42, metalness: 1, roughness: .4, envMapIntensity: 1.6, emissive: 0x7a4300, emissiveIntensity: .35 });
const GREY = { l: 'blocks', s: .3, c: 0xeef0f4, k: 1.5 }, SAND = { l: 'blocks', s: .26, c: 0xf0c8a0, k: 1.25 }, PAVE = { l: 'paving', s: .2, c: 0xf6f3ee, k: 1.38 }, COURT = { l: 'blocks', s: .28, c: 0xfaeeda, k: 1.32 }, WOOD = { l: 'planks', s: .5 }, DARK = { l: 'darkplanks', s: .5 }, HOLE = { l: 'darkplanks', s: .5, k: .1, snow: 0 }, SLATE = { l: 'slatewall', s: .28 }, MUD = { l: 'plaster', s: .16 }, ROPE = { l: 'thatch', s: 1, c: 0xb09a78 };
const R = rng(11);

export async function buildStructures() {
  const group = new THREE.Group(); group.name = 'Structures'; const updates = [], blocks = [], fires = [], spawns = [], flags = [], lamps = [], props = []; const gold = new Builder();
  const put = (name, x, y, z, ry, fn, { snow = 0, r = 8 } = {}) => { const b = new Builder(snow); fn(b, null); const m = b.mesh(name); m.position.set(x, y, z); m.rotation.y = ry; m.updateMatrix(); for (const p of b.props ?? []) props.push({ ...p, m: p.m.premultiply(m.matrix) }); group.add(m); if (r) blocks.push([x, z, r]); return m; };
  // structure with gold: gold is accumulated in world space
  const putG = (name, x, y, z, ry, fn, o) => gold.at(x, y, z, ry, () => put(name, x, y, z, ry, b => fn(b, gold), o));
  const both = (b, x, y, z, ry, fn, s = 1) => b.at(x, y, z, ry, () => gold.at(x, y, z, ry, () => fn(), s), s);
  const eleGeo = await loadModel('carved_wooden_elephant').then(s => { let g; s.traverse(o => { if (o.isMesh) g = o.geometry.clone().applyMatrix4(o.matrixWorld); }); g.computeBoundingBox(); const bb = g.boundingBox, k = 1 / (bb.max.y - bb.min.y); g.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); g.scale(k, k, k); return tiny ? lighter(g, .25, .03) : new THREE.BufferGeometry().copy(g); });

  // ---------------- Kedarnath (Team 1)
  put('Team1_Courtyard', -92, 12.6, -4, 0, b => {
    b.box(31, .55, 26, 0, -.1, 0, PAVE); for (const [w, d, x, z] of [[31, .9, 0, -13], [31, .9, 0, 13], [.9, 26, -15.5, 0], [.9, 7, 15.5, -9.6 + .1]]) { b.box(w, 3.6, d, x, -2.2, z, GREY); b.box(w + .25, .3, d + .25, x, 1.4, z, GREY); }
    b.box(.9, 3.6, 4, 15.5, -2.2, 10.6, GREY); for (const z of [-6, 1.2, 8.6]) { b.box(1.3, 4.4, 1.3, 15.5, -2.2, z, GREY); b.loft(SQ, [[0, .8], [.25, .8], [.9, .1]], GREY, 15.5, 2.2, z); }
  }, { snow: .75, r: 0 });
  putG('Kedarnath_Temple', -98, 13, -8, .95, (b, g) => {
    mould(b, 13, 13, 1.6, 0, 0, -3, GREY); b.loft(RATHA, [[0, 5.4], [.5, 5.4], [.5, 5.1], [2.4, 5.0], [2.4, 5.2], [2.8, 5.2], [2.8, 5], [5.2, 4.95], [5.2, 5.3], [5.7, 5.3], [5.7, 5.1], [6.3, 5]], GREY, 0, 1.6, -3);
    shikhara(b, null, 0, 7.9, -3, 4.9, 11, GREY, { n: 17, top: .5 });
    // Kedarnath's timber-and-metal canopy
    for (const [x, z] of [[-1.5, -4.5], [1.5, -4.5], [-1.5, -1.5], [1.5, -1.5]]) b.box(.28, 2, .28, x, 19.6, z, DARK); b.box(4.4, .22, 4.4, 0, 21.5, -3, DARK); b.loft(SQ, [[0, 2.7], [.18, 2.7], [1.5, .7], [1.9, .5]], { l: 'shingle', s: .5 }, 0, 21.7, -3); kalash(g, 0, 23.4, -3, 1.1);
    // front hall
    b.box(8.4, 1.6, 10, 0, 0, 7, GREY); b.box(7.6, 5, 9, 0, 1.6, 6.6, GREY); for (const y of [2.4, 4, 6.2]) b.box(7.95, .28, 9.35, 0, y, 6.6, GREY); b.gableEnd(8.8, 2.6, 8.4, 0, 6.6, 6.8, GREY);
    b.at(0, 0, 6.8, Math.PI / 2, () => { b.gable(10.4, 2.9, 9.2, 0, 6.5, 0, { l: 'shingle', s: .4 }, .45); }); b.loft([[-3.8, 0], [3.8, 0], [3.8, .3], [-3.8, .3]].reverse(), [[0, 1], [2.6, .02]], GREY, 0, 6.6, 11.05);
    b.box(2.5, 3.7, .3, 0, 1.6, 11.1, GREY); b.prop('temple', 0, 1.6, 11.24, 1.06, 1.02); b.prop('bell', 0, 4.95, 12.35, .36, .36, 0, .36); b.prop('chain', 0, 5.35, 12.35, 1, 1.6); for (const s of [-1, 1]) { pillar(b, s * 1.7, 1.6, 11.8, 3.7, .24, GREY); b.prop('window', s * 2.9, 2.95, 11.1, 1.05, 1.02); b.box(1.35, .2, .5, s * 2.9, 4.52, 11.1, GREY); } b.box(4.8, .4, 1.8, 0, 5.3, 11.7, GREY); b.box(5.2, .2, 2.2, 0, 5.7, 11.7, GREY);
    for (let i = 0; i < 6; i++) b.step(5, 1.6 - i * .27, .5, 0, 1.6 - i * .27, 12.2 + i * .5, GREY); for (const s of [-1, 1]) for (const z of [4, 8]) { b.prop('window', s * 3.8, 2.95, z, 1.05, 1.02, s * Math.PI / 2); b.box(.6, .2, 1.4, s * 3.8, 4.52, z, GREY); }
  }, { snow: .85, r: 12 });
  putG('Bell_And_Nandi', -84.5, 13, -11.5, .5, (b, g) => {
    for (const s of [-1, 1]) { b.box(.9, .6, .9, s * 1.7, 0, 0, GREY); b.box(.34, 4.4, .34, s * 1.7, .5, 0, DARK); } b.box(5, .36, .4, 0, 4.7, 0, DARK); b.gable(5.4, .7, 1.8, 0, 5, 0, { l: 'shingle', s: .4 }, .16); b.prop('bell', 0, 4.52, 0, 1.12, 1.12, 0, 1.12); b.box(.3, .24, .52, 0, 4.5, 0, { l: 'darkplanks', s: .5, k: .7 });
    b.at(-7, 0, 3, .4, () => nandi(b));
  }, { snow: .5, r: 5 });
  function nandi(b) { const S = (r, x, y, z, sx = 1, sy = 1, sz = 1) => b.add(new THREE.SphereGeometry(r, 16, 12).scale(sx, sy, sz).translate(x, y, z), GREY); mould(b, 2.4, 3.6, .8, 0, 0, 0, GREY); S(.8, 0, 1.5, -.3, .95, .85, 1.6); S(.42, 0, 2.2, .35, 1, .8, 1); S(.42, 0, 2.35, 1.05, .8, .95, 1.1); S(.24, 0, 2.15, 1.5, 1, .8, 1); for (const s of [-1, 1]) { S(.3, s * .55, 1.0, .75, .8, .7, 1.6); b.beam([s * .2, 2.65, .95], [s * .36, 3.05, 1.05], .08, GREY, 6, .02); S(.16, s * .45, 2.45, .85, 1.5, .5, .7); } }
  spawns.push([-81, 13.1, 5.5], [97, 18.34, 7]);

  // ---------------- centre complex (local frame of plaza)
  const C = CENTER;
  putG('Plaza_Terraces', C.x, 0, C.z, C.rot, (b, g) => {
    const st = COURT, rail = (u0, v0, u1, v1, y, gaps = []) => { const len = Math.hypot(u1 - u0, v1 - v0), n = Math.round(len / 3.2), ry = Math.atan2(u1 - u0, v1 - v0); for (let i = 0; i <= n; i++) { const t = i / n, u = mix(u0, u1, t), v = mix(v0, v1, t), open = s => gaps.some(q => Math.abs(s * len - q[0]) < q[1]); if (!open(t)) { b.box(.62, 1.5, .62, u, y, v, st); b.loft(SQ, [[0, .42], [.12, .42], [.42, .06]], st, u, y + 1.5, v); } if (i < n && !open(t + .5 / n) && !open(t) && !open(t + 1 / n)) { const L2 = len / n, m = t + .5 / n; b.box(.34, .85, L2, mix(u0, u1, m), y, mix(v0, v1, m), st, ry); b.box(.5, .16, L2, mix(u0, u1, m), y + .95, mix(v0, v1, m), st, ry); } } };
    // lower court floor: cross-axis paving, gardens in the quarters
    b.box(40, .5, 9, 0, H_LOW - .38, 0, PAVE); b.box(9, .52, 40, 0, H_LOW - .39, 0, PAVE); for (const [w, d, u, v] of [[40, 3, 0, 18.5], [40, 3, 0, -18.5], [3, 40, 18.5, 0], [3, 40, -18.5, 0]]) b.box(w, .48, d, u, H_LOW - .37, v, PAVE);
    for (const su of [-1, 1]) for (const sv of [-1, 1]) for (const [w, d, u, v] of [[12.6, .4, 10.8, 4.7], [12.6, .4, 10.8, 16.8], [.4, 12.4, 4.7, 10.8], [.4, 12.4, 16.8, 10.8]]) b.box(w, .42, d, su * u, H_LOW - .1, sv * v, st);
    for (const [w, d, u, v] of [[41, 1.2, 0, 20.3], [1.2, 41, 20.3, 0], [1.2, 41, -20.3, 0]]) { b.box(w, 6, d, u, H_LOW - 5.9, v, SLATE); b.box(w + .3, .3, d + .3, u, H_LOW, v, st); }
    rail(-20.3, 20.3, 20.3, 20.3, H_LOW + .2); rail(20.3, -20, 20.3, 20.3, H_LOW + .2, [[29, 3.4], [3.5, 3.6]]); rail(-20.3, -20, -20.3, 20.3, H_LOW + .2, [[34, 3.4]]);
    b.box(11.4, 1.2, 5, 25, H_LOW - 1.1, -17.6, PAVE);
    // centre lamp tower (deepstambha)
    b.loft(SQ, [[0, 2.6], [.35, 2.6], [.35, 2], [.7, 2], [.7, 1.4], [1.3, 1.4]], st, 0, H_LOW + .1, 0); b.lathe([[.95, 0], [.8, .5], [.72, 4.6], [.6, 5.6], [1, 6], [1, 6.2], [.5, 6.4]], 0, H_LOW + 1.4, 0, st, 16); for (let k = 0; k < 4; k++) for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; b.box(.22, .1, .5, Math.sin(a) * .95, H_LOW + 2.4 + k, Math.cos(a) * .95, st, a); const [x, z] = cl(Math.sin(a) * 1.12, Math.cos(a) * 1.12); lamps.push([x, H_LOW + 2.62 + k, z, .1]); } kalash(g, 0, H_LOW + 7.8, 0, .7);
    // upper terrace
    b.box(49, .5, 34, 0, H_UP - .38, -43.5, PAVE); for (const [w, d, u, v] of [[50, 1, 0, -60.4], [1, 34, -24.6, -43.5], [1, 34, 24.6, -43.5]]) b.box(w, .56, d, u, H_UP - .38, v, st);
    for (const s of [-1, 1]) { b.box(18.4, 9.4, 1.6, s * 15.9, H_LOW - 1.2, -26.2, SLATE); b.box(18.8, .35, 2, s * 15.9, H_UP + .1, -26.2, st); for (let i = 0; i < 4; i++) { b.box(1.1, 8.4, .8, s * (8.6 + i * 4.9), H_LOW - .6, -25.3, st); } for (const v of [-33, -42, -51]) b.box(1.2, 8, 9, s * 25, H_UP - 8, v, SLATE);
      rail(s * 7, -26.2, s * 24.8, -26.2, H_UP + .4); b.box(1.3, 3.2, 13, s * 7.2, H_LOW - 1, -20, st); b.box(1.6, 6, 7, s * 7.2, H_LOW, -23, st); b.box(1.9, .3, 7.3, s * 7.2, H_LOW + 6, -23, st); b.box(1.9, .3, 6.4, s * 7.2, H_LOW + 2.2, -16.8, st); }
    rail(-24.8, -26.2, -24.8, -60.4, H_UP + .2); rail(24.8, -26.2, 24.8, -60.4, H_UP + .2, [[23.8, 3.4]]); rail(-24.8, -60.4, 24.8, -60.4, H_UP + .2, [[14.8, 3]]);
    for (const [v0, v1, y0, y1] of [[-13.5, -18.6, H_LOW + .1, H_LOW + 4], [-20.4, -26, H_LOW + 4, H_UP + .12]]) { const n = Math.round((y1 - y0) / .27); for (let i = 0; i < n; i++) b.step(13.2, 1.8, Math.abs(v1 - v0) / n + .04, 0, y0 + (i + 1) * (y1 - y0) / n, mix(v0, v1, (i + .5) / n), st); } b.box(13.2, 1.8, 2, 0, H_LOW + 2.2, -19.4, st);
    // colonnade: weathered free-standing pillars
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { if (s > 0 && i === 3) continue; const br = (i * 7 + (s > 0 ? 3 : 0)) % 5 === 0, h = br ? 2.9 : 6.2; pillar(b, s * 21.4, H_UP + .1, -30 - i * 6.8 , h, .5, st); } for (let i = 0; i < 5; i++) pillar(b, -11 + i * 7.6 + (i === 0 ? -3 : 0), H_UP + .1, -58, i === 3 ? 3 : 6.2, .5, st);
    // chabutra round the banyan
    const o = Array.from({ length: 28 }, (_, i) => [Math.cos(-i / 28 * 6.2832), Math.sin(-i / 28 * 6.2832)]); b.loft(o, [[0, 9.6], [.35, 9.6], [.35, 9], [.7, 9], [.7, 8.3], [1.25, 8.3], [1.25, 8.5], [1.5, 8.5]], st, 0, H_UP + .1, -44); b.cyl(7.6, 7.6, .3, 0, H_UP + 1.4, -44, { l: 'moss', s: .3 }, 28);
    for (const [u, v] of [[16.5, 3.4], [-3.4, 16.5], [3.4, -9.4], [-3.4, -9.4]]) stoneLamp(b, u, H_LOW + .1, v);
    both(b, -10.6, H_LOW, -9.6, Math.PI / 4, () => mandapa(b, g, { w: 9.6, d: 9.6, h: 4.4, nx: 4, nz: 4, roof: 6, st: { ...SAND, c: 0xf4dcb8 }, plinth: 1.4, tiers: 7 })); b.at(-10.6, H_LOW, -9.6, Math.PI / 4, () => { b.prop('bell', 0, 5.05, 0, .55, .55, 0, .55); b.prop('chain', 0, 5.85, 0, 1, 3.2); });
  }, { r: 0 });
  function stoneLamp(b, x, y, z) { b.box(.9, .3, .9, x, y, z, COURT); b.cyl(.18, .24, 1.3, x, y + .3, z, COURT, 8); b.box(.8, .16, .8, x, y + 1.6, z, COURT); for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.box(.12, .6, .12, x + a * .3, y + 1.7, z + c * .3, COURT); b.loft(SQ, [[0, .55], [.1, .55], [.6, .08]], COURT, x, y + 2.3, z); const w = cl(x, z); lamps.push([w[0], y + 2, w[1], .17]); }
  for (const [u, v, y] of [[0, 14, H_LOW], [12, -31, H_UP], [-12, -31, H_UP], [17.5, -38, H_UP]]) { const [x, z] = cl(u, v); fires.push([x, y + .12, z]); }
  fires.push([-58, 7, 34], [-47.5, 7, 27], [86, 18, -26], [61, 6, 44]);

  // ---------------- Kailash
  const K = [100, 18, -64];
  putG('Kailash_Temple', ...K, -.22, (b, g) => {
    const st = SAND; mould(b, 34, 30, 3.4, 0, 0, 0, st); for (let i = 0; i < 12; i++) b.step(8, 3.4 - i * .28, .55, 0, 3.4 - i * .28, 15.5 + i * .55, st); for (const s of [-1, 1]) { b.box(1, 3.8, 7, s * 4.6, 0, 18.6, st); }
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) b.at(s * (6.6 + i * 1.75), .9, 15.35, s > 0 ? .0 : 0, () => b.add(eleGeo, { ...st, s: .9 }), 1.55); // elephant frieze
    // two-storey pillared hall
    b.box(22, 9, 13, 0, 3.4, 0, { ...st, k: 1 }); for (const [y, w, d, h] of [[3.4, 26, 18, 4.6], [8.6, 21, 14.5, 3.9]]) { const nx = y > 5 ? 7 : 8; for (let i = 0; i < nx; i++) for (const s of [-1, 1]) pillar(b, (i / (nx - 1) - .5) * (w - 1.2), y, s * (d / 2 - .6), h, .36, st); for (let i = 1; i < 5; i++) for (const s of [-1, 1]) pillar(b, s * (w / 2 - .6), y, (i / 5 - .5) * d, h, .36, st); b.box(w + .4, .7, d + .4, 0, y + h, 0, st); chajja(b, w, d, 1.2, 0, y + h + .1, 0, st); if (y < 5) for (const s of [-1, 1]) { b.box(w, .8, .3, 0, y + h + .7, s * d / 2, st); b.box(.3, .8, d, s * w / 2, y + h + .7, 0, st); } }
    for (const x of [-7, -2.3, 2.3, 7]) for (const y of [3.4, 8.8]) { b.prop('temple', x, y, 6.5, 1.06, 1); b.box(2.3, .3, .8, x, y + 3.2, 6.6, st); if (y < 5 && x === 2.3) { b.prop('bell', 0, 7.0, 8.3, .55, .55, 0, .55); b.prop('chain', 0, 8.02, 8.3, 1, 4.1); } }
    // main vimana behind and above
    b.loft(RATHA, [[0, 8.6], [1, 8.6], [1, 8], [9.4, 8], [9.4, 8.6], [10.4, 8.6]], st, 0, 3.4, -5); let y = 13.6; for (let k = 0; k < 4; k++) { const r = 7.4 - k * 1.45, h = 3.5 - k * .22; b.loft(RATHA, [[0, r], [h * .55, r * .97], [h * .55, r * 1.12], [h * .68, r * 1.12], [h * .84, r * .98], [h, r * .9]], st, 0, y, -5); const q = 6 - k; for (let sd = 0; sd < 4; sd++) for (let i = 0; i < q; i++) { const a = (i / (q - 1) - .5) * 1.72 * r, c = r * .96, [x, z] = [[a, c], [c, -a], [-a, -c], [-c, a]][sd], s = r * .15; b.box(s * 1.5, s * 1.3, s * 1.5, x, y + h * .68, z - 5, st); b.lathe([[s * .85, 0], [s * .95, s * .5], [s * .6, s * 1.1], [s * .15, s * 1.35], [0, s * 1.9]], x, y + h * .68 + s * 1.3, z - 5, st, 8); } for (let sd = 0; sd < 4; sd++) { const c = r * .98, [x, z] = [[0, c], [c, 0], [0, -c], [-c, 0]][sd]; b.box(sd % 2 ? .4 : r * .34, h * .46, sd % 2 ? r * .34 : .4, x, y + .1, z - 5, HOLE); } y += h; }
    b.lathe([[2.6, 0], [2.6, .6], [2.1, .9], [2.2, 1.4], [3, 2.1], [3, 2.9], [2.3, 3.9], [1, 4.7], [.5, 4.9], [0, 5]], 0, y, -5, st, 8); kalash(g, 0, y + 4.8, -5, 1.7);
    // corner shrines and side towers
    for (const s of [-1, 1]) { b.loft(RATHA, [[0, 3], [.6, 3], [.6, 2.7], [5.6, 2.7], [5.6, 3.1], [6.2, 3.1]], st, s * 13.4, 3.4, 9.6); shikhara(b, g, s * 13.4, 9.6, 9.6, 2.7, 6, st, { n: 11, top: .42 }); b.prop('temple', s * 13.4, 4, 12.3, 1, .95); b.loft(RATHA, [[0, 2.8], [.6, 2.8], [.6, 2.5], [8, 2.5], [8, 2.9], [8.6, 2.9]], st, s * 13.6, 3.4, -9); shikhara(b, g, s * 13.6, 12, -9, 2.5, 7, st, { n: 12, top: .42 });
      phamsana(b, g, 5, 5, 3.4, 5, s * 7.6, 13.2, 3.6, st); // roof pavilions
      b.at(s * 11.2, 0, 23.5, s > 0 ? .5 : -.5, () => { mould(b, 4.4, 6.4, 1.2, 0, 0, 0, st); b.at(0, 1.2, 0, Math.PI / 2 * 0, () => b.add(eleGeo, { ...st, s: .5 }), 5.4); }); // guardian elephants
      b.at(s * 17.4, 0, 19, 0, () => { b.loft(SQ, [[0, 1.6], [.8, 1.6], [.8, 1.1], [9, .9], [9, 1.2], [9.5, 1.2], [9.5, .8], [10.6, .7]], st); amalaka(b, 0, 10.6, 0, .9, st); }); } // victory pillars
    b.at(0, 13.2, 4, 0, () => phamsana(b, g, 9, 8, 4.4, 6, 0, 0, 0, st));
  }, { r: 26 });
  { // rock-cut alcove
    const b = new Builder(), nA = 150, geo = (nB, f, inside) => { const p = [], ix = []; for (let j = 0; j <= nB; j++) for (let i = 0; i <= nA; i++) { const [x, y, z] = f(i / nA, j / nB), s = .07, q = noise3(x * s, y * s, z * s) * 5 + noise3(x * .2, y * .22, z * .2) * 2.2 + noise3(x * .55, y * .6, z * .55) * .8, nx = x - 100, l = Math.hypot(nx, y - 30) || 1; p.push(x + nx / l * q, y + (y - 30) / l * q * .7, z + q * .8); } for (let j = 0; j < nB; j++) for (let i = 0; i < nA; i++) { const a = j * (nA + 1) + i, c = a + nA + 1; inside ? ix.push(a, c, a + 1, a + 1, c, c + 1) : ix.push(a, a + 1, c, a + 1, c + 1, c); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
    const rock = { l: 'redrock', s: .085, c: 0xffffff }, zf = -72; const arch = (t, rx, ry) => { const a = Math.PI * (1 - t); return [100 + Math.cos(a) * rx, 13 + Math.pow(Math.sin(a), .8) * ry]; };
    b.add(geo(64, (t, s) => { const [ax, ay] = arch(t, 27, 46), an = Math.PI * (1 - t), c = Math.cos(an), q = Math.sin(an), T = cliffTop(100 + c * 46) - 8, k = 1 / Math.max(Math.abs(c) / 46, q / T), u = Math.min(1, s / .86), f = Math.max(0, (s - .86) / .14), x = mix(ax, 100 + c * k, u), y = mix(ay, 13 + q * k, u), col = (Math.abs(noise3(x * .085, 2, 5)) * 9 + Math.abs(noise3(x * .21, y * .02, 9)) * 4) * smooth(0, .3, s), led = Math.floor(y / 13 + noise3(x * .03, 1, 1)) * -1.3; return [x, y - f * 3, zf + 6 - col + led - f * f * 34 - (1 - Math.min(1, s * 8)) * 3]; }), rock); b.add(geo(26, (t, s) => { const [x, y] = arch(t, 27 - s * 6, 46 - s * 5); return [x, y, zf + 2 - s * 26]; }, true), { ...rock, k: .8 }); b.add(geo(16, (t, s) => { const [x, y] = arch(t, 22 * (1 - s), 42 * (1 - s)); return [x, y, zf - 23]; }, true), { ...rock, k: .6 }); const m = b.mesh('Kailash_Alcove', terrainMat), n = m.geometry.attributes.position.count, w = new Uint8Array(n * 4); for (let i = 0; i < n; i++) w[i * 4 + 1] = 255; m.geometry.setAttribute('aW', new THREE.BufferAttribute(w, 4, true)); m.material = terrainMat; group.add(m);
  }

  // ---------------- Spiti citadel (Team 2)
  putG('Spiti_Citadel', 106, 17.9, -3, 0, (b, g) => {
    const Hs = [0xffffff, 0xf2ddd0, 0xffe9d6]; const tower = (x, z, w, d, h, y = 0, o = {}) => {
      const tp = 1 - h * .011, P = SQ.map(([a, c]) => [a * w / 2, c * d / 2]), st = o.white ? { l: 'snow', s: .3, c: 0xf6dfc2, k: 1.35 } : { ...MUD, c: Hs[(x * 3 + z | 0) & 1], k: 1.1 }; b.loft(P, [[-1.5, 1.02], [h, tp]], st, x, y, z);
      const W = w * tp, D = d * tp, band = { l: 'thatch', s: .8, c: 0x7a2f22, k: .8 }; b.box(W + .16, .9, D + .16, x, y + h - .5, z, band); b.box(W + .5, .2, D + .5, x, y + h + .4, z, DARK); for (const [a, c, u, v] of [[W + .1, .4, 0, D / 2], [W + .1, .4, 0, -D / 2], [.4, D + .1, W / 2, 0], [.4, D + .1, -W / 2, 0]]) b.box(a, .7, c, x + u, y + h + .6, z + v, st);
      const fl = Math.floor(h / 3.3); for (let f = 0; f < fl; f++) { const wy = y + 1.5 + f * 3.3; if (f === 0 && h > 5 && !o.low) continue; const DS = o.door ?? ''; const e = 1 - (wy - y) * .011; for (const [n, L2, ax] of [[Math.round(w / 2.7), w, 0], [Math.round(d / 2.7), d, 1]]) for (let i = 0; i < n; i++) for (const s of [-1, 1]) { if (f === 0 && DS === (ax ? s > 0 ? 'E' : 'W' : s > 0 ? 'S' : 'N')) continue; const u = ((i + .5) / n - .5) * L2 * .88, v = s * (ax ? w : d) / 2 * e; b.at(ax ? x + v : x + u, wy, ax ? z + u : z + v, ax ? Math.PI / 2 : 0, () => { b.box(1.3, 1.75, .3, 0, -.15, 0, HOLE); b.prop('window', 0, -.02, s * .13, 1.12, 1.08, s > 0 ? 0 : Math.PI); b.box(1.7, .16, .75, 0, 1.6, 0, WOOD); b.box(1.9, .1, .95, 0, 1.76, 0, { ...MUD, k: 1.2 }); }); } }
      if (o.door) { const k = { S: 0, E: 1, N: 2, W: 3 }[o.door], q = (k & 1 ? w : d) / 2, big = o.gold, dw = big ? 2.5 : 1.75, dh = big ? 3.1 : 2.42; b.at(x + [0, q, 0, -q][k], y + .25, z + [q, 0, -q, 0][k], k * Math.PI / 2, () => { // front door: stone step, painted jambs, wooden lintel and a little roof
        const red = { l: 'thatch', s: .8, c: 0x7a2f22, k: .8 }; b.box(dw + 1.1, .18, 1.5, 0, 0, .45, SLATE); b.box(dw + .1, dh, .5, 0, .18, -.17, HOLE); for (const s of [-1, 1]) b.box(.26, dh + .1, .6, s * (dw / 2 + .1), .18, -.06, red); b.prop(big ? 'temple' : 'house', 0, .18, .1, 1, 1); b.box(dw + .7, .24, .7, 0, dh + .2, -.02, DARK); for (let i = -2; i <= 2; i++) b.box(.13, .14, .95, i * dw * .25, dh + .44, .05, WOOD); b.box(dw + 1, .12, 1.15, 0, dh + .58, .05, { ...MUD, k: 1.2 }); }); }
      for (const [u, v] of [[-1, -1], [1, 1], [1, -1], [-1, 1]]) if (o.gold) { g.cyl(.24, .24, 1.1, x + u * W * .47, y + h + 1.2, z + v * D * .47, {}, 12); kalash(g, x + u * W * .47, y + h + 2.2, z + v * D * .47, .4); }
      if (R() < .5) { const lx = x + W * .25; for (const s of [-.3, .3]) b.beam([lx + s, y + h - 2.6, z + D / 2 + 1.2], [lx + s, y + h + 1.7, z + D / 2 + .1], .06, WOOD); for (let i = 0; i < 9; i++) b.beam([lx - .3, y + h - 2.2 + i * .45, z + D / 2 + 1.1 - i * .115], [lx + .3, y + h - 2.2 + i * .45, z + D / 2 + 1.1 - i * .115], .04, WOOD); }
    };
    b.box(41, .5, 31, 0, -.25, 0, { l: 'redsoil', s: .16 }); b.box(18, .16, 15, -9.5, .25, 7, { ...PAVE, c: 0xe0b498 });
    tower(10, -8, 16, 12, 17, 0, { gold: 1, door: 'S' }); tower(11, -8.5, 10, 8, 6, 17, { gold: 1, low: 1 }); tower(-3, -10.5, 11, 8, 11, 0, { door: 'S' }); tower(17, 3, 9, 11, 11, 0, { door: 'W' }); tower(-12, -11, 8, 7, 7, 0, { door: 'S' }); tower(5.5, 1, 6, 6, 7, 0, { white: 1, low: 1, door: 'W' }); tower(16, 11.6, 9, 6.5, 7); tower(19.5, -14, 7, 6, 13); tower(8, 12.8, 6, 4.5, 4.4, 0, { low: 1, door: 'N' }); tower(-18.4, -13, 4.6, 4.6, 9.5, 0, { door: 'S' });
    // golden gompa roof
    b.box(6.4, 2, 5.4, 11, 23.5, -8.5, { ...MUD, c: 0x9a3524 }); g.loft(SQ, [[0, 4.4], [.2, 4.4], [1.5, 2], [2.4, 1.2], [2.6, 1.2], [3.3, .15]], {}, 11, 25.4, -8.5); kalash(g, 11, 28.5, -8.5, .8);
    // walls and gate
    const wall = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0); b.box(1.2, 4.6, l, (x0 + x1) / 2, -1.6, (z0 + z1) / 2, MUD, ry); b.box(1.6, .22, l + .2, (x0 + x1) / 2, 3, (z0 + z1) / 2, DARK, ry); b.box(1.35, .3, l + .1, (x0 + x1) / 2, 3.2, (z0 + z1) / 2, { ...MUD, k: 1.15 }, ry); }; wall(-20, 15, 20, 15); wall(20, 15, 20, -15); wall(-20, 15, -20, 11.5); wall(-20, 4.4, -20, -10.6);
    for (const z of [11.6, 4.3]) { b.loft(SQ, [[-1.5, 1.35], [5.2, 1.1], [5.2, 1.35], [5.6, 1.35]], MUD, -20, 0, z); g.cyl(.2, .2, .8, -20, 5.6, z, {}, 10); } b.box(1.7, .55, 9.2, -20, 5.2, 8, DARK); b.box(2.4, .22, 10, -20, 5.75, 8, WOOD); for (const [z, o] of [[5.44, -.12], [10.46, Math.PI * 0 + .12]]) b.prop('gate', -19.2, .02, z, 1, 1.0, o);
    // chortens
    const ch = (x, z, s) => both(b, x, .2, z, 0, () => { const W = { l: 'snow', s: .3, c: 0xfff4e6, k: 1.45 }; b.loft(SQ, [[0, 2.5], [.6, 2.5], [.6, 2.1], [1.6, 2.1], [1.6, 2.4], [1.9, 2.4], [1.9, 1.9], [2.3, 1.9], [2.3, 1.6], [2.7, 1.6]], W); b.lathe([[1.2, 0], [1.4, .3], [1.62, 1.4], [1.5, 2], [.9, 2.4], [0, 2.5]], 0, 2.7, 0, W, 24); b.box(1, .6, 1, 0, 5.1, 0, W); for (let i = 0; i < 9; i++) g.cyl(.4 - i * .035, .44 - i * .035, .2, 0, 5.7 + i * .24, 0, {}, 14); g.cyl(.55, .4, .16, 0, 7.9, 0, {}, 14); kalash(g, 0, 8.05, 0, .4); }, s); ch(-24.5, -11.5, 1.25); ch(-28.5, -8, .8); ch(-24.6, -4.6, .7);
  }, { r: 27 });

  // ---------------- Himalayan pass
  for (const [x, z, r, h, n] of [[-68, -58, 3, 3.5, 8], [3, -86, 3.4, 3.8, 8]]) putG('Pass_Chhatri', x, ground(x, z) - .25, z, .3, (b, g) => chhatri(b, g, r, h, GREY, n), { snow: .9, r: 6 });
  put('Pass_Cairns', 0, 0, 0, 0, b => { for (const [x, z] of [[-47, -47], [-56, -31], [18, -84], [-74, -48]]) { let y = ground(x, z) - .2, s = 1.1; for (let i = 0; i < 6; i++) { b.at(x + (R() - .5) * .2, y, z, R() * 6, () => b.add(new THREE.DodecahedronGeometry(s, 0).scale(1, .42, .9).translate(0, s * .4, 0), { l: 'rock', s: .4 })); y += s * .68; s *= .8; } blocks.push([x, z, 2]); } }, { snow: .5, r: 0 });

  // ---------------- Himachali houses (kath-kuni) and grove huts
  const house = (b, w, d, st = 0) => { // stone + timber courses, overhanging gallery, slate gable
    b.box(w + 1, 1.4, d + 1, 0, -.7, 0, SLATE); for (let i = 0; i < 5; i++) { b.box(w, .42, d, 0, .7 + i * .62, 0, SLATE); b.box(w + .22, .2, d + .22, 0, 1.12 + i * .62, 0, WOOD); } b.prop('house', 0, .7, d / 2 + .06, 1.02, 1); b.box(1.9, .2, .62, 0, 3.14, d / 2 + .1, WOOD);
    const y = 3.8; b.box(w + 2.6, .24, d + 2.6, 0, y, 0, DARK); b.box(w - .1, 2.5, d - .1, 0, y + .2, 0, WOOD); const X = w / 2 + 1.15, Z = d / 2 + 1.15; for (const [a, c, n] of [[1, 0, Math.round(w / 1.8)], [0, 1, Math.round(d / 1.8)]]) for (let i = 0; i <= n; i++) for (const s of [-1, 1]) b.box(.18, 2.5, .18, a ? (i / n * 2 - 1) * X : s * X, y + .2, a ? s * Z : (i / n * 2 - 1) * Z, DARK); for (const s of [-1, 1]) { for (const h of [.35, .6, .95]) { b.box(2 * X, h > .9 ? .14 : .1, .12, 0, y + .2 + h, s * Z, WOOD); b.box(.12, h > .9 ? .14 : .1, 2 * Z, s * X, y + .2 + h, 0, WOOD); } for (let i = 0; i < 3; i++) b.prop('window', (i - 1) * w * .3, y + .85, s * (d / 2 - .06), 1.05, .95, s > 0 ? 0 : Math.PI); }
    b.gableEnd(w + 1, d * .36, d + 2, 0, y + 2.7, 0, WOOD); b.gable(w + 4.4, d * .42, d + 4.4, 0, y + 2.45, 0, { l: 'shingle', s: .36 }, .32); b.box(w + 4.8, .3, .5, 0, y + 2.5 + d * .42, 0, DARK);
  };
  for (const [x, z, w, d, ry] of [[-74, 46, 10, 7.5, .5], [-89, 33, 7.5, 6, -.35], [-68, 65, 7.5, 6, .95]]) put('Himachali_House', x, ground(x, z), z, ry, b => house(b, w, d), { snow: .95, r: 9.5 });
  const hut = (b, w, d) => { b.box(w + .8, 1.2, d + .8, 0, -.7, 0, SLATE); b.box(w, 2.7, d, 0, .5, 0, { l: 'snow', s: .3, c: 0xc79b66 }); b.box(w + .06, .8, d + .06, 0, .5, 0, SLATE); for (const a of [-1, 1]) for (const c of [-1, 1]) b.box(.26, 2.8, .26, a * w / 2, .5, c * d / 2, DARK); b.prop('house', -w * .15, .5, d / 2, .86, .9); b.box(1.5, .16, .36, -w * .15, 2.6, d / 2, WOOD); b.prop('window', w * .28, 1.35, d / 2, 1, .74); for (const s of [-1, 1]) b.prop('window', s * w / 2, 1.35, 0, 1, .74, s * Math.PI / 2); for (let i = 0; i < 3; i++) b.box(.2, 2.3, .2, (i - 1) * w * .48, .4, d / 2 + 1.5, WOOD); b.box(w, .16, .16, 0, 2.65, d / 2 + 1.5, WOOD); b.gableEnd(w, d * .42, d, 0, 3.2, 0, { l: 'planks', s: .4 }); b.gable(w + 1.8, d * .52, d + 3.6, 0, 2.75, 0, { l: 'thatch', s: .36 }, .55); b.gable(w + 1.2, d * .16, d * .5, 0, 2.95 + d * .39, 0, { l: 'thatch', s: .4, k: .85 }, .3); for (let i = -2; i <= 2; i++) b.beam([i * w * .22, 3.3 + d * .52, -.8], [i * w * .22, 3.3 + d * .52, .8], .08, WOOD); };
  for (const [x, z, w, d, ry] of [[70, 45, 7, 5, -.6], [58, 57, 6, 4.6, .5], [76, 58, 6.4, 5, -1.1], [67, 67, 6, 4.6, 2.7], [82, 47, 5, 4, -1.4]]) put('Grove_Hut', x, ground(x, z) + .1, z, ry, b => hut(b, w, d), { r: 6.4 });
  put('Grove_Details', 0, 0, 0, 0, b => {
    const ring = []; for (let i = 0; i <= 40; i++) { const a = -.5 + i / 40 * 4.3; ring.push([69 + Math.cos(a) * 19.5, 56 + Math.sin(a) * 17]); } for (let i = 1; i < ring.length; i++) { const [x, z] = ring[i - 1], [X, Z] = ring[i]; if (pathD((x + X) / 2, (z + Z) / 2) < 1.4) continue; const y = Math.min(ground(x, z), ground(X, Z)); b.box(.75, 1.7, Math.hypot(X - x, Z - z) + .3, (x + X) / 2, y - .5, (z + Z) / 2, SLATE, Math.atan2(X - x, Z - z)); b.box(.95, .16, Math.hypot(X - x, Z - z) + .3, (x + X) / 2, y + 1.2, (z + Z) / 2, COURT, Math.atan2(X - x, Z - z)); }
    b.at(68, ground(68, 56), 56, 0, () => { b.lathe([[1.5, 0], [1.5, 1], [1.2, 1], [1.2, .3], [0, .3]], 0, 0, 0, SLATE, 18); for (const s of [-1, 1]) b.box(.2, 2.8, .2, s * 1.3, 0, 0, WOOD); b.beam([-1.5, 2.3, 0], [1.5, 2.3, 0], .1, WOOD); b.gable(3.2, .8, 2.4, 0, 2.6, 0, { l: 'thatch', s: .5 }, .2); }); blocks.push([68, 56, 2.5]);
    for (const [x, z] of [[62, 62], [73, 50], [64, 49]]) b.at(x, ground(x, z), z, R() * 3, () => { for (let i = 0; i < 3; i++) for (let j = 0; j < 4 - i; j++) b.beam([-1, .2 + i * .34, (j + i * .5) * .38], [1, .2 + i * .34, (j + i * .5) * .38], .18, { l: 'bark', s: .6 }, 8); });
    b.at(53, 0, 40, 0, () => { }); // reserved
  }, { r: 0 });

  // ---------------- stairs along routes
  put('Route_Stairs', 0, 0, 0, 0, b => { for (const q of PATHS) for (const i of q.stairs) stairs(b, q.pts[i], q.pts[i + 1], q.w + .8, q.pts[i][0] > 60 ? { ...COURT, c: 0xd6a88a } : COURT); }, { r: 0, snow: 0 });

  // ---------------- bridges
  for (const q of BRIDGES) put(q.rope ? 'Rope_Bridge' : 'Bridge', 0, 0, 0, 0, b => {
    const A = new THREE.Vector3(...q.a), D = new THREE.Vector3(...q.b).sub(A), len = Math.hypot(D.x, D.z), ry = Math.atan2(D.x, D.z), n = Math.round(len / (q.rope ? .5 : .42)), at = t => [A.x + D.x * t, A.y + D.y * t + 4 * q.rise * t * (1 - t), A.z + D.z * t], sx = Math.cos(ry), sz = -Math.sin(ry), off = (t, s, h) => { const p = at(t); return [p[0] + sx * s, p[1] + h, p[2] + sz * s]; }; const w = q.w;
    for (let i = 0; i < n; i++) { const t = (i + .5) / n, p = at(t), sl = Math.atan2(D.y + 4 * q.rise * (1 - 2 * t), len); if (q.rope && R() < .04) continue; b.at(p[0], p[1], p[2], ry, () => b.add(new THREE.BoxGeometry(w + (R() - .5) * .16, .13, len / n * .92), { ...WOOD, k: .7 + R() * .5 }), 1, -sl, q.rope ? (R() - .5) * .05 : 0); }
    const seg = q.rope ? 26 : 14; for (let i = 0; i < seg; i++) for (const s of [-1, 1]) { const t0 = i / seg, t1 = (i + 1) / seg; if (q.rope) { b.beam(off(t0, s * w / 2, 1.15), off(t1, s * w / 2, 1.15), .06, ROPE, 5); b.beam(off(t0, s * w / 2, .6), off(t1, s * w / 2, .6), .04, ROPE, 5); b.beam(off(t0, s * w * .45, -.1), off(t1, s * w * .45, -.1), .07, ROPE, 5); b.beam(off(t0, s * w / 2, -.1), off(t0, s * w / 2, 1.15), .035, ROPE, 4); b.beam(off(t0, s * w / 2, 1.15), off(t1, s * w / 2, -.1), .025, ROPE, 4); } else { b.beam(off(t0, s * w * .5, 1.12), off(t1, s * w * .5, 1.12), .11, DARK, 6); b.beam(off(t0, s * w * .5, .62), off(t1, s * w * .5, .62), .07, DARK, 6); b.beam(off(t0, s * w * .42, -.35), off(t1, s * w * .42, -.35), .28, DARK, 6); } }
    if (q.rope) for (const t of [0, 1]) for (const s of [-1, 1]) { const p = off(t, s * w * .62, -1.2); b.box(.42, 3.6, .42, ...p, DARK, ry); b.box(1, 1.4, 1, p[0], p[1], p[2], SLATE, ry); }
    else { const m = Math.round(len / 2.6); for (let i = 0; i <= m; i++) for (const s of [-1, 1]) { const p = off(i / m, s * w * .5, -.4); b.box(.24, 1.85, .24, ...p, DARK, ry); b.loft(SQ, [[0, .17], [.2, .03]], DARK, p[0], p[1] + 1.85, p[2]); } for (const t of [0, 1]) { const p = at(t), k = t ? -1 : 1; b.at(p[0], p[1], p[2], ry, () => { b.box(w + 1.4, 5, 3.4, 0, -5.12, k * .2, SLATE); for (const s of [-1, 1]) { b.box(.8, 2, .8, s * (w / 2 + .35), -.2, 0, COURT); b.loft(SQ, [[0, .52], [.14, .52], [.5, .06]], COURT, s * (w / 2 + .35), 1.8, 0); } }); } for (const t of [.27, .73]) for (const s of [-1, 1]) { const p = off(t, s * w * .4, -.3); b.beam(p, [p[0], -3, p[2]], .3, DARK, 8); } }
  }, { r: 0, snow: q.rope ? .35 : (q.a[0] < -24 && q.b[0] < -10 ? .25 : 0) });

  blocks.push([-3, 52, 8.5], ...STALLS.map(q => [...q, 4.6]), ...TENTS.map(q => [q[0], q[1], 4])); // keep plants off the ghat, bazaar and camp
  // ---------------- prayer flags
  const fl = (a, c, sag) => flags.push([a, c, sag]); const G = (x, z, h) => [x, ground(x, z) + h, z];
  put('Flag_Poles', 0, 0, 0, 0, b => { const pole = (x, z, h, gnd = 1) => { const y = ground(x, z); b.beam([x, y - .5, z], [x, y + h, z], .13, WOOD, 7, .07); return [x, y + h - .1, z]; };
    const a = pole(-80, -16, 8), d = pole(-106, 8, 8); fl(a, [-98, 32, -9], 3); fl([-98, 32, -9], d, 4); const e = pole(-60, -34, 7), f = pole(-44, -36, 7), h = pole(-66, -52, 7); fl(e, f, 2); fl(e, h, 2); fl(f, [-41.6, 29.5, -52.6], 1.5); const i = pole(-42, -26, 5), j = [...cl(-23, -58)]; fl(i, [j[0], 23, j[1]], 7); const k = pole(10, -90, 7), l = pole(-6, -72, 6); fl(k, l, 2); const m = pole(-64, 52, 6), n = pole(-52, 62, 6), o = pole(-80, 60, 6); fl(m, n, 1.6); fl(m, o, 1.8); const p = pole(80, -9, 8), r = pole(76, -26, 7); fl(p, r, 2.4); fl(p, [96, 32, -14], 3); fl(r, [82, 24, -16], 2);
    for (const [a, c, s] of flags) for (let i = 0; i < 14; i++) { const q = t => [mix(a[0], c[0], t), mix(a[1], c[1], t) - 4 * s * t * (1 - t), mix(a[2], c[2], t)]; b.beam(q(i / 14), q((i + 1) / 14), .025, ROPE, 4); } }, { r: 0 });
  const gm = gold.mesh('Gold_Finials', goldMat); group.add(gm);
  const pr = await buildProps(props); group.add(pr.group); updates.push(pr.bells.update);
  return { group, updates, blocks, fires, spawns, flags, lamps, bells: pr.bells };
}
