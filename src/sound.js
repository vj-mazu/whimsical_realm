// Sound: short effects with a place in the world, and surroundings (rivers, falls, wind, birds) that follow the player. Starts on the first click or key, as browsers require.
import * as THREE from 'three'; import { store, newAudio } from './platform.js';
import { riverD, SOUND } from './layout.js';
import { uNight } from './materials.js';
const SETS = { kai: 3, agni: 3, vajra: 3, slam: 3, stone: 4, grass: 4, plate: 4, wade: 3, stroke: 4, cut: 3, punch: 3, crush: 3, clash: 3, whoosh: 3, breath: 3 }, ONE = ['land', 'splash', 'out', 'draw_kai', 'draw_agni', 'draw_vajra', 'bell_big', 'bell_small', 'ko', 'gong', 'win'], LOOPS = ['river', 'stream', 'birds', 'wind', 'fire'];
const FALLS = SOUND.falls, WHEEL = SOUND.wheel, sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function makeSound(camera) {
  const buf = {}, last = {}, loops = {}, f = new THREE.Vector3(), base = import.meta.env.BASE_URL + 'sounds/', log = []; let ctx, master, at = {}, muted = store.get('muted') === '1', vol0 = +(store.get('vol') ?? .8), fire = [], playing = false, t = 0;
  async function load(n) { try { const r = await fetch(base + n + '.ogg'); if (!r.ok) throw new Error(r.status); buf[n] = await ctx.decodeAudioData(await r.arrayBuffer()); if (LOOPS.includes(n)) loop(n); } catch (e) { console.warn('sound', n, e.message); } }
  function loop(n) { const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = buf[n]; s.loop = true; g.gain.value = 0; s.connect(g).connect(p).connect(master); s.start(0, Math.random() * s.buffer.duration); loops[n] = { g, p, v: 0 }; }
  function start() { // call from a click or key press
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; } ctx = newAudio(); if (!ctx) return; master = ctx.createGain(); master.gain.value = muted ? 0 : vol0; const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 8; lim.attack.value = .002; lim.release.value = .16; master.connect(lim).connect(ctx.destination);
    fetch(base + 'at.json').then(r => r.json()).then(j => at = j).catch(() => { }); for (const n in SETS) for (let i = 1; i <= SETS[n]; i++) load(n + '_' + i); ONE.forEach(load); LOOPS.forEach(load);
  }
  /** o: vol, rate, pos (place in the world; none = at the player), hit = seconds from now at which the loudest moment should fall */
  function play(name, o = {}) {
    if (!ctx || ctx.state !== 'running') return; let n = name; if (SETS[name]) { let i; do i = 1 + Math.random() * SETS[name] | 0; while (i === last[name] && SETS[name] > 1); last[name] = i; n = name + '_' + i; } const b = buf[n]; if (!b) return;
    let vol = o.vol ?? 1, out = master, pan = 0, wet = 22000; if (o.pos) { f.copy(o.pos).sub(camera.position); const d = f.length(), R = o.near ?? 6; vol *= d < R ? 1 : (R / d) ** 1.25; if (vol < .004) return; pan = f.applyQuaternion(camera.quaternion.clone().invert()).x / (d + 2) * .8; wet = 20000 / (1 + d * .06); }
    const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(), rate = (o.rate ?? 1) * (1 + (Math.random() - .5) * (o.vary ?? .1)); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; p.pan.value = pan; s.connect(g); if (wet < 15000) { const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = wet; g.connect(l).connect(p); } else g.connect(p); p.connect(out);
    const peak = (at[n] ?? 0) / rate, w = o.hit === undefined ? 0 : o.hit - peak; s.start(ctx.currentTime + Math.max(0, w), Math.max(0, -w) * rate); log.push([n, +(performance.now() / 1000).toFixed(3), +vol.toFixed(2)]); if (log.length > 60) log.shift();
  }
  const set = (n, v, pan = 0) => { const l = loops[n]; if (!l) return; l.v = v; l.g.gain.setTargetAtTime(v, ctx.currentTime, .35); l.p.pan.setTargetAtTime(pan, ctx.currentTime, .2); };
  return {
    start, play, log, get ctx() { return ctx; }, get loaded() { return Object.keys(buf).length; }, get levels() { return Object.fromEntries(Object.entries(loops).map(([k, l]) => [k, +l.v.toFixed(3)])); }, get muted() { return muted; }, /** 0..1 */ get volume() { return muted ? 0 : vol0; }, set volume(v) { vol0 = v; store.set('vol', v); this.mute(v <= 0); }, setFires(a) { fire = a; },
    mute(b = !muted) { muted = b; store.set('muted', b ? '1' : '0'); if (ctx) master.gain.setTargetAtTime(b ? 0 : vol0, ctx.currentTime, .05); return muted; },
    /** surroundings, a few times a second. pos: the player, or null in the map view */
    update(dt, pos) {
      if (!ctx || (t += dt) < .2) return; t = 0; if (!pos) { if (playing) for (const n of LOOPS) set(n, 0); playing = false; return; } playing = true;
      const side = (x, y, z) => { f.set(x, y, z).sub(camera.position); const d = f.length(); return [d, f.applyQuaternion(camera.quaternion.clone().invert()).x / (d + 4) * .7]; };
      const [rd] = riverD(pos.x, pos.z); let fd = 1e9, fp = 0; for (const p of FALLS) { const [d, q] = side(...p); if (d < fd) { fd = d; fp = q; } } const [wd, wp] = side(...WHEEL), fall = 1 / (1 + (fd / 11) ** 2), near = sm(38, 0, rd) ** 1.6;
      set('river', Math.min(1, near * .34 + fall * .95), fall > near * .4 ? fp : 0); set('stream', Math.min(.7, near * .16 + .75 / (1 + (wd / 7) ** 2)), wp); set('wind', .05 + .3 * sm(...SOUND.high, pos.y)); set('birds', .2 * (1 - uNight.value) * sm(...SOUND.birds, pos.y)); let a = 1e9, b = 0; for (const p of fire) { const [d, q] = side(p[0], p[1], p[2]); if (d < a) { a = d; b = q; } } set('fire', a > 40 ? 0 : .8 / (1 + (a / 3.2) ** 2), b);
    } };
}
