import './web/style.css';
import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { loadLayers, uTime } from './materials.js';
import { loadSky } from './sky.js';
import { buildTerrain, loadTerrain, ground, hydroTexture } from './terrain.js';
import { buildWater } from './water.js';
import { MAP, POINTS, SUN, NAME } from './layout.js';
import { makePost } from './post.js';
import { lite, tiny, fine } from './materials.js';
import { makeWalk } from './walk.js';
import { installHaze } from './haze.js';
import { makeDaytime } from './daytime.js';
import { setupUI } from './web/ui.js';
import { makeFx } from './fx.js';
import { makeHeroes } from './hero.js';
import { makeFight } from './fight.js';
import { makeSound } from './sound.js';
import { option, has, idle, store, phone, gpuName, reload } from './platform.js'; import { makeShow } from './show.js';
import { makeHud } from './web/hud.js'; import { makeProgress } from './core/upgrades.js';
import { makeInput, unlock } from './web/input.js';
import { lodUpdate, split, slim, fade, rest } from './lod.js';

const { preload, build, VIEWS, LABELS, TITLE } = await (NAME === 'badami' ? import('./badami.js') : NAME === 'hampi' ? import('./hampi.js') : import('./himalaya.js'));
const bar = document.getElementById('bar'), msg = document.getElementById('msg');
const step = (t, p) => { msg.textContent = `${t} ${Math.round(p)}%`; bar.style.width = p + '%'; return new Promise(r => setTimeout(r, 0)); };
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: tiny ? 'default' : 'high-performance' });
const sharp = () => Math.min(devicePixelRatio, 2, Math.sqrt((tiny ? fine ? 1.7e6 : 1e6 : lite ? 1.75e6 : 4.2e6) / (innerWidth * innerHeight))); /* the picture is always finished at the screen's own sharpness; only the world behind the fighters is drawn smaller when the graphics chip is slow */ renderer.setPixelRatio(sharp()); renderer.setSize(innerWidth, innerHeight); document.body.prepend(renderer.domElement); renderer.domElement.addEventListener('webglcontextrestored', reload); // phones may take the graphics memory away
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.58;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, .4, 1600);
const controls = new MapControls(camera, renderer.domElement); Object.assign(controls, { enableDamping: true, dampingFactor: .07, maxPolarAngle: 1.5, minDistance: 8, maxDistance: 260, zoomToCursor: true });
let tween; const setView = (n, now) => { const v = VIEWS[n]; if (!v) return; const p = new THREE.Vector3(...v[0]), t = new THREE.Vector3(...v[1]); if (n === 'overview' && camera.aspect < 1.6) p.sub(t).multiplyScalar(Math.min(1.7, 1.6 / camera.aspect)).add(t);
  if (now) { camera.position.copy(p); controls.target.copy(t); controls.update(); tween = null; } else tween = { p0: camera.position.clone(), t0: controls.target.clone(), p, t, k: 0 }; };
renderer.domElement.addEventListener('pointerdown', () => tween = null); renderer.domElement.addEventListener('wheel', () => tween = null, { passive: true });

/** keeps the game smooth: the world behind the fighters gets smaller when frames are late, and larger again when there is time to spare */
function makePace(post) {
  if (tiny) { const top = fine ? .9 : .75; let acc = 0, n = 0, good = 0, wait = 8; return (ms, want) => { if (ms > 250 || document.hidden) { acc = n = 0; return; } acc += ms; if (++n < 60) return; const a = acc / n; acc = n = 0; if (a > want * 1.12) { good = 0; if (post.scale > .46) { wait = Math.min(60, wait * 2); post.scale = Math.max(.45, post.scale - .08); } } else if (post.scale < top && ++good >= wait) { good = 0; post.scale = Math.min(top, post.scale + .05); } }; } // phones: a steady speed; the picture behind the fighters gives way first
  const lo = lite ? .5 : .7, hi = lite ? .85 : 1; let acc = 0, n = 0, skip = 90, good = 0, wait = 4, slow = false;
  return ms => { if (ms > 250 || document.hidden) { skip = 30; acc = n = 0; return; } if (skip > 0) { skip--; return; } acc += ms; if (++n < 45) return; const a = acc / n; acc = n = 0;
    if (slow) { if (a < 20) slow = false; else if (a > 36.5) { good = 0; wait = Math.min(40, wait * 2); if (post.scale > lo) post.scale = Math.max(lo, post.scale - .06); skip = 15; } else if (a < 34.6 && post.scale < hi && ++good >= wait) { good = 0; post.scale = Math.min(hi, post.scale + .04); skip = 15; } return; }
    if (a > 28 && !post.ao && post.scale < lo + .01) { slow = true; good = 0; wait = 2; return; } // a weak chip: 30 steady pictures a second, and the time left over goes into sharpness
    if (a > 21) { good = 0; if (post.ao && a > 30) post.ao = false; else if (post.scale > lo + .01) { wait = Math.min(40, wait * 2); post.scale = Math.max(lo, post.scale * (a > 30 ? .82 : .91)); skip = 15; } }
    else if (a < 17.6 && post.scale < hi && ++good >= wait) { good = 0; post.scale = Math.min(hi, post.scale + .05); skip = 15; } };
}

async function init() {
  let done = 0; const tick = () => step('Loading materials', 5 + ++done / 32 * 40);
  scene.fog = new THREE.FogExp2(0x9dbde4, .0008); await Promise.all([loadSky(scene), loadTerrain(), loadLayers(renderer, tick), preload()]);
  scene.environmentIntensity = .95;
  
  const sun = new THREE.DirectionalLight(0xffd9ab, 5.2); sun.position.set(...SUN); sun.target.position.set(5, 0, -5); sun.castShadow = true;
  sun.shadow.mapSize.setScalar(tiny ? 2048 : 4096); Object.assign(sun.shadow.camera, { left: -165, right: 165, top: 135, bottom: -135, near: 10, far: 420 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .12; scene.add(sun, sun.target);
  await step(TITLE, 50); scene.add(await buildTerrain());
  await step('Filling the water', 60); installHaze(); scene.add(buildWater(hydroTexture()));
  const st = await build(step); for (const o of st.objects) { await slim(o); split(o); fade(o); } rest(); scene.add(...st.objects); const day = makeDaytime({ renderer, scene, sun });
  await step('Warming up', 92); const post = makePost(renderer, scene, camera); setView(option('view') || 'overview', true);
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
  const snd = makeSound(camera), bells = st.bells ?? null, fx = makeFx(scene), heroes = makeHeroes({ scene, renderer, camera, fx, target: post.target, snd }); if (bells) bells.snd = snd; snd.setFires(st.fires);
  const updates = st.updates, view = makeHud({ unlock }), progress = makeProgress(store), walk = makeWalk({ view, scene, camera, controls, canvas: renderer.domElement, heroes, fx, snd, bells }), fight = makeFight({ walk, heroes, fx, snd, scene, camera, map: NAME, view, progress }), input = makeInput({ canvas: renderer.domElement, walk, snd, view }), show = makeShow({ heroes, walk, camera, fx }), clock = new THREE.Timer(); await Promise.all([post.compile(), heroes.first()]); const ui = setupUI({ input, heroes, walk, snd, fight, map: NAME, day, LABELS, setView, camera, view, show, progress });
  if (option('time')) day.set(option('time'), true); let last = 0; const pace = makePace(post);
  const calm = () => ui.frozen ? 8 : +(store.get('fps') ?? (phone || tiny ? 30 : 0)); let due = 0; // pictures a second, 0: as many as the screen shows. This is what keeps a phone cool
  const frame = now => {
    const cap = has('fixed') ? 0 : calm(); if (cap) { if (now < due - 3) return; due = Math.max(due + 1000 / cap, now + 500 / cap); }
    clock.update(now); const dt = Math.min(.05, clock.getDelta()); uTime.value += dt;
    if (tween) { tween.k = Math.min(1, tween.k + dt / 1.6); const e = tween.k * tween.k * (3 - 2 * tween.k); camera.position.lerpVectors(tween.p0, tween.p, e); controls.target.lerpVectors(tween.t0, tween.t, e); if (tween.k === 1) tween = null; }
    if (walk.on) { if (!ui.frozen) { walk.update(dt); fx.update(dt, renderer.domElement.height); } } else if (show.on) show.update(dt); else { const t = controls.target, cx = THREE.MathUtils.clamp(t.x, MAP.x0 + 30, MAP.x1 - 30), cz = THREE.MathUtils.clamp(t.z, MAP.z0 + 30, MAP.z1 - 25); camera.position.x += cx - t.x; camera.position.z += cz - t.z; t.x = cx; t.z = cz;
    controls.update(); const g = Math.max(0, ground(camera.position.x, camera.position.z)) + 1.7; if (camera.position.y < g) camera.position.y = g; }
    for (const u of updates) u(uTime.value, dt, camera); lodUpdate(camera); day.update(dt); ui.update(); snd.update(dt, walk.on ? walk.pos : null); post.render();
    if (!has('fixed')) if (!ui.frozen) pace(now - last, 1000 / (cap || 60)); last = now;
  };
  renderer.setAnimationLoop(frame); addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setPixelRatio(sharp()); renderer.setSize(innerWidth, innerHeight); post.setSize(); });
  await step('Ready', 100); clearInterval(window.tipTimer); ui.ready(); document.getElementById('load').classList.add('off'); setTimeout(() => idle(() => walk.warm()), 900); // so that a fight starts at once
  window.MAPGAME = { frame, ui, input, progress, show, heroes, fight, snd, bells, fx, walk, post, day, Raycaster: THREE.Raycaster, scene, camera, controls, renderer, setView, POINTS, ground, gpu: gpuName, ready: true };
}
init().catch(e => { console.error(e); msg.textContent = 'Could not load the map: ' + e.message; });
