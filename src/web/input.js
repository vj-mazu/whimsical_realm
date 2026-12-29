// Keys, mouse and fingers. They only call what walk.js offers (ctl, look, act, jump ...), so another platform can bring its own controls. Which key does what: keys.js
import { touch, store } from '../platform.js'; import { does, actionOf } from './keys.js';
export const typing = e => /INPUT|SELECT|TEXTAREA/.test(e.target?.tagName ?? '');
export const unlock = () => { if (document.pointerLockElement) document.exitPointerLock(); };
export function makeInput({ canvas, walk, snd, view }) {
  const held = {}, C = walk.ctl; let drag = null, sens = +(store.get('sens') ?? 1) || 1, off = () => false, onfree = () => { };
  const lock = () => { if (touch) { (async () => { try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation.lock('landscape'); } catch { } })(); return; } try { canvas.requestPointerLock()?.catch?.(() => { }); } catch { } };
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
  if (touch) fingers({ canvas, walk, C, sens: () => sens });
  return { lock, clear, /** mouse speed, 1 = normal */ get sens() { return sens; }, set sens(v) { sens = v; store.set('sens', v); }, /** f() true: a page is open, the game does not listen */ set paused(f) { off = f; }, /** the mouse was set free with Esc */ set onfree(f) { onfree = f; } };
}
/** left half: a stick appears under the thumb, pushed to the edge it sprints. Right half: turn the view. Buttons for the blows. */
function fingers({ canvas, walk, C, sens }) {
  document.body.classList.add('touch'); const pad = document.getElementById('touch'), stick = document.getElementById('stick'), knob = stick.firstElementChild, R = 52; let mv = null, lk = null;
  const stop = () => { mv = null; C.f = C.s = 0; C.run = false; stick.hidden = true; };
  walk.onenter(() => { stop(); lk = null; pad.querySelector('[data-a=board]').classList.remove('open'); }); canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => { if (!walk.on || e.pointerType === 'mouse') return; e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch { } if (e.clientX < innerWidth * .45 && !mv) { mv = { id: e.pointerId, x: e.clientX, y: e.clientY }; stick.hidden = false; stick.style.transform = `translate(${mv.x}px,${mv.y}px)`; knob.style.transform = ''; } else if (!lk) lk = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  canvas.addEventListener('pointermove', e => { if (mv?.id === e.pointerId) { let x = (e.clientX - mv.x) / R, y = (e.clientY - mv.y) / R; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } knob.style.transform = `translate(${x * R}px,${y * R}px)`; const dead = d < .16; C.f = dead ? 0 : -y; C.s = dead ? 0 : x; C.run = d > 1.15 && C.f > .3; } else if (lk?.id === e.pointerId) { walk.look((e.clientX - lk.x) * .0062 * sens(), (e.clientY - lk.y) * .0062 * sens()); lk.x = e.clientX; lk.y = e.clientY; } });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { if (mv?.id === e.pointerId) stop(); if (lk?.id === e.pointerId) lk = null; });
  addEventListener('blur', () => { stop(); lk = null; });
  const board = pad.querySelector('[data-a=board]'), hold = { block: 'block' }, tap = { board: () => board.classList.toggle('open', C.board = !C.board), jump: () => walk.jump() };
  for (const b of [...pad.querySelectorAll('button[data-a]')]) { const a = b.dataset.a; b.addEventListener('contextmenu', e => e.preventDefault());
    b.addEventListener('pointerdown', e => { e.preventDefault(); if (!walk.on) return; b.classList.add('on'); if (hold[a]) { try { b.setPointerCapture(e.pointerId); } catch { } C[hold[a]] = true; } else if (tap[a]) tap[a](); else walk.act(a); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { b.classList.remove('on'); if (hold[a]) C[hold[a]] = false; }); }
  document.getElementById('tip').addEventListener('pointerdown', () => walk.ring());
}
