# Whimsical Realm

A 3D melee fighting game in the browser, made with Three.js. Seven fighters with their own powers, thirteen weapons, three Indian maps, and team deathmatch with friends or against bots.

    start-map.bat            double-click: makes the game ready, starts the server and opens it on the fast graphics card
    play-over-internet.bat   optional: gives friends outside your home a web address (needs cloudflared)

By hand: `npm install`, then `npm run play`. For editing use `npm run dev`; online rooms work there too. If an older game server still holds port 8080, the start file uses 8090.

## Playing with friends

1. One person starts the game, opens **With friends**, presses **Create a room** and sends the room link or the 5-letter code.
2. The others open the link, or type the code and press **Join**. Open rooms are also in the list.
3. Everybody meets in the waiting room, picks a fighter and a team. The host can add bots and presses **Start fight**.
4. On the same Wi-Fi, use the "Friends on your Wi-Fi" address that the server window shows. Windows may ask once to allow Node.js through the firewall.

Up to 8 fighters are in a room. The first team to 20 knock-outs wins, or the team in front after 8 minutes.

## Controls

Every key can be changed on the **Controls** page. `H` shows them during a fight.

| Key | Does |
|---|---|
| W A S D, mouse, Shift, Space, C | Move, look, run, jump, crouch |
| Left click, three times | Combo |
| R | Heavy blow |
| E | Throw the weapon, or shoot |
| Q | Special power, when the ring is full (it fills while you fight) |
| Right click | Block. Block just before the blow lands: parry |
| F, F again | Kick through a block, spin kick |
| Space + left click, Space + F | Jump attack, flying kick |
| X | Dodge roll |
| G, V, M, Tab, Esc | Ring a bell, change view, sound, score, menu |

On a phone or tablet: left thumb moves, right side turns the view, buttons strike. To sprint, push the stick to the edge or press the **Sprint** button on the left (press again to walk).

**Gyro (turn the phone to look):** switch it on in Settings. **Gyro direction** has Normal and Reversed, and there is a speed. Browsers give the sensor only to https pages and apps, so it does not work when a phone opens the game by a plain `http://192...` address.

## Breath

A sprint lasts about 8 seconds. Near the end you get slower, then you are out of breath: no sprint, slow steps, heavy breathing. Standing still brings breath back fastest. Swimming uses breath too, about half a minute, less when racing. Without breath in deep water you sink and lose health until you get out or drown. Bots have the same lungs. Numbers: `src/core/breath.js`.

## Upgrades

Fights give coins: 10 for a knock-out, 1 for every 10 damage, and 100 for a win. Easy bots give less, hard bots more. On the **Upgrades** page coins buy up to five levels each for the weapon (+5 % damage a level), the armour (4 % less damage taken) and the special power (+8 % power, fills 6 % faster). Normal and hard bots grow with you. Coins and levels are saved in the browser or app where you play. The numbers are in `src/core/upgrades.js`.

**Phones stay cool by themselves:** the game draws 30 pictures a second, uses small pictures and light shapes, and leaves out small things far away. Settings has **Graphics** (Cool or Sharper) and **Pictures a second** (30 cool, 60 warm). To see it on a computer add `?touch` or `?quality=phone`.

## Fighters

| Fighter | Power |
|---|---|
| Kai, wind | Whirlwind: cuts everyone around three times |
| Agni, fire | Fire wave that rolls ahead |
| Vajra, stone | Earthquake that throws everyone near down |
| Meera, lotus | Arrow storm, seven arrows |
| Rudra, storm | Thunder ring that stuns |
| Pulakeshi, emperor of Badami | Boar charge: runs ahead and throws down whoever is in the way |
| Simha, lion | Roar that pushes back and gives health |

## Weapons

Every fighter can use every weapon: Wind Blades, Fire Katana, Hammer-Axe & Shield, Talwar, Gada, Trishul, Katar, Khanda, Parashu, Bhala, Dhanush (bow), Fire Arrows (war bow with a quiver, shoots faster) and Chakram. Damage, reach, throws and block are plain numbers in `src/core/combat.js`. Brass pots on the maps give health back.

## Maps

- **Himalaya**: snow, temples, cedars and rivers.
- **Badami**: the red cliffs, cave temples and Agastya lake of Badami, with temples after Virupaksha, Galaganatha and others at Pattadakal. The real places are about 22 km apart; here they are joined into one battle ground.
- **Hampi**: the Virupaksha temple with its great gateway and bazaar, the Vittala temple with the stone chariot, the stepped tank, Lotus Mahal, elephant stables, Mahanavami Dibba, Hemakuta hill, Ganesha, Narasimha and the Tungabhadra river among boulder hills. Real distances are much larger; the places are brought close together.

Open one directly with `?map=himalaya`, `?map=badami` or `?map=hampi`. `?time=Night` sets the time, `?view=overview` a view.

## Files

| File | What it holds |
|---|---|
| `src/core/combat.js`, `src/core/heroes.js`, `src/core/match.js` | Rules: weapons, throws, fighters and powers, health, teams, score. Used by both the browser and the server |
| `server/server.mjs`, `server/rooms.mjs` | Gives out `dist/`; runs the rooms. It decides every hit; players only say what they try |
| `src/core/upgrades.js`, `src/core/breath.js`, `src/core/gyro.js` | Coins and upgrades; breath and drowning; turning the phone to look |
| `src/core/net.js`, `src/fight.js` | Connection, other fighters, health bars, messages |
| `src/core/bots.js`, `src/core/arenas.js` | Computer fighters, start places and their paths |
| `src/core/maps/*.js` | Shape of each map: heights, water, ground types |
| `src/himalaya.js`, `src/structures.js`, `src/scenery.js`, `src/rocks.js`, `src/life.js` | What stands on the Himalaya map |
| `src/badami.js`, `src/hampi.js`, `src/deccan.js` | What stands on the Badami and Hampi maps, and what both share |
| `src/hero.js`, `src/core/anim.js`, `src/hero-model.js`, `src/weapons.js` | Characters, animation, weapons in the hand |
| `src/body.js`, `src/walk.js` | Movement, collision, swimming, camera |
| `src/lod.js`, `src/tex.js` | Lighter shapes for far things; loading pictures without stopping the game |
| `src/daytime.js`, `src/sky.js`, `src/materials.js`, `src/water.js`, `src/post.js` | Light and look |
| `src/sound.js`, `src/fx.js`, `src/powers.js` | Sounds, sparks and splashes, special powers and health pots |
| `src/show.js` | The fighter on the home page |
| `src/web/keys.js`, `src/web/input.js`, `src/web/hud.js`, `src/web/ui.js` | Which key does what; mouse and touch; health bars and messages; all pages |
| `tools/play.mjs` | What `start-map.bat` does |
| `src/platform.js` | Everything that depends on where the game runs: options, saved settings, server address |

The code is in layers so that it can be reused, for example for Android: `src/core/` is pure rules, the 3D code never touches the page, and only `src/platform.js` and `src/web/` belong to the browser. [PORTABLE.md](PORTABLE.md) says how to reuse or add parts, and [CLAUDE.md](CLAUDE.md) has the rules.

`public/terrain-*.bin` are made from `src/core/maps/` by `tools/bake-terrain.mjs`; Vite refreshes them by itself.

## Tests

`npm test` checks the layers, the rules and a real server. After `npm run build`, `node tools/touch-test.mjs` plays with imitated fingers on a phone-sized screen. With `npm run dev` running: `node tools/nav-test.mjs badami` (bot paths), `node tools/bot-test.mjs badami` (bots reach a player everywhere without turning round and round), `node tools/breath-test.mjs` (sprint, rest, drowning), `node tools/walk-test.mjs routes` (also `water`, `river1`, `river2`, `river3`) and `node tools/sound-test.mjs`. After `npm run build`: `node tools/online-test.mjs badami` lets two real browser pages fight in one room. Browser tests are heavy; run one or two at a time.

## Blender

Characters, weapons, doors, bells and the Badami and Hampi carvings come from the scripts in `tools/blender/` (Blender 4.5); the finished scenes are in `blender/`. After baking a character run `node tools/human.mjs <name>` (gives the figure the size and proportions of a grown person; the baked file is kept in `blender/raw/`), then `node tools/lod.mjs`. `node tools/portraits.mjs` redraws the menu pictures.

## Credits (all CC0)

- Textures, rock models and sky: Poly Haven (polyhaven.com)
- Sounds, from OpenGameArt (opengameart.org), mixed by `tools/sounds.py`: 100 CC0 metal and wood SFX, 100 CC0 SFX, 100 CC0 SFX #2, 80 CC0 RPG SFX, 40 CC0 water/splash/slime SFX, 20 Sword Sound Effects (StarNinjas), Different steps on wood, stone, leaves, gravel and mud (TinyWorlds), Fireplace sound loop, Ambient bird sounds (isaiah658), Park ambiences
