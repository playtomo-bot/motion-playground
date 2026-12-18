// Simple vector icons drawn on the canvas. Each takes (ctx, centreX, centreY, size).
import { circle, star, TAU } from './draw.js';
import { figure, joints } from './figures.js';

const INK = '#13233f';

export function iconBubbles(ctx, x, y, s) {
  const b = [[-0.18, 0.1, 0.24, '#4fc3f7'], [0.2, -0.12, 0.18, '#ff8fc7'], [0.16, 0.26, 0.12, '#ffd23f']];
  for (const [dx, dy, r, c] of b) {
    circle(ctx, x + dx * s, y + dy * s, r * s);
    ctx.fillStyle = c;
    ctx.fill();
    ctx.lineWidth = s * 0.03;
    ctx.strokeStyle = '#fff';
    ctx.stroke();
    circle(ctx, x + (dx - r * 0.35) * s, y + (dy - r * 0.35) * s, r * s * 0.25);
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.fill();
  }
}

function fig(ctx, x, y, s, name, color) {
  ctx.fillStyle = ctx.strokeStyle = color;
  const T = s * 0.2;
  figure(ctx, joints(name), T, x, y + T * 0.2, 0.38);
}

export function iconRun(ctx, x, y, s) {
  fig(ctx, x, y, s, 'run', INK);
}

export function iconPose(ctx, x, y, s) {
  star(ctx, x, y - s * 0.05, s * 0.45, '#ffd23f', '#e08e00');
  fig(ctx, x, y + s * 0.02, s * 0.62, 'star', INK);
}

export function ball(ctx, x, y, r, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  circle(ctx, 0, 0, r);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.lineWidth = Math.max(2, r * 0.08);
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.save();
  circle(ctx, 0, 0, r);
  ctx.clip();
  ctx.fillStyle = INK;
  const pent = (cx, cy, pr, a0) => {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = a0 + (i * TAU) / 5;
      ctx.lineTo(cx + Math.cos(a) * pr, cy + Math.sin(a) * pr);
    }
    ctx.closePath();
    ctx.fill();
  };
  pent(0, 0, r * 0.36, -Math.PI / 2);
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * TAU) / 5;
    pent(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95, r * 0.3, a + Math.PI);
  }
  ctx.restore();
  ctx.restore();
}

export function iconKeeper(ctx, x, y, s) {
  ctx.lineWidth = s * 0.07;
  ctx.strokeStyle = '#fff';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.45, y + s * 0.4);
  ctx.lineTo(x - s * 0.45, y - s * 0.3);
  ctx.lineTo(x + s * 0.45, y - s * 0.3);
  ctx.lineTo(x + s * 0.45, y + s * 0.4);
  ctx.stroke();
  ball(ctx, x, y + s * 0.08, s * 0.26, 0.3);
}

export function iconHome(ctx, x, y, s) {
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.42);
  ctx.lineTo(x + s * 0.45, y);
  ctx.lineTo(x + s * 0.32, y);
  ctx.lineTo(x + s * 0.32, y + s * 0.38);
  ctx.lineTo(x + s * 0.08, y + s * 0.38);
  ctx.lineTo(x + s * 0.08, y + s * 0.12);
  ctx.lineTo(x - s * 0.08, y + s * 0.12);
  ctx.lineTo(x - s * 0.08, y + s * 0.38);
  ctx.lineTo(x - s * 0.32, y + s * 0.38);
  ctx.lineTo(x - s * 0.32, y);
  ctx.lineTo(x - s * 0.45, y);
  ctx.closePath();
  ctx.fill();
}

export function iconAgain(ctx, x, y, s) {
  ctx.lineWidth = s * 0.12;
  ctx.strokeStyle = INK;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x, y, s * 0.3, -Math.PI * 0.35, Math.PI * 1.35);
  ctx.stroke();
  const a = -Math.PI * 0.35;
  const hx = x + Math.cos(a) * s * 0.3;
  const hy = y + Math.sin(a) * s * 0.3;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.moveTo(hx + s * 0.16, hy - s * 0.12);
  ctx.lineTo(hx + s * 0.08, hy + s * 0.2);
  ctx.lineTo(hx - s * 0.18, hy - s * 0.02);
  ctx.closePath();
  ctx.fill();
}

export function iconCamera(ctx, x, y, s) {
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.roundRect(x - s * 0.42, y - s * 0.22, s * 0.84, s * 0.52, s * 0.08);
  ctx.fill();
  ctx.fillRect(x - s * 0.14, y - s * 0.32, s * 0.28, s * 0.12);
  circle(ctx, x, y + s * 0.04, s * 0.16);
  ctx.fillStyle = '#fff';
  ctx.fill();
}

export function iconPlayers(n) {
  return (ctx, x, y, s) => {
    const colors = ['#ff6b4a', '#7c4dff'];
    for (let i = 0; i < n; i++) {
      const dx = n === 1 ? 0 : (i - 0.5) * s * 0.42;
      ctx.fillStyle = colors[i];
      circle(ctx, x + dx, y - s * 0.2, s * 0.13);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(x + dx - s * 0.16, y - s * 0.03, s * 0.32, s * 0.36, s * 0.12);
      ctx.fill();
    }
  };
}
