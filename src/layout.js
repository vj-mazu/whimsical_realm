// The chosen map. Everything shared by all maps (ground, water, bodies, sound) asks here; what belongs to one map imports its own file in maps/.
import * as himalaya from './maps/himalaya.js';
import * as badami from './maps/badami.js';
export * from './maps/noise.js';
const pick = typeof location === 'undefined' ? process.env.MAP : new URLSearchParams(location.search).get('map'), M = pick === 'badami' ? badami : himalaya;
export const { NAME, SUN, START, MAP, POINTS, SOUND, BANKS, FLOW, LAKE_COL, height, weights, riverD } = M;
