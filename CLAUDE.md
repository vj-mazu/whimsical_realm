# Rules for Claude in this project

## Keep modules portable (an Android version is planned)

Write every module so it can be reused in an Android build. The route to Android is not chosen yet (web view wrapper or native), so do not assume one.

| Layer | Where | May use |
|---|---|---|
| Rules and data | `src/core/` | Only other files in `src/core/`. No three.js, no page |
| 3D game | the other files in `src/` | `src/core/`, `src/platform.js`, three.js. No page code |
| Platform | `src/platform.js`, `src/web/`, `src/main.js`, `index.html` | Anything in the browser |

1. New game rules, numbers, weapons, maps and bot logic go in `src/core/`.
2. Start options, saved settings, server address, clipboard and graphics chip name come from `src/platform.js`. Never read `location` or `localStorage` elsewhere.
3. Input is actions, not keys. Controls (`src/web/input.js`) set `walk.ctl` (`f`, `s`, `run`, `low`, `block`, `board`) and call `walk.look`, `walk.jump`, `walk.act('light' | 'heavy' | 'kick' | 'dodge' | 'skill' | 'burst')`. Every new action needs a key (one line in `src/web/keys.js`) and a touch button.
4. What is written on the screen goes through the functions in `src/web/hud.js`; `fight.js` and `walk.js` only call them.
5. Phone and PC players share rooms. Messages are plain JSON; when their fields change, update the server and `tools/fight-test.mjs` too, and raise `VERSION` in `src/core/version.js`.
6. Assets stay in open formats: `.glb`, `.webp`, `.ogg`, and plain binary for terrain.
7. Weak graphics matter: keep the `lite` path (weak PCs) and the `tiny` path (phones, `?touch`; they must stay cool) working and use `src/lod.js` for heavy shapes. Anything first shown during a fight must exist (hidden) when the map loads, or the picture stops while its shader is made.

8. Coins, prices and upgrade levels live in `src/core/upgrades.js`. A new way to do damage must go through `strike` in `src/core/match.js`, so that upgrades count. Breath and drowning live in `src/core/breath.js`; a knock-out of any kind goes through `down`.

Run `node tools/portable-test.mjs` after every change (it checks rules 1, 2 and the layers) and `node tools/touch-test.mjs` after changing controls or the screen layout.

## Android, not done yet

- No app has been built, and nothing has been tried on a real phone.
- In an app the lobby shows a "Server address" box (`inApp` in `src/platform.js`; try it with `?app`).
- An app page served over https cannot connect to a plain `ws://` address on the home network. Use an http page scheme with cleartext allowed, or a server with https. Gyro needs a secure page: `https`, or `http://localhost` inside the app; a plain `http://192...` page gets no sensor.

How to plug in a weapon, map, character, control or screen: see `PORTABLE.md`. Keep it up to date when one of those interfaces changes.
