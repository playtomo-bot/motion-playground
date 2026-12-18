// Particles: bursts, confetti, floating words and stars that fly to the score.
import { circle, rand, pick, star, text } from './draw.js';
import { view } from './view.js';

const parts = [];
const flyers = [];
const words = [];
const hud = { x: 0, y: 0, bump: 0 };
const CONFETTI = ['#ff6b4a', '#ffd23f', '#4cbb5a', '#2b9bf4', '#7c4dff', '#ff8fc7'];

export const fx = {
  hud,
  clear() {
    parts.length = 0;
    flyers.length = 0;
    words.length = 0;
  },
  burst(x, y, color, n = 16, speed = 320) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * rand(0.4, 1);
      parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 500, life: 0.7, max: 0.7, r: rand(4, 9), color, kind: 'dot' });
    }
  },
  bricks(x, y, w, h, n = 26) {
    for (let i = 0; i < n; i++) {
      parts.push({
        x: x + rand(-w / 2, w / 2), y: y + rand(-h / 2, h / 2),
        vx: rand(-500, 500), vy: rand(-700, -150), g: 1400, life: 1.2, max: 1.2,
        r: rand(14, 26), color: pick(['#c8553d', '#b24a35', '#d9694f']), kind: 'brick', rot: rand(0, 6), vr: rand(-8, 8),
      });
    }
  },
  confetti(n = 140) {
    for (let i = 0; i < n; i++) {
      parts.push({
        x: rand(0, view.W), y: rand(-view.H * 0.5, -10), vx: rand(-60, 60), vy: rand(120, 300), g: 60,
        life: 4, max: 4, r: rand(6, 11), color: pick(CONFETTI), kind: 'confetti', rot: rand(0, 6), vr: rand(-6, 6),
      });
    }
  },
  star(x, y, n = 1) {
    for (let i = 0; i < n; i++) flyers.push({ x0: x + i * 14, y0: y, t: -i * 0.1 });
  },
  word(x, y, str, color = '#fff') {
    words.push({ x, y, str, color, t: 0 });
  },
  update(dt) {
    for (const p of parts) {
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.rot !== undefined) p.rot += p.vr * dt;
    }
    for (let i = parts.length - 1; i >= 0; i--) if (parts[i].life <= 0) parts.splice(i, 1);
    for (const f of flyers) f.t += dt;
    for (let i = flyers.length - 1; i >= 0; i--) {
      if (flyers[i].t >= 0.7) {
        flyers.splice(i, 1);
        hud.bump = 1;
      }
    }
    for (const w of words) w.t += dt;
    for (let i = words.length - 1; i >= 0; i--) if (words[i].t > 1.1) words.splice(i, 1);
    hud.bump = Math.max(0, hud.bump - dt * 4);
  },
  draw(ctx) {
    for (const p of parts) {
      const a = Math.min(1, p.life / (p.max * 0.4));
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      if (p.kind === 'dot') {
        circle(ctx, p.x, p.y, p.r);
        ctx.fill();
      } else {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        if (p.kind === 'brick') ctx.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r);
        else ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2);
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
    for (const w of words) {
      const k = w.t / 1.1;
      ctx.globalAlpha = 1 - k * k;
      const s = Math.min(1, w.t * 6);
      text(ctx, w.str, w.x, w.y - k * 60, Math.min(view.H * 0.11, 64) * (0.6 + 0.4 * s), { color: w.color, stroke: '#13233f' });
    }
    ctx.globalAlpha = 1;
    for (const f of flyers) {
      if (f.t < 0) continue;
      const t = f.t / 0.7;
      const e = t * t * (3 - 2 * t);
      const x = f.x0 + (hud.x - f.x0) * e;
      const y = f.y0 + (hud.y - f.y0) * e - Math.sin(t * Math.PI) * 80;
      star(ctx, x, y, 22 * (1.4 - t * 0.6));
    }
  },
};
