// The rules of Honeyworks: what every shot is worth and what it lights. Spell B-E-E for bonus
// multipliers, drop H-O-N-E-Y to light the HIVE lock, lock three balls for SWARM multiball and its
// rising jackpots, start the six hive missions at the HIVE, chain ramps and orbits into combos,
// and finish all six missions to reach the ROYAL JELLY wizard mode.
import { MISSIONS, RULES } from './config.js';

const S = RULES.score;

export function createRules(hooks) {
  return {
    hooks,
    score: 0,
    ballNumber: 1,
    bonus: 0,
    bonusMult: 1,
    lanes: [false, false, false],
    skillLane: 1,
    skillTimer: 0,
    drops: [false, false, false, false, false],
    lockLit: false,
    locks: 0,
    multiball: false,
    jackpotValue: S.jackpotBase,
    jackpots: 0,
    mission: null,
    missionsDone: MISSIONS.map(() => false),
    nextMission: 0,
    wizard: 0,
    combo: { count: 0, timer: 0 },
    extraBalls: 0,
    tiltWarnings: 0,
    tilted: false,
    messages: [],
    popups: [],
    stats: { ramps: 0, orbits: 0, bumpers: 0, combos: 0, best: 0 },
  };
}

function say(r, text, sub = '', seconds = 2.2, priority = 1) {
  const top = r.messages[0];
  if (top && top.priority > priority && top.time > 0.4) return;
  r.messages.unshift({ text, sub, time: seconds, total: seconds, priority });
  r.messages.length = Math.min(r.messages.length, 3);
}

function add(r, points, x, y, color = 'honey') {
  if (r.tilted) return 0;
  const mult = r.wizard > 0 ? 2 : 1;
  const value = points * mult;
  r.score += value;
  if (x !== undefined) r.popups.push({ x, y, value, color, time: 1.1 });
  return value;
}

function comboShot(r) {
  r.combo.count = r.combo.timer > 0 ? r.combo.count + 1 : 1;
  r.combo.timer = RULES.comboWindow;
  if (r.combo.count >= 2) {
    r.stats.combos += 1;
    r.stats.best = Math.max(r.stats.best, r.combo.count);
  }
  return r.combo.count;
}

function progressMission(r, id, amount = 1) {
  const m = r.mission;
  if (!m || MISSIONS[m.index].id !== id) return;
  m.progress = Math.min(MISSIONS[m.index].goal, m.progress + amount);
  if (m.progress >= MISSIONS[m.index].goal) completeMission(r);
}

function completeMission(r) {
  const m = r.mission;
  const def = MISSIONS[m.index];
  r.missionsDone[m.index] = true;
  r.mission = null;
  const done = r.missionsDone.filter(Boolean).length;
  add(r, S.mission * done);
  r.hooks.sound('mission');
  say(r, `${def.name} COMPLETE`, `${(S.mission * done).toLocaleString('en-US')} POINTS`, 3, 3);
  if (done === 3) {
    r.extraBalls += 1;
    say(r, 'EXTRA BALL', 'SHOOT AGAIN LIT', 3, 3);
  }
  if (done === MISSIONS.length) startWizard(r);
}

function startWizard(r) {
  r.wizard = RULES.wizardSeconds;
  r.hooks.sound('wizard');
  r.hooks.startMultiball(2, RULES.multiballSaveSeconds);
  say(r, 'ROYAL JELLY', 'EVERY SHOT 100,000', 4, 4);
}

function startMission(r) {
  let index = -1;
  for (let k = 0; k < MISSIONS.length; k += 1) {
    const i = (r.nextMission + k) % MISSIONS.length;
    if (!r.missionsDone[i]) { index = i; break; }
  }
  if (index < 0) return false;
  r.mission = { index, progress: 0, timer: RULES.missionSeconds };
  r.nextMission = (index + 1) % MISSIONS.length;
  r.hooks.sound('start');
  say(r, MISSIONS[index].name, MISSIONS[index].hint.toUpperCase(), 3, 3);
  return true;
}

/** A shot that the wizard mode or a multiball jackpot pays on top of its own value. */
function featureShot(r, x, y) {
  if (r.wizard > 0) add(r, S.wizardShot, x, y, 'violet');
  if (r.multiball && r.wizard <= 0) {
    const v = add(r, r.jackpotValue, x, y, 'rose');
    r.jackpots += 1;
    r.hooks.sound('jackpot');
    say(r, r.jackpots % 3 === 0 ? 'SUPER JACKPOT' : 'JACKPOT', v.toLocaleString('en-US'), 2.6, 3);
    r.hooks.flash('rose');
    r.jackpotValue += S.jackpotStep;
  }
}

export const handlers = {
  sling(r) { add(r, S.sling); r.bonus += 10; },

  bumper(r, e) {
    const buzz = r.mission && MISSIONS[r.mission.index].id === 'buzz';
    add(r, S.bumper * (buzz ? 3 : 1), e.x, e.y - 30, 'amber');
    r.bonus += 50;
    r.stats.bumpers += 1;
    progressMission(r, 'buzz');
  },

  lane(r, e) {
    if (r.skillTimer > 0) {
      r.skillTimer = 0;
      if (e.index === r.skillLane) {
        add(r, S.skillShot, e.x, e.y + 30, 'mint');
        r.hooks.sound('jackpot');
        say(r, 'SKILL SHOT', '25,000', 2.4, 3);
      }
    }
    if (!r.lanes[e.index]) {
      r.lanes[e.index] = true;
      add(r, S.lane, e.x, e.y + 26);
    } else add(r, S.lane / 10);
    if (r.lanes.every(Boolean)) {
      r.lanes = [false, false, false];
      r.bonusMult = Math.min(5, r.bonusMult + 1);
      add(r, S.laneSet);
      r.hooks.sound('lanes');
      say(r, `BONUS ${r.bonusMult}X`, 'B-E-E COMPLETE', 2.2, 2);
    }
  },

  /** A flipper press rotates the lit lanes, so a player can steer an unlit lane under the ball. */
  laneChange(r, e) {
    const l = r.lanes;
    r.lanes = e.dir > 0 ? [l[2], l[0], l[1]] : [l[1], l[2], l[0]];
  },

  spinner(r, e) { add(r, S.spin * e.spins); r.bonus += 5 * e.spins; },

  orbit(r, e) {
    const c = comboShot(r);
    add(r, S.orbit * c, e.x, e.y, 'violet');
    r.stats.orbits += 1;
    r.bonus += 300;
    if (c >= 2) say(r, `${c}X COMBO`, 'WAGGLE ORBIT', 1.6, 2);
    progressMission(r, 'waggle');
    featureShot(r, e.x, e.y + 40);
  },

  ramp(r, e) {
    const c = comboShot(r);
    add(r, S.ramp * c, e.x, e.y, e.id === 'rampL' ? 'mint' : 'sky');
    r.stats.ramps += 1;
    r.bonus += 500;
    say(r, c >= 2 ? `${c}X COMBO` : e.name, (S.ramp * c).toLocaleString('en-US'), 1.6, 2);
    progressMission(r, 'pollen');
    if (c >= 2) progressMission(r, 'nectar');
    featureShot(r, e.x, e.y + 40);
  },

  drop(r, e) {
    if (r.drops[e.index]) return;
    r.drops[e.index] = true;
    add(r, S.drop, e.x - 30, e.y, 'rose');
    r.bonus += 200;
    if (r.drops.every(Boolean)) {
      add(r, S.dropBank);
      r.lockLit = true;
      r.hooks.sound('lanes');
      say(r, 'HONEY COMPLETE', 'LOCK IS LIT AT THE HIVE', 2.6, 2);
      progressMission(r, 'comb', 5);
      r.hooks.resetDrops(1.4);
    } else if (r.mission && MISSIONS[r.mission.index].id === 'comb') {
      r.mission.progress = r.drops.filter(Boolean).length;
    }
  },

  /** The HIVE saucer: lock a ball, start a mission or collect. Returns how the game should handle the ball. */
  hive(r, e) {
    featureShot(r, e.x, e.y);
    progressMission(r, 'queen');
    if (r.lockLit && !r.multiball && r.wizard <= 0) {
      r.lockLit = false;
      r.locks += 1;
      add(r, S.lock, e.x, e.y - 20, 'honey');
      if (r.locks >= RULES.locksForSwarm) {
        r.locks = 0;
        r.multiball = true;
        r.jackpotValue = S.jackpotBase;
        r.hooks.sound('multiball');
        say(r, 'SWARM MULTIBALL', 'SHOOT RAMPS FOR JACKPOTS', 3.5, 4);
        r.hooks.startMultiball(3, RULES.multiballSaveSeconds);
        return 'release';
      }
      r.hooks.sound('lock');
      say(r, `BALL ${r.locks} LOCKED`, `${RULES.locksForSwarm - r.locks} MORE FOR SWARM`, 2.6, 3);
      return 'release';
    }
    add(r, S.hive, e.x, e.y - 20, 'amber');
    if (!r.mission && !r.multiball && r.wizard <= 0) startMission(r);
    return 'release';
  },
};

/** Timers: missions, combos, skill shot and messages. */
export function updateRules(r, dt) {
  if (r.combo.timer > 0) r.combo.timer = Math.max(0, r.combo.timer - dt);
  if (r.skillTimer > 0) r.skillTimer = Math.max(0, r.skillTimer - dt);
  if (r.mission) {
    r.mission.timer -= dt;
    if (r.mission.timer <= 0) {
      say(r, `${MISSIONS[r.mission.index].name}`, 'TIME UP - RESTART AT THE HIVE', 2.6, 3);
      r.nextMission = r.mission.index;
      r.mission = null;
      r.hooks.sound('fail');
    }
  }
  if (r.wizard > 0) {
    r.wizard -= dt;
    if (r.wizard <= 0) {
      r.wizard = 0;
      r.missionsDone = MISSIONS.map(() => false);
      say(r, 'ROYAL JELLY OVER', 'THE HIVE STARTS AGAIN', 3, 3);
    }
  }
  for (const m of r.messages) m.time -= dt;
  r.messages = r.messages.filter((m) => m.time > 0);
  for (const p of r.popups) p.time -= dt;
  r.popups = r.popups.filter((p) => p.time > 0);
}

/** Ends multiball when one ball is left. */
export function endMultiball(r) {
  if (!r.multiball) return;
  r.multiball = false;
  say(r, 'SWARM OVER', `${r.jackpots} JACKPOTS`, 2.4, 2);
}

/** The end-of-ball bonus, counted and multiplied; resets the per-ball state. */
export function endBall(r) {
  const bonus = r.tilted ? 0 : r.bonus * r.bonusMult;
  r.score += bonus;
  const summary = { bonus: r.bonus, mult: r.bonusMult, total: bonus };
  r.bonus = 0;
  r.bonusMult = 1;
  r.mission = null;
  r.combo = { count: 0, timer: 0 };
  r.tilted = false;
  r.tiltWarnings = 0;
  return summary;
}

export function startSkillShot(r, lane) {
  r.skillLane = lane;
  r.skillTimer = 7;
}

/**
 * Which playfield lamps are lit: 'on', 'blink' or 'off' for each insert id. The renderer draws
 * exactly this, so a lit arrow always means a shot worth taking.
 */
export function lampStates(r) {
  const L = {};
  const m = r.mission ? MISSIONS[r.mission.index].id : null;
  const wiz = r.wizard > 0;
  L.arrowRampL = wiz || r.multiball || m === 'pollen' || m === 'nectar' ? 'blink' : r.combo.timer > 0 ? 'on' : 'off';
  L.arrowRampR = L.arrowRampL;
  L.arrowOrbit = wiz || m === 'waggle' ? 'blink' : r.combo.timer > 0 ? 'on' : 'off';
  L.arrowHive = r.lockLit || m === 'queen' || (!r.mission && !r.multiball) ? 'blink' : 'off';
  L.arrowDrops = m === 'comb' ? 'blink' : r.drops.some(Boolean) ? 'on' : 'off';
  L.lock = r.lockLit ? 'blink' : r.locks > 0 ? 'on' : 'off';
  L.jackpot = r.multiball ? 'blink' : 'off';
  for (let i = 2; i <= 5; i += 1) L[`mult${i}`] = r.bonusMult >= i ? 'on' : r.bonusMult === i - 1 ? 'dim' : 'off';
  L.shootAgain = r.extraBalls > 0 ? 'on' : 'off';
  for (let i = 0; i < MISSIONS.length; i += 1) {
    L[`mission${i}`] = r.missionsDone[i] ? 'on' : r.mission && r.mission.index === i ? 'blink' : 'off';
  }
  return L;
}
