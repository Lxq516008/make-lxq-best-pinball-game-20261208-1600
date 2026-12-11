// The cabinet around the table: the left backglass (logo, painted hive and bees, the DMD) and the
// right status panel (score, ball, bonus multiplier, lock and jackpot, the six missions with
// progress, combo timer, high score and the controls card).
import { COLORS, MISSIONS, RULES, SCREEN } from './config.js';
import { drawDmd } from './dmd.js';

const TAU = Math.PI * 2;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function hex(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = Math.PI / 6 + (i * TAU) / 6;
    if (i) ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    else ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
}

function bee(ctx, x, y, s, flap) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = 'rgba(220,240,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(-4, -12 - flap * 3, 9, 13, -0.5, 0, TAU);
  ctx.ellipse(7, -12 - flap * 3, 9, 13, 0.5, 0, TAU);
  ctx.fill();
  ctx.fillStyle = COLORS.amber;
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 11, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#1a0f05';
  for (const dx of [-6, 2]) ctx.fillRect(dx, -10, 4, 20);
  ctx.beginPath();
  ctx.arc(15, -2, 6, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(17, -4, 2, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawBackglass(ctx, g) {
  const x = 16;
  const y = 16;
  const w = 390;
  const h = 470;
  ctx.save();
  roundRect(ctx, x, y, w, h, 14);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, '#2a0f2e');
  sky.addColorStop(0.55, '#8a3b0a');
  sky.addColorStop(1, '#ffb21a');
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);
  // Sun rays.
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = '#ffe9a0';
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * TAU + g.time * 0.05;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + 300);
    ctx.lineTo(x + w / 2 + Math.cos(a) * 500, y + 300 + Math.sin(a) * 500);
    ctx.lineTo(x + w / 2 + Math.cos(a + 0.12) * 500, y + 300 + Math.sin(a + 0.12) * 500);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // The skep hive: stacked straw rings with a dark door.
  const cx = x + w / 2;
  for (let i = 0; i < 7; i += 1) {
    const ry = y + 410 - i * 30;
    const rw = 150 - i * i * 2.6;
    ctx.fillStyle = i % 2 ? '#d98a1e' : '#f2a516';
    ctx.beginPath();
    ctx.ellipse(cx, ry, rw, 22, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(90,40,5,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.fillStyle = '#1a0a02';
  ctx.beginPath();
  ctx.ellipse(cx, y + 420, 34, 22, 0, Math.PI, TAU);
  ctx.fill();
  // Honeycomb frame along the bottom.
  for (let i = 0; i < 9; i += 1) {
    ctx.fillStyle = i % 3 === 1 ? '#ffcf4a' : '#c27a10';
    hex(ctx, x + 22 + i * 44, y + h - 14, 20);
    ctx.fill();
  }
  // Bees circling the hive.
  for (let i = 0; i < 6; i += 1) {
    const a = g.time * (0.6 + i * 0.07) + i;
    bee(ctx, cx + Math.cos(a) * (120 + i * 12), y + 230 + Math.sin(a * 1.3) * 60 - i * 10, 0.7 + (i % 3) * 0.15, Math.sin(g.time * 30 + i));
  }
  ctx.restore();
  // Logo.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '900 58px "Trebuchet MS", Verdana, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#2a1200';
  ctx.strokeText('HONEY', cx, y + 76);
  ctx.strokeText('WORKS', cx, y + 136);
  const lg = ctx.createLinearGradient(0, y + 30, 0, y + 140);
  lg.addColorStop(0, '#fff6c2');
  lg.addColorStop(0.5, COLORS.honey);
  lg.addColorStop(1, COLORS.gold);
  ctx.fillStyle = lg;
  ctx.shadowColor = COLORS.amber;
  ctx.shadowBlur = 18;
  ctx.fillText('HONEY', cx, y + 76);
  ctx.fillText('WORKS', cx, y + 136);
  ctx.shadowBlur = 0;
  ctx.font = '800 14px Verdana, sans-serif';
  ctx.fillStyle = '#fff1c9';
  ctx.fillText("THE BEEKEEPER'S PINBALL", cx, y + 162);
  ctx.restore();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 4;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();
}

function label(ctx, text, x, y, color = 'rgba(255,230,170,0.7)', size = 11) {
  ctx.fillStyle = color;
  ctx.font = `800 ${size}px Verdana, sans-serif`;
  ctx.fillText(text, x, y);
}

function drawStatus(ctx, g) {
  const r = g.rules;
  const x = 880;
  const w = 384;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#160c05';
  roundRect(ctx, x, 16, w, 768, 14);
  ctx.fill();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 3;
  ctx.stroke();

  label(ctx, 'SCORE', x + 20, 46);
  ctx.fillStyle = COLORS.honey;
  ctx.font = '900 44px Verdana, sans-serif';
  ctx.fillText(r.score.toLocaleString('en-US'), x + 20, 94, w - 40);

  const ballText = g.state === 'over' ? 'GAME OVER' : `BALL ${Math.min(r.ballNumber, RULES.balls)} / ${RULES.balls}`;
  label(ctx, ballText, x + 20, 124, '#fff1c9', 15);
  label(ctx, `BONUS ${r.bonusMult}X`, x + 200, 124, COLORS.amber, 15);
  for (let i = 0; i < RULES.balls; i += 1) {
    ctx.fillStyle = i < RULES.balls - r.ballNumber + 1 && g.state !== 'over' ? COLORS.chrome : 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.arc(x + 300 + i * 22, 119, 8, 0, TAU);
    ctx.fill();
  }

  // Lock and jackpot.
  label(ctx, 'SWARM LOCKS', x + 20, 160);
  for (let i = 0; i < RULES.locksForSwarm; i += 1) {
    const lit = r.multiball || i < r.locks;
    ctx.save();
    ctx.fillStyle = lit ? COLORS.honey : 'rgba(255,207,74,0.15)';
    if (lit) { ctx.shadowColor = COLORS.honey; ctx.shadowBlur = 12; }
    hex(ctx, x + 36 + i * 40, 184, 15);
    ctx.fill();
    ctx.restore();
  }
  if (r.lockLit) label(ctx, 'LOCK LIT!', x + 150, 190, COLORS.mint, 14);
  label(ctx, r.multiball ? 'JACKPOT' : 'JACKPOT (MULTIBALL)', x + 220, 160);
  ctx.fillStyle = r.multiball ? COLORS.rose : 'rgba(255,93,122,0.45)';
  ctx.font = '900 20px Verdana, sans-serif';
  ctx.fillText(r.jackpotValue.toLocaleString('en-US'), x + 220, 190);

  // Missions.
  label(ctx, r.wizard > 0 ? `ROYAL JELLY WIZARD  ${Math.ceil(r.wizard)}s` : 'HIVE MISSIONS', x + 20, 230, r.wizard > 0 ? COLORS.violet : undefined, r.wizard > 0 ? 14 : 11);
  for (let i = 0; i < MISSIONS.length; i += 1) {
    const m = MISSIONS[i];
    const yy = 246 + i * 50;
    const active = r.mission && r.mission.index === i;
    const done = r.missionsDone[i];
    ctx.fillStyle = active ? 'rgba(255,178,26,0.22)' : 'rgba(255,255,255,0.04)';
    roundRect(ctx, x + 14, yy, w - 28, 42, 8);
    ctx.fill();
    if (active) { ctx.strokeStyle = COLORS.amber; ctx.lineWidth = 2; ctx.stroke(); }
    ctx.save();
    ctx.fillStyle = done ? COLORS.honey : active ? COLORS.amber : 'rgba(255,207,74,0.18)';
    if (done || active) { ctx.shadowColor = COLORS.honey; ctx.shadowBlur = 10; }
    hex(ctx, x + 36, yy + 21, 13);
    ctx.fill();
    ctx.restore();
    label(ctx, m.name, x + 58, yy + 18, done ? COLORS.honey : '#fff1c9', 13);
    label(ctx, m.hint, x + 58, yy + 34, 'rgba(255,230,170,0.6)', 10);
    if (active) {
      const k = r.mission.progress / m.goal;
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(x + 250, yy + 12, 100, 8);
      ctx.fillStyle = COLORS.mint;
      ctx.fillRect(x + 250, yy + 12, 100 * k, 8);
      label(ctx, `${r.mission.progress}/${m.goal}  ${Math.ceil(r.mission.timer)}s`, x + 250, yy + 34, COLORS.mint, 10);
    } else if (done) label(ctx, 'DONE', x + 300, yy + 26, COLORS.honey, 12);
  }

  // Combo meter.
  const cy = 556;
  label(ctx, 'COMBO', x + 20, cy);
  const k = r.combo.timer / RULES.comboWindow;
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(x + 90, cy - 10, 180, 10);
  ctx.fillStyle = COLORS.sky;
  ctx.fillRect(x + 90, cy - 10, 180 * k, 10);
  label(ctx, r.combo.timer > 0 ? `${r.combo.count}X` : '-', x + 286, cy, COLORS.sky, 14);
  label(ctx, `BEST ${r.stats.best}X   RAMPS ${r.stats.ramps}   ORBITS ${r.stats.orbits}`, x + 20, cy + 22, 'rgba(255,230,170,0.55)', 10);

  label(ctx, 'HIGH SCORE', x + 20, 610);
  label(ctx, g.highScore.toLocaleString('en-US'), x + 150, 610, COLORS.honey, 15);

  // Controls card.
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  roundRect(ctx, x + 14, 628, w - 28, 140, 10);
  ctx.fill();
  const lines = [
    ['FLIPPERS', 'Z / LEFT SHIFT  -  / or RIGHT SHIFT'],
    ['', 'or ARROW KEYS, or LEFT / RIGHT MOUSE'],
    ['PLUNGER', 'HOLD SPACE, RELEASE TO LAUNCH'],
    ['NUDGE', 'UP ARROW / T   (3 NUDGES = TILT)'],
    ['START', 'ENTER     PAUSE P     MUTE Q'],
  ];
  lines.forEach(([a, b], i) => {
    label(ctx, a, x + 28, 652 + i * 24, COLORS.amber, 11);
    label(ctx, b, x + 112, 652 + i * 24, 'rgba(255,241,201,0.8)', 10);
  });
}

function drawLeftLower(ctx, g) {
  drawDmd(ctx, g, 16, 500, 390, 110);
  ctx.strokeStyle = '#3a2412';
  ctx.lineWidth = 4;
  roundRect(ctx, 16, 500, 390, 110, 6);
  ctx.stroke();
  // Speaker grilles and the coin door: cabinet detail.
  for (let s = 0; s < 2; s += 1) {
    const cx = 90 + s * 242;
    ctx.fillStyle = '#1b0f06';
    ctx.beginPath();
    ctx.arc(cx, 680, 52, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#3a2412';
    for (let i = -4; i <= 4; i += 1) for (let j = -4; j <= 4; j += 1) {
      if (i * i + j * j > 18) continue;
      hex(ctx, cx + i * 11 + (j % 2 ? 5.5 : 0), 680 + j * 10, 4.5);
      ctx.fill();
    }
  }
  ctx.textAlign = 'center';
  label(ctx, 'SHOOT RAMPS - LOCK BALLS', 211, 660, COLORS.honey, 11);
  label(ctx, 'AT THE HIVE - WAKE THE', 211, 680, COLORS.honey, 11);
  label(ctx, 'QUEEN', 211, 700, COLORS.honey, 11);
  label(ctx, 'v1  -  1 PLAYER', 211, 770, 'rgba(255,230,170,0.45)', 10);
}

export function drawPanels(ctx, g) {
  ctx.fillStyle = '#0d0703';
  ctx.fillRect(0, 0, SCREEN.width, SCREEN.height);
  const wood = ctx.createLinearGradient(0, 0, SCREEN.width, 0);
  wood.addColorStop(0, '#24140a');
  wood.addColorStop(0.5, '#140b05');
  wood.addColorStop(1, '#24140a');
  ctx.fillStyle = wood;
  ctx.fillRect(0, 0, SCREEN.width, SCREEN.height);
  drawBackglass(ctx, g);
  drawLeftLower(ctx, g);
  drawStatus(ctx, g);
}
