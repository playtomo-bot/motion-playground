// Turns raw body landmarks into players with simple, kid-friendly gestures:
// jump, duck, step left/right, hands up and freeze.
import { view } from './view.js';

export const COLORS = ['#ff6b4a', '#7c4dff'];
const KEY = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];

class Player {
  constructor(id) {
    this.id = id;
    this.color = COLORS[id];
    this.present = false;
    this.pts = null;
    this.last = 0;
    this.base = null;
    this.energy = 0;
    this.run = 0;
    this.stillT = 0;
    this.g = {};
    this.hands = [];
    this.feet = [];
  }

  update(raw, now) {
    let dt = 0;
    let prev = null;
    if (!this.pts || now - this.last > 600) {
      this.pts = raw.map((p) => ({ ...p }));
      this.base = null;
      this.energy = 1;
      this.stillT = 0;
    } else {
      dt = Math.min(0.2, (now - this.last) / 1000);
      const a = 1 - Math.exp(-dt * 28);
      prev = this.pts.map((p) => ({ x: p.x, y: p.y }));
      this.pts.forEach((p, i) => {
        p.x += (raw[i].x - p.x) * a;
        p.y += (raw[i].y - p.y) * a;
        p.v = raw[i].v;
      });
    }
    this.last = now;
    this.present = true;
    this.derive(dt, prev);
  }

  derive(dt, prev) {
    const P = this.pts;
    const mid = (a, b) => ({ x: (P[a].x + P[b].x) / 2, y: (P[a].y + P[b].y) / 2 });
    const sh = mid(11, 12);
    const hip = mid(23, 24);
    const T = Math.max(12, Math.hypot(sh.x - hip.x, sh.y - hip.y));
    const nose = P[0];
    this.sh = sh;
    this.hip = hip;
    this.T = T;
    this.nose = nose;
    this.head = { x: nose.x, y: nose.y, r: T * 0.38, v: nose.v };
    const hand = (w, i, el) => ({
      x: P[w].x + (P[i].x - P[w].x) * 0.6,
      y: P[w].y + (P[i].y - P[w].y) * 0.6,
      v: Math.min(P[w].v, 1),
      r: T * 0.3,
      // A hanging arm doesn't count for buttons; the hand must be lifted.
      raised: P[w].y < P[el].y + 0.15 * T,
    });
    this.hands = [hand(15, 19, 13), hand(16, 20, 14)];
    this.feet = [31, 32].map((i) => ({ x: P[i].x, y: P[i].y, v: P[i].v, r: T * 0.26 }));

    // Slowly-adapting "standing still" reference, so jumps and ducks are
    // measured against how this child normally stands.
    if (!this.base) this.base = { hipY: hip.y, noseY: nose.y, x: hip.x, T };
    const b = this.base;
    const calm = Math.abs(hip.y - b.hipY) < 0.15 * b.T && Math.abs(nose.y - b.noseY) < 0.3 * b.T;
    const k = 1 - Math.exp(-dt * (calm ? 1.5 : 0.12));
    b.hipY += (hip.y - b.hipY) * k;
    b.noseY += (nose.y - b.noseY) * k;
    b.T += (T - b.T) * (1 - Math.exp(-dt * 0.8));
    b.x += (hip.x - b.x) * (1 - Math.exp(-dt * 0.35));
    const BT = b.T;

    if (prev && dt > 0) {
      let s = 0;
      for (const i of KEY) s += Math.hypot(P[i].x - prev[i].x, P[i].y - prev[i].y);
      const inst = s / KEY.length / BT / dt;
      this.energy += (inst - this.energy) * (1 - Math.exp(-dt * 5));
      const kv = (Math.abs(P[25].y - prev[25].y) + Math.abs(P[26].y - prev[26].y)) / BT / dt;
      this.run += (kv - this.run) * (1 - Math.exp(-dt * 3));
    }

    const up = (w) => P[w].v > 0.3 && P[w].y < nose.y - 0.05 * BT;
    const g = this.g;
    g.rise = (b.hipY - hip.y) / BT;
    g.drop = (nose.y - b.noseY) / BT;
    g.jump = g.rise > 0.16;
    g.duck = g.drop > 0.45;
    g.leftUp = up(15);
    g.rightUp = up(16);
    g.armsUp = g.leftUp && g.rightUp;
    g.handUp = g.leftUp || g.rightUp;
    g.lean = (sh.x - hip.x) / BT;
    g.shift = (hip.x - b.x) / BT;
    g.left = g.shift < -0.55 || g.lean < -0.28;
    g.right = g.shift > 0.55 || g.lean > 0.28;
    g.still = this.energy < 0.5;
    this.stillT = g.still ? this.stillT + dt : 0;
    g.fullBody = P[27].v > 0.4 && P[28].v > 0.4 && P[0].v > 0.4;
  }
}

export class Players {
  constructor() {
    this.list = [new Player(0), new Player(1)];
    this.count = 1;
  }

  get active() {
    return this.list.slice(0, this.count).filter((p) => p.present);
  }

  // poses: arrays of 33 screen-space points {x, y, v}
  ingest(poses, now) {
    const n = this.count;
    let picks = poses.map((pts) => ({
      pts,
      cx: (pts[23].x + pts[24].x) / 2,
      size: Math.hypot(pts[11].x - pts[23].x, pts[11].y - pts[23].y),
    }));
    const assign = [null, null];
    if (n === 1) {
      if (picks.length) assign[0] = picks.reduce((a, b) => (b.size > a.size ? b : a));
    } else if (picks.length >= 2) {
      picks.sort((a, b) => b.size - a.size);
      picks = picks.slice(0, 2).sort((a, b) => a.cx - b.cx);
      assign[0] = picks[0];
      assign[1] = picks[1];
    } else if (picks.length === 1) {
      const pk = picks[0];
      const live = this.list.slice(0, n).filter((p) => p.present);
      const target = live.length
        ? live.reduce((a, b) => (Math.abs(b.hip.x - pk.cx) < Math.abs(a.hip.x - pk.cx) ? b : a))
        : this.list[pk.cx < view.W / 2 ? 0 : 1];
      assign[target.id] = pk;
    }
    this.list.forEach((p, i) => {
      if (i < n && assign[i]) p.update(assign[i].pts, now);
      else if (now - p.last > 400) p.present = false;
    });
  }

  reset() {
    for (const p of this.list) {
      p.present = false;
      p.pts = null;
    }
  }
}
