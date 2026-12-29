// The Himalaya map put together. Same shape as badami.js: preload, build, views for the map mode.
import { buildStructures } from './structures.js';
import { buildScenery, preload } from './scenery.js';
import { buildRocks } from './rocks.js';
import { buildLife } from './life.js';
export { preload };
export const TITLE = 'Shaping the Himalaya';
/** signs: name, line (none = only used as the name of the place), x, y, z, view */
export const LABELS = [['Kedarnath Shrine', 'Team 1 spawn', -92, 34, -8, 'kedarnath'], ['Himalayan Pass', 'High ground', -54, 36, -46, 'pass'], ['Sacred Banyan Plaza', 'Key objective', 17, 45, -30, 'banyan'], ['Kailash Monolith', 'East flank', 100, 62, -68, 'kailash'], ['Spiti Citadel', 'Team 2 spawn', 110, 40, -4, 'citadel'], ['Manali Cedar Grove', 'Flanking path', 64, 18, 36, 'grove'], ['River Ford', 'Stepping stones', 26, 5, 68, 'river'], ['Waterwheel Crossing', 'East bank', 30, 14, 49, 'waterwheel'], ['River Ghat', 'Floating diyas', -3, 7, 54, 'ghat'], ['Bazaar', 'Market stalls', 42, 12, 47, 'bazaar'], ['Snow Village', 'West bank', -70, 20, 40, 'village'], ['Banyan Court', '', -6, 0, 6]];
export const VIEWS = { // name: [camera, target]
  overview: [[2, 78, 160], [6, 27, -30]], top: [[4, 250, 1], [4, 0, 0]], banyan: [[-14, 27, 14], [17, 23, -30]], kedarnath: [[-62, 24, 26], [-95, 17, -8]],
  pass: [[-28, 44, 2], [-50, 25, -46]], kailash: [[72, 34, -14], [102, 36, -72]], citadel: [[66, 36, 36], [108, 24, -4]], grove: [[34, 20, 74], [62, 7, 34]],
  ghat: [[-16, 7, 38], [-2, 1.5, 53]], bazaar: [[53, 11, 44], [41, 7, 49]], trishul: [[4, 36, -72], [17, 35, -87]],
  waterwheel: [[10, 9, 64], [27, 4, 50]], ford: [[27, 9, 90], [27, 2, 64]],
  river: [[-22, 8, 57], [16, 5, 24]], court: [[-32, 20, 44], [-6, 10, 6]], ropebridge: [[-10, 38, -40], [-30, 26, -66]], village: [[-34, 17, 62], [-68, 9, 34]], waterfall: [[-21, 13, -14], [-40, 13, -39]],
};
export async function build(step) {
  await step('Building temples', 68); const st = await buildStructures(); await step('Planting forests', 78); const sc = await buildScenery(st), rocks = await buildRocks(st), life = buildLife(st);
  return { objects: [st.group, sc.group, rocks, life.group], updates: [...st.updates, ...sc.updates, ...life.updates], bells: st.bells, fires: st.fires };
}
