// The computer fighters: they follow the known paths to the nearest enemy, then fight: come close, combine blows, block, kick a blocker, dodge, step back.
import { ARENAS, way, nearest } from './arenas.js';
import { HAND, moveOf, WEAPONS } from './combat.js';
const R = Math.random;
export function makeBrain(map, body, skill = .5) {
  const ar = ARENAS[map]; let tgt = null, path = [], think = 0, plan = 'go', planT = 0, side = 1, combo = 0, stuck = 0, lx = 0, lz = 0, seen = null, def = null, jumpT = 2, clear = false, clearT = 0, wet = 0, idle = 0, held = 0, blind = 0, ix = 0, iz = 0;
  const inp = { f: 0, s: 0, yaw: 0, fast: false, low: false, slow: 1, dash: null };
  /** me, foes: { pos, act (what he is doing), guard, stunned }. gives { inp, face, guard, act } */
  return function (dt, me, foes, W) {
    const p = body.pos, out = { inp, face: null, guard: false, act: null }; think -= dt; planT -= dt; jumpT -= dt; clearT -= dt; blind -= dt; inp.fast = false; inp.f = inp.s = 0; inp.slow = 1;
    if (think <= 0 || !tgt || tgt.dead) { think = .5 + R() * .4; let b = 1e9; tgt = null; for (const f of foes) { if (f.dead) continue; const d = f.pos.distanceTo(p) * (f === tgt ? .8 : 1) + (f.crowd ?? 0) * 3; if (d < b) { b = d; tgt = f; } } if (tgt && blind <= 0) path = way(ar, p, tgt.pos); }
    if (!tgt) return out; const dx = tgt.pos.x - p.x, dz = tgt.pos.z - p.z, d = Math.hypot(dx, dz), dy = tgt.pos.y - p.y; if (clearT <= 0) { clearT = .3; body.dirTo ??= p.clone(); body.dirTo.set(dx / d, dy / d, dz / d); clear = d < (WEAPONS[me.wep].far ? 24 : 16) && Math.abs(dy) < (WEAPONS[me.wep].far ? 7 : 2.2) && !W.cast(p.x, p.y + 1.1, p.z, body.dirTo, Math.max(.1, d - .4)); }
    const go = (x, z, fast) => { inp.yaw = Math.atan2(-(x - p.x), -(z - p.z)); inp.f = 1; inp.fast = fast; };
    // stuck for long, in the water or anywhere else far from the enemy: start again from a place on the path
    if (Math.hypot(p.x - ix, p.z - iz) > 2 || clear && d < 20) { ix = p.x; iz = p.z; idle = 0; } else idle += dt; wet = body.swim ? wet + dt : 0;
    if (wet > 7 || idle > 7) { const q = ar.n[nearest(ar, p.x, Math.max(2, p.y), p.z)]; body.place(q[0], q[1] + .3, q[2]); wet = idle = stuck = 0; path = []; tgt = null; return out; }
    if (body.swim) { const q = ar.n[nearest(ar, p.x, 0, p.z)]; go(q[0], q[2], true); if (jumpT < 0) { jumpT = .6; out.jump = true; } return out; }
    // he is in sight but something low is in between: find a way round or jump
    if (clear && !WEAPONS[me.wep].far && !me.act && body.stun <= 0 && d > 3 && Math.hypot(p.x - lx, p.z - lz) < .6 * dt) held += dt; else held = Math.max(0, held - dt * 3); if (held > 1) { held = 0; blind = 2; } if (blind > 0) clear = false; if (clear) { lx = p.x; lz = p.z; }
    if (!clear) { while (path.length && Math.hypot(ar.n[path[0]][0] - p.x, ar.n[path[0]][2] - p.z) < 1.6) path.shift(); if (path.length) { const q = ar.n[path[0]]; go(q[0], q[2], true); } else if (d < 1.3) { stuck = idle = 0; return out; } /* he is right above or below, on a roof for example: wait for him */ else go(tgt.pos.x, tgt.pos.z, true); const mv = Math.hypot(p.x - lx, p.z - lz); lx = p.x; lz = p.z; stuck = mv < 1.2 * dt ? stuck + dt : Math.max(0, stuck - dt * 2); if (stuck > .5) { inp.s = side; if (jumpT < 0) { out.jump = true; jumpT = .8; side = -side; } } if (stuck > 5) { const q = ar.n[nearest(ar, p.x, p.y, p.z)]; body.place(q[0], q[1] + .3, q[2]); stuck = 0; path = []; } return out; }
    stuck = 0; out.face = Math.atan2(dx, dz); const wep = me.wep, far = WEAPONS[wep].far, reach = far ? 1.8 : WEAPONS[wep].light[0].reach, sure = (1 - skill) * .09, V = tgt.vel;
    /** for throws: direction, distance and height of the target, with the small mistakes a player also makes */ out.aim = v => { const t = d / v * skill, x = dx + (V?.x ?? 0) * t, z = dz + (V?.z ?? 0) * t; return { y: Math.atan2(x, z) + (R() - .5) * 2 * sure, d: Math.hypot(x, z), h: tgt.pos.y + 1.05 - p.y - HAND, e: (R() - .5) * sure }; };
    // he swings: block, or dodge what cannot be blocked, if quick enough
    if (tgt.act !== seen) { seen = tgt.act; if (seen && d < 3.8 && seen.anim !== 'roll' && R() < skill * .85) def = { t: .06 + (1 - skill) * .2, left: .4, dodge: seen.breaks || R() < .15 }; }
    if (def && (def.t -= dt) < 0) { inp.yaw = out.face + Math.PI; if (def.dodge) { out.act = 'dodge'; inp.s = side; def = null; } else { out.guard = true; if ((def.left -= dt) < 0) def = null; } return out; }
    if (me.en >= 100 && !body.air && d < Math.max(2.6, moveOf(wep, 'burst', me.hero).reach * .7) + (moveOf(wep, 'burst', me.hero).shot ? 8 : 0) && R() < dt * 2.5) { out.act = 'burst'; return out; }
    if (me.skillOk && !tgt.guard && d > 3.4 && d < 15 && !body.air && R() < dt * (.25 + skill * .9)) { out.act = 'skill'; return out; }
    if (far) { // archer: stays away, walks sideways, shoots when the way is free
      if (planT <= 0 || body.held && jumpT < 0) { planT = .8 + R() * 1.4; jumpT = .5; side = -side; } inp.yaw = out.face + Math.PI; inp.s = side * (R() < .02 ? 0 : 1); inp.slow = .55; inp.f = d > 15 ? 1 : d < 6 ? -1 : 0; if (d < 2.2) { out.act = R() < .5 ? 'kick' : 'dodge'; inp.s = side; } else if (!body.air && R() < dt * (.9 + skill * 1.6)) out.act = R() < .22 ? 'h' : 'l' + combo; out.took = k => { if (k[0] === 'l') combo = (combo + 1) % 3; }; return out; }
    if (planT <= 0) { const r = R(); plan = d > reach + 1.5 ? 'go' : r < .55 + skill * .25 ? 'hit' : r < .85 ? 'circle' : 'back'; planT = plan === 'hit' ? .9 + R() : .4 + R() * (1.1 - skill * .6); side = R() < .5 ? -1 : 1; combo = 0; }
    inp.yaw = out.face + Math.PI; const want = reach * .8;
    if (plan === 'back' && d < 4.5) { inp.f = -1; inp.slow = .7; } else if (plan === 'circle' && d < reach + 2.5) { inp.s = side; inp.f = d > want + .8 ? .5 : 0; inp.slow = .6; } else if (d > want) { inp.f = 1; inp.fast = d > 6; }
    if (d > 3.4 && d < 5 && jumpT < 0 && R() < skill * dt * 1.6) { out.jump = true; jumpT = 3; out.air = true; } if (body.air && d < 2.6 && body.vy < 2) out.act = R() < .5 ? 'fly' : 'a';
    if (plan === 'hit' && d < reach + .1 && !body.air) { if (tgt.guard && R() < .5 + skill * .4) out.act = 'kick'; else if ((tgt.stunned && R() < .35) || R() < .1) out.act = 'h'; else out.act = 'l' + combo; if (R() < .12 && !combo) out.act = 'kick'; }
    out.took = k => { if (k[0] === 'l') combo = (combo + 1) % 3; if (k === 'h' || (k[0] === 'l' && !combo)) { plan = R() < .5 ? 'circle' : 'back'; planT = (.5 + R() * .6) * (1.3 - skill); } else planT = Math.max(planT, .5); }; return out;
  };
}
