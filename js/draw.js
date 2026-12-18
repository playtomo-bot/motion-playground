// Small drawing and maths helpers shared by every scene.
export const FONT = 'Fredoka, system-ui, sans-serif';
export const TAU = Math.PI * 2;

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function rgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, TAU);
}

export function text(ctx, str, x, y, size, o = {}) {
  const { color = '#fff', align = 'center', weight = 700, stroke = null, sw = 0, base = 'middle' } = o;
  ctx.font = `${weight} ${Math.round(size)}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = base;
  if (stroke) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = sw || size * 0.2;
    ctx.strokeStyle = stroke;
    ctx.strokeText(str, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function star(ctx, x, y, r, fill = '#ffd23f', stroke = '#e08e00') {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const k = i % 2 ? r * 0.5 : r;
    ctx.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(2, r * 0.14);
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

// A chunky arrow pointing up, down, left or right, centred on x,y.
export function arrow(ctx, x, y, s, dir, fill = '#ffd23f', stroke = '#13233f') {
  const rot = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 }[dir] || 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.5);
  ctx.lineTo(s * 0.45, 0);
  ctx.lineTo(s * 0.18, 0);
  ctx.lineTo(s * 0.18, s * 0.5);
  ctx.lineTo(-s * 0.18, s * 0.5);
  ctx.lineTo(-s * 0.18, 0);
  ctx.lineTo(-s * 0.45, 0);
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.lineWidth = s * 0.08;
  ctx.strokeStyle = stroke;
  ctx.stroke();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

export function snowflake(ctx, x, y, s, color = '#e3f6ff') {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineWidth = s * 0.09;
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -s * 0.5);
    ctx.moveTo(0, -s * 0.3);
    ctx.lineTo(s * 0.12, -s * 0.42);
    ctx.moveTo(0, -s * 0.3);
    ctx.lineTo(-s * 0.12, -s * 0.42);
    ctx.stroke();
  }
  ctx.restore();
}
