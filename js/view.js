// Maps camera coordinates to the screen. The camera picture is shown like a
// mirror and scaled to cover the whole screen.
import { circle, rgba } from './draw.js';

export const view = {
  W: innerWidth,
  H: innerHeight,
  dpr: 1,
  ox: 0,
  oy: 0,
  dw: 1,
  dh: 1,
  vw: 16,
  vh: 9,
  fit(vw, vh) {
    this.vw = vw;
    this.vh = vh;
    const s = Math.max(this.W / vw, this.H / vh);
    this.dw = vw * s;
    this.dh = vh * s;
    this.ox = (this.W - this.dw) / 2;
    this.oy = (this.H - this.dh) / 2;
  },
  // MediaPipe landmarks (0..1, not mirrored) -> screen pixels (mirrored).
  toScreen(lms) {
    return lms.map((q) => ({
      x: this.ox + (1 - q.x) * this.dw,
      y: this.oy + q.y * this.dh,
      v: q.visibility ?? 1,
    }));
  },
  // Screen pixels -> normalised camera coordinates (used by the simulator).
  toNorm(x, y) {
    return { x: 1 - (x - this.ox) / this.dw, y: (y - this.oy) / this.dh };
  },
};

export const BONES = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
  [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [24, 26], [26, 28],
  [27, 31], [28, 32],
];

export function drawVideo(ctx, video, dim = 0) {
  if (video && video.readyState >= 2) {
    ctx.save();
    ctx.translate(view.ox + view.dw, view.oy);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, view.dw, view.dh);
    ctx.restore();
  } else {
    ctx.fillStyle = '#1b2a4a';
    ctx.fillRect(0, 0, view.W, view.H);
  }
  if (dim) {
    ctx.fillStyle = `rgba(8,24,64,${dim})`;
    ctx.fillRect(0, 0, view.W, view.H);
  }
}

// Draws the camera picture into a small box (picture-in-picture) with the
// skeletons on top, so grown-ups can check the framing.
export function drawPip(ctx, video, players, x, y, w, sim) {
  const h = (w * view.vh) / view.vw;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.clip();
  if (!sim && video && video.readyState >= 2) {
    ctx.save();
    ctx.translate(x + w, y);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, w, h);
    ctx.restore();
  } else {
    ctx.fillStyle = '#2a3d66';
    ctx.fillRect(x, y, w, h);
  }
  const sx = (px) => x + ((px - view.ox) / view.dw) * w;
  const sy = (py) => y + ((py - view.oy) / view.dh) * h;
  ctx.lineCap = 'round';
  for (const p of players) {
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (const [a, b] of BONES) {
      const A = p.pts[a], B = p.pts[b];
      if (A.v < 0.3 || B.v < 0.3) continue;
      ctx.moveTo(sx(A.x), sy(A.y));
      ctx.lineTo(sx(B.x), sy(B.y));
    }
    ctx.stroke();
  }
  ctx.restore();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#fff';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.stroke();
}

// Big friendly skeleton in the player's colour.
export function drawSkeleton(ctx, p, alpha = 1) {
  const P = p.pts;
  const w = Math.max(6, p.T * 0.16);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [col, width] of [['#ffffff', w * 1.5], [p.color, w]]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (const [a, b] of BONES) {
      if (P[a].v < 0.3 || P[b].v < 0.3) continue;
      ctx.moveTo(P[a].x, P[a].y);
      ctx.lineTo(P[b].x, P[b].y);
    }
    ctx.stroke();
  }
  if (p.head.v > 0.3) {
    circle(ctx, p.head.x, p.head.y, p.head.r);
    ctx.fillStyle = rgba(p.color, 0.35);
    ctx.fill();
    ctx.lineWidth = w * 0.6;
    ctx.strokeStyle = '#fff';
    ctx.stroke();
  }
  ctx.restore();
  drawHands(ctx, p, alpha);
}

export function drawHands(ctx, p, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  for (const h of p.hands) {
    if (h.v < 0.3) continue;
    circle(ctx, h.x, h.y, h.r);
    ctx.fillStyle = rgba(p.color, 0.55);
    ctx.fill();
    ctx.lineWidth = Math.max(3, h.r * 0.25);
    ctx.strokeStyle = '#fff';
    ctx.stroke();
  }
  ctx.restore();
}
