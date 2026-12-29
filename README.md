# Whimsical Realm

A 3D melee fighting game in the browser, made with Three.js. Three characters, seven weapons, two Indian maps, and team deathmatch with friends or against bots.

    start-map.bat            double-click: builds the game, starts the server and opens it on the fast graphics card
    play-over-internet.bat   optional: gives friends outside your home a web address (needs cloudflared)

By hand: `npm install`, then `npm run play` and open http://localhost:8080. For editing use `npm run dev`; online rooms also need `npm run serve` in a second window.

## Playing with friends

1. One person starts the game, presses **Create a room** and sends the room link or the 5-letter code.
2. The others open the link and press **Join**, or type the code.
3. On the same Wi-Fi, use the "Friends on your Wi-Fi" address that the server window shows. Windows may ask once to allow Node.js through the firewall.

Up to 8 fighters are in a room. The host can fill empty places with bots (`=` adds, `-` removes). The first team to 20 knock-outs wins, or the team in front after 8 minutes.

## Keys

| Key | Does |
|---|---|
| W A S D, mouse, Shift, Space | Move, look, sprint, jump |
| Click, click, click | Three-blow combo |
| R | Heavy blow |
| Q, Q again | Kick, spin kick |
| Space + click, Space + Q | Jump attack, flying kick |
| Right mouse or B | Block |
| X | Dodge roll |
| 1 2 3 / 4-9 and 0 | Character / weapon |
| Tab, G, F | Score, change team, leave or open the menu |
| E, V, N, M, H | Ring a bell, first person, time of day, sound, key list |

On a phone or tablet: left thumb moves (push to the edge to sprint), right side turns the view, buttons strike. Tap **Score** to see the table, change character, weapon or team, and add or remove bots; tap it again to close.

## Weapons

Wind Blades, Fire Katana and Hammer-Axe with shield, plus the Indian Talwar, Gada, Trishul and Katar. Speed, damage, reach and block are plain numbers in `src/core/combat.js`.

## Maps

- **Himalaya**: snow, temples, cedars and rivers.
- **Badami & Pattadakal**: the red cliffs, cave temples and Agastya lake of Badami, with temples after Virupaksha, Galaganatha and others at Pattadakal. The real places are about 22 km apart; here they are joined into one battle ground.

Open one directly with `?map=himalaya` or `?map=badami`. `?time=Night` sets the time, `?view=overview` a view.

## Files

| File | What it holds |
|---|---|
| `src/core/combat.js`, `src/core/match.js` | Rules: weapons, blows, health, teams, score. Used by both the browser and the server |
| `server/server.mjs` | Gives out `dist/` and runs the rooms. It decides every hit; players only say what they try |
| `src/core/net.js`, `src/fight.js` | Connection, other fighters, health bars, messages |
| `src/core/bots.js`, `src/core/arenas.js` | Computer fighters, start places and their paths |
| `src/core/maps/*.js` | Shape of each map: heights, water, ground types |
| `src/himalaya.js`, `src/structures.js`, `src/scenery.js`, `src/rocks.js`, `src/life.js` | What stands on the Himalaya map |
| `src/badami.js` | What stands on the Badami map |
| `src/hero.js`, `src/core/anim.js`, `src/hero-model.js`, `src/weapons.js` | Characters, animation, weapons in the hand |
| `src/body.js`, `src/walk.js` | Movement, collision, swimming, camera |
| `src/lod.js` | Lighter shapes for far things |
| `src/daytime.js`, `src/sky.js`, `src/materials.js`, `src/water.js`, `src/post.js` | Light and look |
| `src/sound.js`, `src/fx.js` | Sounds, sparks and splashes |
| `src/web/input.js`, `src/web/hud.js`, `src/web/ui.js` | Keys, mouse and touch; health bars and messages; menu |
| `src/platform.js` | Everything that depends on where the game runs: options, saved settings, server address |

The code is in layers so that it can be reused, for example for Android: `src/core/` is pure rules, the 3D code never touches the page, and only `src/platform.js` and `src/web/` belong to the browser. [PORTABLE.md](PORTABLE.md) says how to reuse or add parts, and [CLAUDE.md](CLAUDE.md) has the rules.

`public/terrain-*.bin` are made from `src/core/maps/` by `tools/bake-terrain.mjs`; Vite refreshes them by itself.

## Tests

`npm test` checks the layers, the rules and a real server. After `npm run build`, `node tools/touch-test.mjs` plays with imitated fingers on a phone-sized screen. With `npm run dev` running: `node tools/nav-test.mjs badami` (bot paths), `node tools/walk-test.mjs routes` (also `water`, `river1`, `river2`, `river3`) and `node tools/sound-test.mjs`. After `npm run build`: `node tools/online-test.mjs badami` lets two real browser pages fight in one room. Browser tests are heavy; run one or two at a time.

## Blender

Characters, weapons, doors, bells and the Badami carvings come from the scripts in `tools/blender/` (Blender 4.5); the finished scenes are in `blender/`. After baking a character run `node tools/lod.mjs`. `node tools/portraits.mjs` redraws the menu pictures.

## Credits (all CC0)

- Textures, rock models and sky: Poly Haven (polyhaven.com)
- Sounds, from OpenGameArt (opengameart.org), mixed by `tools/sounds.py`: 100 CC0 metal and wood SFX, 100 CC0 SFX, 100 CC0 SFX #2, 80 CC0 RPG SFX, 40 CC0 water/splash/slime SFX, 20 Sword Sound Effects (StarNinjas), Different steps on wood, stone, leaves, gravel and mud (TinyWorlds), Fireplace sound loop, Ambient bird sounds (isaiah658), Park ambiences
