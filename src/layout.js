// The chosen map. Everything shared by all maps (ground, water, bodies, sound) asks here; what belongs to one map imports its own file in maps/.
import * as himalaya from './core/maps/himalaya.js';
import * as badami from './core/maps/badami.js';
export * from './core/maps/noise.js';
import { option } from './platform.js';
const M = option('map') === 'badami' ? badami : himalaya;
export const { NAME, SUN, START, MAP, POINTS, SOUND, BANKS, FLOW, LAKE_COL, height, weights, riverD } = M;
