// Everything the game writes on the screen during play: health bars, names, score, messages, the row of fighting keys. fight.js and walk.js only call these functions, so another platform can bring its own.
import { touch, store } from '../platform.js';
import { ICON } from './icons.js'; import { keyShort, keyWord, onkeys } from './keys.js'; import { WEAPONS } from '../core/combat.js';
export function makeHud({ unlock }) {
  const $ = id => document.getElementById(id), root = $('fight'), tags = $('tags'), feed = $('feed'), big = $('big'), comboEl = $('combo'), board = $('board'), bars = { me: $('hpme'), foe: $('hpfoe') }, hud = $('hud'), aim = $('aim'), tip = $('tip'), mine = $('mine'), acts = $('acts'), lungs = $('breath'), helpb = $('helpb'), body = document.body.classList; let shown = 0, sayT, onHelp = () => { }, last = '', airNow = '';
  /** x, y: -1..1 across the picture, up is positive */
  const put = (e, x, y, off = 0) => e.style.transform = `translate(-50%,-100%) translate(${(x * .5 + .5) * innerWidth + off}px,${(-y * .5 + .5) * innerHeight}px)`, el = (n, t) => { const e = document.createElement(n); if (t !== undefined) e.textContent = t; return e; }, line = e => { feed.prepend(e); setTimeout(() => e.remove(), 5000); while (feed.children.length > 4) feed.lastChild.remove(); };
  // ---- the fighting keys, always in sight
  const NAMES = { run: 'Sprint', light: 'Strike', heavy: 'Heavy', block: 'Block', kick: 'Kick', dodge: 'Dodge', skill: 'Throw', burst: 'Power' }, shot = () => WEAPONS[gear.wep].skill.shot.k, gear = { hero: 'kai', wep: 'blades' };
  function keys() {
    acts.innerHTML = ['light', 'heavy', 'block', 'kick', 'dodge', 'skill', 'burst'].map(k => `<div class="a${/skill|burst/.test(k) ? ' xl' : ''}" id="a-${k}"><b class="kc">${keyShort(k)}</b><span>${ICON[k === 'skill' ? shot() : k === 'burst' ? gear.hero : k]}${k === 'skill' ? '<em></em>' : ''}</span>${NAMES[k]}</div>`).join(''); helpb.innerHTML = `<b class="kc">${keyWord('help')}</b>All controls`; $('tip').innerHTML = touch ? 'Ring the bell' : `<b class="kc">${keyWord('use')}</b> Ring the bell`;
    if (touch) { const pad = $('tpad'); pad.querySelector('#t-skill') || (pad.innerHTML = ['light', 'heavy', 'block', 'kick', 'dodge', 'jump', 'skill', 'burst', 'run'].map(k => `<button data-a="${k}" id="t-${k}" aria-label="${NAMES[k] ?? 'Jump'}"></button>`).join('')); for (const b of pad.children) { const k = b.dataset.a; b.innerHTML = ICON[k === 'skill' ? shot() : k === 'burst' ? gear.hero : k]; } } last = '';
  } keys(); onkeys(keys); helpb.onclick = () => onHelp();
  const row = r => { const p = el('p'), i = el('img'); i.src = `./hero-${r.hero}.webp`; i.alt = ''; if (r.me) p.className = 'me'; p.append(i, ...[r.name, r.k, r.d, r.dd ?? 0].map(c => el('span', c))); return p; };
  /** a table for each team; also used by the results page */
  const tables = teams => teams.map(t => { const d = el('div'), h = el('h3', t.name); d.className = 'tb'; d.style.setProperty('--t', t.color); h.append(el('span', t.score)); const th = el('p'); th.className = 'th'; th.append(el('i'), ...['', 'KO', 'Falls', 'Damage'].map(c => el('span', c))); d.append(h, th, ...t.rows.map(row)); return d; });
  return {
    touch, tables, set onhelp(f) { onHelp = f; }, help() { onHelp(); }, /** the chosen fighter and weapon changed */ gear(hero, wep) { gear.hero = hero; gear.wep = wep; keys(); },
    /** the player pressed a fighting key */ press(k) { const e = $('a-' + k); if (!e) return; e.classList.add('hit'); setTimeout(() => e.classList.remove('hit'), 130); },
    /** not possible yet */ no(k) { const e = $((touch ? 't-' : 'a-') + k); if (!e) return; e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); },
    // ---- on foot
    /** breath 0..100; the bar shows only when it is not full. water: losing health */ breath(v, tired, water) { const s = water ? 3 : tired ? 2 : v < 99 ? 1 : 0, k = s + ':' + Math.round(v); if (k === airNow) return; airNow = k; lungs.hidden = !s; lungs.className = s > 1 ? 'low' : ''; lungs.style.setProperty('--v', v + '%'); lungs.firstChild.textContent = ['', 'Breath', 'Out of breath', 'Drowning! Get out of the water'][s]; },
    enter(third) { body.add('walking'); hud.hidden = helpb.hidden = false; aim.hidden = third; },
    leave() { body.remove('walking'); lungs.hidden = true; airNow = ''; hud.hidden = helpb.hidden = aim.hidden = tip.hidden = $('look').hidden = true; unlock(); },
    aim(b) { aim.hidden = !b && !body.contains('fighting'); },
    /** every frame: speed m/s, height m, swim, bell: one is in reach */
    walk(dt, fighting, i) { if ((shown += dt) < .12) return; shown = 0; tip.hidden = i.swim || !i.bell(); $('look').hidden = touch || !!document.pointerLockElement || !!$('ui').querySelector('.page'); },
    // ---- fighting
    fight(b) { root.hidden = mine.hidden = acts.hidden = !b; aim.hidden = !b; body.toggle('fighting', b); if (!b) { board.hidden = big.hidden = true; feed.replaceChildren(); $('hurt').style.opacity = 0; } },
    code() { }, /** o: skill 0..1 still to wait, wait in seconds, energy 0..100, color, bow */
    powers(o) { const s = [Math.round(o.skill * 50), Math.ceil(o.wait), Math.round(o.energy), o.bow, o.color].join(); if (s === last) return; last = s; for (const p of ['a-', 't-']) { const k = $(p + 'skill'), u = $(p + 'burst'); if (!k) continue; k.style.setProperty('--cd', o.skill * 100 + '%'); k.classList.toggle('wait', o.wait > 0); const em = k.querySelector('em'); if (em) em.textContent = o.wait > 0 ? Math.ceil(o.wait) : ''; u.style.setProperty('--e', o.energy + '%'); u.style.setProperty('--c', o.color); u.classList.toggle('full', o.energy >= 100); } mine.style.setProperty('--e', o.energy + '%'); mine.style.setProperty('--c', o.color); aim.classList.toggle('bow', o.bow); },
    /** name and health over a fighter */
    tag(name, color) { const e = el('div'); e.append(el('b', name), el('i')); e.style.setProperty('--t', color); e.hidden = true; tags.append(e); return { color(c) { e.style.setProperty('--t', c); }, hp(w) { e.lastChild.style.setProperty('--w', w + '%'); }, at(x, y) { e.hidden = false; put(e, x, y); }, hide() { e.hidden = true; }, remove() { e.remove(); } }; },
    /** a number that floats up */
    pop(text, large) { const e = el('span', text), off = (Math.random() - .5) * 46; e.className = (large ? 'big' : '') + (typeof text === 'string' && !large ? ' word' : ''); if (store.get('numbers') === '0' && typeof text === 'number') e.style.display = 'none'; tags.append(e); return { at(x, y, o) { e.hidden = false; put(e, x, y, off); e.style.opacity = o; }, hide() { e.hidden = true; }, remove() { e.remove(); } }; },
    note(text) { line(el('div', text)); }, kill(a, b) { const e = el('div'), n = p => { const s = el('b', p.name); s.style.color = p.color; return s; }; e.append(n(a), ' ⚔ ', n(b)); line(e); },
    say(a, b, ms) { big.replaceChildren(el('b', a), el('span', b ?? '')); big.hidden = false; clearTimeout(sayT); sayT = setTimeout(() => big.hidden = true, ms); }, hush() { big.hidden = true; },
    combo(n) { comboEl.innerHTML = `<b>${+n}</b>hits`; comboEl.classList.remove('go'); void comboEl.offsetWidth; comboEl.classList.add('go'); }, hurt(v) { $('hurt').style.opacity = v; },
    score(s, clock) { if (s) { $('sc0').textContent = s[0]; $('sc1').textContent = s[1]; } if (clock !== undefined) $('clock').textContent = clock; },
    /** which: me | foe; p: null hides, else { key, hero, name, part, ghost, hp } */
    bar(which, p) { const b = bars[which]; b.hidden = !p; if (!p) return; if (b.dataset.h !== p.key) { b.dataset.h = p.key; b.querySelector('img').src = `./hero-${p.hero}.webp`; b.querySelector('b').textContent = p.name; } b.style.setProperty('--w', p.part * 100 + '%'); b.style.setProperty('--g', p.ghost * 100 + '%'); b.classList.toggle('low', p.part < .3); if (which === 'me') $('hpn').textContent = p.hp; },
    /** teams: [{ name, score, color, rows: [{ me, name, hero, k, d, dd }] }] */
    table(teams) { board.replaceChildren(...tables(teams)); }, board(b) { board.hidden = !b; },
  };
}
