# Portable parts and how to plug them in

This guide says which parts of Whimsical Realm can be built separately, what each part must provide, and how to connect it. It is for anyone adding a part or reusing one in another project, such as the Android version.

## 1. What is portable

| Part | Where | Works in | How easy |
|---|---|---|---|
| Fighting rules, weapons, match, score | `src/core/combat.js`, `match.js` | Any JavaScript project | Copy the folder |
| Bots | `src/core/bots.js`, `arenas.js` | Any JavaScript project | Needs a body that moves (section 3) |
| Map shape and ground types | `src/core/maps/` | Any JavaScript project | Copy the folder |
| Fighting poses | `src/core/anim.js` | Any engine with the same joint names | Data only |
| Online server | `server/` + `src/core/` + the `ws` package | Any computer with Node.js | Copy and run |
| 3D models, pictures, sounds | `public/models/`, `public/sounds/` | Three.js, Unity, Godot, Unreal, Blender | Import, then connect the pictures (section 7) |
| 3D view: maps, characters, water, light | other files in `src/` | Web pages and web-based apps | Used together, not one by one |
| Controls, screen text, menu, settings | `src/web/`, `src/platform.js` | Browser | Made to be replaced (section 8) |

**In a web-based Android app** (the game inside a web view) every row can be used. **In a native app** (Kotlin, Unity) only the models, pictures, sounds and the server can be used as they are. The rules and the 3D view must be rewritten there.

## 2. Rules every part follows

- **Units:** metres, seconds, radians. In messages and in `Match`, times are milliseconds.
- **Directions:** `+x` is east, `+y` is up, `+z` is south. Angle 0 looks towards `+z`; a target at `dx, dz` is at `Math.atan2(dx, dz)`.
- **Names are keys:** a weapon called `talwar` uses `talwar` in the rules, in the model and in its picture `wep-talwar.webp`.
- **Dependencies go one way:** `src/core/` uses nothing outside itself. The 3D code uses `src/core/`. Only `src/platform.js`, `src/web/` and `src/main.js` know the browser.

`node tools/portable-test.mjs` checks the last rule.

## 3. Use the game rules in another project

Copy `src/core/` into the project. Nothing needs to be installed. This complete example adds a weapon and plays a fight without any graphics:

```js
// fight.js, next to the copied core/ folder. package.json needs "type": "module"
import { Match } from './core/match.js';
import { WEAPONS } from './core/combat.js';

const sword = WEAPONS.talwar;
WEAPONS.urumi = { ...sword, name: 'Urumi', line: 'Whip sword of Kerala', stats: [3, 2, 5],
  light: sword.light.map(m => ({ ...m, reach: 3 })) };

const m = new Match({ map: 'himalaya', trust: true, rules: { score: 1, protect: 0 },
  emit: e => { if (e.t === 'hit') console.log('hit', e.dmg, 'health left', e.hp); if (e.t === 'end') console.log('winner: team', e.win); } });
const a = m.add({ name: 'Asha', hero: 'agni', wep: 'urumi', team: 0 });
const b = m.add({ name: 'Ravi', hero: 'kai', wep: 'gada', team: 1 });

for (let t = 0; t < 20000 && !m.over; t += 25) {       // 25 ms steps
  m.state(a, { e: a.epoch, p: [0, 8, 0], y: 0, v: [0, 0], m: 'ground', f: 0 });
  m.state(b, { e: b.epoch, p: [0, 8, 2], y: Math.PI, v: [0, 0], m: 'ground', f: 0 });
  m.act(a, { m: 'l0', y: 0 });                          // refused while the last blow is still running
  m.tick(t);
}
```

| You call | When |
|---|---|
| `m.add({ name, hero, wep, team, bot })` | A fighter joins |
| `m.state(p, {...})` | A fighter moved, about 20 times a second |
| `m.act(p, { m, y })` | A fighter tries a move: `l0 l1 l2` combo, `h` heavy, `a` jump attack, `kick`, `kick2` spin kick, `fly`, `dodge` |
| `m.tick(now)` | Every 25 ms |
| `m.snap()` | To get all positions and health for drawing |

`Match` answers through `emit(message)`. Your screen code turns those messages into pictures and sound. `trust: true` is for playing alone; online, leave it out so that the server refuses impossible jumps.

**Bots:** `makeBrain(map, body, skill)` returns a function that says what the bot wants to do. It needs a moving body and a sight check: see `src/body.js` for the body and `bot()` in `src/fight.js` for the use.

## 4. Use the online server, or write another client

Copy `server/` and `src/core/` (keep the same folder layout), run `npm install ws`, then `node server/server.mjs 8080`. `package.json` needs `"type": "module"`.

Any program that can open a WebSocket can play. Connect to `ws://<address>:8080/ws` and send plain JSON:

| Send | Meaning |
|---|---|
| `{"t":"hello","name":"Asha","hero":"kai","wep":"katana","map":"badami","room":"NEW"}` | Open a room. Put a code instead of `NEW` to join one |
| `{"t":"st","e":1,"p":[x,y,z],"y":angle,"v":[vx,vz],"l":look,"m":"ground","f":0}` | My position. `e` is the newest number the server gave me. `m`: `ground air swim climb`. `f`: 1 block + 2 crouch |
| `{"t":"act","m":"l0","y":angle}` | My move |
| `{"t":"gear","hero":"agni","wep":"axe"}` | Change character or weapon |
| `{"t":"team"}`, `{"t":"bot",...}`, `{"t":"unbot","id":3}` | Change team; the host adds or removes a bot |
| `{"t":"ping","c":time,"r":delay}` | Measure the delay; the answer is `pong` |

| Receive | Meaning |
|---|---|
| `hi` | You are in: your id, room code, score, everybody in the room |
| `s` | 20 times a second, for each fighter: `[id, x, y, z, angle, vx, vz, mode, block+crouch, health, look, e]` |
| `in out spawn fix team gear host` | Somebody came, left, started again, was moved back, changed; you are the host now |
| `act hit die end begin` | A move, a blow, a knock-out, the end and the start of a round |
| `no` | Refused. `why`: `room` (no such code), `full`, `busy`, or `map:<name>` (load that map, then join again) |

The server does not run bots. The player who added a bot moves it and sends `st` and `act` with the bot's `id`.

## 5. Add a weapon

1. **Rules:** add an entry to `WEAPONS` in `src/core/combat.js`. Copy the nearest weapon and change the numbers.
   - `hold` is one of `twin sword shield mace spear fist`.
   - The first word in each `M('...')` is a pose from `src/core/anim.js`.
   - `parts` names the model for each hand: `{ R: 'talwar' }`.
2. **Model:** the tip points to `+y`, the blade is wide along `x`, and the zero point is in the middle of the grip. Each part hangs on a bone with its own name. `tools/blender/weapons.py` shows how, and exports in the right form.
3. **Files:** `public/models/<file>.glb` with `<file>_c.webp`, `_n.webp` and `_m.webp`. One file can hold many weapons.
4. **Connect:** add the file and its part names to `FILES` in `src/weapons.js`.
5. **Picture:** with the dev server running, `node tools/portraits.mjs weapons` makes `wep-<key>.webp`.
6. **Test:** `npm test` plays every blow of every weapon, including the new one.

The server uses the same file, so restart it after this. Keys 4 to 9 and 0 are used up by the seven weapons; an eighth can be chosen by button, but needs a new key in `src/web/ui.js`.

## 6. Add a map or a character

### Map

One person can shape the ground while another builds the temples.

| File | Must provide |
|---|---|
| `src/core/maps/<name>.js` (shape) | `NAME SUN START MAP POINTS SOUND BANKS FLOW LAKE_COL`, `height(x, z)`, `weights(x, y, z)` as `[snow, red soil, grass, path]`, `riverD(x, z)`. Water is at height 0 |
| `src/<name>.js` (what stands on it) | `TITLE`, `LABELS`, `VIEWS` (with `overview` and `top`), `preload()`, and `build(step)` returning `{ objects, updates, bells, fires }` |
| `ARENAS` in `src/core/arenas.js` | Name, start places of both teams (`a`, `b`), middle (`heart`), bot places (`n`) and the paths between them (`e`) |

`src/core/maps/badami.js` and `src/badami.js` are the best examples to copy. Then connect it:

1. `src/layout.js`: choose the new shape file.
2. `src/main.js`: import the new `src/<name>.js`.
3. `vite.config.js`: add the name to `MAPS`, so that its ground file is made.
4. `src/fight.js`: the map name shown at the start (search for `'Badami'`).
5. `tools/portraits.mjs`: add it to the map list, then run it with `maps` for `map-<name>.webp`.
6. Test: `node tools/nav-test.mjs <name>` walks every bot path in both directions.

### Character

This is the hardest part to add.

- **Files:** `hero_<key>.glb`, `hero_<key>_c/_n/_m.webp`, `face_<key>.webp`, and `hero_<key>_lod.bin` from `tools/lod.mjs`. Start from a character in `tools/blender/heroes.py`.
- **Meshes:** one body and one face (with `Face` in its name) on the same skeleton.
- **Bones:** `root hips spine chest neck head`, and `arm fore hand wep thigh shin foot`, each with `L` and `R` at the end. Loose cloth and hair bones are extra.
- **Connect:** `HEROES` in `src/hero.js`; `HEROES_HP` and `HEROES_SPEED` in `src/core/combat.js`; the lists in `tools/lod.mjs` and `tools/portraits.mjs`; and a sound `draw_<key>`.
- **Limit:** keys 1 to 3 are for the three characters. A fourth needs a new key in `src/web/ui.js`.

## 7. Use the models and sounds in another engine

The `.glb` files for characters, weapons, doors and carvings hold only the shape and the skeleton. Their pictures are separate, so connect them by hand:

| Picture | Use | Setting |
|---|---|---|
| `_c.webp` | Colour | sRGB |
| `_n.webp` | Relief (normal map) | Not sRGB. If dents look like bumps, flip the green channel |
| `_m.webp` | Green: roughness. Blue: metal. Red: glow, on characters and weapons only | Not sRGB |

- The game loads the pictures with `flipY = false`, the normal glTF way.
- There are no animation clips. Movement comes from code and from the poses in `src/core/anim.js`.
- `weapons`, `forge`, `props` and `heritage` hold many pieces side by side, each on a bone with its name. In three.js, `cutProps(file)` in `src/props.js` cuts them apart. In other engines, separate them in Blender first, from the scenes in `blender/`.
- The rocks, fern, elephant and fire pit are ordinary models with their pictures inside. They need support for WebP pictures.
- Engines that cannot read `.webp` need the pictures converted to `.png`.
- Sounds are plain `.ogg`. `at.json` says how many seconds into each file the loudest moment comes, so that a blow is heard when it lands.

Textures, rocks, sky and sounds are CC0 (see [README.md](README.md)). The three characters and the first three weapons follow pictures supplied for this project; make sure you may use those designs before publishing in a store.

## 8. Replace the controls, the screen or the settings

These three are plugs. Write a file with the same functions and change one import in `src/main.js` (for the settings, replace the file itself).

| Plug | Today | A replacement must |
|---|---|---|
| Controls | `src/web/input.js` | Set `walk.ctl`: `f` and `s` from -1 to 1 (forward, right), and `run low block board` as true or false. Call `walk.look(dx, dy)`, `walk.jump()`, `walk.act('light')` (or `heavy`, `kick`, `dodge`), `walk.ring()`. Return `{ lock }` |
| Screen text | `src/web/hud.js` | Return the same functions as `makeHud`: `enter leave aim help walk fight code tag pop note kill say hush combo hurt score bar table board` |
| Settings and address | `src/platform.js` | Export the same names: `option has store serverUrl joinLink openMap remember copyText idle newAudio gpuName weakGpu touch inApp onServerPc cleanServer` |

A game controller, for example, needs only this:

```js
export function makeGamepad(walk) {
  let was = {};
  const press = (g, i, f) => { const now = g.buttons[i].pressed; if (now && !was[i]) f(); was[i] = now; };
  return function update(dt) {                         // call once per frame
    const g = navigator.getGamepads()[0]; if (!g || !walk.on) return;
    const [x, y, lx, ly] = g.axes, dead = v => Math.abs(v) < .15 ? 0 : v;
    walk.ctl.f = -dead(y); walk.ctl.s = dead(x); walk.ctl.block = g.buttons[4].pressed;
    walk.look(dead(lx) * 2.5 * dt, dead(ly) * 2 * dt);
    press(g, 0, () => walk.jump()); press(g, 1, () => walk.act('dodge'));
    press(g, 2, () => walk.act('light')); press(g, 3, () => walk.act('heavy'));
  };
}
```

This one is an example and has not been tried with a real controller.

## 9. Android

Not built yet, and not tried on a real phone. The shortest way is a web-based app:

1. Run `npm run build` and put `dist/` in a web view wrapper such as Capacitor.
2. The game sees that it is in an app and shows a **Server address** box. Touch controls appear by themselves. Try both in a browser with `?app&touch`.
3. Keep `server/` on a computer or a hosted machine. It does not go into the app.
4. A page loaded as `https` cannot connect to a plain `ws://` address. Use an `http` page scheme with cleartext traffic allowed, or give the server https.
5. Measure the speed on a real phone early.

## 10. Before you hand over a part

- [ ] It keeps the names and values in the tables above.
- [ ] `node tools/portable-test.mjs` says "all good".
- [ ] The test for that part passes: `npm test` for rules and server, `nav-test` for maps, `sound-test` for sounds, `touch-test` for controls and screen, `online-test` for online play. [README.md](README.md) shows how to run them.

When you ask Claude to build a part, a prompt like this is enough:

> Build a new weapon, the urumi, as a separate part. Follow PORTABLE.md section 5. Do not change other files except to connect it. Run the tests in section 10.

[CLAUDE.md](CLAUDE.md) holds the same layer rules, and Claude reads it by itself.
