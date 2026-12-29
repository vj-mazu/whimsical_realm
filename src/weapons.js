// The melee weapons made in Blender (tools/blender/weapons.py): two files, cut apart into single meshes that sit in the fighters' hands.
import * as THREE from 'three';
import { cutProps } from './props.js';
import { skin } from './hero-model.js';
import { WEAPONS } from './core/combat.js';
const FILES = { weapons: ['katana', 'axe', 'shield', 'dagger', 'cutlass'], forge: ['talwar', 'gada', 'trishul', 'katar'] }, FLIP = { katana: 1, cutlass: 1 }, P = {}, G = {};
// drawn upright with x across the blade; in the hand the tip points along +z and the cutting edge along -y
const turn = f => new THREE.Matrix4().makeBasis(new THREE.Vector3(0, f ? -1 : 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(f ? -1 : 1, 0, 0));
const fileOf = k => FILES.weapons.includes(k) ? 'weapons' : 'forge';
const load = f => P[f] ??= cutProps(f).then(({ geo, m }) => { const mat = skin(new THREE.MeshStandardMaterial({ map: m.map, normalMap: m.normalMap, normalScale: new THREE.Vector2(1, -1), envMapIntensity: 1.15 }), m.roughnessMap); for (const k of FILES[f]) { const g = geo[k]; if (k !== 'shield') g.applyMatrix4(turn(FLIP[k])); g.computeBoundingBox(); G[k] = { g, mat, tip: g.boundingBox.max.z, low: g.boundingBox.min.z }; } return mat; }).catch(e => { P[f] = null; throw e; });
/** the parts of one weapon as ready meshes: { R, L, S } */
export async function weaponParts(key) { const w = WEAPONS[key], out = {}; await Promise.all(Object.values(w.parts).map(p => load(fileOf(p)))); for (const s in w.parts) { const q = G[w.parts[s]], o = new THREE.Mesh(q.g, q.mat); o.name = 'Hero_Weapon'; o.frustumCulled = false; o.receiveShadow = true; o.userData = { tip: q.tip, low: q.low }; out[s] = o; } return out; }
export const preloadWeapons = () => Promise.all(Object.keys(FILES).map(load));
