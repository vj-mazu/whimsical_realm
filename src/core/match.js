// One team deathmatch: who is where, health, blows, score, time. No graphics. Runs on the server for online games and inside the browser for practice.
import { HAND, WEAPONS, HEROES_HP, SHOTS, moveOf, reaches, blow, flight } from './combat.js';
import { ARENAS } from './arenas.js'; import { newBreath, breathe, BREATH } from './breath.js'; import { cleanUp, upDamage, upHeal, upEnergy } from './upgrades.js';
export const RULES = { score: 20, time: 480, respawn: 4, protect: 2.5, heal: 6, healAfter: 8, max: 8, rest: 12, parry: .24, down: 1.15, wake: .55, pot: 45, potBack: 25 };
const num = (v, a, b) => { v = +v; return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : 0; }, r2 = v => Math.round(v * 100) / 100;
export const cleanName = s => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e]/g, '').trim().slice(0, 16) || 'Player';
export class Match {
  /** emit(message) goes to everybody; lag(player) = how many ms ago the player saw the others */
  constructor({ map = 'himalaya', emit, lag = () => 0, now = 0, rules = {}, trust = false, wait = false }) { Object.assign(this, { trust, wait, map: ARENAS[map] ? map : 'himalaya', emit, lag, now, R: { ...RULES, ...rules }, P: new Map(), score: [0, 0], t0: now, over: 0, nid: 1, last: now, shots: new Map(), sid: 1 }); this.items = (ARENAS[this.map].heal ?? []).map(at => ({ at, t: 0 })); }
  add({ name, hero, wep, team, bot = false, owner, up }) {
    if (this.P.size >= this.R.max) return null; const n = [0, 0]; for (const p of this.P.values()) n[p.team]++; hero = Object.hasOwn(HEROES_HP, hero) ? hero : 'kai'; wep = Object.hasOwn(WEAPONS, wep) ? wep : 'blades';
    const p = { id: this.nid++, name: cleanName(name), hero, wep, up: cleanUp(up), team: (team === 0 || team === 1) && n[team] < this.R.max / 2 ? team : n[1] < n[0] ? 1 : 0, bot: !!bot, owner, k: 0, d: 0, x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, look: 0, mode: 'ground', guard: false, crouch: false, epoch: 0, hist: [], hits: 0, hitT: 0, combo: 0, comboT: 0, stunT: 0, downT: 0, safeT: 0, dead: 0, act: null, seen: this.now, en: 0, dd: 0, guardT: -1e9, cdT: 0, br: newBreath() };
    this.P.set(p.id, p); this.emit({ t: 'in', p: this.card(p) }); this.spawn(p); return p;
  }
  card(p) { return { id: p.id, name: p.name, hero: p.hero, wep: p.wep, up: p.up, team: p.team, bot: p.bot, o: p.owner, k: p.k, d: p.d, dd: Math.round(p.dd), hp: p.hp, max: HEROES_HP[p.hero], dead: !!p.dead, e: p.epoch, at: [r2(p.x), r2(p.y), r2(p.z), r2(p.yaw)] }; }
  remove(id) { for (const [k, s] of this.shots) if (s.p.id === id) this.shots.delete(k); if (this.P.delete(id)) this.emit({ t: 'out', id }); }
  spawn(p) {
    const ar = ARENAS[this.map], L = p.team ? ar.b : ar.a; let best = L[0], far = -1; for (const s of L) { let d = 1e9; for (const q of this.P.values()) if (q !== p && !q.dead) d = Math.min(d, Math.hypot(q.x - s[0], q.z - s[2])); d = Math.min(d, 25) + Math.random() * 3; if (d > far) { far = d; best = s; } }
    [p.x, p.y, p.z] = best; p.yaw = Math.atan2(ar.heart[0] - p.x, ar.heart[1] - p.z); p.hp = HEROES_HP[p.hero]; p.dead = 0; p.act = null; p.guard = false; p.stunT = p.downT = 0; p.hist.length = 0; p.epoch++; p.safeT = this.now + this.R.protect * 1000; p.cdT = 0; if (p.next) { p.hero = p.next.hero; p.wep = p.next.wep; p.up = p.next.up; p.next = null; p.hp = HEROES_HP[p.hero]; } p.br = newBreath(); p.by = 0; p.mode = 'ground'; p.vx = p.vz = 0; p.stateT = this.now; p.slack = 3; this.emit({ t: 'spawn', p: this.card(p), safe: this.R.protect });
  }
  /** where a player says he is. Believed only when he could have got there */
  state(p, m) {
    if (p.dead || m.e !== p.epoch || !Array.isArray(m.p)) return; const x = num(m.p[0], -400, 400), y = num(m.p[1], -60, 200), z = num(m.p[2], -400, 400), dt = Math.max(0, this.now - p.stateT) / 1000; p.stateT = this.now;
    p.slack = Math.min(7, p.slack + 12 * dt); const d = Math.hypot(x - p.x, z - p.z); if (d > p.slack && !this.trust) { p.slack = Math.max(0, p.slack); if ((p.wrong = (p.wrong ?? 0) + 1) > 4) { p.wrong = 0; p.epoch++; p.slack = 3; this.emit({ t: 'fix', id: p.id, e: p.epoch, at: [r2(p.x), r2(p.y), r2(p.z)] }); } return; } p.slack -= d; p.wrong = 0;
    p.x = x; p.y = y; p.z = z; p.yaw = num(m.y, -7, 7); p.vx = num(m.v?.[0], -20, 20); p.vz = num(m.v?.[1], -20, 20); p.look = num(m.l, -1.5, 1.5); p.mode = ['ground', 'air', 'swim', 'climb'].includes(m.m) ? m.m : 'ground'; { const g = !!(m.f & 1) && p.mode === 'ground' && this.now > p.stunT; if (g && !p.guard) p.guardT = this.now; p.guard = g; } p.crouch = !!(m.f & 2);
    p.hist.push([this.now, x, y, z]); if (p.hist.length > 24) p.hist.shift();
  }
  act(p, m) {
    const v = moveOf(p.wep, m.m, p.hero), t = this.now; if (!v || p.dead || this.over || this.wait || t < p.stunT || t < p.downT || p.mode === 'swim' || p.mode === 'climb') return false; if (p.act && t < p.act.t + p.act.v.next * 1000 - 70 && !(m.m === 'dodge' && t < p.act.t + p.act.v.hit[0] * 700) && !(m.m === 'burst' && !p.act.v.burst)) return false; if (m.m === 'burst' && p.en < 100) return false; if (v.cd && t < p.cdT - 80) return false; if (v.cd) p.cdT = t + v.cd * 1000; if (v.burst) { p.en = 0; if (v.heal) { p.hp = Math.min(HEROES_HP[p.hero], p.hp + upHeal(v.heal, p.up)); } } if (m.m === 'dodge' && t < (p.dodgeT ?? 0)) return false; if (m.m === 'dodge') p.dodgeT = t + 850;
    if (Number.isFinite(m.y)) p.yaw = num(m.y, -7, 7); p.act = { k: m.m, v, t, hit: new Set() }; p.guard = false; if (m.m !== 'dodge') p.safeT = Math.min(p.safeT, t); p.guardT = -1e9; this.emit({ t: 'act', id: p.id, m: m.m, y: r2(p.yaw) }); return true;
  }
  /** the moment a shot leaves the hand: y, u = direction (turn, up), far = seconds until each one meets a wall */
  aim(p, m) { const a = p.act, t = this.now; if (!a?.v.shot || a.shot || p.dead || t < a.t + a.v.hit[0] * 1000 - 220) return; if (Number.isFinite(m.y)) p.yaw = num(m.y, -7, 7); this.fire(p, num(m.u, -1.3, 1.3), Array.isArray(m.far) ? m.far : []); }
  fire(p, up, far) {
    const a = p.act, h = a.v.shot, S = SHOTS[h.k], n = h.n ?? 1, v = S.v * (h.v ?? 1); a.shot = true;
    for (let i = 0; i < n; i++) { const y = p.yaw + (i - (n - 1) / 2) * (h.spread ?? 0), c = Math.cos(up), o = { id: this.sid++, p, key: a.k, k: h.k, o: [r2(p.x + Math.sin(y) * .5), r2(p.y + HAND), r2(p.z + Math.cos(y) * .5)], v: [r2(Math.sin(y) * c * v), r2(Math.sin(up) * v), r2(Math.cos(y) * c * v)], g: S.g, back: S.back, life: Math.max(.03, Math.min(S.life, Number.isFinite(far[i]) ? far[i] : S.life)), t: 0, r: S.r, hit: new Set(), m: { snd: h.k === 'stone' || h.k === 'axe' ? 'crush' : 'cut', ...h } }; o.home = o.life / 2; o.fly = { p: o.o, v: o.v, g: o.g, back: o.back, life: S.back ? S.life : o.life }; if (S.back && o.life < S.life / 2) { o.fly.back = false; } this.shots.set(o.id, o); this.emit({ t: 'shot', id: o.id, a: p.id, k: o.k, m: a.k, p: o.o, v: o.v, g: o.g, back: !!o.fly.back, life: r2(o.life) }); }
  }
  fly(dt) {
    for (const [id, s] of this.shots) {
      const t0 = s.t, t1 = Math.min(s.life, t0 + dt), lag = this.trust ? 0 : 110; s.t += dt; if (s.fly.back && t0 < s.home && t1 >= s.home) s.hit.clear(); let done = false;
      for (let i = 1; i <= 5 && !done; i++) { const [x, y, z] = flight(s.fly, t0 + (t1 - t0) * i / 5); for (const q of this.P.values()) { if (q.team === s.p.team || q.dead || s.hit.has(q.id) || this.now < q.safeT || this.now < q.downT) continue; const w = q.act?.v.safe; if (w && this.now > q.act.t + w[0] * 1000 && this.now < q.act.t + w[1] * 1000) continue; const b = this.back(q, this.now - lag); if (Math.hypot(b.x - x, b.z - z) > .42 + s.r || y < b.y - .15 || y > b.y + (q.crouch ? 1.3 : 1.95)) continue; s.hit.add(q.id); this.strike(s.p, q, { v: { dmg: 0, stun: .3, kb: 0, ...s.m }, k: s.key }, { id, x: x - s.v[0] * .08, y: b.y, z: z - s.v[2] * .08 }); if (this.over) return; if (!s.fly.back) { done = true; break; } } }
      if (done || s.t >= s.life) this.shots.delete(id);
    }
  }
  /** pots that give health back */
  pots() { this.items.forEach((o, i) => { if (this.now < o.t) return; for (const p of this.P.values()) { const max = HEROES_HP[p.hero]; if (p.dead || p.hp >= max || Math.hypot(p.x - o.at[0], p.z - o.at[2]) > 1.25 || Math.abs(p.y - o.at[1]) > 1.6) continue; p.hp = Math.min(max, p.hp + this.R.pot); o.t = this.now + this.R.potBack * 1000; this.emit({ t: 'pot', i, id: p.id, hp: Math.round(p.hp), back: this.R.potBack }); return; } }); }
  /** the host starts the match from the waiting room */
  start() { if (this.over) return this.restart(); if (!this.wait) return; this.wait = false; this.restart(); }
  swap(p) { const n = [0, 0]; for (const q of this.P.values()) n[q.team]++; const t = 1 - p.team; if (n[t] >= this.R.max / 2) { const b = [...this.P.values()].find(q => q.bot && q.team === t); if (!b) return; b.team = p.team; this.emit({ t: 'team', id: b.id, team: b.team }); this.spawn(b); } p.team = t; this.emit({ t: 'team', id: p.id, team: t }); this.spawn(p); }
  gear(p, m) { const hero = Object.hasOwn(HEROES_HP, m.hero) ? m.hero : p.hero, wep = Object.hasOwn(WEAPONS, m.wep) ? m.wep : p.wep, up = m.up === undefined ? p.up : cleanUp(m.up), same = hero === p.hero && wep === p.wep; if (p.dead) { p.next = { hero, wep, up }; return; } if (same && up.join() === p.up.join()) return; p.up = up; if (same) { /* only an upgrade: the fight goes on */ this.emit({ t: 'gear', id: p.id, hero, wep, up, hp: Math.round(p.hp), max: HEROES_HP[hero] }); return; } /* also while stunned: it does not shorten the stun */ const f = p.hp / HEROES_HP[p.hero]; p.hero = hero; p.wep = wep; p.hp = Math.max(1, Math.round(f * HEROES_HP[hero])); p.act = null; this.emit({ t: 'gear', id: p.id, hero, wep, up, hp: p.hp, max: HEROES_HP[hero] }); }
  back(q, t) { const h = q.hist; let i = h.length - 1; if (i < 0 || t >= h[i][0]) return q; while (i > 0 && h[i - 1][0] > t) i--; if (!i) return { x: h[0][1], y: h[0][2], z: h[0][3] }; const a = h[i - 1], b = h[i], f = Math.min(1, Math.max(0, (t - a[0]) / Math.max(1, b[0] - a[0]))); return { x: a[1] + (b[1] - a[1]) * f, y: a[2] + (b[2] - a[2]) * f, z: a[3] + (b[3] - a[3]) * f }; }
  tick(now) {
    const dt = Math.min(.5, (now - this.last) / 1000); this.last = this.now = now; if (this.over) { if (now > this.over) this.restart(); return; }
    if (this.wait) { this.t0 = now; return; } this.fly(dt); if (this.over) return; this.pots();
    for (const p of this.P.values()) {
      if (!p.dead) p.en = Math.min(100, p.en + 1.2 * upEnergy(p.up) * dt); if (p.dead) { if (now > p.dead) this.spawn(p); continue; } if (breathe(p.br, p.mode, Math.hypot(p.vx, p.vz), dt)) { p.hp = Math.max(0, p.hp - BREATH.drown * dt); p.hitT = now; if (p.hp <= 0) { this.down(p, now < (p.byT ?? 0) + 10000 ? this.P.get(p.by) : null, true); if (this.over) return; continue; } } if (p.hp < HEROES_HP[p.hero] && now > p.hitT + this.R.healAfter * 1000) p.hp = Math.min(HEROES_HP[p.hero], p.hp + this.R.heal * dt);
      const a = p.act; if (!a) continue; const t = (now - a.t) / 1000, before = t - dt; if (a.v.shot) { if (!a.shot && t >= Math.min(a.v.hit[0] + .3, a.v.d - .04)) this.fire(p, 0, []); if (t > a.v.d) p.act = null; continue; } if (a.v.multi) for (const u of a.v.multi) if (before < u && t >= u) { a.hit.clear(); if (u === a.v.multi.at(-1)) a.w = { ...a.v, ...a.v.last }; } if (t >= a.v.hit[0] && before <= a.v.hit[1]) for (const q of this.P.values()) { if (q.team === p.team || q.dead || a.hit.has(q.id) || now < q.safeT || now < q.downT) continue; const s = q.act?.v.safe; if (s && now > q.act.t + s[0] * 1000 && now < q.act.t + s[1] * 1000) continue; if (reaches(a.v, p, this.back(q, now - this.lag(p)))) { a.hit.add(q.id); this.strike(p, q, a); if (this.over) return; } } if (t > a.v.d) p.act = null;
    }
    if ((now - this.t0) / 1000 > this.R.time) this.finish();
  }
  /** from: a flying weapon { id, x, y, z }; without it the blow comes from the hand */
  strike(p, q, a, from) {
    const now = this.now, r = blow(a.w ?? a.v, from ?? p, { x: q.x, y: q.y, z: q.z, yaw: q.yaw, guard: q.guard, wep: q.wep, air: q.mode === 'air' }), par = (r.blk || r.broke) && now - q.guardT < this.R.parry * 1000 + Math.min(120, this.lag(q)) && !/^(kick|fly|burst)/.test(a.k);
    if (par) { q.guardT = now; q.en = Math.min(100, q.en + 18); if (!from) { p.act = null; p.stunT = now + 850; } this.emit({ t: 'hit', a: p.id, b: q.id, m: a.k, q: from?.id, par: true, blk: true, dmg: 0, hp: Math.round(q.hp), k: [0, 0, 0], s: 0, down: false, n: 0 }); return; }
    r.dmg = upDamage(r.dmg, a.k, p.up, q.up); const tough = q.act?.v.armor && (now - q.act.t) / 1000 < q.act.v.hit[1] && !r.down; { const d = Math.min(q.hp, r.dmg); p.dd += d; p.en = Math.min(100, p.en + (a.v.burst ? .2 : 1) * upEnergy(p.up) * d); q.en = Math.min(100, q.en + d * .5 * upEnergy(q.up)); } q.hp = Math.max(0, q.hp - r.dmg); q.hitT = q.byT = now; q.by = p.id; p.combo = now < p.comboT ? p.combo + 1 : 1; p.comboT = now + 1700; const dead = q.hp <= 0;
    if (dead) r.down = true; if (!tough || dead) { if (!r.blk) q.act = null; q.stunT = now + r.stun * 1000; if (r.down) { q.downT = q.stunT = now + this.R.down * 1000; q.safeT = q.downT + this.R.wake * 1000; } }
    this.emit({ t: 'hit', a: p.id, b: q.id, m: a.k, q: from?.id, dmg: r.dmg, hp: Math.round(q.hp), k: [r2(r.kx), r2(r.ky), r2(r.kz)], s: tough ? 0 : r.stun, down: r.down, blk: r.blk, broke: r.broke, back: r.back, n: p.combo });
    if (dead) this.down(q, p);
  }
  /** q is out. p: who did it, or nobody (drowned by himself: no point for anyone) */
  down(q, p, water = false) { if (p) { p.k++; this.score[p.team]++; } q.d++; q.act = null; q.dead = this.now + this.R.respawn * 1000; this.emit({ t: 'die', a: (p ?? q).id, b: q.id, k: (p ?? q).k, d: q.d, score: this.score, back: this.R.respawn, water }); if (p && this.score[p.team] >= this.R.score) this.finish(); }
  finish() { this.over = this.now + this.R.rest * 1000; const [a, b] = this.score; this.emit({ t: 'end', win: a === b ? -1 : a > b ? 0 : 1, score: this.score, rest: this.R.rest, list: [...this.P.values()].map(p => this.card(p)) }); }
  restart() { this.over = 0; this.score = [0, 0]; this.t0 = this.now; for (const p of this.P.values()) { p.k = p.d = p.dd = p.en = 0; p.cdT = 0; } this.shots.clear(); for (const o of this.items) o.t = 0; this.emit({ t: 'begin', ...this.info() }); for (const p of this.P.values()) this.spawn(p); }
  info() { return { map: this.map, score: this.score, left: Math.max(0, Math.round(this.R.time - (this.now - this.t0) / 1000)), goal: this.R.score, over: !!this.over, wait: this.wait, pots: this.items.map(o => this.now >= o.t ? 1 : 0) }; }
  /** everything that changes all the time, small */
  snap() { return { t: 's', n: Math.round(this.now), left: this.info().left, p: [...this.P.values()].map(p => [p.id, r2(p.x), r2(p.y), r2(p.z), r2(p.yaw), r2(p.vx), r2(p.vz), p.mode[0], (p.guard ? 1 : 0) | (p.crouch ? 2 : 0), Math.round(p.hp), r2(p.look), p.epoch, Math.floor(p.en), Math.round(p.br.v)]) }; }
}
