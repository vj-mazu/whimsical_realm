// The chosen map. Everything shared by all maps (ground, water, bodies, sound) asks here; what belongs to one map imports its own file in maps/.
import * as himalaya from './core/maps/himalaya.js';
import * as badami from './core/maps/badami.js';
import * as hampi from './core/maps/hampi.js';
export * from './core/maps/noise.js';
import { option, store } from './platform.js';
const ALL = { himalaya, badami, hampi }, M = ALL[option('map') ?? store.get('map')] ?? himalaya;
export const { NAME, SUN, START, MAP, POINTS, SOUND, BANKS, FLOW, LAKE_COL, height, weights, riverD } = M;
