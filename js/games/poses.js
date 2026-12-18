// Shape Wall: a wall with a shape cut out comes towards you. Copy the shape
// before it arrives to smash through it.
import { view } from '../view.js';
import { circle, ease, pick, rr, text } from '../draw.js';
import { figure, joints } from '../figures.js';
import { iconPose } from '../icons.js';

const WALL_T = 7;
const HOLD = 0.45;
const COUNT = 8;

const V = (p, ...ids) => ids.every((i) => p.pts[i].v > 0.3);
const near = (a, b, d) => Math.hypot(a.x - b.x, a.y - b.y) < d;

const SHAPES = [
  { id: 'armsUp', say: 'Reach for the sky!', label: 'Arms up!', test: (p) => p.g.armsUp },
  {
    id: 'plane', say: 'Be an aeroplane!', label: 'Aeroplane!',
    test: (p) => {
      const P = p.pts, T = p.T;
      return V(p, 11, 12, 15, 16) &&
        Math.abs(P[15].y - P[11].y) < 0.6 * T && Math.abs(P[16].y - P[12].y) < 0.6 * T &&
        P[11].x - P[15].x > 0.85 * T && P[16].x - P[12].x > 0.85 * T;
    },
  },
  {
    id: 'star', say: 'Make a big star!', label: 'Star!',
    test: (p) => {
      const P = p.pts, T = p.T;
      const arms = V(p, 11, 12, 15, 16) &&
        P[15].y < P[11].y + 0.1 * T && P[16].y < P[12].y + 0.1 * T &&
        P[11].x - P[15].x > 0.5 * T && P[16].x - P[12].x > 0.5 * T;
      const legsSeen = V(p, 27, 28);
      return arms && (!legsSeen || Math.abs(P[27].x - P[28].x) > 0.85 * T);
    },
  },
  {
    id: 'oneUp', say: 'Put one hand up!', label: 'One hand up!',
    shape: () => pick(['leftUp', 'rightUp']),
    test: (p) => p.g.leftUp !== p.g.rightUp,
  },
  {
    id: 'head', say: 'Hands on your head!', label: 'Hands on head!',
    test: (p) => {
      const P = p.pts, T = p.T;
      return V(p, 0, 15, 16) && near(P[15], P[0], 0.85 * T) && near(P[16], P[0], 0.85 * T) &&
        P[15].y < p.sh.y && P[16].y < p.sh.y;
    },
  },
  {
    id: 'squat', say: 'Get small like a mouse!', label: 'Tiny mouse!',
    test: (p) => {
      const P = p.pts, T = p.T;
      return p.g.drop > 0.5 ||
        (V(p, 23, 24, 25, 26) && P[25].y - P[23].y < 0.45 * T && P[26].y - P[24].y < 0.45 * T);
    },
  },
  {
    id: 'teapot', say: 'Be a little teapot! Hands on hips!', label: 'Teapot!',
    test: (p) => {
      const P = p.pts, T = p.T;
      return V(p, 13, 14, 15, 16, 23, 24) && near(P[15], P[23], 0.6 * T) && near(P[16], P[24], 0.6 * T) &&
        P[13].x < P[11].x - 0.25 * T && P[14].x > P[12].x + 0.25 * T;
    },
  },
];

function makeOrder() {
  const rest = SHAPES.slice(1).sort(() => Math.random() - 0.5);
  const order = [SHAPES[0], ...rest];
  order.push(pick(SHAPES.filter((s) => s !== order[order.length - 1])));
  return order.slice(0, COUNT);
}

export default {
  id: 'poses',
  title: 'Shape Wall',
  color: '#ff8fc7',
  icon: iconPose,
  intro: 'Copy the shape in the wall!',

  create(api) {
    const order = makeOrder();
    const wallCanvas = document.createElement('canvas');
    let idx = -1;
    let w = null;
    let resolved = 0;

    const wallSize = () => {
      const h = view.H * 0.86;
      return { ww: Math.min(view.W * 0.62, h * 0.95), wh: h };
    };

    function wallRect() {
      const { ww, wh } = wallSize();
      let k = 1;
      if (w.phase === 'come') k = 0.35 + 0.65 * ease(w.t / WALL_T);
      else if (w.phase === 'miss') k = 1 + w.pt * 0.5;
      const dw = ww * k;
      const dh = wh * k;
      return { x: view.W / 2 - dw / 2, y: view.H * 0.97 - dh, dw, dh, k };
    }

    function buildWall(name) {
      const { ww, wh } = wallSize();
      const dpr = view.dpr;
      wallCanvas.width = Math.round(ww * dpr);
      wallCanvas.height = Math.round(wh * dpr);
      const c = wallCanvas.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.fillStyle = '#c8553d';
      c.fillRect(0, 0, ww, wh);
      const bh = wh / 12;
      const bw = bh * 2.1;
      c.fillStyle = '#b84a34';
      for (let r = 0; r * bh < wh; r++) {
        const off = r % 2 ? bw / 2 : 0;
        for (let x = -off, i = 0; x < ww; x += bw, i++) if ((r * 7 + i * 3) % 5 === 0) c.fillRect(x, r * bh, bw, bh);
      }
      c.strokeStyle = '#f3d9b1';
      c.lineWidth = Math.max(2, bh * 0.12);
      for (let r = 0; r * bh < wh; r++) {
        const y = r * bh;
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(ww, y);
        const off = r % 2 ? bw / 2 : 0;
        for (let x = -off; x < ww; x += bw) {
          c.moveTo(x, y);
          c.lineTo(x, y + bh);
        }
        c.stroke();
      }
      const T = wh / 5;
      const ox = ww / 2;
      const oy = wh - 2.05 * T;
      const j = joints(name);
      c.fillStyle = c.strokeStyle = '#ffffff';
      figure(c, j, T, ox, oy, 0.64);
      c.globalCompositeOperation = 'destination-out';
      c.fillStyle = c.strokeStyle = '#000000';
      figure(c, j, T, ox, oy, 0.5);
      c.globalCompositeOperation = 'source-over';
      w.geom = { T, ox, oy, j };
    }

    function newWall() {
      idx++;
      if (idx >= COUNT) {
        g.done = true;
        return;
      }
      const s = order[idx];
      w = { s, t: 0, hold: [0, 0], ok: [false, false], phase: 'come', pt: 0 };
      buildWall(s.shape ? s.shape() : s.id);
      api.say(s.say);
    }

    const g = {
      stars: 0,
      done: false,
      get progress() {
        return resolved / COUNT;
      },
      update(dt, ps) {
        if (!w) newWall();
        if (g.done) return;
        w.t += dt;
        if (w.phase === 'come') {
          for (const p of ps) {
            if (w.ok[p.id]) continue;
            if (w.s.test(p)) {
              w.hold[p.id] += dt;
              if (w.hold[p.id] >= HOLD) {
                w.ok[p.id] = true;
                g.stars++;
                api.sfx.star();
                api.fx.star(p.head.x, p.head.y);
              }
            } else {
              w.hold[p.id] = Math.max(0, w.hold[p.id] - dt * 2);
            }
          }
          if (ps.length && ps.every((p) => w.ok[p.id])) {
            const r = wallRect();
            w.phase = 'smash';
            w.pt = 0;
            resolved++;
            api.sfx.crash();
            api.fx.bricks(r.x + r.dw / 2, r.y + r.dh / 2, r.dw, r.dh);
            api.fx.word(view.W / 2, view.H * 0.4, pick(['Yay!', 'Brilliant!', 'You did it!']), '#7cff8a');
          } else if (w.t >= WALL_T) {
            w.phase = 'miss';
            w.pt = 0;
            resolved++;
            api.sfx.whoosh();
            if (!ps.some((p) => w.ok[p.id])) api.say('Nice try!');
          }
        } else {
          w.pt += dt;
          if (w.pt > 1.3) newWall();
        }
      },
      draw(ctx, ps) {
        api.camera(0.1);
        if (w && w.geom && w.phase !== 'smash') {
          const r = wallRect();
          const alpha = w.phase === 'miss' ? Math.max(0, 0.85 * (1 - w.pt / 0.8)) : 0.85;
          if (alpha > 0) {
            ctx.globalAlpha = alpha;
            ctx.drawImage(wallCanvas, r.x, r.y, r.dw, r.dh);
            const matching = ps.some((p) => w.hold[p.id] > 0 || w.ok[p.id]);
            if (matching) {
              const { T, ox, oy, j } = w.geom;
              ctx.fillStyle = ctx.strokeStyle = 'rgba(124,255,138,.45)';
              figure(ctx, j, T * r.k, r.x + ox * r.k, r.y + oy * r.k, 0.5);
            }
            ctx.globalAlpha = 1;
          }
        }
        for (const p of ps) api.skeleton(p, 1);
        if (w && w.phase === 'come') {
          for (const p of ps) {
            const k = w.ok[p.id] ? 1 : w.hold[p.id] / HOLD;
            if (k <= 0) continue;
            ctx.lineWidth = 8;
            ctx.strokeStyle = '#7cff8a';
            ctx.beginPath();
            ctx.arc(p.head.x, p.head.y, p.head.r * 1.5, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2);
            ctx.stroke();
          }
          card(ctx);
        }
      },
    };

    function card(ctx) {
      const { W, H } = view;
      const ch = Math.min(H * 0.16, 100);
      const cw = ch * 3.3;
      const x = W - cw - W * 0.02;
      const y = H * 0.04;
      ctx.fillStyle = 'rgba(0,0,0,.2)';
      rr(ctx, x, y + 5, cw, ch, ch * 0.3);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      rr(ctx, x, y, cw, ch, ch * 0.3);
      ctx.fill();
      circle(ctx, x + ch * 0.55, y + ch / 2, ch * 0.4);
      ctx.fillStyle = '#ff8fc7';
      ctx.fill();
      ctx.fillStyle = ctx.strokeStyle = '#13233f';
      figure(ctx, w.geom.j, ch * 0.12, x + ch * 0.55, y + ch * 0.58, 0.4);
      const label = w.s.label;
      text(ctx, label, x + ch * 1.1, y + ch / 2, Math.min(ch * 0.36, (cw - ch * 1.2) / (label.length * 0.5)), { color: '#13233f', align: 'left' });
    }

    return g;
  },
};
