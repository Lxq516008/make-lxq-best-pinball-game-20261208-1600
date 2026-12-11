// Deterministic screenshot scenes, opened with ?shot=<name>&seed=<n>. Each one builds its moment
// through the real rules (locks, missions, combos, the wizard mode), places the balls, then steps
// the real physics a few frames so trails, lamps and popups look exactly as they do in play.
import { MISSIONS } from './config.js';
import { createBall } from './physics.js';
import { handlers } from './rules.js';
import { serveBall, startGame, updateGame, setFlipper, setPlunger } from './game.js';

function placeBall(g, x, y, vx, vy) {
  const b = createBall(x, y);
  b.vx = vx;
  b.vy = vy;
  g.balls.push(b);
  return b;
}

function rideBall(g, rampIndex, fraction, speed = 1100) {
  const ramp = g.table.ramps[rampIndex];
  const b = createBall(ramp.path[0].x, ramp.path[0].y);
  b.ramp = { ramp, s: ramp.acc[ramp.acc.length - 1] * fraction, speed };
  g.balls.push(b);
  return b;
}

function frames(g, n) {
  for (let i = 0; i < n; i += 1) updateGame(g, 1 / 60);
}

const SCENES = {
  /** Cover: SWARM multiball with three balls live, a jackpot just scored and the ramps flashing. */
  swarm(g) {
    const r = g.rules;
    r.missionsDone = [true, true, false, false, false, false];
    r.bonusMult = 3;
    r.lanes = [true, false, true];
    r.locks = 2;
    r.lockLit = true;
    r.stats.best = 3;
    g.balls = [];
    handlers.hive(r, { x: 268, y: 412 });
    g.autoLaunch = [];
    g.balls = [];
    r.score = 2418650;
    rideBall(g, 0, 0.42);
    placeBall(g, 300, 330, -420, -560);
    placeBall(g, 150, 860, 220, 120);
    r.jackpots = 2;
    r.jackpotValue = 100000;
    r.messages = [];
    handlers.ramp(r, { id: 'rampR', name: 'POLLEN RAMP', x: 380, y: 300 });
    g.table.bumpers[1].flash = 1;
    g.table.ramps[1].flash = 1;
    setFlipper(g, 'left', true);
    frames(g, 8);
  },

  /** A three-shot ramp combo during the POLLEN RUN mission, the next ramp lit. */
  combo(g) {
    const r = g.rules;
    r.missionsDone = [false, true, true, false, false, false];
    r.score = 864300;
    r.bonusMult = 2;
    r.lanes = [false, true, false];
    r.drops = [true, true, false, true, false];
    g.table.drops.forEach((d, i) => { d.down = r.drops[i]; });
    g.balls = [];
    handlers.hive(r, { x: 268, y: 412 });
    r.mission = { index: 0, progress: 0, timer: 26 };
    handlers.ramp(r, { id: 'rampL', name: 'NECTAR RAMP', x: 160, y: 250 });
    handlers.orbit(r, { x: 120, y: 380 });
    handlers.ramp(r, { id: 'rampR', name: 'POLLEN RAMP', x: 380, y: 250 });
    rideBall(g, 1, 0.7, 1200);
    g.table.ramps[1].flash = 1;
    frames(g, 6);
  },

  /** ROYAL JELLY: every mission finished, the wizard mode lights every shot. */
  wizard(g) {
    const r = g.rules;
    r.missionsDone = MISSIONS.map((m, i) => i < 5);
    r.score = 6932120;
    r.bonusMult = 5;
    r.ballNumber = 3;
    r.stats.best = 4;
    r.stats.ramps = 23;
    r.stats.orbits = 11;
    g.balls = [];
    r.mission = { index: 5, progress: 1, timer: 18 };
    handlers.hive(r, { x: 268, y: 412 });
    g.autoLaunch = [];
    g.balls = [];
    placeBall(g, 236, 200, 380, -300);
    placeBall(g, 330, 610, -260, 380);
    rideBall(g, 0, 0.78, 1100);
    r.popups.push({ x: 268, y: 360, value: 200000, color: 'violet', time: 0.8 });
    g.table.bumpers[0].flash = 1;
    g.table.bumpers[2].flash = 0.8;
    setFlipper(g, 'right', true);
    frames(g, 6);
  },

  /** Ball one: the plunger drawn back and the skill-shot lane flashing. */
  launch(g) {
    const r = g.rules;
    r.score = 0;
    r.skillLane = 1;
    setPlunger(g, true);
    frames(g, 36);
    r.messages.unshift({ text: 'SKILL SHOT', sub: 'HIT THE FLASHING LANE', time: 2, total: 2, priority: 5 });
  },
};

export function setupShot(g, name) {
  const scene = SCENES[name] || SCENES.swarm;
  startGame(g);
  g.highScore = 7406980;
  if (name !== 'launch') {
    // Start each scene mid-game: the served ball is replaced by the scene's own balls.
    g.balls = [];
    g.ballSave = 0;
    g.rules.skillTimer = 0;
    g.rules.messages = [];
  }
  scene(g);
  return g;
}

export { serveBall };
