// node tools/play.mjs   (start-map.bat calls this)   Makes the game ready, starts the game server and opens the game on the strong graphics chip.
// An old game server that still runs on the usual port is noticed: then the next port is used, so that online rooms always work.
// --port: only say on which port the right game server runs (used by play-over-internet.bat).
// NO_OPEN=1: do not open a browser.   PORT: first port to try.   DIST: folder of the finished game.
import fs from 'fs'; import path from 'path'; import net from 'net'; import { spawn, spawnSync } from 'child_process'; import { fileURLToPath } from 'url'; import { VERSION } from '../src/core/version.js';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), DIST = path.resolve(ROOT, process.env.DIST ?? 'dist'), FIRST = +(process.env.PORT ?? 8080), PORTS = [FIRST, FIRST + 10, FIRST + 11, FIRST + 12]; process.chdir(ROOT);
const run = (cmd, args, shell) => { const r = spawnSync(cmd, args, { stdio: 'inherit', shell }); if (r.status) { console.error('\n  That did not work. The reason is written above.\n'); process.exit(1); } };
const ask = process.argv.includes('--port');
if (!ask && (!fs.existsSync('node_modules/vite') || !fs.existsSync('node_modules/ws'))) { console.log('\n  First start: getting the parts of the game ...\n'); run('npm install', [], true); }
/** the newest change in a file or folder */
const newest = f => { const s = fs.statSync(f, { throwIfNoEntry: false }); return !s ? 0 : s.isDirectory() ? Math.max(0, ...fs.readdirSync(f).map(n => newest(path.join(f, n)))) : s.mtimeMs; };
if (!ask && Math.max(...['src', 'public', 'index.html', 'vite.config.js', 'package.json'].map(newest)) > newest(path.join(DIST, 'index.html'))) { console.log('\n  Making the game ready ...\n'); run(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--logLevel', 'warn', '--emptyOutDir', '--outDir', DIST]); }
/** 'ours': the right server is running there, 'free', or 'taken' by an old server or another program */
const state = async port => {
  const busy = await new Promise(r => { const c = net.connect(port, '127.0.0.1'); c.setTimeout(1500, () => { c.destroy(); r(true); }); c.on('connect', () => { c.destroy(); r(true); }); c.on('error', () => r(false)); }); if (!busy) return 'free';
  try { return (await (await fetch(`http://127.0.0.1:${port}/version`, { signal: AbortSignal.timeout(2500) })).text()).trim() === 'whimsical-realm ' + VERSION ? 'ours' : 'taken'; } catch { return 'taken'; }
};
function open(url) {
  if (process.env.NO_OPEN) return console.log('  open ' + url); const E = process.env, app = [[E.ProgramFiles, 'Google/Chrome/Application/chrome.exe'], [E['ProgramFiles(x86)'], 'Google/Chrome/Application/chrome.exe'], [E.LOCALAPPDATA, 'Google/Chrome/Application/chrome.exe'], [E['ProgramFiles(x86)'], 'Microsoft/Edge/Application/msedge.exe'], [E.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe']].filter(q => q[0]).map(q => path.join(...q)).find(f => fs.existsSync(f));
  if (!app) return console.log(`\n  Open this address in your browser: ${url}\n`);
  spawn(app, [`--user-data-dir=${path.join(E.LOCALAPPDATA, 'WhimsicalRealmMap')}`, '--no-first-run', '--no-default-browser-check', '--force_high_performance_gpu', '--start-maximized', `--app=${url}`], { detached: true, stdio: 'ignore' }).unref();
}
if (ask) { for (const p of PORTS) if (await state(p) === 'ours') { console.log(p); process.exit(0); } process.exit(1); }
const S = []; for (const p of PORTS) { const s = await state(p); S.push(s); if (s === 'ours') { console.log(`\n  The game server is already running on port ${p}.`); open(`http://localhost:${p}/`); process.exit(0); } }
const port = PORTS[S.indexOf('free')]; if (!port) { console.error('\n  No free port. Close the old game server windows and start again.\n'); process.exit(1); } if (port !== FIRST) console.log(`\n  An older game server (or another program) uses port ${FIRST}, so port ${port} is used now.`);
const srv = spawn(process.execPath, ['server/server.mjs', port], { stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, DIST } }); let ready = false; srv.stdout.on('data', d => { process.stdout.write(d); if (!ready) { ready = true; open(`http://localhost:${port}/`); } }); srv.on('exit', c => process.exit(c ?? 0)); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => srv.kill());
