// Breath: sprinting and swimming use it up, walking and resting bring it back. Without breath nobody can sprint, everybody is slower, and in deep water health goes down. The same numbers run in the match and on the player's screen.
export const BREATH = { sprint: 12, swim: 3, race: 8, float: 1.5, rest: 17, walk: 9, wait: .7, again: 35, drown: 5 };
export const newBreath = () => ({ v: 100, tired: false, wait: 0 });
/** one step. mode: ground | air | swim | climb, speed in metres a second. true: breath is gone and he is in the water */
export function breathe(b, mode, speed, dt) {
  const R = BREATH, use = mode === 'swim' ? speed > 2.9 ? R.race : speed > .7 ? R.swim : R.float : mode !== 'climb' && speed > 5.4 ? R.sprint : 0;
  if (use) { b.v = Math.max(0, b.v - use * dt); b.wait = R.wait; if (b.v <= 0) b.tired = true; } else if ((b.wait -= dt) <= 0) b.v = Math.min(100, b.v + (speed > .7 ? R.walk : R.rest) * dt);
  if (b.v >= R.again) b.tired = false; return mode === 'swim' && b.v <= 0;
}
/** how fast he still is, 1 = fresh. A sprint gets slower little by little before it ends */
export const pace = (b, fast, swim) => b.tired ? swim ? .75 : .72 : fast && !swim ? Math.min(1, .72 + b.v / 30 * .28) : 1;
/** how hard he breathes, 0..1 */
export const panting = (v, tired) => tired ? 1 - v / 100 : Math.max(0, (55 - v) / 55);
