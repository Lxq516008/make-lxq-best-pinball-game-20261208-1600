// The dot-matrix display in the backbox: text is drawn small into an offscreen 160x40 canvas,
// then every lit pixel is redrawn as a round amber dot, like a real plasma DMD.
import { COLORS } from './config.js';

const W = 160;
const H = 40;
let buffer = null;

function getBuffer() {
  if (!buffer) {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    buffer = { c, ctx: c.getContext('2d', { willReadFrequently: true }) };
  }
  return buffer;
}

/** What the display shows right now: a message if there is one, else the score and status. */
export function dmdContent(g) {
  const r = g.rules;
  if (g.state === 'attract') return { big: 'HONEYWORKS', small: 'PRESS ENTER / SPACE TO START' };
  if (g.state === 'over') return { big: g.lastScore.toLocaleString('en-US'), small: 'GAME OVER - ENTER TO PLAY' };
  if (g.state === 'paused') return { big: 'PAUSED', small: 'P TO RESUME' };
  if (g.state === 'bonus' && g.bonusSummary) {
    const b = g.bonusSummary;
    return { big: b.total.toLocaleString('en-US'), small: `BONUS ${b.bonus.toLocaleString('en-US')} X ${b.mult}` };
  }
  if (r.messages.length) return { big: r.messages[0].text, small: r.messages[0].sub };
  const status = r.wizard > 0 ? `ROYAL JELLY ${Math.ceil(r.wizard)}` : r.multiball ? `JACKPOT ${r.jackpotValue.toLocaleString('en-US')}` : `BALL ${r.ballNumber}`;
  return { big: r.score.toLocaleString('en-US'), small: status };
}

export function drawDmd(ctx, g, x, y, w, h) {
  const { c, ctx: b } = getBuffer();
  const content = dmdContent(g);
  b.fillStyle = '#000';
  b.fillRect(0, 0, W, H);
  b.fillStyle = '#fff';
  b.textAlign = 'center';
  b.textBaseline = 'alphabetic';
  let size = 22;
  b.font = `900 ${size}px Verdana, sans-serif`;
  while (b.measureText(content.big).width > W - 6 && size > 10) {
    size -= 1;
    b.font = `900 ${size}px Verdana, sans-serif`;
  }
  b.fillText(content.big, W / 2, 24);
  b.font = '700 9px Verdana, sans-serif';
  b.fillText(content.small, W / 2, 37, W - 4);
  const data = b.getImageData(0, 0, W, H).data;

  ctx.fillStyle = '#120700';
  ctx.fillRect(x, y, w, h);
  const cw = w / W;
  const ch = h / H;
  const r = Math.min(cw, ch) * 0.42;
  ctx.fillStyle = 'rgba(255,154,31,0.10)';
  for (let j = 0; j < H; j += 2) for (let i = 0; i < W; i += 2) ctx.fillRect(x + i * cw, y + j * ch, r, r);
  ctx.save();
  ctx.fillStyle = COLORS.dmd;
  ctx.shadowColor = COLORS.dmd;
  ctx.shadowBlur = 4;
  ctx.beginPath();
  for (let j = 0; j < H; j += 1) {
    for (let i = 0; i < W; i += 1) {
      if (data[(j * W + i) * 4] < 110) continue;
      const cx = x + (i + 0.5) * cw;
      const cy = y + (j + 0.5) * ch;
      ctx.moveTo(cx + r, cy);
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
    }
  }
  ctx.fill();
  ctx.restore();
}
