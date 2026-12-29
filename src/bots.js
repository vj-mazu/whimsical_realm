// The computer fighters: they follow the known paths to the nearest enemy, then fight: come close, combine blows, block, kick a blocker, dodge, step back.
import { ARENAS, route, nearest } from './arenas.js';
import { moveOf, WEAPONS } from './combat.js';
const R = Math.random;
export function makeBrain(map, body, skill = .5) {
  const ar = ARENAS[map]; let tgt = null, path = [], think = 0, plan = 'go', planT = 0, side = 1, combo = 0, stuck = 0, lx = 0, lz = 0, seen = null, def = null, jumpT = 2, clear = false, clearT = 0;
  const inp = { f: 0, s: 0, yaw: 0, fast: false, low: false, slow: 1, dash: null };
  /** me, foes: { pos, act (what he is doing), guard, stunned }. gives { inp, face, guard, act } */
  return function (dt, me, foes, W) {
    const p = body.pos, out = { inp, face: null, guard: false, act: null }; think -= dt; planT -= dt; jumpT -= dt; clearT -= dt; inp.fast = false; inp.f = inp.s = 0; inp.slow = 1;
    if (think <= 0 || !tgt || tgt.dead) { think = .5 + R() * .4; let b = 1e9; tgt = null; for (const f of foes) { if (f.dead) continue; const d = f.pos.distanceTo(p) * (f === tgt ? .8 : 1) + (f.crowd ?? 0) * 3; if (d < b) { b = d; tgt = f; } } if (tgt) { const a = nearest(ar, p.x, p.y, p.z), z = nearest(ar, tgt.pos.x, tgt.pos.y, tgt.pos.z); if (path.at(-1) !== z || !path.length || stuck > 1) { path = route(ar, a, z); if (path.length > 1) { const q = ar.n[path[0]], r = ar.n[path[1]]; if (Math.hypot(r[0] - p.x, r[2] - p.z) < Math.hypot(r[0] - q[0], r[2] - q[2])) path.shift(); } } } }
    if (!tgt) return out; const dx = tgt.pos.x - p.x, dz = tgt.pos.z - p.z, d = Math.hypot(dx, dz), dy = tgt.pos.y - p.y; if (clearT <= 0) { clearT = .3; body.dirTo ??= p.clone(); body.dirTo.set(dx / d, dy / d, dz / d); clear = d < 16 && Math.abs(dy) < 2.2 && !W.cast(p.x, p.y + 1.1, p.z, body.dirTo, Math.max(.1, d - .4)); }
    const go = (x, z, fast) => { inp.yaw = Math.atan2(-(x - p.x), -(z - p.z)); inp.f = 1; inp.fast = fast; };
    if (body.swim) { const q = ar.n[nearest(ar, p.x, 0, p.z)]; go(q[0], q[2], true); if (jumpT < 0) { jumpT = .6; out.jump = true; } return out; }
    if (!clear) { while (path.length && Math.hypot(ar.n[path[0]][0] - p.x, ar.n[path[0]][2] - p.z) < 1.6) path.shift(); if (path.length) { const q = ar.n[path[0]]; go(q[0], q[2], true); } else go(tgt.pos.x, tgt.pos.z, true); const mv = Math.hypot(p.x - lx, p.z - lz); lx = p.x; lz = p.z; stuck = mv < 1.2 * dt ? stuck + dt : Math.max(0, stuck - dt * 2); if (stuck > .5) { inp.s = side; if (jumpT < 0) { out.jump = true; jumpT = .8; side = -side; } } if (stuck > 5) { const q = ar.n[nearest(ar, p.x, p.y, p.z)]; body.place(q[0], q[1] + .3, q[2]); stuck = 0; path = []; } return out; }
    stuck = 0; out.face = Math.atan2(dx, dz); const wep = me.wep, reach = WEAPONS[wep].light[0].reach;
    // he swings: block, or dodge what cannot be blocked, if quick enough
    if (tgt.act !== seen) { seen = tgt.act; if (seen && d < 3.8 && seen.anim !== 'roll' && R() < skill * .85) def = { t: .06 + (1 - skill) * .2, left: .4, dodge: seen.breaks || R() < .15 }; }
    if (def && (def.t -= dt) < 0) { inp.yaw = out.face + Math.PI; if (def.dodge) { out.act = 'dodge'; inp.s = side; def = null; } else { out.guard = true; if ((def.left -= dt) < 0) def = null; } return out; }
    if (planT <= 0) { const r = R(); plan = d > reach + 1.5 ? 'go' : r < .55 + skill * .25 ? 'hit' : r < .85 ? 'circle' : 'back'; planT = plan === 'hit' ? .9 + R() : .4 + R() * (1.1 - skill * .6); side = R() < .5 ? -1 : 1; combo = 0; }
    inp.yaw = out.face + Math.PI; const want = reach * .8;
    if (plan === 'back' && d < 4.5) { inp.f = -1; inp.slow = .7; } else if (plan === 'circle' && d < reach + 2.5) { inp.s = side; inp.f = d > want + .8 ? .5 : 0; inp.slow = .6; } else if (d > want) { inp.f = 1; inp.fast = d > 6; }
    if (d > 3.4 && d < 5 && jumpT < 0 && R() < skill * dt * 1.6) { out.jump = true; jumpT = 3; out.air = true; } if (body.air && d < 2.6 && body.vy < 2) out.act = R() < .5 ? 'fly' : 'a';
    if (plan === 'hit' && d < reach + .1 && !body.air) { if (tgt.guard && R() < .5 + skill * .4) out.act = 'kick'; else if ((tgt.stunned && R() < .35) || R() < .1) out.act = 'h'; else out.act = 'l' + combo; if (R() < .12 && !combo) out.act = 'kick'; }
    out.took = k => { if (k[0] === 'l') combo = (combo + 1) % 3; if (k === 'h' || (k[0] === 'l' && !combo)) { plan = R() < .5 ? 'circle' : 'back'; planT = (.5 + R() * .6) * (1.3 - skill); } else planT = Math.max(planT, .5); }; return out;
  };
}
