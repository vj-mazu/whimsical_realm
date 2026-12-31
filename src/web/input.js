// Keys, mouse and fingers. They only call what walk.js offers (ctl, look, act, jump ...), so another platform can bring its own controls. Which key does what: keys.js
import { touch, store, ios } from '../platform.js'; import { does, actionOf } from './keys.js'; import { makeGyro } from '../core/gyro.js';
export const typing = e => /INPUT|SELECT|TEXTAREA/.test(e.target?.tagName ?? '');
export const unlock = () => { if (document.pointerLockElement) document.exitPointerLock(); };
export function makeInput({ canvas, walk, snd, view }) {
  const held = {}, C = walk.ctl; let drag = null, sens = +(store.get('sens') ?? 1) || 1, off = () => false, onfree = () => { };
  const lock = () => { if (touch) { gyro?.ask(); (async () => { try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation.lock('landscape'); } catch { } })(); return; } try { canvas.requestPointerLock()?.catch?.(() => { }); } catch { } };
  const h = a => { for (const c in held) if (held[c] && does(a, c)) return 1; return 0; }, sync = () => { C.f = h('fwd') - h('back'); C.s = h('right') - h('left'); C.run = !!h('run'); C.low = !!h('low'); C.block = !!h('block'); C.board = !!h('board'); }, clear = () => { for (const k in held) held[k] = false; sync(); };
  walk.onenter(clear); const HIT = ['light', 'heavy', 'kick', 'dodge', 'skill', 'burst'];
  const down = code => { held[code] = true; sync(); const a = actionOf(code); if (HIT.includes(a)) { walk.act(a); view.press(a); } else if (a === 'block') view.press(a); else if (a === 'jump') walk.jump(); else if (a === 'use') walk.ring(); else if (a === 'help') view.help(); else if (a === 'view') walk.turnView(); else if (a === 'sound') snd.mute(); }, up = code => { if (held[code]) { held[code] = false; sync(); } };
  // ---- mouse
  canvas.addEventListener('pointerdown', e => { if (!walk.on || off()) return; snd?.start(); if (e.pointerType === 'mouse' && document.pointerLockElement !== canvas) { lock(); drag = [e.clientX, e.clientY]; } });
  // buttons one by one: pointer events would not report the left button while the right one is held
  canvas.addEventListener('mousedown', e => { if (!walk.on || off() || document.pointerLockElement !== canvas) return; down('Mouse' + e.button); e.preventDefault(); }); addEventListener('mouseup', e => up('Mouse' + e.button)); canvas.addEventListener('contextmenu', e => walk.on && e.preventDefault());
  addEventListener('pointerup', () => drag = null); const cap = v => Math.max(-200, Math.min(200, v));
  addEventListener('pointermove', e => { if (!walk.on || e.pointerType !== 'mouse' || off()) return; if (document.pointerLockElement === canvas) walk.look(cap(e.movementX) * .0021 * sens, cap(e.movementY) * .0021 * sens); else if (drag) { walk.look((e.clientX - drag[0]) * .004, (e.clientY - drag[1]) * .004); drag = [e.clientX, e.clientY]; } });
  canvas.addEventListener('wheel', e => { if (walk.on) walk.zoom(Math.exp(Math.sign(e.deltaY) * .12)); }, { passive: true }); let was = false; document.addEventListener('pointerlockchange', () => { const n = document.pointerLockElement === canvas; if (was && !n) { clear(); onfree(); } was = n; });
  // ---- keys
  addEventListener('keydown', e => { if (!walk.on || typing(e) || off()) return; if (/Space|Arrow|Tab|Quote|Slash/.test(e.code)) e.preventDefault(); if (e.repeat || e.code === 'Escape') return; down(e.code); });
  addEventListener('keyup', e => up(e.code)); addEventListener('blur', clear);
  const gyro = touch ? tilt({ walk, off: () => off() }) : null; if (touch) fingers({ canvas, walk, C, sens: () => sens });
  return { /** turning the phone turns the view; null without touch */ gyro, lock, clear, /** mouse speed, 1 = normal */ get sens() { return sens; }, set sens(v) { sens = v; store.set('sens', v); }, /** f() true: a page is open, the game does not listen */ set paused(f) { off = f; }, /** the mouse was set free with Esc */ set onfree(f) { onfree = f; } };
}
/** left half: a stick appears under the thumb, pushed to the edge it sprints; the Sprint button keeps sprinting until it is pressed again, and runs straight ahead by itself while no thumb is on the stick. Right half: turn the view. Buttons for the blows. */
function fingers({ canvas, walk, C, sens }) {
  document.body.classList.add('touch'); const pad = document.getElementById('touch'), stick = document.getElementById('stick'), knob = stick.firstElementChild, R = 52, runb = pad.querySelector('[data-a=run]'); let mv = null, lk = null, sprint = false, edge = false, auto = false;
  const drive = () => { if (!mv) { C.f = auto ? 1 : 0; C.s = 0; } C.run = !!(C.f || C.s) && (sprint || edge); }, stop = () => { mv = null; auto = edge = false; drive(); stick.hidden = true; }, setSprint = b => { auto = b && !mv; runb.classList.toggle('open', sprint = b); runb.setAttribute('aria-pressed', b); drive(); };
  walk.onenter(() => { stop(); setSprint(false); lk = null; pad.querySelector('[data-a=board]').classList.remove('open'); }); canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => { if (!walk.on || e.pointerType === 'mouse') return; e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch { } if (e.clientX < innerWidth * .45 && !mv) { mv = { id: e.pointerId, x: e.clientX, y: e.clientY }; auto = false; C.f = C.s = 0; drive(); stick.hidden = false; stick.style.transform = `translate(${mv.x}px,${mv.y}px)`; knob.style.transform = ''; } else if (!lk) lk = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  canvas.addEventListener('pointermove', e => { if (mv?.id === e.pointerId) { let x = (e.clientX - mv.x) / R, y = (e.clientY - mv.y) / R; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } knob.style.transform = `translate(${x * R}px,${y * R}px)`; const dead = d < .16; C.f = dead ? 0 : -y; C.s = dead ? 0 : x; edge = d > .95 && C.f > .2; drive(); } else if (lk?.id === e.pointerId) { walk.look((e.clientX - lk.x) * .0062 * sens(), (e.clientY - lk.y) * .0062 * sens()); lk.x = e.clientX; lk.y = e.clientY; } });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { if (mv?.id === e.pointerId) stop(); if (lk?.id === e.pointerId) lk = null; });
  addEventListener('blur', () => { stop(); lk = null; });
  const board = pad.querySelector('[data-a=board]'), hold = { block: 'block' }, tap = { board: () => board.classList.toggle('open', C.board = !C.board), jump: () => walk.jump(), run: () => setSprint(!sprint) };
  for (const b of [...pad.querySelectorAll('button[data-a]')]) { const a = b.dataset.a; b.addEventListener('contextmenu', e => e.preventDefault());
    b.addEventListener('pointerdown', e => { e.preventDefault(); if (!walk.on) return; b.classList.add('on'); if (hold[a]) { try { b.setPointerCapture(e.pointerId); } catch { } C[hold[a]] = true; } else if (tap[a]) tap[a](); else walk.act(a); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { b.classList.remove('on'); if (hold[a]) C[hold[a]] = false; }); }
  document.getElementById('tip').addEventListener('pointerdown', () => walk.ring());
}
/** Gyro: off at first. "Reversed" turns the view the other way. state: '' | 'ok' | 'none' (no sensor answers) | 'denied' | 'insecure' (browsers give the sensor only to https pages and apps) */
function tilt({ walk, off }) {
  let on = store.get('gyro') === '1', rev = store.get('gyrodir') === 'rev', speed = +(store.get('gyrospeed') ?? 1.5) || 1.5, state = '', turn = makeGyro(ios), last = 0, live = false, probe = 0, late, asked = false, tell = () => { }; const say = s => { if (s !== state) { state = s; tell(); } };
  const move = e => {
    const r = e.rotationRate, t = performance.now(); if (!r || ![r.alpha, r.beta, r.gamma].some(Number.isFinite)) return; clearTimeout(late); say('ok'); const dt = last ? Math.min(.1, (t - last) / 1000) : 0; last = t;
    if (!walk.on) { if (t > probe) stop(); return; } if (off()) return; const [x, y] = turn(r, e.accelerationIncludingGravity, screen.orientation?.angle ?? window.orientation ?? 0, dt), k = speed * (rev ? -1 : 1); walk.look(x * k, y * k);
  };
  // the sensor runs only while it is needed: that keeps the phone cool
  const stop = () => { if (live) removeEventListener('devicemotion', move); live = false; clearTimeout(late); }, start = () => { if (!on || live) return; if (!isSecureContext) return say('insecure'); live = true; last = 0; turn = makeGyro(ios); probe = performance.now() + 2500; addEventListener('devicemotion', move); clearTimeout(late); late = setTimeout(() => say('none'), 2000); };
  /** iPhones want to be asked, and only after a tap */ const ask = async () => { const D = globalThis.DeviceMotionEvent; if (!on || asked || !D?.requestPermission) return; asked = true; try { if (await D.requestPermission() !== 'granted') { asked = false; stop(); say('denied'); return; } } catch { asked = false; return; } stop(); start(); };
  walk.onenter(start);
  return { ask, get on() { return on; }, set on(b) { on = b; store.set('gyro', b ? '1' : '0'); stop(); state = ''; if (b) { start(); ask(); } }, get reversed() { return rev; }, set reversed(b) { rev = b; store.set('gyrodir', b ? 'rev' : 'normal'); }, get speed() { return speed; }, set speed(v) { speed = v; store.set('gyrospeed', v); }, get state() { return state; }, /** f(): the state changed */ set onstate(f) { tell = f; } };
}
