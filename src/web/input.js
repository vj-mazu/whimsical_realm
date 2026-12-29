// Keys, mouse and fingers. They only call what walk.js offers (ctl, look, act, jump ...), so another platform can bring its own controls.
import { touch } from '../platform.js';
export const typing = e => /INPUT|SELECT|TEXTAREA/.test(e.target?.tagName ?? '');
export const unlock = () => { if (document.pointerLockElement) document.exitPointerLock(); };
export function makeInput({ canvas, walk, snd, view }) {
  const held = {}, C = walk.ctl; let mouseBlock = false, drag = null;
  const lock = () => { if (touch) { (async () => { try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation.lock('landscape'); } catch { } })(); return; } try { canvas.requestPointerLock()?.catch?.(() => { }); } catch { } };
  const sync = () => { const h = (...k) => k.some(x => held[x]); C.f = h('KeyW', 'ArrowUp') - h('KeyS', 'ArrowDown'); C.s = h('KeyD', 'ArrowRight') - h('KeyA', 'ArrowLeft'); C.run = h('ShiftLeft', 'ShiftRight'); C.low = h('KeyC'); C.block = h('KeyB') || mouseBlock; C.board = h('Tab'); }, clear = () => { for (const k in held) held[k] = false; mouseBlock = false; sync(); };
  walk.onenter(clear);
  // ---- mouse
  canvas.addEventListener('pointerdown', e => { if (!walk.on) return; snd?.start(); if (e.pointerType === 'mouse' && document.pointerLockElement !== canvas) { lock(); drag = [e.clientX, e.clientY]; } });
  // buttons one by one: pointer events would not report the left button while the right one is held
  canvas.addEventListener('mousedown', e => { if (!walk.on || document.pointerLockElement !== canvas) return; if (e.button === 0) walk.act('light'); if (e.button === 1) { walk.act('heavy'); e.preventDefault(); } if (e.button === 2) { mouseBlock = true; sync(); } }); addEventListener('mouseup', e => { if (e.button === 2) { mouseBlock = false; sync(); } }); canvas.addEventListener('contextmenu', e => walk.on && e.preventDefault());
  addEventListener('pointerup', () => drag = null); const cap = v => Math.max(-200, Math.min(200, v));
  addEventListener('pointermove', e => { if (!walk.on || e.pointerType !== 'mouse') return; if (document.pointerLockElement === canvas) walk.look(cap(e.movementX) * .0021, cap(e.movementY) * .0021); else if (drag) { walk.look((e.clientX - drag[0]) * .004, (e.clientY - drag[1]) * .004); drag = [e.clientX, e.clientY]; } });
  canvas.addEventListener('wheel', e => { if (walk.on) walk.zoom(Math.exp(Math.sign(e.deltaY) * .12)); }, { passive: true });
  // ---- keys
  const ACT = { KeyQ: 'kick', KeyR: 'heavy', KeyX: 'dodge', KeyJ: 'light', KeyK: 'kick', KeyL: 'heavy' };
  addEventListener('keydown', e => { if (!walk.on || typing(e)) return; if (e.code === 'Escape' && !document.pointerLockElement && !walk.fighting) return walk.leave(); held[e.code] = true; sync(); if (/Space|Arrow|Tab/.test(e.code)) e.preventDefault(); if (e.repeat) return; if (e.code === 'Space') walk.jump(); if (ACT[e.code]) walk.act(ACT[e.code]); if (e.code === 'KeyE') walk.ring(); if (e.code === 'KeyH') view.help(); if (e.code === 'KeyV') walk.turnView(); if (e.code === 'KeyT') walk.back(); });
  addEventListener('keyup', e => { if (held[e.code]) { held[e.code] = false; sync(); } }); addEventListener('blur', clear);
  if (touch) fingers({ canvas, walk, C });
  return { lock };
}
/** left half: a stick appears under the thumb, pushed to the edge it sprints. Right half: turn the view. Buttons for the blows. */
function fingers({ canvas, walk, C }) {
  document.body.classList.add('touch'); const pad = document.getElementById('touch'), stick = document.getElementById('stick'), knob = stick.firstElementChild, R = 52; let mv = null, lk = null;
  const stop = () => { mv = null; C.f = C.s = 0; C.run = false; stick.hidden = true; };
  walk.onenter(() => { stop(); lk = null; pad.querySelector('[data-a=board]').classList.remove('open'); }); canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => { if (!walk.on || e.pointerType === 'mouse') return; e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch { } if (e.clientX < innerWidth * .45 && !mv) { mv = { id: e.pointerId, x: e.clientX, y: e.clientY }; stick.hidden = false; stick.style.transform = `translate(${mv.x}px,${mv.y}px)`; knob.style.transform = ''; } else if (!lk) lk = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  canvas.addEventListener('pointermove', e => { if (mv?.id === e.pointerId) { let x = (e.clientX - mv.x) / R, y = (e.clientY - mv.y) / R; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } knob.style.transform = `translate(${x * R}px,${y * R}px)`; const dead = d < .16; C.f = dead ? 0 : -y; C.s = dead ? 0 : x; C.run = d > 1.15 && C.f > .3; } else if (lk?.id === e.pointerId) { walk.look((e.clientX - lk.x) * .0062, (e.clientY - lk.y) * .0062); lk.x = e.clientX; lk.y = e.clientY; } });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { if (mv?.id === e.pointerId) stop(); if (lk?.id === e.pointerId) lk = null; });
  addEventListener('blur', () => { stop(); lk = null; });
  const board = pad.querySelector('[data-a=board]'), hold = { block: 'block' }, tap = { board: () => board.classList.toggle('open', C.board = !C.board), jump: () => walk.jump(), bell: () => walk.ring() };
  for (const b of [...pad.querySelectorAll('button[data-a]')]) { const a = b.dataset.a; b.addEventListener('contextmenu', e => e.preventDefault());
    b.addEventListener('pointerdown', e => { e.preventDefault(); if (!walk.on) return; b.classList.add('on'); if (hold[a]) { try { b.setPointerCapture(e.pointerId); } catch { } C[hold[a]] = true; } else if (tap[a]) tap[a](); else walk.act(a); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { b.classList.remove('on'); if (hold[a]) C[hold[a]] = false; }); }
  document.getElementById('tip').addEventListener('pointerdown', () => walk.ring());
}
