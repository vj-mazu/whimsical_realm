// The melee weapons made in Blender (tools/blender/weapons.py): three files, cut apart into single meshes that sit in the fighters' hands.
import * as THREE from 'three';
import { cutProps } from './props.js';
import { skin } from './hero-model.js'; import { lighter } from './lod.js'; import { tiny } from './materials.js';
import { WEAPONS } from './core/combat.js';
const FILES = { weapons: ['katana', 'axe', 'shield', 'dagger', 'cutlass'], forge: ['talwar', 'gada', 'trishul', 'katar'], armory: ['khanda', 'parashu', 'bhala', 'dhanush', 'chakram', 'arrow', 'knife', 'stone'], archery: ['warbow', 'firearrow', 'quiver'] }, FLIP = { katana: 1, cutlass: 1 }, P = {}, G = {};
// drawn upright with x across the blade; in the hand the tip points along +z and the cutting edge along -y
const turn = f => new THREE.Matrix4().makeBasis(new THREE.Vector3(0, f ? -1 : 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(f ? -1 : 1, 0, 0));
const fileOf = k => Object.keys(FILES).find(f => FILES[f].includes(k));
const load = f => P[f] ??= cutProps(f).then(async ({ geo, m }) => { const mat = skin(new THREE.MeshStandardMaterial({ map: m.map, normalMap: m.normalMap, normalScale: new THREE.Vector2(1, -1), envMapIntensity: 1.15 }), m.roughnessMap); for (const k of FILES[f]) { const g = tiny && !/arrow/.test(k) ? await lighter(geo[k], .3, .02) : geo[k]; if (k !== 'shield' && k !== 'quiver') g.applyMatrix4(turn(FLIP[k])); g.computeBoundingBox(); G[k] = { g, mat, mask: m.roughnessMap, tip: g.boundingBox.max.z, low: g.boundingBox.min.z }; } return mat; }).catch(e => { P[f] = null; throw e; });
/** the parts of one weapon as ready meshes: { R, L, S, B }: right hand, left hand, shield arm, back */
export async function weaponParts(key) { const w = WEAPONS[key], out = {}; await Promise.all([...Object.values(w.parts), ...w.arrow ? [w.arrow] : []].map(p => load(fileOf(p)))); for (const s in w.parts) { const q = G[w.parts[s]], o = new THREE.Mesh(q.g, q.mat); o.name = 'Hero_Weapon'; o.frustumCulled = false; o.receiveShadow = true; o.userData = { tip: q.tip, low: q.low, mask: q.mask }; out[s] = o; if (w.hold === 'bow' && s === 'L') await string(o, w.arrow); } return out; }
/** the string of a bow and the arrow on it. In the hand the tips are at +-z and the archer stands at +y */
const cord = new THREE.CylinderGeometry(.0022, .0022, 1, 5).rotateX(Math.PI / 2).translate(0, 0, .5), cordM = new THREE.MeshStandardMaterial({ color: 0xf1e6cf, roughness: .8 });
async function string(o, kind = 'arrow') {
  await load(fileOf(kind)); skin(cordM, null); const p = o.geometry.attributes.position; let hi = 0, lo = 0; for (let i = 0; i < p.count; i++) { if (p.getZ(i) > p.getZ(hi)) hi = i; if (p.getZ(i) < p.getZ(lo)) lo = i; }
  const A = new THREE.Vector3().fromBufferAttribute(p, hi), B = new THREE.Vector3().fromBufferAttribute(p, lo), a = new THREE.Mesh(cord, cordM), b = new THREE.Mesh(cord, cordM), q = G[kind], arrow = new THREE.Mesh(q.g, q.mat), y = (A.y + B.y) / 2, n = new THREE.Vector3(), d = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  for (const m of [a, b, arrow]) { m.name = 'Hero_Weapon'; m.frustumCulled = false; m.receiveShadow = true; o.add(m); } arrow.rotation.x = Math.PI / 2;
  const put = (m, s) => { d.copy(n).sub(s); m.position.copy(s); m.scale.set(1, 1, d.length()); m.quaternion.setFromUnitVectors(Z, d.normalize()); };
  o.userData.bow = { y, set(k, on) { n.set(0, y + k * .42, 0); put(a, A); put(b, B); arrow.visible = on; arrow.position.set(0, n.y + q.low, 0); } }; o.userData.bow.set(0, false);
}
/** what flies through the air: a mesh with its tip towards +z */
export async function shotMesh(k, wep) { const n = { arrow: WEAPONS[wep]?.arrow ?? 'arrow', knife: 'knife', stone: 'stone', disc: 'chakram', spear: wep === 'trishul' ? 'trishul' : 'bhala', axe: wep === 'parashu' ? 'parashu' : 'axe' }[k]; await load(fileOf(n)); const q = G[n], o = new THREE.Mesh(q.g, q.mat); o.name = 'Hero_Shot'; o.frustumCulled = false; o.receiveShadow = true; o.layers.set(1); return o; }
export const preloadWeapons = () => Promise.all(Object.keys(FILES).map(load));
