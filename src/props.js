// Doors, windows, the citadel gate and the temple bells, made in Blender (tools/blender/props.py). One file holds them all, each on its own bone; here they are cut apart, placed, and the bells can be rung.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Builder } from './builder.js'; import { tiny } from './materials.js'; import { picture } from './tex.js'; import { lighter, lightest, farther, cells } from './lod.js';
const V = THREE.Vector3;
/** one Blender file with many pieces, each on its own bone: cut apart into { name: geometry } */
export async function cutProps(file) {
  const base = import.meta.env.BASE_URL + 'models/' + file, tex = (k, srgb) => picture(`${base}_${k}.webp`, { srgb });
  const [g, map, normalMap, orm] = await Promise.all([new GLTFLoader().loadAsync(base + '.glb'), tex('c', true), tex('n'), tex('m')]); let sk; g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (o.isSkinnedMesh) sk = o; });
  const m = new THREE.MeshStandardMaterial({ map, normalMap, normalScale: new THREE.Vector2(1, -1), roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, envMapIntensity: 1.1 }), G = sk.geometry, P = G.attributes.position, N = G.attributes.normal, U = G.attributes.uv, S = G.attributes.skinIndex, W = G.attributes.skinWeight, I = G.index, out = {};
  const bone = i => { let b = 0; for (let k = 1; k < 4; k++) if (W.getComponent(i, k) > W.getComponent(i, b)) b = k; return S.getComponent(i, b); };
  for (let f = 0; f < I.count; f += 3) { const b = sk.skeleton.bones[bone(I.getX(f))], q = out[b.name] ??= { p: [], n: [], u: [], ix: [], map: new Map(), x: b.getWorldPosition(new V()).x }; for (let k = 0; k < 3; k++) { const i = I.getX(f + k); let j = q.map.get(i); if (j === undefined) { j = q.p.length / 3; q.map.set(i, j); q.p.push(P.getX(i) - q.x, P.getY(i), P.getZ(i)); q.n.push(N.getX(i), N.getY(i), N.getZ(i)); q.u.push(U.getX(i), U.getY(i)); } q.ix.push(j); } }
  const geo = {}; for (const k in out) { const q = out[k], o = geo[k] = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(q.n, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(q.u, 2)); o.setIndex(q.ix); }
  return { geo, m };
}
/** carved stone (tools/blender/heritage.py, hampi.py), as many copies as the temples ask for; each piece is taken from the first file that has it. files: [[name, tint]]. Pillars also stop the player (see body.js) */
export async function buildCarved(list, files = [['heritage', [1.32, 1.24, 1.16]]]) {
  const kits = await Promise.all(files.map(async ([f, c]) => { const q = await cutProps(f); q.m.color.setRGB(...c); return q; })), geo = {}, mat = {}, group = new THREE.Group(), by = {}; group.name = 'Carved'; for (const q of kits) for (const k in q.geo) if (!geo[k]) { geo[k] = q.geo[k]; mat[k] = q.m; } for (const o of list) (by[o.kind] ??= []).push(o.m);
  for (const k in by) { if (!geo[k]) { console.warn('no carving', k); continue; } const rough = tiny && !/guardian|couple|nataraja|vishnu|elephant/.test(k), lo = await lightest(await lighter(geo[k], rough ? Math.min(.16, 800 * 3 / (geo[k].index?.count ?? 1e5)) : .16, rough ? .08 : .04, rough ? ['Permissive'] : [])); for (const c of cells(by[k], x => [x.elements[12], x.elements[14]], 32)) { const o = new THREE.InstancedMesh(geo[k], mat[k], c.length); c.forEach((x, i) => o.setMatrixAt(i, x)); o.name = /pillar/.test(k) ? 'Carved_Pillar' : 'Carved_' + k; o.castShadow = !/jali|ganas|beasts|kudu|towergods/.test(k); o.receiveShadow = true; group.add(farther(o, lo)); } }
  return group;
}
export async function buildProps(list) {
  const { geo, m } = await cutProps('props'), group = new THREE.Group(), by = {}, bells = [], p = new V(), q = new THREE.Quaternion(), s = new V(); group.name = 'Props'; for (const o of list) (by[o.kind] ??= []).push(o.m);
  const inst = (name, g, ms, cast) => { const o = new THREE.InstancedMesh(g, m, ms.length); ms.forEach((x, i) => o.setMatrixAt(i, x)); o.name = name; o.castShadow = !!cast; o.receiveShadow = true; o.computeBoundingSphere(); group.add(o); return o; };
  for (const k of ['temple', 'house', 'window', 'gate']) if (by[k]) { const lo = await lightest(await lighter(geo[k], .2, .03)); for (const c of cells(by[k], x => [x.elements[12], x.elements[14]], 32)) farther(inst('Prop_' + k, geo[k], c, k === 'gate'), lo); }
  { const L = []; for (const x of by.chain ?? []) { x.decompose(p, q, s); const n = Math.max(1, Math.ceil(s.y)), l = s.y / n; for (let i = 0; i < n; i++) L.push(new THREE.Matrix4().compose(new V(p.x, p.y - i * .25 * l, p.z), q, new V(1, l, 1))); } if (L.length) inst('Prop_chain', geo.link, L); }
  // the open gate leaves stop the player like a wall
  const w = new Builder(); for (const x of by.gate ?? []) { x.decompose(p, q, s); const e = new THREE.Euler().setFromQuaternion(q, 'YXZ'); w.at(p.x, p.y, p.z, e.y, () => w.box(2.5, 5, .36, 1.25, 0, 0, {})); } if (by.gate) { const c = w.mesh('Gate_Solid'); c.visible = c.castShadow = false; group.add(c); }
  for (const x of by.bell ?? []) { x.decompose(p, q, s); const o = new THREE.Group(), b = new THREE.Mesh(geo.bell, m), c = new THREE.Mesh(geo.clapper, m); b.name = c.name = 'Temple_Bell'; b.castShadow = b.receiveShadow = true; o.add(b, c); o.position.copy(p); o.quaternion.copy(q); o.scale.setScalar(s.x); group.add(o); bells.push({ o, b, c, s: s.x, a: 0, v: 0, ca: 0, cv: 0, hit: 9, p: p.clone() }); }
  const api = { list: bells, snd: null, near(pos) { let r = null, d = 4.2; for (const b of bells) { const e = Math.hypot(b.p.x - pos.x, b.p.z - pos.z); if (e < d && Math.abs(b.p.y - pos.y) < 6.5) { d = e; r = b; } } return r; },
    ring(pos) { const b = api.near(pos); if (!b || b.hit < .35) return false; b.v += .95 * (b.v < 0 ? -1 : 1); b.cv -= 1.4; b.hit = 0; strike(b, 1); return true; },
    hit(b, f) { b.v += f * (Math.random() < .5 ? -1 : 1); b.hit = 0; strike(b, 1); },
    update(t, dt) { for (const b of bells) { b.hit += dt; const idle = Math.abs(b.a) + Math.abs(b.v) + Math.abs(b.ca) + Math.abs(b.cv) < 2e-3; if (idle) continue; const w2 = 9.8 / (1.3 * b.s + .25); b.v += (-w2 * b.a - b.v * .55) * dt; b.a += b.v * dt; b.cv += (-w2 * 1.5 * b.ca - b.cv * .4) * dt; b.ca += b.cv * dt; const g = b.ca - b.a; if (Math.abs(g) > .3) { const sp = Math.abs(b.cv - b.v); b.ca = b.a + Math.sign(g) * .3; b.cv = b.v - (b.cv - b.v) * .35; if (b.hit > .5 && sp > .5) { b.hit = 0; strike(b, Math.min(.6, sp * .35)); } } b.b.rotation.x = b.a * .5; b.c.rotation.x = b.ca * .8; } } };
  const strike = (b, v) => api.snd?.play(b.s > .8 ? 'bell_big' : 'bell_small', { vol: v * .85, rate: b.s > .8 ? 1 : .55 / b.s * .75 + .25, pos: b.p, near: 9, vary: .004 });
  return { group, bells: api };
}
