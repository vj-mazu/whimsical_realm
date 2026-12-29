// Loads the characters made in Blender (tools/blender/heroes.py): one body mesh and one face on the same skeleton, with baked colour, relief, roughness, metal and glow.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { uAmb } from './materials.js';
const base = import.meta.env.BASE_URL + 'models/', gl = new GLTFLoader(), tl = new THREE.TextureLoader();
const tex = async (f, srgb) => { const t = await tl.loadAsync(base + f + '.webp'); t.flipY = false; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
const LIGHTS = THREE.ShaderChunk.lights_physical_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );', 'float rawNL=dot(geometryNormal,directLight.direction);float dotNL=mix(saturate(rawNL),smoothstep(-.08,.42,rawNL)*.74,1.-gMet);').replace('directSpecular += irradiance * specularBRDF', 'directSpecular += min(vec3(2.2),saturate(rawNL)*directLight.color*specularBRDF)');
const NONE = { value: 0 };
/** painted-figure shading: soft two-step light on cloth and skin, true reflections on metal, a rim of sky light */
export function skin(m, uM, blink, flash = NONE) {
  m.onBeforeCompile = s => {
    s.uniforms.uL = uAmb; s.uniforms.uF = flash; if (uM) s.uniforms.uM = { value: uM }; if (blink) s.uniforms.uBlink = blink;
    if (blink) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uBlink;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv.x+=uBlink*.5;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uL;uniform float uF;uniform sampler2D uM;float gMet=0.;')
      .replace('#include <roughnessmap_fragment>', uM ? 'vec3 orm=texture2D(uM,vMapUv).rgb;gMet=orm.b;float roughnessFactor=max(.08,orm.g);' : 'vec3 orm=vec3(0.,.6,0.);float roughnessFactor=.6;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMet;')
      .replace('#include <lights_physical_pars_fragment>', LIGHTS)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{float f=1.-saturate(dot(normal,normalize(vViewPosition)));totalEmissiveRadiance+=diffuseColor.rgb*uL*(.07+pow(f,3.5)*.4)*(1.-gMet*.5)+diffuseColor.rgb*orm.r*1.9+vec3(1.,.55,.4)*uF*(.25+f*.9);}');
  };
  m.customProgramCacheKey = () => 'hero' + !!uM + !!blink; return m;
}
/** ink line: back faces pushed out along smoothed normals, constant width on screen, none on glowing parts */
function line(uM) {
  const m = new THREE.MeshBasicMaterial({ color: 0x1a1016, side: THREE.BackSide, fog: true });
  m.onBeforeCompile = s => { if (uM) s.uniforms.uM = { value: uM }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aO;uniform sampler2D uM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 oN=aO;').replace('#include <skinning_vertex>', `#include <skinning_vertex>\n#ifdef USE_SKINNING\nmat4 oM=skinWeight.x*boneMatX+skinWeight.y*boneMatY+skinWeight.z*boneMatZ+skinWeight.w*boneMatW;oN=mat3(oM)*aO;\n#endif\n{vec4 q=modelViewMatrix*vec4(transformed,1.);transformed+=normalize(oN+1e-5)*clamp(-q.z*.0011,.0012,.011)*${uM ? '(1.-textureLod(uM,uv,2.).r*.9)' : '1.'};}`); };
  m.customProgramCacheKey = () => 'heroline' + !!uM; return m;
}
function smoothNormals(g) { // same direction for all corners that share a point, so the ink line has no gaps
  const p = g.attributes.position, n = g.attributes.normal, H = new Map(), k = new Array(p.count), o = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const q = k[i] = Math.round(p.getX(i) * 8e3) + ',' + Math.round(p.getY(i) * 8e3) + ',' + Math.round(p.getZ(i) * 8e3), a = H.get(q) ?? [0, 0, 0]; a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); H.set(q, a); }
  for (let i = 0; i < p.count; i++) { const a = H.get(k[i]), l = Math.hypot(...a) || 1; o[i * 3] = a[0] / l; o[i * 3 + 1] = a[1] / l; o[i * 3 + 2] = a[2] / l; } g.setAttribute('aO', new THREE.BufferAttribute(o, 3));
}
const A = {}; // files are read once, every fighter gets a skeleton of his own
const assets = key => A[key] ??= (async () => {
  const [g, c, n, uM, f, lod] = await Promise.all([gl.loadAsync(base + `hero_${key}.glb`), tex(`hero_${key}_c`, true), tex(`hero_${key}_n`), tex(`hero_${key}_m`), tex(`face_${key}`, true), fetch(base + `hero_${key}_lod.bin`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)]);
  let chains = null, body, face, root; g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (o.userData.chains) chains = JSON.parse(o.userData.chains); if (o.isBone && o.name === 'root') root = o; if (o.isSkinnedMesh) { if (/Face/.test(o.name) || /Face/.test(o.parent?.name)) face = o; else body = o; } });
  smoothNormals(body.geometry); smoothNormals(face.geometry); let low = null; if (lod && lod.byteLength % 4 === 0 && lod.byteLength > 3000) { low = new THREE.BufferGeometry(); for (const k in body.geometry.attributes) low.setAttribute(k, body.geometry.attributes[k]); low.setIndex(new THREE.BufferAttribute(new Uint32Array(lod), 1)); }
  return { c, n, uM, f, chains, body, face, root, low, names: body.skeleton.bones.map(b => b.name), inv: body.skeleton.boneInverses };
})().catch(e => { A[key] = null; throw e; });
/** far: the lighter mesh, for everybody but the player himself */
export async function loadHero(key, far = false) {
  const a = await assets(key), group = new THREE.Group(), B = {}, blink = { value: 0 }, flash = { value: 0 }; group.name = 'Hero'; const root = a.root.clone(true); root.traverse(o => { B[o.name] = o; o.userData = { rest: o.position.clone() }; }); group.add(root); group.updateMatrixWorld(true);
  const sk = new THREE.Skeleton(a.names.map(n => B[n]), a.inv), mat = skin(new THREE.MeshStandardMaterial({ map: a.c, normalMap: a.n, normalScale: new THREE.Vector2(1, -1), envMapIntensity: .85 }), a.uM, null, flash), fm = skin(new THREE.MeshStandardMaterial({ map: a.f, envMapIntensity: .8 }), null, blink, flash), bg = far && a.low || a.body.geometry;
  const add = (g, m) => { const q = new THREE.SkinnedMesh(g, m); q.bind(sk, new THREE.Matrix4()); q.bindMode = 'attached'; q.frustumCulled = q.castShadow = false; q.name = 'Hero_Part'; group.add(q); return q; };
  const b = add(bg, mat); b.receiveShadow = true; add(a.face.geometry, fm).receiveShadow = true; const l = add(bg, line(a.uM)); add(a.face.geometry, line(null));
  return { group, B, body: b, line: l, blink, flash, mat, chains: a.chains, tris: (bg.index.count + a.face.geometry.index.count) / 3, drop() { sk.dispose(); mat.dispose(); fm.dispose(); } };
}
