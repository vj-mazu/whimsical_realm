# Whimsical Realm: Indian Himalaya map

A 3D game map in Three.js. It has no player or gameplay yet.

    npm install
    npm run dev      # opens the map in the browser
    start-map.bat    # double-click: opens it in its own window on the fast graphics card
    F or the Walk button: explore on foot (WASD, mouse, Shift, Space, C). `node tools/walk-test.mjs` tests every route.
    npm run build    # static files in dist/

Controls: left-drag moves, right-drag rotates, wheel zooms. Keys: M full map, T top view, L labels, N time of day (or `?time=Night`).
The terrain is pre-calculated into `public/terrain.bin`; Vite refreshes it when `src/layout.js` changes.

Add `?view=kailash` to the URL to open a specific view (names are in `VIEWS` in `src/main.js`).

| File | What it holds |
|---|---|
| `src/layout.js` | Heights, rivers, paths, bridges and game points (`POINTS`). Edit the map here |
| `src/structures.js` | Temples, citadel, houses, bridges, stairs |
| `src/builder.js` | Building kit: shikhara, pillar, mandapa, chhatri |
| `src/scenery.js` | Trees, rocks, grass, boats, waterfalls, fire, flags |
| `src/life.js` | Ghat, bazaar, garlands, rangoli, prayer wheels, trishul, camp, birds, weather |
| `src/daytime.js`, `src/sky.js` | Morning, sunset and night lighting |
| `src/terrain.js`, `src/water.js`, `src/materials.js` | Ground mesh, river, shaders |

`window.MAPGAME` exposes `ground(x, z)` (ground height) and `POINTS` (spawns, objective) for adding gameplay.

Testing, with `npm run dev -- --port 5199` running: `node tools/shot.mjs <folder> overview kailash` takes screenshots, `node tools/check.mjs` checks routes and render cost.

Textures, rock models and sky are from Poly Haven (polyhaven.com), licence CC0.
