// Bubble Pop: bubbles float up around you; touch them with your hands.
import { view } from '../view.js';
import { circle, clamp, pick, rand, rgba, star } from '../draw.js';
import { iconBubbles } from '../icons.js';

const COLORS = ['#4fc3f7', '#ff8fc7', '#ffd23f', '#7ee08a', '#c79bff', '#5ee0e0'];
const DURATION = 60;

export default {
  id: 'bubbles',
  title: 'Bubble Pop',
  color: '#4fc3f7',
  icon: iconBubbles,
  intro: 'Pop the bubbles with your hands!',

  create(api) {
    const bubbles = [];
    let spawnT = 0;
    let time = 0;

    function spawn(ps) {
      const { W, H } = view;
      let lo = W * 0.08;
      let hi = W * 0.92;
      if (ps.length) {
        const xs = ps.map((p) => p.sh.x);
        const T = Math.max(...ps.map((p) => p.T));
        lo = Math.max(lo, Math.min(...xs) - T * 2.2);
        hi = Math.min(hi, Math.max(...xs) + T * 2.2);
      }
      const T = ps.length ? Math.max(...ps.map((p) => p.T)) : H * 0.2;
      const gold = Math.random() < 0.12;
      const r = clamp(T * 0.5, H * 0.06, H * 0.13) * (gold ? 1.1 : 1);
      bubbles.push({
        x0: rand(lo, hi), x: 0, y: H + r, r, vy: H * rand(0.12, 0.18),
        t: 0, wf: rand(1, 2), wa: r * 0.6, ph: rand(0, 6),
        color: gold ? '#ffd23f' : pick(COLORS), gold, popped: false, pt: 0,
      });
    }

    function pop(b) {
      b.popped = true;
      api.sfx.pop();
      api.fx.burst(b.x, b.y, b.color, 16);
      const n = b.gold ? 3 : 1;
      g.stars += n;
      api.fx.star(b.x, b.y, n);
      if (b.gold) {
        api.sfx.star();
        api.fx.word(b.x, b.y - b.r, 'Super!', '#ffd23f');
      }
    }

    const g = {
      stars: 0,
      done: false,
      get progress() {
        return time / DURATION;
      },
      update(dt, ps) {
        time += dt;
        if (time >= DURATION) {
          g.done = true;
          return;
        }
        spawnT -= dt;
        if (spawnT <= 0 && bubbles.filter((b) => !b.popped).length < 7) {
          spawn(ps);
          spawnT = rand(0.6, 1.1);
        }
        for (const b of bubbles) {
          b.t += dt;
          b.y -= b.vy * dt;
          b.x = b.x0 + Math.sin(b.t * b.wf + b.ph) * b.wa;
          if (b.popped) {
            b.pt += dt;
            continue;
          }
          for (const p of ps) {
            for (const h of p.hands) {
              if (!b.popped && h.v > 0.4 && Math.hypot(h.x - b.x, h.y - b.y) < b.r + h.r) pop(b);
            }
          }
        }
        for (let i = bubbles.length - 1; i >= 0; i--) {
          const b = bubbles[i];
          if ((b.popped && b.pt > 0.25) || b.y < -b.r * 2) bubbles.splice(i, 1);
        }
      },
      draw(ctx, ps) {
        api.camera(0);
        for (const b of bubbles) drawBubble(ctx, b);
        for (const p of ps) api.skeleton(p, 0.35);
      },
    };
    return g;
  },
};

function drawBubble(ctx, b) {
  if (b.popped) {
    const k = b.pt / 0.25;
    circle(ctx, b.x, b.y, b.r * (1 + k * 0.6));
    ctx.lineWidth = 4 * (1 - k);
    ctx.strokeStyle = rgba('#ffffff', 1 - k);
    ctx.stroke();
    return;
  }
  const g = ctx.createRadialGradient(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.1, b.x, b.y, b.r);
  g.addColorStop(0, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.3, rgba(b.color, 0.3));
  g.addColorStop(0.85, rgba(b.color, 0.55));
  g.addColorStop(1, rgba(b.color, 0.95));
  circle(ctx, b.x, b.y, b.r);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = Math.max(2, b.r * 0.05);
  ctx.strokeStyle = 'rgba(255,255,255,.85)';
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(b.x - b.r * 0.4, b.y - b.r * 0.45, b.r * 0.22, b.r * 0.12, -0.6, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,.9)';
  ctx.fill();
  if (b.gold) star(ctx, b.x, b.y, b.r * 0.5, '#fff7c2', '#e08e00');
}
