// Pretend body for testing without a camera (open the page with ?sim).
// Arrows move, Space jumps, Down squats, R runs on the spot, 1-8 make shapes,
// 0 resets, and the mouse moves the nearest hand.
import { view } from './view.js';
import { joints } from './figures.js';
import { clamp } from './draw.js';

const MAP = { head: 0, lsh: 11, rsh: 12, lel: 13, rel: 14, lwr: 15, rwr: 16, lhip: 23, rhip: 24, lkn: 25, rkn: 26, lan: 27, ran: 28 };
const SHAPE_KEYS = { Digit1: 'armsUp', Digit2: 'plane', Digit3: 'star', Digit4: 'leftUp', Digit5: 'rightUp', Digit6: 'head', Digit7: 'teapot', Digit8: 'squat', Digit0: null };

export class Sim {
  constructor(canvas) {
    this.keys = {};
    this.cx = 0.4;
    this.jy = 0;
    this.jv = 0;
    this.shape = null;
    this.mouse = null;
    this.mouseT = -1e9;
    this.running = false;
    this.t = 0;
    addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (e.code === 'Space' && this.jy <= 0) this.jv = 4;
      if (e.code in SHAPE_KEYS) this.shape = SHAPE_KEYS[e.code];
      if (e.code === 'KeyR') this.running = !this.running;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    });
    addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
    canvas.addEventListener('pointermove', (e) => {
      this.mouse = { x: e.clientX, y: e.clientY };
      this.mouseT = performance.now();
    });
  }

  poses(n, now, dt) {
    this.t += dt;
    const k = this.keys;
    this.cx = clamp(this.cx + ((k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0)) * dt * 0.35, 0.08, 0.92);
    this.jv -= 16 * dt;
    this.jy = Math.max(0, this.jy + this.jv * dt);
    if (this.jy === 0 && this.jv < 0) this.jv = 0;
    const out = [];
    for (let i = 0; i < n; i++) out.push(this.body(i === 0 ? this.cx : clamp(this.cx + 0.26, 0.08, 0.95), now));
    return out;
  }

  body(cx, now) {
    const T = view.H * 0.15;
    const name = this.keys.ArrowDown ? 'squat' : this.shape;
    const j = joints(name);
    if (this.running) {
      const s = Math.sin(this.t * 12);
      j.lkn = [j.lkn[0], j.lkn[1] - Math.max(0, s) * 0.45];
      j.rkn = [j.rkn[0], j.rkn[1] - Math.max(0, -s) * 0.45];
    }
    const ox = view.W * cx;
    const oy = view.H * 0.92 - 1.8 * T - this.jy * T;
    const S = {};
    for (const key in MAP) S[key] = { x: ox + j[key][0] * T, y: oy + j[key][1] * T };
    if (this.mouse && now - this.mouseT < 1500) {
      const side = this.mouse.x < ox ? 'l' : 'r';
      const sh = S[side + 'sh'];
      S[side + 'wr'] = { ...this.mouse };
      S[side + 'el'] = { x: (sh.x + this.mouse.x) / 2 + (side === 'l' ? -0.15 : 0.15) * T, y: (sh.y + this.mouse.y) / 2 + 0.1 * T };
    }
    const pts = new Array(33);
    const put = (i, p) => {
      const q = view.toNorm(p.x + (Math.random() - 0.5) * 0.6, p.y + (Math.random() - 0.5) * 0.6);
      pts[i] = { x: q.x, y: q.y, visibility: 0.99 };
    };
    for (const key in MAP) put(MAP[key], S[key]);
    for (let i = 1; i <= 10; i++) put(i, { x: S.head.x + ((i % 5) - 2) * 0.06 * T, y: S.head.y + (i > 8 ? 0.15 : -0.05) * T });
    const hand = (wr, el, ids) => {
      const dx = S[wr].x - S[el].x, dy = S[wr].y - S[el].y, len = Math.hypot(dx, dy) || 1;
      ids.forEach((id, n) => put(id, { x: S[wr].x + (dx / len) * T * (0.15 + n * 0.03), y: S[wr].y + (dy / len) * T * (0.15 + n * 0.03) }));
    };
    hand('lwr', 'lel', [17, 19, 21]);
    hand('rwr', 'rel', [18, 20, 22]);
    put(29, { x: S.lan.x, y: S.lan.y + 0.08 * T });
    put(30, { x: S.ran.x, y: S.ran.y + 0.08 * T });
    put(31, { x: S.lan.x - 0.12 * T, y: S.lan.y + 0.12 * T });
    put(32, { x: S.ran.x + 0.12 * T, y: S.ran.y + 0.12 * T });
    return pts;
  }
}
