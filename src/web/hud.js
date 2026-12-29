// Everything the game writes on the screen during play: health bars, names, score, messages. fight.js and walk.js only call these functions, so another platform can bring its own.
export function makeHud({ unlock }) {
  const $ = id => document.getElementById(id), root = $('fight'), tags = $('tags'), feed = $('feed'), big = $('big'), comboEl = $('combo'), board = $('board'), bars = { me: $('hpme'), foe: $('hpfoe') }, hud = $('hud'), keys = $('keys'), aim = $('aim'), tip = $('tip'), body = document.body.classList; let help = 0, shown = 0, sayT;
  /** x, y: -1..1 across the picture, up is positive */
  const put = (e, x, y, off = 0) => e.style.transform = `translate(-50%,-100%) translate(${(x * .5 + .5) * innerWidth + off}px,${(-y * .5 + .5) * innerHeight}px)`, el = (n, t) => { const e = document.createElement(n); if (t !== undefined) e.textContent = t; return e; }, line = e => { feed.prepend(e); setTimeout(() => e.remove(), 5000); while (feed.children.length > 4) feed.lastChild.remove(); };
  return {
    // ---- on foot
    enter(third) { body.add('walking'); hud.hidden = keys.hidden = false; aim.hidden = third; },
    leave() { body.remove('walking'); hud.hidden = keys.hidden = aim.hidden = tip.hidden = true; unlock(); },
    aim(b) { aim.hidden = !b; }, help() { keys.classList.toggle('less'); help = 1e9; },
    /** every frame: speed m/s, height m, swim, bell: one is in reach */
    walk(dt, fighting, i) { const h = fighting ? 14 : 25; if (help < h && (help += dt) >= h) keys.classList.add('less'); if ((shown += dt) < .12) return; shown = 0; tip.hidden = i.swim || !i.bell(); $('sp').textContent = i.speed.toFixed(1); $('el').textContent = i.swim ? '0 m, swimming' : i.height.toFixed(1) + ' m'; },
    // ---- fighting
    fight(b) { root.hidden = !b; body.toggle('fighting', b); if (!b) { board.hidden = big.hidden = true; $('hurt').style.opacity = 0; body.remove('tab'); } },
    code(c) { $('code').textContent = c ?? ''; $('codebox').hidden = !c; },
    /** name and health over a fighter */
    tag(name, color) { const e = el('div'); e.append(el('b', name), el('i')); e.style.setProperty('--t', color); e.hidden = true; tags.append(e); return { color(c) { e.style.setProperty('--t', c); }, hp(w) { e.lastChild.style.setProperty('--w', w + '%'); }, at(x, y) { e.hidden = false; put(e, x, y); }, hide() { e.hidden = true; }, remove() { e.remove(); } }; },
    /** a number that floats up */
    pop(text, large) { const e = el('span', text), off = (Math.random() - .5) * 40; if (large) e.className = 'big'; tags.append(e); return { at(x, y, o) { e.hidden = false; put(e, x, y, off); e.style.opacity = o; }, hide() { e.hidden = true; }, remove() { e.remove(); } }; },
    note(text) { line(el('div', text)); }, kill(a, b) { const e = el('div'), n = p => { const s = el('b', p.name); s.style.color = p.color; return s; }; e.append(n(a), ' ⚔ ', n(b)); line(e); },
    say(a, b, ms) { big.replaceChildren(el('b', a), el('span', b ?? '')); big.hidden = false; clearTimeout(sayT); sayT = setTimeout(() => big.hidden = true, ms); }, hush() { big.hidden = true; },
    combo(n) { comboEl.innerHTML = `<b>${+n}</b> hits`; comboEl.classList.remove('go'); void comboEl.offsetWidth; comboEl.classList.add('go'); }, hurt(v) { $('hurt').style.opacity = v; },
    score(s, clock) { if (s) { $('sc0').textContent = s[0]; $('sc1').textContent = s[1]; } if (clock !== undefined) $('clock').textContent = clock; },
    /** which: me | foe; p: null hides, else { key, hero, name, part, ghost, hp } */
    bar(which, p) { const b = bars[which]; b.hidden = !p; if (!p) return; if (b.dataset.h !== p.key) { b.dataset.h = p.key; b.querySelector('img').src = `./hero-${p.hero}.webp`; b.querySelector('b').textContent = p.name; } b.style.setProperty('--w', p.part * 100 + '%'); b.style.setProperty('--g', p.ghost * 100 + '%'); if (which === 'me') $('hpn').textContent = p.hp; },
    /** teams: [{ title, color, rows: [{ me, cells }] }] */
    table(teams) { board.replaceChildren(...teams.map(t => { const d = el('div'); d.style.setProperty('--t', t.color); d.append(el('h3', t.title)); for (const r of t.rows) { const p = el('p'); if (r.me) p.className = 'me'; p.append(...r.cells.map(c => el('span', c))); d.append(p); } return d; })); },
    board(b, picks) { board.hidden = !b; body.toggle('tab', !!picks); },
  };
}
