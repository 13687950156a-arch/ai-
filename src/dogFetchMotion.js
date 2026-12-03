const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const BALL_SIZE = 23.04;
export const BALL_BUTTON_SIZE = BALL_SIZE + 16;

export function ballTrajectory({ x, y, vx, vy, width, height }) {
  const floor = height - BALL_BUTTON_SIZE - 4;
  const left = 4, right = width - BALL_BUTTON_SIZE - 4;
  const dt = 1 / 120, gravity = 1700;
  x = clamp(x, left, right);
  y = clamp(y, 4, floor);
  vx = clamp(vx, -1200, 1200);
  vy = clamp(vy, -1100, 1100);
  let grounded = y >= floor && vy >= 0;
  let spin = 0;
  const samples = [{ t: 0, x, y, spin }];
  // Fixed steps keep bounce damping independent of display refresh rate.
  for (let step = 1; step <= 720; step++) {
    const previousX = x;
    x += vx * dt;
    if (grounded) {
      y = floor;
      vx *= Math.exp(-7 * dt);
    } else {
      y += vy * dt + .5 * gravity * dt * dt;
      vy += gravity * dt;
      vx *= Math.exp(-.12 * dt);
      if (y >= floor) {
        y = floor;
        if (vy > 100) { vy *= -.45; vx *= .76; }
        else { vy = 0; grounded = true; }
      }
      if (y < 4) { y = 4; vy = Math.abs(vy) * .35; }
    }
    if (x < left || x > right) { x = clamp(x, left, right); vx *= -.5; }
    spin += (x - previousX) / (BALL_SIZE / 2) * 180 / Math.PI;
    samples.push({ t: step * dt, x, y, spin });
    if (grounded && Math.abs(vx) < 6) break;
  }
  return { samples, duration: samples.at(-1).t, landing: samples.at(-1) };
}

export function runProgress(t) {
  // Short acceleration, steady travel, then a gentle stop.
  if (t < .15) return .5 * t * t / .15 / .825;
  if (t > .8) return 1 - .5 * (1 - t) ** 2 / .2 / .825;
  return (t - .075) / .825;
}
