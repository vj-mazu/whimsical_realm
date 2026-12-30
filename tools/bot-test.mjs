// node tools/bot-test.mjs [maps]   a player stands still between two places on every path; a computer fighter must come to him without turning round and round. Needs the dev server.
import { chromium } from 'playwright-core'; const maps = process.argv.slice(2); let all = 0; if (!maps.length) maps.push('himalaya', 'badami', 'hampi');
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu'] });
for (const map of maps) {
  const p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.stack)); await p.goto(`http://127.0.0.1:${process.env.PORT ?? 5173}/?fixed&nolabels&quality=phone&map=${map}`); await p.waitForFunction(() => window.MAPGAME?.ready, null, { timeout: 120000 });
  const r = await p.evaluate(async map => {
    const { ARENAS } = await import('/src/core/arenas.js'), { makeBrain } = await import('/src/core/bots.js'), { makeBody } = await import('/src/body.js'), M = MAPGAME, W = M.walk.world, A = ARENAS[map], bad = []; M.renderer.setAnimationLoop(null); W.prepare(); let n = 0;
    for (const e of A.e.split(' ')) for (const [f, t] of [e.split('-'), e.split('-').reverse()]) for (const [pb, pp] of [[.03, .45], [.5, .97], [.2, .8]]) {
      const a = A.n[f], z = A.n[t], at = k => [0, 1, 2].map(i => a[i] + (z[i] - a[i]) * k), B = makeBody(W, {}), T = makeBody(W, {}), put = (o, q) => { let y = q[1], b = 1e9; for (const u of [.6, 1.2, 1.8, 2.4, 3, 3.6]) { const h = W.floorAt(q[0], q[1] + u, q[2]), e = h < q[1] - .6 ? 9 : Math.abs(h - q[1]); /* on a bridge, not under it */ if (e < b) { b = e; y = h; } } o.place(q[0], y + .3, q[2]); }; put(B, at(pb)); put(T, at(pp)); if (B.swim || T.swim || Math.hypot(B.pos.x - T.pos.x, B.pos.z - T.pos.z) < 5) continue; n++;
      const brain = makeBrain(map, B, .55), foe = { pos: T.pos, vel: T.vel, dead: 0, act: null, guard: false, stunned: false }, me = { wep: 'katana', hero: 'agni', en: 0, skillOk: false }, d0 = B.pos.distanceTo(T.pos); let turns = 0, last = null, k = 0, d = d0; const lim = 60 * (d0 / 4 + 6);
      for (; k < lim; k++) { const o = brain(1 / 60, me, [foe], W); if (o.jump) B.jump(); B.step(1 / 60, o.inp); d = B.pos.distanceTo(T.pos); if (d < 3) break; const y = o.inp.yaw; if (last !== null && Math.abs(Math.atan2(Math.sin(y - last), Math.cos(y - last))) > 2) turns++; last = y; }
      if (k >= lim || turns > 2) bad.push(`${f}-${t} from ${pb} to ${pp}: ${turns} turns, ${k >= lim ? 'never came, still ' + d.toFixed(1) + ' m away' : 'came'}`);
    }
    { // the player is on a roof, the fighter below him: he waits, he does not shake
      const B = makeBody(W, {}), q = Object.values(A.n)[0]; B.place(q[0], q[1] + 1, q[2]); const T = { x: q[0], y: q[1] + 6, z: q[2] + 4 }; Object.setPrototypeOf(T, B.pos.constructor.prototype); const brain = makeBrain(map, B, .55); let turns = 0, last = null; n++; for (let k = 0; k < 900; k++) { const o = brain(1 / 60, { wep: 'katana', hero: 'agni', en: 0 }, [{ pos: T, vel: B.vel }], W); B.step(1 / 60, o.inp); const y = o.inp.yaw; if (last !== null && Math.abs(Math.atan2(Math.sin(y - last), Math.cos(y - last))) > 2) turns++; last = y; } if (turns > 6) bad.push(`player on a roof: ${turns} turns`);
    } return { n, bad };
  }, map); all += r.bad.length; console.log(map, r.n, 'chases,', r.bad.length, 'problems'); r.bad.slice(0, 25).forEach(x => console.log('  ' + x)); await p.close();
}
await b.close(); process.exit(all ? 1 : 0);
