// The Honeyworks table: every wall, post, bumper, slingshot, target, lane, ramp, gate and insert,
// laid out once in table units (560 x 1000, y down). The physics collides with what this builds,
// the rules react to the ids it gives, and the renderer draws the same shapes, so the picture is
// always the table the ball really plays on.
import { TABLE, FLIPPER, PHYSICS } from './config.js';
import { arcPoints, bezierPoints, polylineLengths } from './vec.js';

const R = PHYSICS;

function chain(points, opts, out) {
  for (let i = 1; i < points.length; i += 1) {
    out.push({
      ax: points[i - 1].x, ay: points[i - 1].y, bx: points[i].x, by: points[i].y,
      r: opts.r ?? 2, e: opts.e ?? R.wallRestitution, kick: opts.kick ?? 0, kind: opts.kind ?? 'wall', id: opts.id ?? null,
    });
  }
}

const p = (x, y) => ({ x, y });

export function buildTable() {
  const walls = [];
  const posts = [];

  // Outer shell: left wall, the top arch and the shooter lane.
  const a = TABLE.arch;
  chain([p(TABLE.left, 1040), p(TABLE.left, a.y)], { r: 3 }, walls);
  chain(arcPoints(a.x, a.y, a.r, Math.PI, Math.PI * 2, 48), { r: 3 }, walls);
  chain([p(TABLE.right, a.y), p(TABLE.right, 1040)], { r: 3 }, walls);
  chain([p(TABLE.inner, 1040), p(TABLE.inner, 340)], { r: 3 }, walls);
  chain([p(TABLE.inner, 962), p(TABLE.right, 962)], { r: 2, e: 0.1, kind: 'plungerFloor' }, walls);
  posts.push({ x: TABLE.inner, y: 340, r: 4, e: R.postRestitution });

  // One-way gate at the top of the shooter lane: a launched ball passes up, a ball coming down the
  // arch bounces back into play.
  const gate = { ax: TABLE.inner, ay: 340, bx: TABLE.right, by: 304, r: 2, e: 0.35, kind: 'gate', open: 0 };

  // Top rollover lanes B-E-E, between four short lane guides.
  const laneGuides = [205, 247, 289, 331];
  for (const x of laneGuides) {
    chain([p(x, 72), p(x, 122)], { r: 3, e: R.postRestitution }, walls);
    posts.push({ x, y: 72, r: 4, e: R.postRestitution });
  }
  const lanes = [
    { id: 'lane0', letter: 'B', x: 226, y: 100, r: 12 },
    { id: 'lane1', letter: 'E', x: 268, y: 100, r: 12 },
    { id: 'lane2', letter: 'E', x: 310, y: 100, r: 12 },
  ];

  // Three honeycomb pop bumpers.
  const bumpers = [
    { id: 'bumper0', x: 222, y: 186, r: 27, kick: 640, flash: 0 },
    { id: 'bumper1', x: 316, y: 186, r: 27, kick: 640, flash: 0 },
    { id: 'bumper2', x: 269, y: 260, r: 27, kick: 640, flash: 0 },
  ];

  // The left island: the orbit lane's inner wall and the left ramp's channel, a closed raised block.
  const island = [p(64, 300), p(64, 600), p(96, 650), p(100, 402), p(104, 352), p(64, 300)];
  chain(island, { r: 3 }, walls);
  posts.push({ x: 64, y: 300, r: 5, e: R.postRestitution });
  posts.push({ x: 96, y: 650, r: 5, e: R.postRestitution });
  // Orbit exit deflector: a ball coming down the orbit is turned into the left inlane.
  chain([p(TABLE.left, 690), p(40, 728)], { r: 3 }, walls);

  // Right ramp channel (its mouth faces the left flipper).
  chain([p(386, 336), p(378, 394)], { r: 3 }, walls);
  chain([p(432, 352), p(438, 402)], { r: 3 }, walls);
  posts.push({ x: 378, y: 394, r: 5, e: R.postRestitution });
  posts.push({ x: 438, y: 402, r: 5, e: R.postRestitution });
  posts.push({ x: 386, y: 336, r: 4, e: R.postRestitution });
  posts.push({ x: 432, y: 352, r: 4, e: R.postRestitution });
  posts.push({ x: 104, y: 352, r: 4, e: R.postRestitution });
  // Left ramp's right-hand channel wall.
  chain([p(150, 336), p(158, 394)], { r: 3 }, walls);
  posts.push({ x: 150, y: 336, r: 4, e: R.postRestitution });
  posts.push({ x: 158, y: 394, r: 5, e: R.postRestitution });

  // HONEY drop target bank on the right, with deflectors above and below it.
  const dropLetters = ['H', 'O', 'N', 'E', 'Y'];
  const drops = dropLetters.map((letter, i) => {
    const y = 420 + i * 29;
    return { id: `drop${i}`, letter, ax: 482, ay: y - 12, bx: 482, by: y + 12, r: 4, e: 0.25, down: false, kind: 'drop', y };
  });
  chain([p(482, 398), p(TABLE.inner, 376)], { r: 3 }, walls);
  chain([p(TABLE.inner, 548), p(486, 574)], { r: 3 }, walls);
  posts.push({ x: 482, y: 398, r: 4, e: R.postRestitution });
  posts.push({ x: 486, y: 574, r: 4, e: R.postRestitution });

  // Slingshots: the inner face kicks, the other sides are plain rubber.
  const slings = [];
  const sling = (side, A, B, C) => {
    slings.push({ id: `sling${side}`, side, A, B, C, flash: 0 });
    chain([A, B, C], { r: 4, e: R.rubberRestitution }, walls);
    walls.push({ ax: A.x, ay: A.y, bx: C.x, by: C.y, r: 5, e: 0.5, kick: 720, kind: 'sling', id: `sling${side}` });
    for (const q of [A, B, C]) posts.push({ x: q.x, y: q.y, r: 6, e: R.rubberRestitution });
  };
  sling('L', p(93, 702), p(93, 795), p(142, 826));
  sling('R', p(443, 702), p(443, 795), p(394, 826));

  // Inlane / outlane guides.
  chain([p(57, 772), p(57, 846), p(163, 897)], { r: 3 }, walls);
  chain([p(479, 772), p(479, 846), p(373, 897)], { r: 3 }, walls);
  posts.push({ x: 57, y: 772, r: 5, e: R.postRestitution });
  posts.push({ x: 479, y: 772, r: 5, e: R.postRestitution });

  // Flippers: two at the bottom, one on the right wall aimed back across the table.
  const flippers = [
    { id: 'left', x: 166, y: 905, length: FLIPPER.length, rest: FLIPPER.restAngle, up: FLIPPER.upAngle, mirror: false, key: 'left' },
    { id: 'right', x: 370, y: 905, length: FLIPPER.length, rest: FLIPPER.restAngle, up: FLIPPER.upAngle, mirror: true, key: 'right' },
    { id: 'upper', x: 502, y: 612, length: FLIPPER.upperLength, rest: 0.6, up: -0.32, mirror: true, key: 'right' },
  ];

  // The HIVE saucer in the centre: it holds the ball, locks it or starts a mission.
  const saucer = { id: 'hive', x: 268, y: 412, r: 15, cool: 0 };

  // Orbit lane sensors (left side): the spinner and the orbit-complete line.
  const spinner = { id: 'spinner', ax: TABLE.left, ay: 520, bx: 64, by: 520, angle: 0, spin: 0 };
  const orbitLine = { id: 'orbit', ax: TABLE.left, ay: 420, bx: 64, by: 420 };

  // Ramps: the ball is carried along a raised track and dropped into the opposite inlane.
  const rampL = makeRamp('rampL', 'NECTAR RAMP', p(104, 352), p(150, 336), { x: -0.26, y: -0.97 }, [
    p(127, 344), p(108, 250), p(96, 170), p(118, 104), p(170, 62), p(250, 46), p(340, 48), p(420, 74),
    p(474, 130), p(500, 220), p(504, 330), p(500, 470), p(494, 560), p(476, 650), p(466, 720), p(461, 768),
  ], { x: 0, y: 420 });
  const rampR = makeRamp('rampR', 'POLLEN RAMP', p(386, 336), p(432, 352), { x: 0.26, y: -0.97 }, [
    p(409, 344), p(430, 270), p(446, 200), p(420, 150), p(360, 140), p(270, 138), p(180, 144), p(120, 176),
    p(84, 240), p(56, 330), p(42, 430), p(40, 540), p(48, 640), p(66, 710), p(75, 768),
  ], { x: 0, y: 420 });

  // Lamp inserts painted on the playfield: arrows for each shot, mission hexes, bonus and status lamps.
  const inserts = [
    { id: 'arrowRampL', kind: 'arrow', x: 140, y: 452, angle: Math.atan2(-0.97, -0.26), color: 'mint', label: 'NECTAR' },
    { id: 'arrowRampR', kind: 'arrow', x: 398, y: 452, angle: Math.atan2(-0.97, 0.26), color: 'sky', label: 'POLLEN' },
    { id: 'arrowOrbit', kind: 'arrow', x: 122, y: 588, angle: Math.atan2(-0.8, -0.6), color: 'violet', label: 'WAGGLE' },
    { id: 'arrowHive', kind: 'arrow', x: 268, y: 470, angle: -Math.PI / 2, color: 'amber', label: 'HIVE' },
    { id: 'arrowDrops', kind: 'arrow', x: 438, y: 478, angle: 0, color: 'rose', label: 'HONEY' },
    { id: 'lock', kind: 'round', x: 236, y: 512, color: 'honey', label: 'LOCK' },
    { id: 'jackpot', kind: 'round', x: 300, y: 512, color: 'rose', label: 'JACKPOT' },
    { id: 'mult2', kind: 'round', x: 208, y: 790, color: 'amber', label: '2X' },
    { id: 'mult3', kind: 'round', x: 248, y: 800, color: 'amber', label: '3X' },
    { id: 'mult4', kind: 'round', x: 288, y: 800, color: 'amber', label: '4X' },
    { id: 'mult5', kind: 'round', x: 328, y: 790, color: 'amber', label: '5X' },
    { id: 'shootAgain', kind: 'round', x: 268, y: 862, color: 'rose', label: 'SHOOT AGAIN' },
  ];
  const missionHexes = [];
  for (let i = 0; i < 6; i += 1) {
    const ang = -Math.PI / 2 + (i * Math.PI * 2) / 6;
    missionHexes.push({ id: `mission${i}`, x: 268 + Math.cos(ang) * 50, y: 650 + Math.sin(ang) * 50, r: 19 });
  }

  return {
    walls, posts, gate, lanes, bumpers, drops, slings, flippers, saucer, spinner, orbitLine,
    ramps: [rampL, rampR], inserts, missionHexes, island,
  };
}

function makeRamp(id, name, a, b, dir, pts, exitVel) {
  const path = smooth(pts);
  return { id, name, mouth: { ax: a.x, ay: a.y, bx: b.x, by: b.y }, dir, path, acc: polylineLengths(path), exitVel, flash: 0 };
}

/** Rounds a ramp's control polyline into a smooth track with Catmull-Rom style Bezier joints. */
function smooth(pts) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    const seg = bezierPoints(p1, c1, c2, p2, 6);
    if (i > 0) seg.shift();
    out.push(...seg);
  }
  return out;
}
