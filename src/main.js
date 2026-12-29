import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { loadLayers, uTime } from './materials.js';
import { loadSky } from './sky.js';
import { buildTerrain, loadTerrain, ground, hydroTexture } from './terrain.js';
import { buildWater } from './water.js';
import { MAP, POINTS, SUN, NAME } from './layout.js';
import { makePost } from './post.js';
import { lite } from './materials.js';
import { makeWalk } from './walk.js';
import { installHaze } from './haze.js';
import { makeDaytime } from './daytime.js';
import { setupUI } from './web/ui.js';
import { makeFx } from './fx.js';
import { makeHeroes } from './hero.js';
import { makeFight } from './fight.js';
import { preloadWeapons } from './weapons.js';
import { makeSound } from './sound.js';
import { option, has, idle, touch, onServerPc, gpuName, weakGpu } from './platform.js';
import { makeHud } from './web/hud.js';
import { makeInput, unlock } from './web/input.js';
import { lodUpdate, split } from './lod.js';

const { preload, build, VIEWS, LABELS, TITLE } = await (NAME === 'badami' ? import('./badami.js') : import('./himalaya.js'));
const bar = document.getElementById('bar'), msg = document.getElementById('msg');
const step = (t, p) => { msg.textContent = t; bar.style.width = p + '%'; return new Promise(r => setTimeout(r, 0)); };
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(lite ? (touch ? Math.min(devicePixelRatio, 2) * .55 : .72) : Math.min(devicePixelRatio, 1.5)); renderer.setSize(innerWidth, innerHeight); document.body.prepend(renderer.domElement);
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
  await step(TITLE, 50); scene.add(await buildTerrain());
  await step('Filling the water', 60); installHaze(); scene.add(buildWater(hydroTexture()));
  const st = await build(step); st.objects.forEach(split); scene.add(...st.objects); const day = makeDaytime({ renderer, scene, sun });
  await step('Warming up', 92); const post = makePost(renderer, scene, camera); setView(option('view') || 'overview', true);
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
  const snd = makeSound(camera), bells = st.bells ?? null, fx = makeFx(scene), heroes = makeHeroes({ scene, renderer, camera, fx, target: post.scenePass.rt, snd }); if (bells) bells.snd = snd; snd.setFires(st.fires);
  const updates = st.updates, view = makeHud({ unlock }), walk = makeWalk({ view, scene, camera, controls, canvas: renderer.domElement, heroes, fx, snd, bells }), fight = makeFight({ walk, heroes, fx, snd, scene, camera, map: NAME, view }), input = makeInput({ canvas: renderer.domElement, walk, snd, view }), ui = setupUI({ input, heroes, walk, snd, fight, map: NAME, day, VIEWS, LABELS, setView, scene, controls, camera }), clock = new THREE.Timer(); await Promise.all([post.compile(), heroes.first()]);
  if (option('time')) day.set(option('time'), true); let acc = 0, frames = 0, last = 0; // lowers resolution if the average over 60 frames is slow
  const frame = now => {
    clock.update(now); const dt = Math.min(.05, clock.getDelta()); uTime.value += dt;
    if (tween) { tween.k = Math.min(1, tween.k + dt / 1.6); const e = tween.k * tween.k * (3 - 2 * tween.k); camera.position.lerpVectors(tween.p0, tween.p, e); controls.target.lerpVectors(tween.t0, tween.t, e); if (tween.k === 1) tween = null; }
    if (walk.on) { walk.update(dt); fx.update(dt, renderer.domElement.height); } else { const t = controls.target, cx = THREE.MathUtils.clamp(t.x, MAP.x0 + 30, MAP.x1 - 30), cz = THREE.MathUtils.clamp(t.z, MAP.z0 + 30, MAP.z1 - 25); camera.position.x += cx - t.x; camera.position.z += cz - t.z; t.x = cx; t.z = cz;
    controls.update(); const g = Math.max(0, ground(camera.position.x, camera.position.z)) + 1.7; if (camera.position.y < g) camera.position.y = g; }
    for (const u of updates) u(uTime.value, dt, camera); lodUpdate(camera); day.update(dt); ui.update(); snd.update(dt, walk.on ? walk.pos : null); post.render();
    const ms = now - last; last = now; if (ms < 250) { acc += ms; if (++frames === 60) { if (acc / 60 > 22 && !has('fixed') && (post.scenePass.ao || renderer.getPixelRatio() > .6)) { if (post.scenePass.ao && acc / 60 > 30) post.scenePass.ao = false; else renderer.setPixelRatio(Math.max(.6, renderer.getPixelRatio() * .88)); post.setSize(innerWidth, innerHeight); } acc = frames = 0; } }
  };
  renderer.setAnimationLoop(frame); addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); post.setSize(innerWidth, innerHeight); });
  await step('Ready', 100); document.getElementById('load').classList.add('off');
  if (weakGpu && !touch && onServerPc && !sessionStorage.gpuNote) { const n = document.getElementById('note'); n.hidden = false; n.querySelector('button').onclick = () => { n.hidden = true; sessionStorage.gpuNote = 1; }; }
  setTimeout(async () => { await heroes.rest(); await preloadWeapons(); await new Promise(r => idle(() => { walk.warm(); r(); })); }, 1200); // so that Play starts at once
  window.MAPGAME = { frame, heroes, fight, snd, bells, fx, walk, post, day, Raycaster: THREE.Raycaster, scene, camera, controls, renderer, setView, POINTS, ground, gpu: gpuName, ready: true };
}
init().catch(e => { console.error(e); msg.textContent = 'Could not load the map: ' + e.message; });
