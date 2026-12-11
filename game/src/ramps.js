// Ramps: a ball that crosses a ramp's mouth fast enough, heading in, leaves the playfield and rides
// the raised track. It slows as it climbs, speeds up on the way down and is dropped into the far
// inlane with the track's exit velocity, where the flipper below can catch it for the next shot.
import { len, pointAlong, segmentsCross } from './vec.js';

const MIN_ENTRY_SPEED = 620;

/** Starts a ramp ride when the ball crossed this ramp's mouth this substep; returns the ramp or null. */
export function tryEnterRamp(ball, ramps) {
  if (ball.ramp || ball.px === undefined) return null;
  for (const ramp of ramps) {
    const m = ramp.mouth;
    if (!segmentsCross(ball.px, ball.py, ball.x, ball.y, m.ax, m.ay, m.bx, m.by)) continue;
    const speed = len(ball.vx, ball.vy);
    const into = ball.vx * ramp.dir.x + ball.vy * ramp.dir.y;
    if (into <= 0 || speed < MIN_ENTRY_SPEED) return null;
    ball.ramp = { ramp, s: 0, speed: Math.min(Math.max(speed * 0.85, 760), 1500) };
    return ramp;
  }
  return null;
}

/** Moves a riding ball along its track; returns the ramp when the ball has just come off it. */
export function rideRamp(ball, dt) {
  const ride = ball.ramp;
  const ramp = ride.ramp;
  const total = ramp.acc[ramp.acc.length - 1];
  const climbing = ride.s < total * 0.35;
  ride.speed = climbing ? Math.max(520, ride.speed - 380 * dt) : Math.min(1300, ride.speed + 420 * dt);
  ride.s += ride.speed * dt;
  const at = pointAlong(ramp.path, ramp.acc, ride.s);
  ball.px = ball.x;
  ball.py = ball.y;
  ball.x = at.x;
  ball.y = at.y;
  ball.vx = at.dx * ride.speed;
  ball.vy = at.dy * ride.speed;
  if (ride.s < total) return null;
  ball.ramp = null;
  ball.vx = ramp.exitVel.x;
  ball.vy = ramp.exitVel.y;
  ball.px = undefined;
  return ramp;
}

/** Where along its track the ball is, 0..1, so the renderer can draw it raised above the playfield. */
export function rampProgress(ball) {
  if (!ball.ramp) return 0;
  const acc = ball.ramp.ramp.acc;
  return ball.ramp.s / acc[acc.length - 1];
}
