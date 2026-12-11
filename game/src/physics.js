// Ball physics: gravity, drag and impulse collisions against the table's walls, posts, bumpers,
// slingshots, drop targets and the one-way gate. Each frame runs in many small substeps so a fast
// ball never tunnels through a thin wall. Collisions report events (bumper, sling, drop) to the
// caller, which turns them into score, light and sound.
import { PHYSICS } from './config.js';
import { closestOnSegment, len } from './vec.js';

export function createBall(x, y) {
  return { x, y, vx: 0, vy: 0, r: PHYSICS.ballRadius, ramp: null, held: 0, inLane: false, trail: [], id: Math.random() };
}

/** Pushes the ball out of a contact and reflects its velocity; returns the normal speed it hit at. */
function resolve(ball, nx, ny, depth, e, friction, svx = 0, svy = 0) {
  ball.x += nx * depth;
  ball.y += ny * depth;
  const rvx = ball.vx - svx;
  const rvy = ball.vy - svy;
  const vn = rvx * nx + rvy * ny;
  if (vn >= 0) return 0;
  const tx = -ny;
  const ty = nx;
  const vt = rvx * tx + rvy * ty;
  const nvn = -vn * e;
  const nvt = vt * (1 - friction);
  ball.vx = svx + nx * nvn + tx * nvt;
  ball.vy = svy + ny * nvn + ty * nvt;
  return -vn;
}

export function collideSegment(ball, s) {
  const c = closestOnSegment(ball.x, ball.y, s.ax, s.ay, s.bx, s.by);
  const dx = ball.x - c.x;
  const dy = ball.y - c.y;
  const d = len(dx, dy);
  const min = ball.r + s.r;
  if (d >= min || d === 0) return 0;
  const nx = dx / d;
  const ny = dy / d;
  const hit = resolve(ball, nx, ny, min - d, s.e, PHYSICS.wallFriction);
  if (s.kick && hit > 140) {
    ball.vx += nx * s.kick;
    ball.vy += ny * s.kick;
  }
  return hit;
}

export function collideCircle(ball, c, e, kick = 0) {
  const dx = ball.x - c.x;
  const dy = ball.y - c.y;
  const d = len(dx, dy);
  const min = ball.r + c.r;
  if (d >= min || d === 0) return 0;
  const nx = dx / d;
  const ny = dy / d;
  const hit = resolve(ball, nx, ny, min - d, e, 0.02);
  if (kick && hit > 30) {
    ball.vx += nx * kick;
    ball.vy += ny * kick;
  }
  return hit;
}

/**
 * One substep for one ball against the static table. `events` collects what was hit this step:
 * { type, id, speed } entries the rules turn into score.
 */
export function stepBallStatic(ball, table, dt, events) {
  ball.vy += PHYSICS.gravity * dt;
  const drag = 1 - PHYSICS.airDrag * dt;
  ball.vx *= drag;
  ball.vy *= drag;
  const sp = len(ball.vx, ball.vy);
  if (sp > PHYSICS.maxSpeed) {
    ball.vx *= PHYSICS.maxSpeed / sp;
    ball.vy *= PHYSICS.maxSpeed / sp;
  }
  ball.px = ball.x;
  ball.py = ball.y;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  for (const w of table.walls) {
    const hit = collideSegment(ball, w);
    if (hit && w.kind === 'sling' && hit > 140) events.push({ type: 'sling', id: w.id, speed: hit });
    else if (hit > 260) events.push({ type: 'wall', speed: hit });
  }
  for (const c of table.posts) {
    const hit = collideCircle(ball, c, c.e);
    if (hit > 260) events.push({ type: 'post', speed: hit });
  }
  for (const b of table.bumpers) {
    const hit = collideCircle(ball, b, 0.55, b.kick);
    if (hit) events.push({ type: 'bumper', id: b.id, speed: hit });
  }
  for (const t of table.drops) {
    if (t.down) continue;
    const hit = collideSegment(ball, t);
    if (hit > 90) events.push({ type: 'drop', id: t.id, speed: hit });
  }
  // One-way gate: solid only for a ball moving down (coming back toward the shooter lane).
  if (ball.vy > 0) {
    const hit = collideSegment(ball, table.gate);
    if (hit) table.gate.open = 0;
  } else {
    const c = closestOnSegment(ball.x, ball.y, table.gate.ax, table.gate.ay, table.gate.bx, table.gate.by);
    if (len(ball.x - c.x, ball.y - c.y) < ball.r + 4) table.gate.open = 1;
  }
}
