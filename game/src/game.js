// The game itself: balls, flippers, plunger, the HIVE saucer, multiball, ball save, tilt, drains
// and the ball-to-ball flow from the first plunge to game over. It steps the physics, feeds every
// hit to the rules and tells the renderer, the sound and the particles what happened.
import { MISSIONS, PHYSICS, PLUNGER, RULES, TABLE } from './config.js';
import { buildTable } from './layout.js';
import { createBall, collideCircle, stepBallStatic } from './physics.js';
import { createFlipper, collideFlipper, updateFlipper } from './flippers.js';
import { rideRamp, tryEnterRamp } from './ramps.js';
import { createRules, endBall, endMultiball, handlers, startSkillShot, updateRules } from './rules.js';
import { len, segmentsCross } from './vec.js';
import { createRng } from './rng.js';

const LANE_X = (TABLE.inner + TABLE.right) / 2;

export function createGame({ seed = 7, sound = () => {}, fx = () => {} } = {}) {
  const g = {
    table: buildTable(),
    flippers: [],
    balls: [],
    rng: createRng(seed),
    state: 'attract',
    time: 0,
    plunger: { pull: 0, charging: false, release: 0 },
    ballSave: 0,
    tilt: 0,
    autoLaunch: [],
    dropReset: 0,
    bonusTimer: 0,
    bonusSummary: null,
    flashColor: null,
    flash: 0,
    shake: 0,
    highScore: 0,
    lastScore: 0,
    sound,
    fx,
    still: 0,
  };
  g.flippers = g.table.flippers.map(createFlipper);
  g.rules = makeRules(g);
  return g;
}

function makeRules(g) {
  return createRules({
    sound: (n) => g.sound(n),
    flash: (c) => { g.flashColor = c; g.flash = 1; },
    startMultiball: (count, save) => startMultiball(g, count, save),
    resetDrops: (delay) => { g.dropReset = delay; },
  });
}

export function startGame(g) {
  g.rules = makeRules(g);
  g.balls = [];
  g.autoLaunch = [];
  g.table.drops.forEach((d) => { d.down = false; });
  g.state = 'play';
  g.sound('start');
  serveBall(g);
}

/** Puts a fresh ball in the shooter lane, lights a random skill-shot lane and arms the ball save. */
export function serveBall(g, auto = false, save = RULES.ballSaveSeconds) {
  const ball = createBall(LANE_X, PLUNGER.restY);
  ball.inLane = true;
  g.balls.push(ball);
  g.ballSave = save;
  if (!auto) startSkillShot(g.rules, g.rng.int(3));
  if (auto) g.autoLaunch.push({ ball, time: 0.7 });
  return ball;
}

function startMultiball(g, count, save) {
  const live = g.balls.length;
  for (let i = live; i < count; i += 1) {
    const ball = createBall(LANE_X, PLUNGER.restY - (i - live) * 2);
    ball.inLane = true;
    ball.hidden = i - live > 0;
    g.balls.push(ball);
    g.autoLaunch.push({ ball, time: 0.6 + (i - live) * 1.1 });
  }
  for (const b of g.balls) if (b.held > 0) b.held = Math.min(b.held, 0.5);
  g.ballSave = Math.max(g.ballSave, save);
}

function launch(ball, power) {
  ball.vy = -(PLUNGER.minLaunch + (PLUNGER.maxLaunch - PLUNGER.minLaunch) * power);
  ball.vx = 0;
  ball.hidden = false;
}

export function setFlipper(g, side, pressed) {
  if (g.state !== 'play' || g.rules.tilted) pressed = false;
  for (const f of g.flippers) {
    if (f.key !== side) continue;
    if (pressed && !f.pressed && f.id !== 'upper') {
      g.sound('flipper');
      handlers.laneChange(g.rules, { dir: side === 'right' ? 1 : -1 });
    }
    f.pressed = pressed;
  }
}

export function setPlunger(g, charging) {
  const p = g.plunger;
  if (!charging && p.charging) {
    const power = p.pull / PLUNGER.pullMax;
    for (const b of g.balls) {
      if (b.inLane && b.y > PLUNGER.restY - 30 && b.x > TABLE.inner) {
        launch(b, power);
        g.sound('launch');
      }
    }
    p.release = p.pull;
    p.pull = 0;
  }
  p.charging = charging && g.state === 'play';
}

/** A table nudge: a small shove to every ball; too many in a row and the table tilts. */
export function nudge(g) {
  if (g.state !== 'play' || g.rules.tilted) return;
  g.shake = 1;
  for (const b of g.balls) {
    if (b.ramp || b.held > 0 || b.inLane) continue;
    b.vy -= 160;
    b.vx += (g.rng.next() - 0.5) * 220;
  }
  g.tilt += 1;
  if (g.tilt >= RULES.tiltLimit) {
    g.rules.tilted = true;
    g.rules.messages.unshift({ text: 'TILT', sub: 'BALL AND BONUS LOST', time: 3, total: 3, priority: 9 });
    g.sound('tilt');
    for (const f of g.flippers) f.pressed = false;
  } else if (g.tilt >= RULES.tiltLimit - 1) {
    g.rules.messages.unshift({ text: 'DANGER', sub: 'ONE MORE NUDGE TILTS', time: 1.6, total: 1.6, priority: 8 });
    g.sound('warn');
  }
}

/** Advances the whole game by dt seconds (one rendered frame). */
export function updateGame(g, dt) {
  g.time += dt;
  g.flash = Math.max(0, g.flash - dt * 2.2);
  g.shake = Math.max(0, g.shake - dt * 4);
  g.tilt = Math.max(0, g.tilt - RULES.tiltDecay * dt);
  for (const b of g.table.bumpers) b.flash = Math.max(0, b.flash - dt * 5);
  for (const s of g.table.slings) s.flash = Math.max(0, s.flash - dt * 6);
  for (const r of g.table.ramps) r.flash = Math.max(0, r.flash - dt * 1.5);
  const sp = g.table.spinner;
  sp.angle += sp.spin * dt;
  sp.spin *= Math.pow(0.12, dt);

  if (g.state === 'attract' || g.state === 'over') {
    for (const f of g.flippers) f.pressed = false;
    stepWorld(g, dt);
    return;
  }
  if (g.state === 'paused') return;
  if (g.state === 'bonus') {
    g.bonusTimer -= dt;
    stepWorld(g, dt);
    if (g.bonusTimer <= 0) nextBall(g);
    return;
  }

  const p = g.plunger;
  if (p.charging) p.pull = Math.min(PLUNGER.pullMax, p.pull + PLUNGER.pullRate * dt);
  p.release = Math.max(0, p.release - dt * 400);
  if (g.ballSave > 0 && !g.balls.some((b) => b.inLane && b.vy === 0)) g.ballSave = Math.max(0, g.ballSave - dt);
  if (g.dropReset > 0) {
    g.dropReset -= dt;
    if (g.dropReset <= 0) {
      g.table.drops.forEach((d) => { d.down = false; });
      g.rules.drops = [false, false, false, false, false];
      g.sound('reset');
    }
  }
  for (const a of g.autoLaunch) {
    a.time -= dt;
    if (a.time <= 0) {
      launch(a.ball, 0.82 + g.rng.next() * 0.1);
      g.sound('launch');
    }
  }
  g.autoLaunch = g.autoLaunch.filter((a) => a.time > 0);
  updateRules(g.rules, dt);
  stepWorld(g, dt);
}

function stepWorld(g, dt) {
  const n = PHYSICS.substeps;
  const h = dt / n;
  const events = [];
  for (let s = 0; s < n; s += 1) {
    for (const f of g.flippers) updateFlipper(f, h);
    for (const ball of g.balls) {
      if (ball.hidden) continue;
      if (ball.held > 0) continue;
      if (ball.ramp) {
        const done = rideRamp(ball, h);
        if (done) {
          done.flash = 1;
          events.push({ type: 'ramp', id: done.id, name: done.name, x: ball.x, y: ball.y - 60 });
        }
        continue;
      }
      stepBallStatic(ball, g.table, h, events);
      for (const f of g.flippers) collideFlipper(ball, f);
      const ramp = tryEnterRamp(ball, g.table.ramps);
      if (ramp) g.sound('ramp');
      sensors(g, ball, events);
    }
    ballToBall(g.balls);
  }
  for (const b of g.balls) {
    if (b.held > 0) {
      b.held -= dt;
      if (b.held <= 0) ejectHive(g, b);
    }
    b.trail.push({ x: b.x, y: b.y, z: b.ramp ? 1 : 0 });
    if (b.trail.length > 9) b.trail.shift();
  }
  handleEvents(g, events);
  drains(g, dt);
}

function sensors(g, ball, events) {
  const t = g.table;
  if (ball.inLane && ball.x < TABLE.inner - ball.r) ball.inLane = false;
  if (!ball.inLane && ball.x > TABLE.inner + 2 && ball.y > 380) ball.inLane = true;
  for (let i = 0; i < t.lanes.length; i += 1) {
    const l = t.lanes[i];
    const inside = len(ball.x - l.x, ball.y - l.y) < l.r + 4;
    const key = `in_${l.id}`;
    if (inside && !ball[key] && ball.vy > 0) events.push({ type: 'lane', index: i, x: l.x, y: l.y });
    ball[key] = inside;
  }
  const sp = t.spinner;
  if (ball.px !== undefined && segmentsCross(ball.px, ball.py, ball.x, ball.y, sp.ax, sp.ay, sp.bx, sp.by)) {
    const spins = Math.max(1, Math.round(Math.abs(ball.vy) / 260));
    sp.spin = Math.sign(-ball.vy || 1) * spins * 9;
    events.push({ type: 'spinner', spins });
  }
  const o = t.orbitLine;
  if (ball.px !== undefined && ball.vy < 0 && segmentsCross(ball.px, ball.py, ball.x, ball.y, o.ax, o.ay, o.bx, o.by)) {
    events.push({ type: 'orbit', x: 120, y: 380 });
  }
  const sc = t.saucer;
  if (sc.cool > 0) sc.cool -= 1 / (60 * PHYSICS.substeps);
  else if (len(ball.x - sc.x, ball.y - sc.y) < sc.r && len(ball.vx, ball.vy) < 1700) {
    ball.held = 1.25;
    ball.x = sc.x;
    ball.y = sc.y;
    ball.vx = 0;
    ball.vy = 0;
    sc.cool = 1.2;
    events.push({ type: 'hive', x: sc.x, y: sc.y });
  }
}

function ejectHive(g, ball) {
  const angle = Math.PI / 2 + (g.rng.next() - 0.5) * 0.7;
  ball.vx = Math.cos(angle) * 420;
  ball.vy = Math.sin(angle) * 420 + 120;
  ball.y += 4;
  g.table.saucer.cool = 0.5;
  g.sound('kick');
  g.fx({ type: 'burst', x: ball.x, y: ball.y, color: 'honey', count: 14 });
}

function ballToBall(balls) {
  for (let i = 0; i < balls.length; i += 1) {
    for (let j = i + 1; j < balls.length; j += 1) {
      const a = balls[i];
      const b = balls[j];
      if (a.ramp || b.ramp || a.hidden || b.hidden) continue;
      if (a.held > 0 && b.held > 0) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = len(dx, dy);
      if (d === 0 || d >= a.r + b.r) continue;
      const nx = dx / d;
      const ny = dy / d;
      const overlap = (a.r + b.r - d) / 2;
      if (a.held <= 0) { a.x -= nx * overlap; a.y -= ny * overlap; }
      if (b.held <= 0) { b.x += nx * overlap; b.y += ny * overlap; }
      const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rel < 0) {
        const k = -rel * 0.92;
        if (a.held <= 0) { a.vx -= nx * k; a.vy -= ny * k; }
        if (b.held <= 0) { b.vx += nx * k; b.vy += ny * k; }
      }
    }
  }
}

function handleEvents(g, events) {
  const r = g.rules;
  const t = g.table;
  const live = g.state === 'play';
  const seen = new Set();
  for (const e of events) {
    if (e.type === 'bumper') {
      const b = t.bumpers.find((q) => q.id === e.id);
      b.flash = 1;
      if (seen.has(e.id)) continue;
      seen.add(e.id);
      g.sound('bumper');
      g.fx({ type: 'burst', x: b.x, y: b.y, color: 'amber', count: 10 });
      if (live) handlers.bumper(r, { x: b.x, y: b.y });
    } else if (e.type === 'sling') {
      const s = t.slings.find((q) => q.id === e.id);
      s.flash = 1;
      if (seen.has(e.id)) continue;
      seen.add(e.id);
      g.sound('sling');
      if (live) handlers.sling(r);
    } else if (e.type === 'drop') {
      const d = t.drops.find((q) => q.id === e.id);
      if (d.down) continue;
      d.down = true;
      g.sound('drop');
      g.fx({ type: 'burst', x: d.ax, y: d.y, color: 'rose', count: 12 });
      if (live) handlers.drop(r, { index: t.drops.indexOf(d), x: d.ax, y: d.y });
    } else if (e.type === 'lane') {
      g.sound('lane');
      if (live) handlers.lane(r, e);
    } else if (e.type === 'spinner') {
      g.sound('spin');
      if (live) handlers.spinner(r, e);
    } else if (e.type === 'orbit') {
      g.sound('orbit');
      g.fx({ type: 'burst', x: 42, y: 420, color: 'violet', count: 16 });
      if (live) handlers.orbit(r, e);
    } else if (e.type === 'ramp') {
      g.sound('rampDone');
      g.fx({ type: 'burst', x: e.x, y: e.y + 60, color: e.id === 'rampL' ? 'mint' : 'sky', count: 22 });
      if (live) handlers.ramp(r, e);
    } else if (e.type === 'hive') {
      g.sound('hive');
      g.fx({ type: 'ring', x: e.x, y: e.y, color: 'honey' });
      if (live) handlers.hive(r, e);
    } else if (e.type === 'wall' || e.type === 'post') {
      if (e.speed > 700) g.sound('thud');
    }
  }
}

function drains(g, dt) {
  const before = g.balls.length;
  const kept = [];
  for (const b of g.balls) {
    if (b.y > TABLE.drainY && !b.ramp) {
      g.fx({ type: 'drain', x: b.x });
      continue;
    }
    // A ball that has come to rest outside the shooter lane and the HIVE gets a gentle shake.
    if (!b.inLane && b.held <= 0 && !b.ramp && b.y < 840 && len(b.vx, b.vy) < 8) {
      b.still = (b.still || 0) + dt;
      if (b.still > 3) { b.vy -= 300; b.vx += (g.rng.next() - 0.5) * 200; b.still = 0; }
    } else b.still = 0;
    kept.push(b);
  }
  g.balls = kept;
  const lost = before - kept.length;
  if (!lost || g.state !== 'play') return;
  if (g.ballSave > 0 && !g.rules.tilted) {
    const keep = g.rules.multiball ? g.ballSave : 0;
    for (let i = 0; i < lost; i += 1) serveBall(g, true, keep);
    g.rules.messages.unshift({ text: 'BALL SAVED', sub: 'THE HIVE GIVES IT BACK', time: 2, total: 2, priority: 5 });
    g.sound('save');
    return;
  }
  if (g.rules.multiball && g.balls.length <= 1) endMultiball(g.rules);
  if (g.balls.length === 0) {
    g.sound('drain');
    g.bonusSummary = endBall(g.rules);
    g.state = 'bonus';
    g.bonusTimer = 2.8;
  }
}

function nextBall(g) {
  const r = g.rules;
  if (r.extraBalls > 0) {
    r.extraBalls -= 1;
    r.messages.unshift({ text: 'SHOOT AGAIN', sub: 'SAME PLAYER', time: 2, total: 2, priority: 5 });
  } else r.ballNumber += 1;
  if (r.ballNumber > RULES.balls) {
    g.state = 'over';
    g.lastScore = r.score;
    g.highScore = Math.max(g.highScore, r.score);
    g.sound('over');
    return;
  }
  g.state = 'play';
  serveBall(g);
}

export function missionLabel(r) {
  if (!r.mission) return null;
  const def = MISSIONS[r.mission.index];
  return { ...def, progress: r.mission.progress, timer: r.mission.timer };
}

export { collideCircle };
