// Fighting: what the keys do, what the others do, blows landing, health bars, score. The rules are in combat.js and match.js; here they become pictures and sound.
import * as THREE from 'three';
import { WEAPONS, HEROES_HP, HEROES_SPEED, moveOf, wrap } from './core/combat.js';
import { local, online } from './core/net.js';
import { makeBrain } from './core/bots.js';
import { makeBody } from './body.js';
import { EMBER, DROP, DUST, CHIP } from './fx.js';
import { HEROES } from './hero.js';
// view: what is written on the screen (src/web/hud.js)
const V = THREE.Vector3, TEAM = ['Blue', 'Red'], COL = ['#5fb4ff', '#ff7566'], BOTS = ['Arjuna', 'Bhima', 'Karna', 'Hanuma', 'Pulakeshi', 'Durga', 'Surya', 'Rana', 'Chennamma', 'Rayanna', 'Tipu', 'Meera'], SKILL = { easy: .25, normal: .55, hard: .88 };
export function makeFight({ walk, heroes, fx, snd, scene, camera, map, view }) {
  const P = new Map(), B = walk.body, W = walk.world; let net = null, me = null, cid = null, on = false, host = false, code = null, lan = null, over = false, myAct = null, buf = null, bufT = 0, combo = 0, comboT = 0, kickT = 0, dodgeT = 0, stun = 0, dead = 0, lockOn = null, offs = [], shift = 0, sendT = 0, stop = 0, score = [0, 0], left = 0, goal = 20, dir = null, faceY = 0, faceT = 0, onEnd = null, foeT = 0, foe = null, hurt = 0, boardOn = false; const v1 = new V(), v2 = new V(), hits = [];
  const now = () => performance.now(), srv = () => now() - shift, hero = p => p.id === me ? heroes.cur : p.h, posOf = p => p.id === me ? walk.pos : p.pos, mine = () => P.get(me), swingOf = k => WEAPONS[k].swing;
  const sound = (n, p, o = {}) => snd?.play(n, p && p.id !== me ? { ...o, pos: posOf(p), near: 6, vol: (o.vol ?? 1) * .85 } : o);
  // ---- fighters coming and going
  async function join(c) {
    if (P.has(c.id)) return; const p = { ...c, pos: new V(...c.at.slice(0, 3)), vel: new V(), yaw: c.at[3], buf: [], h: null, st: { speed: 0, guard: false, crouch: false, hard: false, look: [0, 0], normal: new V(0, 1, 0), fell: 0, floor: c.at[1], mode: 'ground', vy: 0, climb: 0 }, tag: null, act: null, tick: Math.random() * 6 | 0, near: 99 }; P.set(c.id, p); p.st.pos = p.pos; p.st.vel = p.vel; if (c.id === me) { if (c.hero !== heroes.key) heroes.pick(c.hero); return; }
    p.tag = view.tag(c.name, COL[c.team]); await body(p);
  }
  async function body(p) { const n = p.want = (p.want ?? 0) + 1, h = await heroes.other(p.hero, p.wep).catch(e => (console.warn('fighter', e), null)); if (!h) return; if (n !== p.want || !P.has(p.id)) { h.dispose(); return; } p.h?.dispose(); p.h = h; h.reset(p.yaw); if (p.dead) h.die(); }
  function gone(id) { const p = P.get(id); if (!p) return; P.delete(id); p.want = -1; p.h?.dispose(); p.tag?.remove(); }
  function place(c) { B.place(c.at[0], c.at[1] + .4, c.at[2]); heroes.cur.reset(c.at[3]); heroes.cur.revive(); walk.setYaw(c.at[3] + Math.PI, -.16); myAct = buf = null; stun = 0; dead = 0; }
  // ---- messages
  const on_ = {
    hi(m) { me = m.you; cid = m.cid; host = m.host; code = m.code; lan = m.lan; score = m.score; left = m.left; goal = m.goal; over = m.over; on = true; shift = now() - m.n; offs = []; view.fight(true); boardOn = false; for (const c of m.list) join(c); const c = m.list.find(c => c.id === me); walk.enter(c.at[0], c.at[2], c.at[1] + .4, c.at[3] + Math.PI); heroes.arm(c.wep); place(c); view.code(code); paint(); say(map === 'badami' ? 'Badami' : 'Himalaya', 'First team to ' + goal + ' wins', 2600); snd?.play('gong', { vol: .7 }); },
    in(m) { join(m.p); if (on && m.p.id !== me && !m.p.bot) note(m.p.name + ' joined'); paint(); }, out(m) { const p = P.get(m.id); if (p && !p.bot) note(p.name + ' left'); gone(m.id); paint(); },
    s(m) { offs.push(now() - m.n); if (offs.length > 60) offs.shift(); shift += (Math.min(...offs) - shift) * .2; left = m.left; for (const a of m.p) { const p = P.get(a[0]); if (!p) continue; p.hp = a[9]; p.guard = !!(a[8] & 1); if (p.id === me || p.brain) continue; if (a[11] !== p.e) { p.e = a[11]; p.buf.length = 0; } p.buf.push([m.n, a[1], a[2], a[3], a[4], a[5], a[6], a[7], a[8], a[10]]); if (p.buf.length > 30) p.buf.shift(); } },
    act(m) { const p = P.get(m.id); if (!p || m.id === me) return; const v = moveOf(p.wep, m.m); p.act = v; p.actT = now(); p.yaw = m.y; p.h?.act(v); swing(p, v); },
    gear(m) { const p = P.get(m.id); if (!p) return; const h = p.hero !== m.hero; p.hero = m.hero; p.max = m.max; p.hp = m.hp; p.wep = m.wep; if (p.id === me) { if (heroes.key !== m.hero) heroes.pick(m.hero); if (heroes.weapon !== m.wep) heroes.arm(m.wep); } else if (h) body(p); else p.h?.arm(m.wep); },
    spawn(m) { const p = P.get(m.p.id); if (!p) return; const h = p.hero !== m.p.hero, w = p.wep !== m.p.wep; Object.assign(p, m.p); p.safe = now() + m.safe * 1000; p.buf.length = 0; p.act = null; if (p.id === me) { place(m.p); if (h) heroes.pick(p.hero); if (w) heroes.arm(p.wep); view.hush(); } else { p.pos.set(...m.p.at.slice(0, 3)); p.yaw = m.p.at[3]; if (h) body(p); else { p.h?.revive(); p.h?.reset(p.yaw); if (w) p.h?.arm(p.wep); } if (p.body) p.body.place(m.p.at[0], m.p.at[1] + .4, m.p.at[2]); } },
    team(m) { const p = P.get(m.id); if (!p) return; p.team = m.team; p.tag?.color(COL[p.team]); paint(); },
    fix(m) { const p = P.get(m.id); if (!p) return; p.e = m.e; if (m.id === me) B.place(...m.at); },
    hit(m) {
      const a = P.get(m.a), b = P.get(m.b); if (!a || !b) return; b.hp = m.hp; const v = moveOf(a.wep, m.m) ?? { snd: 'cut' }, h = hero(b), i = m.back ? 1 : Math.random() < .5 ? 0 : 2, bp = posOf(b); if (!m.blk || m.s > .1) h?.hit(i, m.blk ? .12 : m.s, m.down); b.stunT = now() + m.s * 1000; if (m.down) b.stunT = now() + 1350; if (!m.blk) b.act = null;
      v1.set(bp.x - posOf(a).x, 0, bp.z - posOf(a).z).normalize(); const x = bp.x - v1.x * .3, y = bp.y + (m.m === 'l0' ? 1.35 : 1.15), z = bp.z - v1.z * .3; burst(x, y, z, m.blk ? 'metal' : v.snd, m.dmg);
      sound(m.blk ? 'clash' : v.snd, b, { vol: m.blk ? .75 : .95 }); if (m.broke) sound('crush', b, { vol: .8 }); if (m.down && !m.blk) setTimeout(() => sound('land', b, { vol: .7 }), 420);
      if (a.id === me || b.id === me) { stop = m.blk ? .04 : m.dmg > 18 ? .11 : .07; heroes.cur.shake = Math.max(heroes.cur.shake, m.dmg > 18 ? .9 : .4); } if (a.id === me) { pop(b, m); foe = b; foeT = 5; if (m.n > 1) { view.combo(m.n); } }
      if (b.id === me) { if (!m.blk) { myAct = buf = null; stun = m.down ? 1.35 : m.s; } B.throw(m.k[0], m.k[1], m.k[2], m.blk ? .1 : stun); view.hurt(hurt = m.blk ? .25 : Math.min(1, .45 + m.dmg / 45)); foe = a; foeT = 5; } else if (b.body) { b.body.throw(m.k[0], m.k[1], m.k[2], m.blk ? .1 : m.down ? 1.35 : m.s); b.bAct = null; }
    },
    die(m) { const a = P.get(m.a), b = P.get(m.b); if (!a || !b) return; a.k = m.k; b.d = m.d; b.dead = now() + m.back * 1000; score = m.score; hero(b)?.die(); sound('ko', b, { vol: .9 }); note(null, a, b); if (b.id === me) { dead = b.dead; say('Defeated', 'by ' + a.name, m.back * 1000); } else if (a.id === me) say('Knock out', b.name, 1200); paint(); },
    end(m) { over = true; const t = P.get(me)?.team; say(m.win < 0 ? 'Draw' : m.win === t ? 'Victory' : 'Defeat', `${m.score[0]} : ${m.score[1]}   next round in ${m.rest} seconds`, m.rest * 1000); snd?.play(m.win === t ? 'win' : 'gong', { vol: .8 }); for (const c of m.list) { const p = P.get(c.id); if (p) { p.k = c.k; p.d = c.d; } } paint(); view.board(boardOn = true); },
    begin(m) { over = false; score = m.score; left = m.left; for (const p of P.values()) p.k = p.d = 0; view.board(boardOn = tab = false); paint(); snd?.play('gong', { vol: .7 }); }, host() { host = true; note('You are the host now'); },
  };
  const swing = (p, v) => { if (v.anim === 'roll') return sound('whoosh', p, { vol: .4, rate: .8 }); const at = (v.hit[0] + v.hit[1]) / 2; sound(v.sw ?? swingOf(p.wep), p, { hit: at, rate: v.sw ? 1 : WEAPONS[p.wep].pitch, vol: .75 }); };
  // ---- pictures of blows
  function burst(x, y, z, kind, dmg) { const n = kind === 'metal' ? 16 : 10 + dmg * .5 | 0; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, u = Math.random() * 2 - .4, r = 1.5 + Math.random() * 3.2; fx.put(kind === 'punch' ? DUST : EMBER, x, y, z, Math.cos(a) * r, u * 2.4, Math.sin(a) * r, kind === 'punch' ? .18 : .035 + Math.random() * .05, .18 + Math.random() * .28, kind === 'metal' ? [1, .85, .5] : kind === 'punch' ? [.9, .85, .75] : [1, .45, .16]); } fx.flash?.(x, y, z, kind === 'metal' ? [1, .9, .6] : [1, .62, .35], .5 + dmg * .02); }
  function pop(b, m) { hits.push({ e: view.pop(m.blk ? 'Blocked' : m.broke ? 'Guard broken' : m.dmg, m.dmg > 18 && !m.blk), p: posOf(b).clone().setY(posOf(b).y + 1.9), t: 0 }); }
  const note = (text, a, b) => text ? view.note(text) : view.kill({ name: a.name, color: COL[a.team] }, { name: b.name, color: COL[b.team] }), say = view.say;
  function paint() { if (!mine()) return; view.score(score); view.table([0, 1].map(t => ({ title: `${TEAM[t]}  ${score[t]}`, color: COL[t], rows: [...P.values()].filter(p => p.team === t).sort((a, b) => b.k - a.k).map(p => ({ me: p.id === me, cells: [p.name, HEROES[p.hero].name, p.k, p.d] })) }))); }
  // ---- my own moves
  const nearestFoe = (r, cone, yaw) => { const m = mine(); let best = null, b = r; for (const p of P.values()) { if (!m || p.team === m.team || p.dead) continue; const dx = p.pos.x - walk.pos.x, dz = p.pos.z - walk.pos.z, d = Math.hypot(dx, dz); if (d > r || Math.abs(p.pos.y - walk.pos.y) > 2.4) continue; const o = Math.abs(wrap(Math.atan2(dx, dz) - yaw)); if (d > 1.6 && o > cone) continue; const s = d + o * .8; if (s < b) { b = s; best = p; } } return best; };
  const input = k => { if (dead || over && on) return; buf = k; bufT = .32; }, busy = () => myAct && now() < myAct.t + myAct.v.next * 1000;
  function start(k, inp) {
    const t = now(), wep = heroes.cur.weapon, air = B.air; let m; if (k === 'light') m = air ? 'a' : 'l' + (combo = t < comboT ? (combo + 1) % 3 : 0); else if (k === 'heavy') m = air ? 'a' : 'h'; else if (k === 'kick') m = air ? 'fly' : t < kickT ? 'kick2' : 'kick'; else m = 'dodge'; if (m === 'dodge' && (t < dodgeT || air)) return; if (air && myAct?.air) return;
    const v = moveOf(wep, m); if (k === 'light') comboT = t + v.d * 1000 + 380; else combo = 2; kickT = m === 'kick' ? t + 900 : 0; if (m === 'dodge') dodgeT = t + 880;
    const mv = Math.hypot(inp.f, inp.s) > .1, mvY = Math.atan2(-Math.sin(inp.yaw) * inp.f + Math.cos(inp.yaw) * inp.s, -Math.cos(inp.yaw) * inp.f - Math.sin(inp.yaw) * inp.s), camY = inp.yaw + Math.PI; if (m === 'dodge') faceY = mv ? mvY : wrap(heroes.cur.face + Math.PI), lockOn = null; else { lockOn = nearestFoe(v.reach + 2.4, 1.5, camY); faceY = lockOn ? Math.atan2(lockOn.pos.x - walk.pos.x, lockOn.pos.z - walk.pos.z) : camY; }
    myAct = { k: m, v, t, air }; faceT = v.d; heroes.cur.act(v); swing(mine() ?? { id: me, wep }, v); if (mine()) mine().act = v; net?.send({ t: 'act', m, y: faceY });
  }
  const api = {
    get on() { return on; }, get me() { return me; }, get players() { return P; }, get score() { return score; }, get code() { return code; }, get lan() { return lan; }, get host() { return host; }, get net() { return net; }, get over() { return over; }, input, free: () => !dead && stun <= 0 && !(busy() && myAct.k !== 'dodge'), slow: () => stop > 0 ? .06 : 1, get dead() { return !!dead; }, set ended(f) { onEnd = f; },
    /** mode: 'practice' | 'online' */
    begin(o) { api.quit(); const hello = { name: o.name, hero: heroes.key, wep: heroes.weapon, map, room: o.room, rules: o.rules }, h = { msg(m) { on_[m.t]?.(m); }, closed(why) { api.quit(); onEnd?.(why); } }; if (o.mode === 'practice') { net = local(hello, h); queueMicrotask(() => queueMicrotask(() => api.bots(o.bots ?? 3, o.level))); } else net = online(o.url, hello, h); },
    bots(n, level = 'normal') { const names = BOTS.filter(b => ![...P.values()].some(p => p.name === b)).sort(() => Math.random() - .5), hs = Object.keys(HEROES_HP), ws = Object.keys(WEAPONS); for (let i = 0; i < n; i++) { const h = hs[Math.random() * 3 | 0]; net.send({ t: 'bot', name: names[i] ?? 'Bot ' + i, hero: h, wep: Math.random() < .4 ? HEROES[h].own : ws[Math.random() * ws.length | 0], skill: SKILL[level] }); } api.level = level; },
    /** takes away the newest bot */ unbot() { const p = [...P.values()].filter(p => p.bot && p.o === cid).pop(); if (p) net.send({ t: 'unbot', id: p.id }); }, gear(hero, wep) { net?.send({ t: 'gear', hero, wep }); }, team() { const m = mine(); if (m) net?.send({ t: 'team' }); },
    quit() { const was = on; on = false; net?.close(); net = null; for (const id of [...P.keys()]) gone(id); P.clear(); hits.splice(0).forEach(h => h.e.remove()); hurt = 0; boardOn = false; me = null; dead = 0; stun = 0; myAct = null; over = false; code = null; view.fight(false); if (was) heroes.cur?.revive(); },
    /** before the body moves: which way to look, how fast */
    before(dt, inp, st, ctl) {
      stop = Math.max(0, stop - dt); stun = Math.max(0, stun - dt); bufT -= dt; faceT -= dt; const t = now(), m = mine(); if (dead || stun > 0) { inp.f = inp.s = 0; buf = null; } if (m && !dead) m.dead = 0; net?.tick?.();
      if (buf && bufT > 0 && !dead && stun <= 0 && !B.swim && !B.climb && (!busy() || buf === 'dodge' && t < myAct.t + myAct.v.hit[0] * 700)) { const k = buf; buf = null; start(k, inp); } if (myAct && t > myAct.t + myAct.v.d * 1000) { myAct = null; if (m) m.act = null; }
      const close = nearestFoe(6.5, 1.9, inp.yaw + Math.PI); st.guard = !!ctl.block && !myAct && stun <= 0 && !dead && !B.swim && !B.climb && !B.air; if (B.climb || B.swim || dead) return; if (st.guard) inp.slow = .4;
      if (myAct) { const v = myAct.v, u = (t - myAct.t) / 1000; if (lockOn && !lockOn.dead) faceY = Math.atan2(lockOn.pos.x - walk.pos.x, lockOn.pos.z - walk.pos.z); st.aim = faceY; if (myAct.k === 'dodge') inp.dash = u < .42 ? [Math.sin(faceY) * 7.8, Math.cos(faceY) * 7.8] : null; else if (!B.air) { const d = lockOn ? Math.hypot(lockOn.pos.x - walk.pos.x, lockOn.pos.z - walk.pos.z) : 9, go = u > v.hit[0] * .4 && u < v.hit[1] && d > Math.min(1.2, v.reach * .6) ? v.lunge : 0; if (inp.f || inp.s || go) inp.dash = go ? [Math.sin(faceY) * go, Math.cos(faceY) * go] : null; inp.slow = .3; inp.fast = false; } }
      else if (st.guard) st.aim = close ? Math.atan2(close.pos.x - walk.pos.x, close.pos.z - walk.pos.z) : inp.yaw + Math.PI; else if (close && !inp.fast && m) st.aim = Math.atan2(close.pos.x - walk.pos.x, close.pos.z - walk.pos.z);
    },
    /** after the player moved: everybody else, messages, bars */
    after(dt) {
      if (!on) return; const t = now(), m = mine(), cf = camera.getWorldDirection(v2); foeT -= dt;
      if ((sendT += dt) > .045) { sendT = 0; const p = walk.pos; if (m) net.send({ t: 'st', e: m.e, p: [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)], y: +wrap(heroes.cur.face).toFixed(2), v: [+walk.vel.x.toFixed(2), +walk.vel.z.toFixed(2)], l: +walk.st.look[1].toFixed(2), m: walk.st.mode, f: (walk.st.guard ? 1 : 0) | (walk.st.crouch ? 2 : 0) }); }
      const foes = [...P.values()].map(p => ({ id: p.id, team: p.team, pos: posOf(p), dead: p.dead || (p.safe > t && 0), act: p.act, guard: p.id === me ? walk.st.guard : p.guard, stunned: p.stunT > t }));
      for (const p of P.values()) {
        if (p.id === me) continue; if (p.act && t > p.actT + p.act.d * 1000) p.act = null; const s = p.st; s.aim = undefined;
        if (p.bot && p.o === cid) bot(p, dt, t, foes); else remote(p, dt); const h = p.h; if (!h) continue;
        const dx = p.pos.x - camera.position.x, dy = p.pos.y + 1 - camera.position.y, dz = p.pos.z - camera.position.z, d = Math.hypot(dx, dy, dz), vis = d < 3 || (dx * cf.x + dy * cf.y + dz * cf.z) / d > .45; p.near = d; if ((p.tick = (p.tick + 1) % 6) === 0 || !p.body) { if (!p.body && p.tick === 0) { s.floor = W.floorAt(p.pos.x, p.pos.y, p.pos.z); s.hard = W.hard; } }
        h.group.visible = vis && d < 160 && Math.hypot(dx, dy + .25, dz) > 1.05; if (vis && d < 160 || p.tick % 3 === 0) h.update((vis ? dt : dt * 3) * (stop > 0 && p === foe ? .06 : 1), s); if (p.safe > t) h.group.visible &&= (t / 90 | 0) % 2 === 0;
        // nobody stands inside another
        if (!p.dead && !dead && !B.climb) { const x = walk.pos.x - p.pos.x, z = walk.pos.z - p.pos.z, q = Math.hypot(x, z) || .01, o = .78 - q; if (o > 0 && Math.abs(walk.pos.y - p.pos.y) < 1.5 && !(p.stunT > t && h.down > .5)) B.nudge(x / q * Math.min(o, dt * 5), z / q * Math.min(o, dt * 5)); }
      }
      hud(dt, m, t);
    } };
  function remote(p, dt) {
    const b = p.buf, s = p.st; if (!b.length) return; const T = srv() - 110; let i = b.length - 1; while (i > 0 && b[i - 1][0] > T) i--; const c = b[i], a = b[Math.max(0, i - 1)]; let x, y, z, yw; if (T >= c[0]) { const e = Math.min(.12, (T - c[0]) / 1000); x = c[1] + c[5] * e; y = c[2]; z = c[3] + c[6] * e; yw = c[4]; } else { const f = c === a ? 1 : Math.max(0, (T - a[0]) / Math.max(1, c[0] - a[0])); x = a[1] + (c[1] - a[1]) * f; y = a[2] + (c[2] - a[2]) * f; z = a[3] + (c[3] - a[3]) * f; yw = a[4] + wrap(c[4] - a[4]) * f; }
    s.vy = (y - p.pos.y) / Math.max(dt, .004); if (Math.hypot(x - p.pos.x, z - p.pos.z) > 4) p.pos.set(x, y, z); else p.pos.set(x, y, z); p.vel.set(c[5], 0, c[6]); s.mode = { g: 'ground', a: 'air', s: 'swim', c: 'climb' }[c[7]] ?? 'ground'; s.speed = p.dead ? 0 : Math.hypot(c[5], c[6]); s.guard = !!(c[8] & 1); s.crouch = !!(c[8] & 2); s.look[0] = yw; s.look[1] = c[9]; s.aim = p.act ? p.yaw : yw; s.climb = s.mode === 'climb' ? Math.min(1, s.climb + dt * 1.8) : 0;
  }
  function bot(p, dt, t, foes) {
    if (!p.body) { p.body = makeBody(W, { splash(q, k) { fx.splash(q.x, q.z, k); } }); p.body.place(p.pos.x, p.pos.y + .4, p.pos.z); p.pos = p.body.pos; p.vel = p.body.vel; p.st.pos = p.pos; p.st.vel = p.vel; p.brain = makeBrain(map, p.body, p.skill ?? SKILL[api.level ?? 'normal']); p.sendT = Math.random() * .05; }
    const b = p.body, s = p.st; b.speed = HEROES_SPEED[p.hero]; b.face = p.yaw; let inp = { f: 0, s: 0, yaw: 0 }, o = null; for (const f of foes) f.crowd = 0;
    if (!p.dead && !over && b.stun <= 0) { o = p.brain(dt, p, foes.filter(f => f.team !== p.team), W); inp = o.inp; const a = p.bAct, bz = a && t < a.t + a.v.next * 1000; if (o.jump && !bz) b.jump(); if (o.act && !bz) { const k = o.act, v = moveOf(p.wep, k); if (v && !(k === 'dodge' && t < (p.dodgeT ?? 0)) && !(b.air && !['a', 'fly'].includes(k))) { if (k === 'dodge') { p.dodgeT = t + 1500; o.face = inp.yaw + Math.PI + (Math.random() < .5 ? 2 : -2); } p.bAct = { v, t, k, y: o.face ?? p.yaw }; o.took?.(k); net.send({ t: 'act', id: p.id, m: k, y: p.bAct.y }); } }
      if (p.bAct && t < p.bAct.t + p.bAct.v.d * 1000) { const { v, k, y } = p.bAct, u = (t - p.bAct.t) / 1000; s.aim = y; inp.f = inp.s = 0; const g = k === 'dodge' ? (u < .42 ? 7.5 : 0) : u > v.hit[0] * .4 && u < v.hit[1] ? v.lunge * .8 : 0; inp.dash = b.air ? null : [Math.sin(y) * g, Math.cos(y) * g]; } else { p.bAct = null; inp.dash = null; if (o.face !== null) s.aim = o.face; if (o.guard) inp.slow = .4; }
      for (const f of foes) { if (f.id === p.id || f.dead) continue; const x = b.pos.x - f.pos.x, z = b.pos.z - f.pos.z, q = Math.hypot(x, z) || .01, c = .8 - q; if (c > 0 && Math.abs(b.pos.y - f.pos.y) < 1.5) b.nudge(x / q * Math.min(c, dt * 4), z / q * Math.min(c, dt * 4)); } }
    const n = dt > .03 ? 2 : 1; for (let i = 0; i < n; i++) b.step(dt / n, inp); s.mode = b.mode; s.speed = Math.hypot(b.vel.x, b.vel.z); s.guard = p.guard = !!o?.guard && !p.bAct; s.crouch = false; s.vy = b.vy; s.floor = b.floor; s.hard = b.hard; s.climb = b.climb ? b.climb.t : 0; if (b.climb) s.aim = b.climb.yaw; if (p.h) p.yaw = p.h.face; else if (s.aim !== undefined) p.yaw = s.aim; s.look[0] = p.yaw; s.look[1] = 0;
    if ((p.sendT += dt) > .05) { p.sendT = 0; net.send({ t: 'st', id: p.id, e: p.e, p: [+b.pos.x.toFixed(2), +b.pos.y.toFixed(2), +b.pos.z.toFixed(2)], y: +wrap(s.aim ?? p.yaw).toFixed(2), v: [+b.vel.x.toFixed(2), +b.vel.z.toFixed(2)], l: 0, m: s.mode, f: s.guard ? 1 : 0 }); }
  }
  // ---- bars, names, numbers
  let hudT = 0, lastFoe = null, tab = false; const bars = { me: 1, foe: 1 }, put = (e, p, ...o) => { v1.copy(p).project(camera); if (v1.z < 1 && Math.abs(v1.x) < 1.1 && Math.abs(v1.y) < 1.1) e.at(v1.x, v1.y, ...o); else e.hide(); };
  function hud(dt, m, t) {
    for (const p of P.values()) { if (!p.tag) continue; const show = !p.dead && p.near < (p.team === m?.team ? 60 : 22) && (p.team === m?.team || p.near < 9 || p.seen); if (p.tick === 3 && p.team !== m?.team && p.near >= 9) { v1.copy(p.pos).setY(p.pos.y + 1.3).sub(camera.position); const d = v1.length(); p.seen = !W.cast(camera.position.x, camera.position.y, camera.position.z, v1.normalize(), d - .6); } v2.copy(p.pos).y += 2.05; if (show) { put(p.tag, v2); const w = Math.round(p.hp / p.max * 100); if (w !== p.w) p.tag.hp(p.w = w); } else p.tag.hide(); }
    for (let i = hits.length - 1; i >= 0; i--) { const h = hits[i]; h.t += dt; if (h.t > .9) { h.e.remove(); hits.splice(i, 1); continue; } h.p.y += dt * .9; put(h.e, h.p, Math.min(1, (.9 - h.t) * 3)); }
    if (hurt > 0) view.hurt(hurt = Math.max(0, hurt - dt * 1.6)); if (dead && t > dead + 1500) dead = 0; if ((hudT += dt) < .05) return; hudT = 0; const set = (k, p) => { const f = Math.max(0, p.hp / p.max); bars[k] = f > bars[k] ? f : bars[k] + (f - bars[k]) * .18; view.bar(k, { key: p.id + p.hero, hero: p.hero, name: p.name, part: f, ghost: bars[k], hp: Math.round(p.hp) }); };
    if (m) set('me', m); if (foe && foeT > 0 && P.has(foe.id)) { if (lastFoe !== foe.id) { lastFoe = foe.id; bars.foe = 1; } set('foe', foe); } else view.bar('foe', null);
    view.score(null, `${left / 60 | 0}:${String(left % 60).padStart(2, '0')}`); if (!over && tab !== !!walk.ctl.board) { tab = !!walk.ctl.board; if (tab) paint(); view.board(boardOn = tab, tab); }
  }
  walk.fight = api; return api;
}
