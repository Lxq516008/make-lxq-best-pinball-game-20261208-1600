// Particles: honey sparks from bumpers and targets, rings from the HIVE and drain smoke.
// Purely visual, stepped with the frame and drawn additively over the table.
import { COLORS } from './config.js';

export function createParticles(rng) {
  const list = [];
  return {
    list,
    emit(e) {
      if (e.type === 'burst') {
        for (let i = 0; i < e.count; i += 1) {
          const a = rng.next() * Math.PI * 2;
          const s = 80 + rng.next() * 260;
          list.push({ x: e.x, y: e.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + rng.next() * 0.4, max: 0.9, color: COLORS[e.color], size: 2 + rng.next() * 2.5 });
        }
      } else if (e.type === 'ring') {
        list.push({ ring: true, x: e.x, y: e.y, life: 0.7, max: 0.7, color: COLORS[e.color] });
      } else if (e.type === 'drain') {
        for (let i = 0; i < 10; i += 1) {
          list.push({ x: e.x + (rng.next() - 0.5) * 40, y: 990, vx: (rng.next() - 0.5) * 60, vy: -60 - rng.next() * 80, life: 0.8, max: 0.8, color: COLORS.rose, size: 3 });
        }
      }
      if (list.length > 400) list.splice(0, list.length - 400);
    },
    update(dt) {
      for (const p of list) {
        p.life -= dt;
        if (p.ring) continue;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 500 * dt;
        p.vx *= 0.96;
      }
      for (let i = list.length - 1; i >= 0; i -= 1) if (list[i].life <= 0) list.splice(i, 1);
    },
    draw(ctx) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const p of list) {
        const k = p.life / p.max;
        ctx.globalAlpha = k;
        if (p.ring) {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 4 * k;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 20 + (1 - k) * 50, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (0.5 + k * 0.5), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    },
  };
}
