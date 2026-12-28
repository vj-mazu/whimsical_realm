import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { loadLayers, uTime } from './materials.js';
import { loadSky } from './sky.js';
import { buildTerrain, loadTerrain, ground, hydroTexture } from './terrain.js';
import { buildWater } from './water.js';
import { MAP, POINTS, SUN } from './layout.js';
import { buildStructures } from './structures.js';
import { buildScenery, preload } from './scenery.js';
import { makePost } from './post.js';
import { lite } from './materials.js';
import { makeWalk } from './walk.js';
import { installHaze } from './haze.js';
import { buildRocks } from './rocks.js';
import { buildLife } from './life.js';
import { makeDaytime } from './daytime.js';
import { setupUI } from './ui.js';

export const VIEWS = { // name: [camera, target]
  overview: [[2, 78, 160], [6, 27, -30]], top: [[4, 250, 1], [4, 0, 0]], banyan: [[-14, 27, 14], [17, 23, -30]], kedarnath: [[-62, 24, 26], [-95, 17, -8]],
  pass: [[-28, 44, 2], [-50, 25, -46]], kailash: [[72, 34, -14], [102, 36, -72]], citadel: [[66, 36, 36], [108, 24, -4]], grove: [[34, 20, 74], [62, 7, 34]],
  ghat: [[-16, 7, 38], [-2, 1.5, 53]], bazaar: [[53, 11, 44], [41, 7, 49]], trishul: [[4, 36, -72], [17, 35, -87]],
  waterwheel: [[10, 9, 64], [27, 4, 50]], ford: [[27, 9, 90], [27, 2, 64]],
  river: [[-22, 8, 57], [16, 5, 24]], court: [[-32, 20, 44], [-6, 10, 6]], ropebridge: [[-10, 38, -40], [-30, 26, -66]], village: [[-34, 17, 62], [-68, 9, 34]], waterfall: [[-21, 13, -14], [-40, 13, -39]],
};
const q = new URLSearchParams(location.search), bar = document.getElementById('bar'), msg = document.getElementById('msg');
const step = (t, p) => { msg.textContent = t; bar.style.width = p + '%'; return new Promise(r => setTimeout(r, 0)); };
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(lite ? .72 : Math.min(devicePixelRatio, 1.5)); renderer.setSize(innerWidth, innerHeight); document.body.prepend(renderer.domElement);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.58;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, .4, 1600);
const controls = new MapControls(camera, renderer.domElement); Object.assign(controls, { enableDamping: true, dampingFactor: .07, maxPolarAngle: 1.5, minDistance: 8, maxDistance: 260, zoomToCursor: true });
let tween; const setView = (n, now) => { const v = VIEWS[n]; if (!v) return; const p = new THREE.Vector3(...v[0]), t = new THREE.Vector3(...v[1]); if (n === 'overview' && camera.aspect < 1.6) p.sub(t).multiplyScalar(Math.min(1.7, 1.6 / camera.aspect)).add(t);
  if (now) { camera.position.copy(p); controls.target.copy(t); controls.update(); tween = null; } else tween = { p0: camera.position.clone(), t0: controls.target.clone(), p, t, k: 0 }; };
renderer.domElement.addEventListener('pointerdown', () => tween = null); renderer.domElement.addEventListener('wheel', () => tween = null, { passive: true });

async function init() {
  let done = 0; const tick = () => step('Loading materials', 5 + ++done / 32 * 40);
  scene.fog = new THREE.FogExp2(0x9dbde4, .0008); await Promise.all([loadSky(scene), loadTerrain(), loadLayers(renderer, tick), preload()]);
  scene.environmentIntensity = .95;
  
  const sun = new THREE.DirectionalLight(0xffd9ab, 5.2); sun.position.set(...SUN); sun.target.position.set(5, 0, -5); sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -165, right: 165, top: 135, bottom: -135, near: 10, far: 420 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .12; scene.add(sun, sun.target);
  await step('Shaping the Himalaya', 50); scene.add(buildTerrain());
  await step('Filling the rivers', 60); installHaze(); scene.add(buildWater(hydroTexture()));
  await step('Building temples', 68); const st = await buildStructures(); scene.add(st.group);
  await step('Planting forests', 78); const sc = await buildScenery(st); scene.add(sc.group, buildRocks(st)); const life = buildLife(st); scene.add(life.group); const day = makeDaytime({ renderer, scene, sun });
  await step('Warming up', 92); const post = makePost(renderer, scene, camera); setView(q.get('view') || 'overview', true);
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
  const updates = [...st.updates, ...sc.updates, ...life.updates], walk = makeWalk({ scene, camera, controls, canvas: renderer.domElement }), ui = setupUI({ walk, day, VIEWS, setView, scene, controls, camera }), clock = new THREE.Timer(); await post.compile();
  if (q.get('time')) day.set(q.get('time'), true); let acc = 0, frames = 0, last = 0; // lowers resolution if the average over 60 frames is slow
  const frame = now => {
    clock.update(now); const dt = Math.min(.05, clock.getDelta()); uTime.value += dt;
    if (tween) { tween.k = Math.min(1, tween.k + dt / 1.6); const e = tween.k * tween.k * (3 - 2 * tween.k); camera.position.lerpVectors(tween.p0, tween.p, e); controls.target.lerpVectors(tween.t0, tween.t, e); if (tween.k === 1) tween = null; }
    if (walk.on) walk.update(dt); else { const t = controls.target, cx = THREE.MathUtils.clamp(t.x, MAP.x0 + 30, MAP.x1 - 30), cz = THREE.MathUtils.clamp(t.z, MAP.z0 + 30, MAP.z1 - 25); camera.position.x += cx - t.x; camera.position.z += cz - t.z; t.x = cx; t.z = cz;
    controls.update(); const g = Math.max(0, ground(camera.position.x, camera.position.z)) + 1.7; if (camera.position.y < g) camera.position.y = g; }
    for (const u of updates) u(uTime.value, dt, camera); day.update(dt); ui.update(); post.render();
    const ms = now - last; last = now; if (ms < 250) { acc += ms; if (++frames === 60) { if (acc / 60 > 22 && !q.has('fixed') && (post.scenePass.ao || renderer.getPixelRatio() > .6)) { if (post.scenePass.ao && acc / 60 > 30) post.scenePass.ao = false; else renderer.setPixelRatio(Math.max(.6, renderer.getPixelRatio() * .88)); post.setSize(innerWidth, innerHeight); } acc = frames = 0; } }
  };
  renderer.setAnimationLoop(frame); addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); post.setSize(innerWidth, innerHeight); });
  await step('Ready', 100); document.getElementById('load').classList.add('off');
  const gl = renderer.getContext(), ex = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = ex ? gl.getParameter(ex.UNMASKED_RENDERER_WEBGL) : ''; if (/Intel/i.test(gpu) && !/Arc/i.test(gpu) && !sessionStorage.gpuNote) { const n = document.getElementById('note'); n.hidden = false; n.querySelector('button').onclick = () => { n.hidden = true; sessionStorage.gpuNote = 1; }; }
  window.MAPGAME = { walk, post, day, Raycaster: THREE.Raycaster, scene, camera, controls, renderer, setView, POINTS, ground, gpu: ex && gl.getParameter(ex.UNMASKED_RENDERER_WEBGL), ready: true };
}
init().catch(e => { console.error(e); msg.textContent = 'Could not load the map: ' + e.message; });
