// Coins and upgrades: weapon (each weapon on its own), armour, super power (each fighter on its own). Pure numbers: used by the match on the server, the match in the browser and the Upgrades page.
export const MAX_LEVEL = 5, PRICES = [100, 200, 350, 550, 800], FIRST_COINS = 150;
/** what one level gives */
export const GAIN = { wep: .05, arm: .04, pow: .08, energy: .06 };
/** levels travel as [weapon, armour, power]. Whatever arrives becomes three whole numbers from 0 to 5 */
export const cleanUp = u => [0, 1, 2].map(i => { const v = Array.isArray(u) ? u[i] : 0; return typeof v === 'number' && v > 0 ? Math.min(MAX_LEVEL, Math.floor(v)) : 0; });
/** damage after upgrades. k: which move (l0, h, skill, burst, kick ...) */
export function upDamage(d, k, by, to) { const a = k === 'burst' ? 1 + GAIN.pow * by[2] : /^(kick|fly)/.test(k) ? 1 : 1 + GAIN.wep * by[0], b = 1 - GAIN.arm * to[1]; return d > 0 && (a !== 1 || b !== 1) ? Math.max(1, Math.round(d * a * b)) : d; }
export const upHeal = (h, up) => Math.round(h * (1 + GAIN.pow * up[2])), upEnergy = up => 1 + GAIN.energy * up[2];
/** bots grow with the player, so that a strong player still has a fight */
export const botUp = (mine, level) => mine.map(v => level === 'easy' ? 0 : level === 'hard' ? v : Math.round(v * .6));
/** coins for a match. k: knock-outs, dd: damage, end: null when leaving early, else 'win' | 'draw' | 'lose'; level: how hard the bots are, online counts as normal */
export function reward({ k = 0, dd = 0, end = null, level = 'normal' }) { if (!(dd > 0)) return 0; return Math.round((k * 10 + dd / 10 + ({ win: 100, draw: 50, lose: 25 }[end] ?? 0)) * ({ easy: .6, hard: 1.4 }[level] ?? 1)); }
/** the player's own coins and levels. store: { get(key), set(key, text) }. kind: 'wep' | 'arm' | 'pow'; key: weapon or fighter ('' for armour) */
export function makeProgress(store) {
  const read = () => { let o; try { o = JSON.parse(store.get('up') ?? '{}'); } catch { } return o && typeof o === 'object' ? o : {}; }, id = (kind, key) => kind === 'arm' ? 'arm' : kind + ':' + key, lv = v => cleanUp([v])[0];
  const api = {
    get coins() { const s = store.get('coins'), n = s === null || s === undefined || s === '' ? FIRST_COINS : Math.floor(+s); return Number.isFinite(n) && n > 0 ? n : 0; },
    level(kind, key = '') { const o = read(), k = id(kind, key); return Object.hasOwn(o, k) ? lv(o[k]) : 0; },
    levels(hero, wep) { return [api.level('wep', wep), api.level('arm'), api.level('pow', hero)]; },
    /** coins for the next level, null at the top */ price(kind, key) { return PRICES[api.level(kind, key)] ?? null; },
    buy(kind, key = '') { const c = api.price(kind, key), have = api.coins; if (c === null || have < c) return false; const o = read(); o[id(kind, key)] = api.level(kind, key) + 1; store.set('up', JSON.stringify(o)); store.set('coins', String(have - c)); return true; },
    earn(n) { if (n > 0) store.set('coins', String(api.coins + Math.round(n))); return n; },
  }; return api;
}
