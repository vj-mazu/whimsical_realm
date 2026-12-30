// Turning the phone turns the view. Pure mathematics, so a native app can use it with its own sensor.
/** makeGyro(flip) gives a function (flip: this phone counts gravity the other way round, as iPhones do): (rate, g, angle, dt) -> [dx, dy] in radians, for walk.look (dx > 0: to the right, dy > 0: down).
 *  rate: { alpha, beta, gamma } = degrees a second about the phone's own x (right edge), y (top edge), z (out of the glass); g: { x, y, z } acceleration with gravity, may be missing; angle: how far the picture is turned on the phone, 0 90 180 270 */
export function makeGyro(flip = false) {
  const up = [0, 1, 0]; let known = false; const num = v => Number.isFinite(v) ? v : 0, D = Math.PI / 180;
  const turn = (x, y, a) => a === 90 ? [-y, x] : a === 180 ? [-x, -y] : a === 270 ? [y, -x] : [x, y];
  return (rate, g, angle = 0, dt = 0) => {
    const a = ((Math.round(angle / 90) * 90) % 360 + 360) % 360, [wx, wy] = turn(num(rate.alpha), num(rate.beta), a), wz = num(rate.gamma);
    if (g) { const [x, y] = turn(num(g.x), num(g.y), a), z = num(g.z), l = Math.hypot(x, y, z); if (l > 4) { const s = (flip ? -1 : 1) / l, k = known ? Math.min(1, dt * 5) : 1; known = true; up[0] += (x * s - up[0]) * k; up[1] += (y * s - up[1]) * k; up[2] += (z * s - up[2]) * k; } }
    // turning about the upright line counts, whether the phone is held upright or flat. Glass looking down (lying on the back): the picture's own upright line
    const w = wy * up[1] + wz * up[2], yaw = up[2] < 0 ? wy : Math.sign(w) * Math.min(Math.abs(w) * 1.41, Math.hypot(wy, wz)), calm = v => { const q = Math.abs(v); return q < 1.5 ? v * q / 1.5 : v; }; // a phone at rest is never quite still
    return [-calm(yaw) * D * dt || 0, -calm(wx) * D * dt || 0];
  };
}
