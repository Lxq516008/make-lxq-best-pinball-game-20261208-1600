// Honeyworks — every tuning number in one place: the table's size, the physics, the scoring and
// the colours. The table is laid out in "table units": 560 wide and 1000 tall, y pointing down
// toward the flippers. Everything else (layout, physics, rules, render) reads from here.

export const TABLE = {
  width: 560,
  height: 1000,
  /** Playfield walls: left outer wall, the shooter-lane separator and the shooter lane's outer wall. */
  left: 20,
  inner: 516,
  right: 548,
  centerX: 268,
  /** The top arch: a half circle joining the left wall to the shooter lane's outer wall. */
  arch: { x: 284, y: 280, r: 264 },
  drainY: 1012,
};

export const SCREEN = {
  width: 1280,
  height: 800,
  /** Where the table sits on the 1280x800 cabinet frame, and how much it is scaled. */
  tableScale: 0.78,
  tableX: 422,
  tableY: 8,
};

export const PHYSICS = {
  substeps: 12,
  gravity: 1450,
  ballRadius: 11,
  maxSpeed: 3200,
  airDrag: 0.06,
  wallRestitution: 0.45,
  rubberRestitution: 0.72,
  postRestitution: 0.6,
  wallFriction: 0.012,
};

export const FLIPPER = {
  length: 82,
  pivotRadius: 11.5,
  tipRadius: 6.5,
  restAngle: 0.52,
  upAngle: -0.46,
  /** Radians per second: the flipper snaps up fast and falls back a little slower. */
  upSpeed: 27,
  downSpeed: 17,
  restitution: 0.32,
  /** The small upper flipper on the right, aimed across at the HIVE and the left ramp. */
  upperLength: 56,
};

export const PLUNGER = {
  restY: 950,
  pullMax: 46,
  pullRate: 62,
  minLaunch: 900,
  maxLaunch: 2350,
};

export const RULES = {
  balls: 3,
  ballSaveSeconds: 9,
  multiballSaveSeconds: 12,
  comboWindow: 4.2,
  missionSeconds: 35,
  wizardSeconds: 40,
  locksForSwarm: 3,
  tiltLimit: 3,
  tiltDecay: 0.55,
  score: {
    sling: 30,
    bumper: 310,
    lane: 1000,
    laneSet: 8000,
    spin: 150,
    drop: 750,
    dropBank: 15000,
    ramp: 4000,
    orbit: 3000,
    hive: 5000,
    lock: 12000,
    jackpotBase: 50000,
    jackpotStep: 25000,
    mission: 60000,
    wizardShot: 100000,
    skillShot: 25000,
  },
};

export const MISSIONS = [
  { id: 'pollen', name: 'POLLEN RUN', goal: 3, hint: 'Hit 3 ramps' },
  { id: 'waggle', name: 'WAGGLE DANCE', goal: 3, hint: 'Shoot 3 orbits' },
  { id: 'comb', name: 'COMB BUILDER', goal: 5, hint: 'Drop all 5 HONEY targets' },
  { id: 'buzz', name: 'BUZZ STORM', goal: 25, hint: 'Pop bumpers 25 times' },
  { id: 'nectar', name: 'NECTAR FLOW', goal: 2, hint: 'Make 2 ramp combos' },
  { id: 'queen', name: "QUEEN'S GUARD", goal: 2, hint: 'Sink the HIVE twice' },
];

export const COLORS = {
  amber: '#ffb21a',
  honey: '#ffcf4a',
  gold: '#f2a516',
  deep: '#1a0f05',
  wood: '#3a220c',
  cream: '#fff1c9',
  mint: '#5ef0c0',
  rose: '#ff5d7a',
  sky: '#5ec8ff',
  violet: '#b07cff',
  chrome: '#d8dde6',
  dmd: '#ff9a1f',
};

export const KEYS = {
  left: ['KeyZ', 'ShiftLeft', 'ArrowLeft', 'KeyA'],
  right: ['Slash', 'ShiftRight', 'ArrowRight', 'KeyL', 'KeyM'],
  launch: ['Space', 'ArrowDown', 'Enter', 'KeyS'],
  nudge: ['ArrowUp', 'KeyT', 'KeyN'],
  start: ['Enter', 'Space'],
  mute: ['KeyQ'],
  pause: ['KeyP', 'Escape'],
};
