// The way to the game: a WebSocket to the server, or a match running right here in the browser (practice). Both speak the same messages.
import { Match } from './match.js';
export function online(url, hello, on) { // on: { msg(m), closed(reason) }
  let ws, done = false, ping = 0, timer; const fail = r => { if (done) return; done = true; clearInterval(timer); on.closed(r); }; try { ws = new WebSocket(url); } catch { setTimeout(() => fail('server')); return { send() { }, close() { }, get ping() { return 0; } }; }
  const late = setTimeout(() => { if (ws.readyState !== 1) { fail('server'); ws.close(); } }, 6000);
  ws.onopen = () => { clearTimeout(late); ws.send(JSON.stringify({ t: 'hello', ...hello })); timer = setInterval(() => ws.readyState === 1 && ws.send(JSON.stringify({ t: 'ping', c: Math.round(performance.now()), r: Math.round(ping) })), 1500); };
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.t === 'pong') { const p = performance.now() - m.c; ping = ping ? ping * .7 + p * .3 : p; return; } if (m.t === 'no') { fail(m.why); ws.close(); return; } on.msg(m); }; ws.onclose = () => fail('lost'); ws.onerror = () => { };
  return { send(m) { if (ws.readyState === 1 && ws.bufferedAmount < 60000) ws.send(JSON.stringify(m)); }, close() { done = true; clearInterval(timer); clearTimeout(late); ws.close(); }, get ping() { return ping; } };
}
export function local(hello, on) {
  const now = () => performance.now(), q = []; let stop = false; const m = new Match({ map: hello.map, now: now(), emit: x => q.push(x), rules: hello.rules, trust: true }), me = m.add({ ...hello, owner: 1 }), flush = () => { while (q.length) on.msg(q.shift()); };
  queueMicrotask(() => { q.length = 0; on.msg({ t: 'hi', you: me.id, cid: 1, host: true, code: null, ...m.info(), list: [...m.P.values()].map(p => m.card(p)), n: now() }); });
  let last = 0; return { match: m, ping: 0, close() { stop = true; }, send(x) { if (stop) return; m.now = Math.max(m.now, now()); const p = m.P.get(x.id ?? me.id); if (x.t === 'st' && p) { if (p.bot) p.slack = 99; m.state(p, x); } else if (x.t === 'act' && p) m.act(p, x); else if (x.t === 'gear' && p) m.gear(p, x); else if (x.t === 'bot') m.add({ ...x, bot: true, owner: 1 }); else if (x.t === 'unbot') m.remove(x.id); else if (x.t === 'team' && p) m.swap(p); flush(); },
    tick() { if (stop) return; const t = now(); if (t - last < 25) return; last = t; m.tick(t); flush(); on.msg(m.snap()); } };
}
