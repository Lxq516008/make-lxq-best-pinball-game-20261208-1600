// Flippers: tapered capsules that swing about a pivot. A pressed flipper snaps up at its full
// angular speed and the ball takes the surface's own velocity at the point it touches, so a ball
// hit near the tip leaves faster than one hit near the pivot, and a cradled ball can be held,
// dropped and post-passed by skill.
import { FLIPPER } from './config.js';
import { closestOnSegment, len, lerp } from './vec.js';

export function createFlipper(def) {
  const small = def.length < FLIPPER.length;
  return {
    ...def,
    theta: def.rest,
    omega: 0,
    pressed: false,
    pivotR: small ? 9 : FLIPPER.pivotRadius,
    tipR: small ? 5 : FLIPPER.tipRadius,
  };
}

/** The flipper's real direction angle in table space (mirrored flippers point the other way). */
export function flipperAngle(f) {
  return f.mirror ? Math.PI - f.theta : f.theta;
}

export function flipperTip(f) {
  const a = flipperAngle(f);
  return { x: f.x + Math.cos(a) * f.length, y: f.y + Math.sin(a) * f.length };
}

/** Swings the flipper toward its pressed or rest angle for one substep. */
export function updateFlipper(f, dt) {
  const target = f.pressed ? f.up : f.rest;
  const speed = f.pressed ? FLIPPER.upSpeed : FLIPPER.downSpeed;
  const prev = f.theta;
  if (f.theta > target) f.theta = Math.max(target, f.theta - speed * dt);
  else if (f.theta < target) f.theta = Math.min(target, f.theta + speed * dt);
  f.omega = (f.theta - prev) / dt;
}

/** Collides one ball with one flipper; returns the contact speed (0 when no contact). */
export function collideFlipper(ball, f) {
  const tip = flipperTip(f);
  const c = closestOnSegment(ball.x, ball.y, f.x, f.y, tip.x, tip.y);
  const rad = lerp(f.pivotR, f.tipR, c.t);
  const dx = ball.x - c.x;
  const dy = ball.y - c.y;
  const d = len(dx, dy);
  const min = ball.r + rad;
  if (d >= min || d === 0) return 0;
  const nx = dx / d;
  const ny = dy / d;
  ball.x += nx * (min - d);
  ball.y += ny * (min - d);
  // Surface velocity of the flipper at the contact point (omega in real table space).
  const w = f.mirror ? -f.omega : f.omega;
  const svx = -w * (c.y - f.y);
  const svy = w * (c.x - f.x);
  const rvx = ball.vx - svx;
  const rvy = ball.vy - svy;
  const vn = rvx * nx + rvy * ny;
  if (vn >= 0) return 0;
  const tx = -ny;
  const ty = nx;
  const vt = rvx * tx + rvy * ty;
  const nvn = -vn * FLIPPER.restitution;
  ball.vx = svx + nx * nvn + tx * vt * 0.985;
  ball.vy = svy + ny * nvn + ty * vt * 0.985;
  return -vn;
}
