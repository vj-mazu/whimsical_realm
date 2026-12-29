// One team deathmatch: who is where, health, blows, score, time. No graphics. Runs on the server for online games and inside the browser for practice.
import { WEAPONS, HEROES_HP, HEROES_SPEED, moveOf, reaches, blow, SHARED } from './combat.js';
import { ARENAS } from './arenas.js';
export const RULES = { score: 20, time: 480, respawn: 4, protect: 2.5, heal: 6, healAfter: 8, max: 8, rest: 12 };
const num = (v, a, b) => { v = +v; return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : 0; }, r2 = v => Math.round(v * 100) / 100;
export const cleanName = s => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e]/g, '').trim().slice(0, 16) || 'Player';
export class Match {
  /** emit(message) goes to everybody; lag(player) = how many ms ago the player saw the others */
  constructor({ map = 'himalaya', emit, lag = () => 0, now = 0, rules = {}, trust = false }) { Object.assign(this, { trust, map: ARENAS[map] ? map : 'himalaya', emit, lag, now, R: { ...RULES, ...rules }, P: new Map(), score: [0, 0], t0: now, over: 0, nid: 1, last: now }); }
  add({ name, hero, wep, team, bot = false, owner }) {
    if (this.P.size >= this.R.max) return null; const n = [0, 0]; for (const p of this.P.values()) n[p.team]++; hero = Object.hasOwn(HEROES_HP, hero) ? hero : 'kai'; wep = Object.hasOwn(WEAPONS, wep) ? wep : 'blades';
    const p = { id: this.nid++, name: cleanName(name), hero, wep, team: (team === 0 || team === 1) && n[team] < this.R.max / 2 ? team : n[1] < n[0] ? 1 : 0, bot: !!bot, owner, k: 0, d: 0, x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, look: 0, mode: 'ground', guard: false, crouch: false, epoch: 0, hist: [], hits: 0, hitT: 0, combo: 0, comboT: 0, stunT: 0, downT: 0, safeT: 0, dead: 0, act: null, seen: this.now };
    this.P.set(p.id, p); this.emit({ t: 'in', p: this.card(p) }); this.spawn(p); return p;
  }
  card(p) { return { id: p.id, name: p.name, hero: p.hero, wep: p.wep, team: p.team, bot: p.bot, o: p.owner, k: p.k, d: p.d, hp: p.hp, max: HEROES_HP[p.hero], dead: !!p.dead, e: p.epoch, at: [r2(p.x), r2(p.y), r2(p.z), r2(p.yaw)] }; }
  remove(id) { if (this.P.delete(id)) this.emit({ t: 'out', id }); }
  spawn(p) {
    const ar = ARENAS[this.map], L = p.team ? ar.b : ar.a; let best = L[0], far = -1; for (const s of L) { let d = 1e9; for (const q of this.P.values()) if (q !== p && !q.dead) d = Math.min(d, Math.hypot(q.x - s[0], q.z - s[2])); d = Math.min(d, 25) + Math.random() * 3; if (d > far) { far = d; best = s; } }
    [p.x, p.y, p.z] = best; p.yaw = Math.atan2(ar.heart[0] - p.x, ar.heart[1] - p.z); p.hp = HEROES_HP[p.hero]; p.dead = 0; p.act = null; p.guard = false; p.stunT = p.downT = 0; p.hist.length = 0; p.epoch++; p.safeT = this.now + this.R.protect * 1000; if (p.next) { p.hero = p.next.hero; p.wep = p.next.wep; p.next = null; p.hp = HEROES_HP[p.hero]; } p.stateT = this.now; p.slack = 3; this.emit({ t: 'spawn', p: this.card(p), safe: this.R.protect });
  }
  /** where a player says he is. Believed only when he could have got there */
  state(p, m) {
    if (p.dead || m.e !== p.epoch || !Array.isArray(m.p)) return; const x = num(m.p[0], -400, 400), y = num(m.p[1], -60, 200), z = num(m.p[2], -400, 400), dt = Math.max(0, this.now - p.stateT) / 1000; p.stateT = this.now;
    p.slack = Math.min(7, p.slack + 12 * dt); const d = Math.hypot(x - p.x, z - p.z); if (d > p.slack && !this.trust) { p.slack = Math.max(0, p.slack); if ((p.wrong = (p.wrong ?? 0) + 1) > 4) { p.wrong = 0; p.epoch++; p.slack = 3; this.emit({ t: 'fix', id: p.id, e: p.epoch, at: [r2(p.x), r2(p.y), r2(p.z)] }); } return; } p.slack -= d; p.wrong = 0;
    p.x = x; p.y = y; p.z = z; p.yaw = num(m.y, -7, 7); p.vx = num(m.v?.[0], -20, 20); p.vz = num(m.v?.[1], -20, 20); p.look = num(m.l, -1.5, 1.5); p.mode = ['ground', 'air', 'swim', 'climb'].includes(m.m) ? m.m : 'ground'; p.guard = !!(m.f & 1) && p.mode === 'ground' && this.now > p.stunT; p.crouch = !!(m.f & 2);
    p.hist.push([this.now, x, y, z]); if (p.hist.length > 24) p.hist.shift();
  }
  act(p, m) {
    const v = moveOf(p.wep, m.m), t = this.now; if (!v || p.dead || this.over || t < p.stunT || t < p.downT || p.mode === 'swim' || p.mode === 'climb') return false; if (p.act && t < p.act.t + p.act.v.next * 1000 - 70 && !(m.m === 'dodge' && t < p.act.t + p.act.v.hit[0] * 700)) return false; if (m.m === 'dodge' && t < (p.dodgeT ?? 0)) return false; if (m.m === 'dodge') p.dodgeT = t + 850;
    if (Number.isFinite(m.y)) p.yaw = num(m.y, -7, 7); p.act = { k: m.m, v, t, hit: new Set() }; p.guard = false; if (m.m !== 'dodge') p.safeT = Math.min(p.safeT, t); this.emit({ t: 'act', id: p.id, m: m.m, y: r2(p.yaw) }); return true;
  }
  swap(p) { const n = [0, 0]; for (const q of this.P.values()) n[q.team]++; const t = 1 - p.team; if (n[t] >= this.R.max / 2) { const b = [...this.P.values()].find(q => q.bot && q.team === t); if (!b) return; b.team = p.team; this.emit({ t: 'team', id: b.id, team: b.team }); this.spawn(b); } p.team = t; this.emit({ t: 'team', id: p.id, team: t }); this.spawn(p); }
  gear(p, m) { const hero = Object.hasOwn(HEROES_HP, m.hero) ? m.hero : p.hero, wep = Object.hasOwn(WEAPONS, m.wep) ? m.wep : p.wep; if (hero === p.hero && wep === p.wep) return; if (p.dead) { p.next = { hero, wep }; return; } if (this.now < p.stunT || this.now < p.downT) return; const f = p.hp / HEROES_HP[p.hero]; p.hero = hero; p.wep = wep; p.hp = Math.max(1, Math.round(f * HEROES_HP[hero])); p.act = null; this.emit({ t: 'gear', id: p.id, hero, wep, hp: p.hp, max: HEROES_HP[hero] }); }
  back(q, t) { const h = q.hist; let i = h.length - 1; if (i < 0 || t >= h[i][0]) return q; while (i > 0 && h[i - 1][0] > t) i--; if (!i) return { x: h[0][1], y: h[0][2], z: h[0][3] }; const a = h[i - 1], b = h[i], f = Math.min(1, Math.max(0, (t - a[0]) / Math.max(1, b[0] - a[0]))); return { x: a[1] + (b[1] - a[1]) * f, y: a[2] + (b[2] - a[2]) * f, z: a[3] + (b[3] - a[3]) * f }; }
  tick(now) {
    const dt = Math.min(.5, (now - this.last) / 1000); this.last = this.now = now; if (this.over) { if (now > this.over) this.restart(); return; }
    for (const p of this.P.values()) {
      if (p.dead) { if (now > p.dead) this.spawn(p); continue; } if (p.hp < HEROES_HP[p.hero] && now > p.hitT + this.R.healAfter * 1000) p.hp = Math.min(HEROES_HP[p.hero], p.hp + this.R.heal * dt);
      const a = p.act; if (!a) continue; const t = (now - a.t) / 1000, before = t - dt; if (t >= a.v.hit[0] && before <= a.v.hit[1]) for (const q of this.P.values()) { if (q.team === p.team || q.dead || a.hit.has(q.id) || now < q.safeT || now < q.downT) continue; const s = q.act?.v.safe; if (s && now > q.act.t + s[0] * 1000 && now < q.act.t + s[1] * 1000) continue; if (reaches(a.v, p, this.back(q, now - this.lag(p)))) { a.hit.add(q.id); this.strike(p, q, a); if (this.over) return; } } if (t > a.v.d) p.act = null;
    }
    if ((now - this.t0) / 1000 > this.R.time) this.finish();
  }
  strike(p, q, a) {
    const now = this.now, r = blow(a.v, p, { x: q.x, y: q.y, z: q.z, yaw: q.yaw, guard: q.guard, wep: q.wep, air: q.mode === 'air' }), tough = q.act?.v.armor && (now - q.act.t) / 1000 < q.act.v.hit[1] && !r.down; q.hp = Math.max(0, q.hp - r.dmg); q.hitT = now; q.by = p.id; p.combo = now < p.comboT ? p.combo + 1 : 1; p.comboT = now + 1700; const dead = q.hp <= 0;
    if (dead) r.down = true; if (!tough || dead) { if (!r.blk) q.act = null; q.stunT = now + r.stun * 1000; if (r.down) { q.downT = now + 1350; q.stunT = now + 1350; } }
    this.emit({ t: 'hit', a: p.id, b: q.id, m: a.k, dmg: r.dmg, hp: Math.round(q.hp), k: [r2(r.kx), r2(r.ky), r2(r.kz)], s: tough ? 0 : r.stun, down: r.down, blk: r.blk, broke: r.broke, back: r.back, n: p.combo });
    if (dead) { p.k++; q.d++; q.dead = now + this.R.respawn * 1000; this.score[p.team]++; this.emit({ t: 'die', a: p.id, b: q.id, k: p.k, d: q.d, score: this.score, back: this.R.respawn }); if (this.score[p.team] >= this.R.score) this.finish(); }
  }
  finish() { this.over = this.now + this.R.rest * 1000; const [a, b] = this.score; this.emit({ t: 'end', win: a === b ? -1 : a > b ? 0 : 1, score: this.score, rest: this.R.rest, list: [...this.P.values()].map(p => this.card(p)) }); }
  restart() { this.over = 0; this.score = [0, 0]; this.t0 = this.now; for (const p of this.P.values()) { p.k = p.d = 0; } this.emit({ t: 'begin', ...this.info() }); for (const p of this.P.values()) this.spawn(p); }
  info() { return { map: this.map, score: this.score, left: Math.max(0, Math.round(this.R.time - (this.now - this.t0) / 1000)), goal: this.R.score, over: !!this.over }; }
  /** everything that changes all the time, small */
  snap() { return { t: 's', n: Math.round(this.now), left: this.info().left, p: [...this.P.values()].map(p => [p.id, r2(p.x), r2(p.y), r2(p.z), r2(p.yaw), r2(p.vx), r2(p.vz), p.mode[0], (p.guard ? 1 : 0) | (p.crouch ? 2 : 0), Math.round(p.hp), r2(p.look), p.epoch]) }; }
}
