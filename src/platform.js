// The one place that knows where the game is running: start options, saved settings, server address, clipboard, graphics chip.
// For another platform (an Android app, for example) replace this file and src/web/; nothing else asks the page directly.
const web = typeof window !== 'undefined' && typeof location !== 'undefined', env = globalThis.process?.env ?? {}, Q = new URLSearchParams(web ? location.search : '');
/** start options: ?map= ?quality= ?time= ?view= ?room= ... (without a page: environment variables MAP, QUALITY ...) */
export const option = k => web ? Q.get(k) : env[k.toUpperCase()] ?? null, has = k => option(k) !== null;
const mem = {}; /** saved settings; if saving is not allowed they last until the game closes */
export const store = {
  get(k) { try { return globalThis.localStorage?.getItem(k) ?? mem[k] ?? null; } catch { return mem[k] ?? null; } },
  set(k, v) { mem[k] = String(v); try { globalThis.localStorage?.setItem(k, v); } catch { } },
};
/** inside an app the files do not come from the game server, so the player types its address */
export const inApp = web && (!!window.Capacitor || !/^https?:$/.test(location.protocol) || has('app'));
export const onServerPc = web && !inApp && /^(localhost|127\.|\[::1\])/.test(location.hostname);
export const touch = web && (has('touch') || matchMedia('(pointer:coarse)').matches);
/** a phone or tablet: a finger is the main way to point (a laptop with a touch screen says no). Not asked from the graphics chip: inside an app its name is often hidden */
export const phone = web && (touch || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
/** iPhone or iPad: gravity is reported the other way round there */
export const ios = web && (/iPhone|iPad|iPod/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
/** '192.168.1.8', '192.168.1.8:8080', 'https://name.example' -> page address of the server, or null */
export function cleanServer(s) { s = String(s ?? '').trim(); if (!s) return null; const plain = !/^[a-z]+:\/\//i.test(s); try { const u = new URL(plain ? 'http://' + s : s.replace(/^ws/i, 'http')); if (!/^https?:$/.test(u.protocol) || !u.hostname) return null; if (plain && !u.port) u.port = 8080; return u.origin; } catch { return null; } }
const home = () => inApp ? cleanServer(option('server') ?? store.get('server')) : web ? location.origin : cleanServer(env.SERVER);
/** where online matches run, or null when no address is known */
export const serverUrl = () => { const h = home(); return h && h.replace(/^http/, 'ws') + '/ws'; };
/** link that brings a friend into the room; lan: the address the server gives for other devices */
export const joinLink = (map, room, lan) => `${onServerPc && lan ? lan : home()}${inApp ? '/' : location.pathname}?map=${map}&room=${room}`;
/** each map is loaded fresh */
export const openMap = (map, room, go) => { const u = new URL(location.href); for (const k of ['map', 'room', 'go', 'view', 'time']) u.searchParams.delete(k); u.searchParams.set('map', map); if (room) u.searchParams.set('room', room); if (go) u.searchParams.set('go', go); store.set('map', map); location.href = u.href; };
export const reload = () => location.reload();
/** keeps the address in step with the room, so that a reload comes back to it */
export const remember = (map, room) => { const u = new URL(location.href); u.searchParams.set('map', map); u.searchParams.delete('go'); if (room) u.searchParams.set('room', room); else u.searchParams.delete('room'); history.replaceState(null, '', u.search); };
export async function copyText(t) { try { await navigator.clipboard.writeText(t); return true; } catch { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok; } }
export const idle = f => (globalThis.requestIdleCallback ?? setTimeout)(f);
export const newAudio = () => { const C = globalThis.AudioContext ?? globalThis.webkitAudioContext; return C ? new C() : null; };
/** name of the graphics chip, '' if unknown */
export const gpuName = (() => { if (!web) return ''; try { const c = document.createElement('canvas').getContext('webgl2', { powerPreference: 'high-performance' }), e = c?.getExtension('WEBGL_debug_renderer_info'), n = e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; c?.getExtension('WEBGL_lose_context')?.loseContext(); return n; } catch { return ''; } })();
/** weak graphics: Intel built-in chips and phones */
export const weakGpu = /Intel/i.test(gpuName) && !/Arc/i.test(gpuName) || /Adreno|Mali|PowerVR|Xclipse|Immortalis/i.test(gpuName);
