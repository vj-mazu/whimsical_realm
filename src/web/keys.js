// Which key does what. The player can change every key (Controls page); the choice is saved. Mouse buttons count as keys: Mouse0 left, Mouse1 middle, Mouse2 right.
import { store } from '../platform.js';
/** [action, words, keys it starts with, group] */
export const ACTIONS = [
  ['light', 'Strike (press again for a combo)', ['Mouse0', 'KeyJ'], 'Fight'], ['heavy', 'Heavy blow', ['KeyR', 'Mouse1'], 'Fight'], ['block', 'Block (just in time: parry)', ['Mouse2', 'KeyB'], 'Fight'], ['skill', 'Throw weapon', ['KeyE'], 'Fight'], ['burst', 'Special power', ['KeyQ'], 'Fight'], ['kick', 'Kick (breaks a block)', ['KeyF'], 'Fight'], ['dodge', 'Dodge roll', ['KeyX'], 'Fight'],
  ['fwd', 'Forward', ['KeyW', 'ArrowUp'], 'Move'], ['back', 'Back', ['KeyS', 'ArrowDown'], 'Move'], ['left', 'Left', ['KeyA', 'ArrowLeft'], 'Move'], ['right', 'Right', ['KeyD', 'ArrowRight'], 'Move'], ['jump', 'Jump, climb out of water', ['Space'], 'Move'], ['run', 'Run', ['ShiftLeft', 'ShiftRight'], 'Move'], ['low', 'Crouch', ['KeyC'], 'Move'],
  ['board', 'Score', ['Tab'], 'More'], ['use', 'Ring a bell', ['KeyG'], 'More'], ['view', 'Change view', ['KeyV'], 'More'], ['help', 'Show all controls', ['KeyH'], 'More'], ['sound', 'Sound on or off', ['KeyM'], 'More'],
];
const first = Object.fromEntries(ACTIONS.map(a => [a[0], a[2]])); let now = { ...first }; try { const s = JSON.parse(store.get('keys') ?? '{}'); for (const k in first) if (Array.isArray(s[k]) && s[k].every(c => typeof c === 'string')) now[k] = s[k]; } catch { }
const heard = [], tell = () => { store.set('keys', JSON.stringify(now)); heard.forEach(f => f()); };
export const onkeys = f => heard.push(f), keysOf = a => now[a], does = (a, code) => now[a].includes(code), actionOf = code => Object.keys(now).find(a => now[a].includes(code));
/** gives an action a new first key; whoever had that key gets the old one */
export function bind(a, code) { const had = actionOf(code), old = now[a][0]; if (had === a) return; if (had) now[had] = now[had].map(c => c === code ? old : c); now[a] = [code, ...now[a].slice(1).filter(c => c !== code)]; tell(); }
export function resetKeys() { now = { ...first }; tell(); }
const WORD = { Mouse0: 'Left click', Mouse1: 'Middle click', Mouse2: 'Right click', Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'Right Shift', ControlLeft: 'Ctrl', AltLeft: 'Alt', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Tab: 'Tab', Escape: 'Esc', Enter: 'Enter', Backquote: '`', Minus: '-', Equal: '=', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Backslash: '\\' };
export const word = c => WORD[c] ?? c.replace(/^(Key|Digit|Numpad)/, ''), keyWord = a => word(now[a][0]), SHORT = { 'Left click': 'LMB', 'Right click': 'RMB', 'Middle click': 'MMB' }, keyShort = a => SHORT[keyWord(a)] ?? keyWord(a);
