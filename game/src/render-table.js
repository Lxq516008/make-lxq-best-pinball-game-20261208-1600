// Draws the Honeyworks playfield: the static art (wood, honeycomb, walls, rubbers, inserts) is
// painted once into a cached layer; every frame then adds what moves or lights up: lamps,
// bumper caps, drop targets, the spinner, flippers, ramps, balls, score popups and particles.
// Everything is drawn in table units (560 x 1000) under one transform.
import { COLORS, MISSIONS, PLUNGER, TABLE } from './config.js';
import { flipperAngle } from './flippers.js';
import { rampProgress } from './ramps.js';

const TAU = Math.PI * 2;
let cache = null;

function hexPath(ctx, x, y, r, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = rot + (i * TAU) / 6;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function playfieldPath(ctx) {
  const a = TABLE.arch;
  ctx.beginPath();
  ctx.moveTo(TABLE.left, 1000);
  ctx.lineTo(TABLE.left, a.y);
  ctx.arc(a.x, a.y, a.r, Math.PI, TAU);
  ctx.lineTo(TABLE.right, 1000);
  ctx.closePath();
}

function strokeWalls(ctx, walls, filter, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const w of walls) {
    if (!filter(w)) continue;
    ctx.moveTo(w.ax, w.ay);
    ctx.lineTo(w.bx, w.by);
  }
  ctx.stroke();
}

function polygon(ctx, pts) {
  ctx.beginPath();
  pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
  ctx.closePath();
}

/** Paints the parts of the table that never change. */
function paintStatic(ctx, t) {
  ctx.fillStyle = '#0b0603';
  ctx.fillRect(0, 0, TABLE.width, TABLE.height + 40);

  // Playfield: warm amber wood with a honeycomb grid, darker toward the edges.
  ctx.save();
  playfieldPath(ctx);
  ctx.clip();
  const g = ctx.createLinearGradient(0, 0, 0, 1000);
  g.addColorStop(0, '#5a2f08');
  g.addColorStop(0.45, '#7a430c');
  g.addColorStop(1, '#3a1d05');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 560, 1000);
  const glow = ctx.createRadialGradient(268, 420, 30, 268, 420, 520);
  glow.addColorStop(0, 'rgba(255,190,60,0.35)');
  glow.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 560, 1000);
  ctx.strokeStyle = 'rgba(255,210,120,0.10)';
  ctx.lineWidth = 2;
  const hr = 22;
  for (let row = 0; row < 32; row += 1) {
    for (let col = 0; col < 16; col += 1) {
      const x = col * hr * 1.5;
      const y = row * hr * Math.sqrt(3) + (col % 2 ? (hr * Math.sqrt(3)) / 2 : 0);
      hexPath(ctx, x, y, hr);
      ctx.stroke();
    }
  }
  // Painted art: a big faded hive behind the bumpers and honey drips from the arch.
  ctx.fillStyle = 'rgba(255,200,80,0.08)';
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.ellipse(268, 160 + i * 34, 120 - Math.abs(i - 2) * 18, 20, 0, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,184,40,0.55)';
  for (let i = 0; i < 14; i += 1) {
    const x = 60 + i * 34;
    const dy = Math.sqrt(Math.max(0, 264 * 264 - (x - 284) * (x - 284)));
    const top = 280 - dy;
    const hgt = 14 + ((i * 37) % 23);
    ctx.beginPath();
    ctx.moveTo(x - 7, top);
    ctx.quadraticCurveTo(x - 6, top + hgt, x, top + hgt + 6);
    ctx.quadraticCurveTo(x + 6, top + hgt, x + 7, top);
    ctx.fill();
  }
  ctx.restore();

  // Shooter lane floor.
  ctx.fillStyle = '#20120a';
  ctx.fillRect(TABLE.inner, 340, TABLE.right - TABLE.inner, 660);

  // Apron: the bottom plate with the logo and the rules card.
  ctx.fillStyle = '#140b05';
  ctx.beginPath();
  ctx.moveTo(TABLE.left, 880);
  ctx.lineTo(150, 940);
  ctx.lineTo(386, 940);
  ctx.lineTo(TABLE.inner, 880);
  ctx.lineTo(TABLE.inner, 1000);
  ctx.lineTo(TABLE.left, 1000);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.honey;
  ctx.font = '900 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HONEYWORKS', 268, 985);
  ctx.font = '700 10px Verdana, sans-serif';
  ctx.fillStyle = 'rgba(255,230,170,0.7)';
  ctx.fillText('HONEY = LOCK', 92, 948);
  ctx.fillText('3 LOCKS = SWARM', 92, 962);
  ctx.fillText('6 MISSIONS =', 444, 948);
  ctx.fillText('ROYAL JELLY', 444, 962);

  // The left island and the orbit lane's floor, slightly raised.
  ctx.fillStyle = '#2a1606';
  polygon(ctx, t.island);
  ctx.fill();
  ctx.fillStyle = 'rgba(176,124,255,0.18)';
  ctx.fillRect(TABLE.left + 2, 300, 42, 380);

  // Slingshot bodies.
  for (const s of t.slings) {
    ctx.fillStyle = '#f7e2a8';
    polygon(ctx, [s.A, s.B, s.C]);
    ctx.fill();
    ctx.fillStyle = 'rgba(122,67,12,0.75)';
    const cx = (s.A.x + s.B.x + s.C.x) / 3;
    const cy = (s.A.y + s.B.y + s.C.y) / 3;
    polygon(ctx, [s.A, s.B, s.C].map((q) => ({ x: cx + (q.x - cx) * 0.6, y: cy + (q.y - cy) * 0.6 })));
    ctx.fill();
  }

  // Walls: chrome rails, then rubber-capped posts.
  strokeWalls(ctx, t.walls, (w) => w.kind === 'wall' || w.kind === 'plungerFloor', '#6b5435', 8);
  strokeWalls(ctx, t.walls, (w) => w.kind === 'wall' || w.kind === 'plungerFloor', '#d9c9a4', 3.5);
  strokeWalls(ctx, t.walls, (w) => w.kind === 'sling', '#fff6dc', 6);
  for (const q of t.posts) {
    ctx.fillStyle = '#1b1b1b';
    ctx.beginPath();
    ctx.arc(q.x, q.y, q.r + 1.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#e8e2d0';
    ctx.beginPath();
    ctx.arc(q.x - 1, q.y - 1, q.r * 0.6, 0, TAU);
    ctx.fill();
  }

  // Ramp mouths: metal entry plates.
  for (const r of t.ramps) {
    ctx.strokeStyle = r.id === 'rampL' ? COLORS.mint : COLORS.sky;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(r.mouth.ax, r.mouth.ay);
    ctx.lineTo(r.mouth.bx, r.mouth.by);
    ctx.stroke();
  }

  // HIVE saucer: a dark kick-out hole in a golden comb ring.
  const s = t.saucer;
  ctx.fillStyle = COLORS.gold;
  hexPath(ctx, s.x, s.y, 30, Math.PI / 6);
  ctx.fill();
  ctx.fillStyle = '#120802';
  ctx.beginPath();
  ctx.arc(s.x, s.y, 15, 0, TAU);
  ctx.fill();

  // Bumper bases and rollover lane labels.
  for (const b of t.bumpers) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.arc(b.x + 3, b.y + 5, b.r + 6, 0, TAU);
    ctx.fill();
  }
  // Drop target bank backplate.
  ctx.fillStyle = '#2a1606';
  ctx.fillRect(488, 404, 26, 146);
  // Plunger housing.
  ctx.fillStyle = '#2c2c30';
  ctx.fillRect(TABLE.inner + 4, 964, TABLE.right - TABLE.inner - 8, 36);
}

function getStatic(t, scale) {
  if (cache && cache.scale === scale) return cache.canvas;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(TABLE.width * scale);
  canvas.height = Math.ceil((TABLE.height + 40) * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  paintStatic(ctx, t);
  cache = { scale, canvas };
  return canvas;
}

function lampOn(state, time, phase = 0) {
  if (state === 'on') return 1;
  if (state === 'dim') return 0.35;
  if (state === 'blink') return Math.sin(time * 9 + phase) > -0.5 ? 1 : 0.15;
  return 0;
}

function glowFill(ctx, color, on, draw) {
  ctx.save();
  if (on > 0.5) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 16 * on;
  }
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.22 + 0.78 * on;
  draw();
  ctx.fill();
  ctx.restore();
}

function drawInserts(ctx, g, lamps) {
  const t = g.table;
  ctx.textAlign = 'center';
  for (const ins of t.inserts) {
    const on = lampOn(lamps[ins.id], g.time, ins.x * 0.01);
    const color = COLORS[ins.color];
    if (ins.kind === 'arrow') {
      glowFill(ctx, color, on, () => {
        ctx.save();
        ctx.translate(ins.x, ins.y);
        ctx.rotate(ins.angle);
        ctx.beginPath();
        ctx.moveTo(22, 0);
        ctx.lineTo(-6, -15);
        ctx.lineTo(0, 0);
        ctx.lineTo(-6, 15);
        ctx.closePath();
        ctx.restore();
      });
      ctx.fillStyle = on > 0.5 ? '#fff8e0' : 'rgba(255,240,200,0.55)';
      ctx.font = '800 9px Verdana, sans-serif';
      ctx.fillText(ins.label, ins.x, ins.y + 26);
    } else {
      const r = ins.label.length > 3 ? 13 : 11;
      glowFill(ctx, color, on, () => {
        ctx.beginPath();
        ctx.arc(ins.x, ins.y, r, 0, TAU);
      });
      ctx.fillStyle = on > 0.5 ? '#2a1200' : 'rgba(255,240,200,0.6)';
      ctx.font = `800 ${ins.label.length > 4 ? 6 : 8}px Verdana, sans-serif`;
      ctx.fillText(ins.label.length > 7 ? 'AGAIN' : ins.label, ins.x, ins.y + 3);
    }
  }
  // Mission hexes around the centre ring.
  for (let i = 0; i < t.missionHexes.length; i += 1) {
    const h = t.missionHexes[i];
    const on = lampOn(lamps[`mission${i}`], g.time, i);
    glowFill(ctx, i % 2 ? COLORS.amber : COLORS.honey, on, () => hexPath(ctx, h.x, h.y, h.r, Math.PI / 6));
    ctx.fillStyle = on > 0.5 ? '#2a1200' : 'rgba(255,230,170,0.7)';
    ctx.font = '800 7px Verdana, sans-serif';
    ctx.fillText(MISSIONS[i].name.split(' ')[0].replace("'S", ''), h.x, h.y + 3);
  }
  const wiz = g.rules.wizard > 0;
  glowFill(ctx, COLORS.violet, wiz ? lampOn('blink', g.time) : 0.1, () => hexPath(ctx, 268, 650, 22, Math.PI / 6));
  ctx.fillStyle = wiz ? '#fff' : 'rgba(255,230,255,0.6)';
  ctx.font = '900 7px Verdana, sans-serif';
  ctx.fillText('ROYAL', 268, 648);
  ctx.fillText('JELLY', 268, 657);
}

function drawLanes(ctx, g) {
  const r = g.rules;
  for (let i = 0; i < g.table.lanes.length; i += 1) {
    const l = g.table.lanes[i];
    const skill = r.skillTimer > 0 && r.skillLane === i;
    const on = r.lanes[i] ? 1 : skill ? lampOn('blink', g.time) : 0;
    glowFill(ctx, skill && !r.lanes[i] ? COLORS.mint : COLORS.honey, on, () => {
      ctx.beginPath();
      ctx.arc(l.x, l.y + 18, 10, 0, TAU);
    });
    ctx.fillStyle = on > 0.5 ? '#2a1200' : '#ffe9b0';
    ctx.font = '900 12px Verdana, sans-serif';
    ctx.fillText(l.letter, l.x, l.y + 22);
  }
}

function drawBumpers(ctx, g) {
  for (const b of g.table.bumpers) {
    const f = b.flash;
    ctx.save();
    ctx.fillStyle = '#f3efe6';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, TAU);
    ctx.fill();
    ctx.shadowColor = COLORS.amber;
    ctx.shadowBlur = 10 + f * 30;
    const cap = ctx.createRadialGradient(b.x - 6, b.y - 8, 2, b.x, b.y, b.r - 4);
    cap.addColorStop(0, f > 0.2 ? '#ffffff' : '#ffe48a');
    cap.addColorStop(1, f > 0.2 ? COLORS.amber : '#c26a00');
    ctx.fillStyle = cap;
    hexPath(ctx, b.x, b.y, b.r - 4 + f * 2, Math.PI / 6);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#2a1200';
    ctx.font = '900 9px Verdana, sans-serif';
    ctx.fillText('BUZZ', b.x, b.y + 3);
  }
}

function drawDrops(ctx, g) {
  for (const d of g.table.drops) {
    if (d.down) {
      ctx.fillStyle = 'rgba(255,93,122,0.25)';
      ctx.fillRect(d.ax - 3, d.ay, 6, d.by - d.ay);
      continue;
    }
    ctx.save();
    ctx.shadowColor = COLORS.rose;
    ctx.shadowBlur = 8;
    ctx.fillStyle = COLORS.rose;
    ctx.fillRect(d.ax - 6, d.ay, 12, d.by - d.ay);
    ctx.restore();
    ctx.fillStyle = '#fff';
    ctx.font = '900 10px Verdana, sans-serif';
    ctx.fillText(d.letter, d.ax + 16, d.y + 4);
  }
}

function drawSlings(ctx, g) {
  for (const s of g.table.slings) {
    if (s.flash <= 0) continue;
    ctx.save();
    ctx.globalAlpha = s.flash;
    ctx.strokeStyle = '#fff';
    ctx.shadowColor = COLORS.honey;
    ctx.shadowBlur = 18;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(s.A.x, s.A.y);
    ctx.lineTo(s.C.x, s.C.y);
    ctx.stroke();
    ctx.restore();
  }
}

function drawSpinnerGate(ctx, g) {
  const sp = g.table.spinner;
  const w = Math.abs(Math.cos(sp.angle));
  ctx.fillStyle = '#e6e6ea';
  const cy = sp.ay;
  ctx.fillRect(sp.ax + 2, cy - 5 * w, sp.bx - sp.ax - 4, 10 * w + 1);
  ctx.strokeStyle = '#888';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sp.ax, cy);
  ctx.lineTo(sp.bx, cy);
  ctx.stroke();
  const gt = g.table.gate;
  ctx.strokeStyle = '#c9c9d2';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(gt.ax, gt.ay);
  ctx.lineTo(gt.bx, gt.by);
  ctx.stroke();
}

function drawFlippers(ctx, g) {
  for (const f of g.flippers) {
    const a = flipperAngle(f);
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(a);
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 4;
    ctx.beginPath();
    ctx.arc(0, 0, f.pivotR, Math.PI / 2, (Math.PI * 3) / 2);
    ctx.lineTo(f.length, -f.tipR);
    ctx.arc(f.length, 0, f.tipR, -Math.PI / 2, Math.PI / 2);
    ctx.closePath();
    ctx.fillStyle = '#fff4d6';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = COLORS.rose;
    ctx.stroke();
    ctx.fillStyle = COLORS.amber;
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

/** Offsets a polyline sideways by d (positive = to the left of travel), for the ramp's rails. */
function offsetPath(path, d) {
  return path.map((q, i) => {
    const a = path[Math.max(0, i - 1)];
    const b = path[Math.min(path.length - 1, i + 1)];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const l = Math.hypot(dx, dy) || 1;
    return { x: q.x + (dy / l) * d, y: q.y - (dx / l) * d };
  });
}

function trace(ctx, pts) {
  ctx.beginPath();
  pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
}

/** Clear plastic ramps on chrome rails, with a lit chaser running along them when they are hot. */
function drawRamps(ctx, g, lamps) {
  for (const r of g.table.ramps) {
    const color = r.id === 'rampL' ? COLORS.mint : COLORS.sky;
    if (!r.rails) r.rails = [offsetPath(r.path, 11), offsetPath(r.path, -11)];
    const hot = lampOn(lamps[r.id === 'rampL' ? 'arrowRampL' : 'arrowRampR'], g.time) > 0.5;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    trace(ctx, r.path);
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = 22;
    ctx.translate(6, 9);
    ctx.stroke();
    ctx.translate(-6, -9);
    ctx.globalAlpha = 0.2 + r.flash * 0.35;
    ctx.strokeStyle = color;
    ctx.lineWidth = 21;
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.shadowColor = color;
    ctx.shadowBlur = hot || r.flash > 0.2 ? 10 : 0;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    for (const rail of r.rails) {
      trace(ctx, rail);
      ctx.stroke();
    }
    if (hot || r.flash > 0) {
      trace(ctx, r.path);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 22]);
      ctx.lineDashOffset = -g.time * 140;
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawBall(ctx, b, z) {
  const lift = z * 6;
  for (let i = 0; i < b.trail.length; i += 1) {
    const tr = b.trail[i];
    ctx.fillStyle = `rgba(255,220,140,${(i / b.trail.length) * 0.22})`;
    ctx.beginPath();
    ctx.arc(tr.x, tr.y, b.r * (0.5 + (i / b.trail.length) * 0.5), 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.arc(b.x + 3 + lift, b.y + 5 + lift, b.r, 0, TAU);
  ctx.fill();
  const grad = ctx.createRadialGradient(b.x - 4, b.y - 5, 1, b.x, b.y, b.r + z * 2);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.35, COLORS.chrome);
  grad.addColorStop(0.8, '#6d7480');
  grad.addColorStop(1, '#2c3038');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r + z * 2, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,190,80,0.5)';
  ctx.beginPath();
  ctx.arc(b.x + 3, b.y + 5, 2.5, 0, TAU);
  ctx.fill();
}

function drawPlunger(ctx, g) {
  const pull = g.plunger.pull;
  const top = PLUNGER.restY + 11 + pull;
  const x = (TABLE.inner + TABLE.right) / 2;
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(x - 9, top, 18, 8);
  ctx.strokeStyle = '#bbb';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let y = top + 8; y < 1000; y += 5) {
    ctx.moveTo(x - 7, y);
    ctx.lineTo(x + 7, y + 2.5);
  }
  ctx.stroke();
  if (pull > 0) {
    ctx.fillStyle = COLORS.mint;
    ctx.fillRect(TABLE.right + 2, 1000 - (pull / PLUNGER.pullMax) * 120, 6, (pull / PLUNGER.pullMax) * 120);
  }
}

function drawPopups(ctx, g) {
  for (const p of g.rules.popups) {
    const k = 1 - p.time / 1.1;
    ctx.save();
    ctx.globalAlpha = Math.min(1, p.time * 2);
    ctx.fillStyle = COLORS[p.color] || COLORS.honey;
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 4;
    ctx.font = `900 ${p.value >= 10000 ? 18 : 13}px Verdana, sans-serif`;
    ctx.fillText(p.value.toLocaleString('en-US'), p.x, p.y - k * 36);
    ctx.restore();
  }
}

/** Draws the whole table into ctx; the caller has already placed and scaled the table. */
export function drawTable(ctx, g, lamps, particles, pixelScale) {
  const t = g.table;
  ctx.drawImage(getStatic(t, pixelScale), 0, 0, TABLE.width, TABLE.height + 40);
  ctx.textAlign = 'center';
  drawInserts(ctx, g, lamps);
  drawLanes(ctx, g);
  drawDrops(ctx, g);
  drawSlings(ctx, g);
  drawSpinnerGate(ctx, g);
  // Saucer glow when a lock or a mission is waiting there.
  if (lamps.arrowHive !== 'off') {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.25 + 0.25 * Math.sin(g.time * 6);
    ctx.fillStyle = COLORS.honey;
    ctx.beginPath();
    ctx.arc(t.saucer.x, t.saucer.y, 26, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  for (const b of g.balls) if (!b.ramp && !b.hidden) drawBall(ctx, b, 0);
  drawFlippers(ctx, g);
  drawBumpers(ctx, g);
  drawPlunger(ctx, g);
  drawRamps(ctx, g, lamps);
  for (const b of g.balls) if (b.ramp) drawBall(ctx, b, Math.sin(rampProgress(b) * Math.PI));
  particles.draw(ctx);
  drawPopups(ctx, g);
  if (g.rules.wizard > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.10 + 0.05 * Math.sin(g.time * 3);
    const wg = ctx.createRadialGradient(268, 650, 20, 268, 650, 520);
    wg.addColorStop(0, COLORS.violet);
    wg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = wg;
    ctx.fillRect(0, 0, TABLE.width, TABLE.height);
    ctx.restore();
  }
  if (g.flash > 0 && g.flashColor) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = g.flash * 0.25;
    ctx.fillStyle = COLORS[g.flashColor];
    ctx.fillRect(0, 0, TABLE.width, TABLE.height);
    ctx.restore();
  }
}
