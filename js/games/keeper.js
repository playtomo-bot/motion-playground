// Goalkeeper: balls fly at you. Touch them with your hands, head or feet.
import { view } from '../view.js';
import { clamp, lerp, pick, rand, rgba, circle } from '../draw.js';
import { ball, iconKeeper } from '../icons.js';

const COUNT = 15;
const FLIGHT = 2.6;
const GAP = 1.0;

export default {
  id: 'keeper',
  title: 'Goalkeeper',
  color: '#7ee08a',
  icon: iconKeeper,
  intro: 'Stop the balls with your hands!',

  create(api) {
    const balls = [];
    let time = 0;
    let nextT = 0.6;
    let spawned = 0;
    let finished = 0;
    let who = 0;
    let net = 0;

    function spawn(p) {
      const { W, H } = view;
      const T = p.T;
      const side = Math.random() < 0.5 ? -1 : 1;
      const th = rand(0.25, 1.55);
      const R = T * rand(1.2, 1.55);
      balls.push({
        pid: p.id, color: p.color,
        sx: W / 2 + rand(-0.15, 0.15) * W, sy: H * 0.28,
        tx: clamp(p.sh.x + side * Math.sin(th) * R, W * 0.08, W * 0.92),
        ty: clamp(p.sh.y - Math.cos(th) * R, H * 0.1, H * 0.88),
        r1: clamp(T * 0.55, H * 0.065, H * 0.14),
        t: 0, t2: 0, state: 'fly', x: 0, y: 0, r: 0, rot: 0, vr: rand(-6, 6), vx: 0, vy: 0,
      });
    }

    function touching(b, ps) {
      for (const p of ps) {
        for (const pt of [...p.hands, p.head, ...p.feet]) {
          if (pt.v > 0.4 && Math.hypot(pt.x - b.x, pt.y - b.y) < b.r + pt.r) return pt;
        }
      }
      return null;
    }

    function save(b, pt) {
      b.state = 'saved';
      b.t2 = 0;
      const dir = Math.sign(b.x - pt.x) || (Math.random() < 0.5 ? -1 : 1);
      b.vx = dir * view.W * rand(0.5, 0.8);
      b.vy = -view.H * rand(1.0, 1.4);
      b.vr = dir * 12;
      g.stars++;
      finished++;
      api.sfx.kick();
      api.sfx.star();
      api.fx.burst(b.x, b.y, '#ffffff', 14);
      api.fx.star(b.x, b.y);
      api.fx.word(b.x, b.y - b.r - 10, pick(['Save!', 'Great save!', 'Wow!']), '#ffd23f');
    }

    const g = {
      stars: 0,
      done: false,
      get progress() {
        return finished / COUNT;
      },
      update(dt, ps) {
        time += dt;
        net = Math.max(0, net - dt * 2);
        if (spawned < COUNT && time >= nextT && ps.length) {
          spawn(ps[who++ % ps.length]);
          spawned++;
          nextT = time + FLIGHT + GAP;
        }
        for (const b of balls) {
          b.t += dt;
          b.rot += b.vr * dt;
          if (b.state === 'fly') {
            const u = Math.min(1, b.t / FLIGHT);
            const e = Math.pow(u, 1.4);
            b.x = lerp(b.sx, b.tx, e);
            b.y = lerp(b.sy, b.ty, e) - Math.sin(Math.PI * u) * view.H * 0.06;
            b.r = lerp(b.r1 * 0.15, b.r1, u * u);
            const pt = u > 0.5 ? touching(b, ps) : null;
            if (pt) save(b, pt);
            else if (u >= 1) {
              b.state = 'goal';
              b.t2 = 0;
              net = 1;
              finished++;
              api.sfx.whoosh();
              if (Math.random() < 0.4) api.say('So close!');
            }
          } else if (b.state === 'saved') {
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.vy += view.H * 2.6 * dt;
            b.t2 += dt;
          } else {
            b.t2 += dt;
            b.r *= 1 + dt * 0.6;
          }
        }
        for (let i = balls.length - 1; i >= 0; i--) {
          const b = balls[i];
          if ((b.state === 'saved' && b.t2 > 1.4) || (b.state === 'goal' && b.t2 > 0.6)) balls.splice(i, 1);
        }
        if (spawned >= COUNT && balls.length === 0) g.done = true;
      },
      draw(ctx, ps) {
        api.camera(0);
        goal(ctx);
        for (const b of balls) {
          if (b.state !== 'fly' || b.t / FLIGHT < 0.15) continue;
          ctx.setLineDash([12, 9]);
          ctx.lineWidth = 6;
          ctx.strokeStyle = rgba(b.color, 0.55 + 0.4 * Math.sin(time * 8));
          circle(ctx, b.tx, b.ty, b.r1 * 1.15);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        for (const p of ps) api.skeleton(p, 0.6);
        for (const b of balls) {
          ctx.globalAlpha = b.state === 'goal' ? Math.max(0, 1 - b.t2 / 0.6) : 1;
          ball(ctx, b.x, b.y, b.r, b.rot);
        }
        ctx.globalAlpha = 1;
      },
    };

    function goal(ctx) {
      const { W, H } = view;
      const shake = Math.sin(time * 40) * net * 6;
      const L = W * 0.04;
      const R = W * 0.96;
      const top = H * 0.07;
      ctx.strokeStyle = 'rgba(255,255,255,.14)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      const step = H * 0.07;
      for (let x = L; x <= R; x += step) {
        ctx.moveTo(x + shake, top);
        ctx.lineTo(x + shake * 0.3, H);
      }
      for (let y = top; y <= H; y += step) {
        ctx.moveTo(L, y + shake * 0.5);
        ctx.lineTo(R, y + shake * 0.5);
      }
      ctx.stroke();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(0,0,0,.25)';
      ctx.lineWidth = H * 0.03;
      ctx.beginPath();
      ctx.moveTo(L + 4, H + 10);
      ctx.lineTo(L + 4, top + 4);
      ctx.lineTo(R + 4, top + 4);
      ctx.lineTo(R + 4, H + 10);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = H * 0.025;
      ctx.beginPath();
      ctx.moveTo(L, H + 10);
      ctx.lineTo(L, top);
      ctx.lineTo(R, top);
      ctx.lineTo(R, H + 10);
      ctx.stroke();
    }

    return g;
  },
};
