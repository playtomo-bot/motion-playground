// Stick-figure shapes, in torso lengths, centred on the middle of the hips.
// x grows to the right of the screen and y grows downwards. "l" joints are on
// the left of the screen (the player's own left, because the view is a mirror).
export const BASE = {
  head: [0, -1.5],
  lsh: [-0.45, -1], rsh: [0.45, -1],
  lel: [-0.58, -0.5], rel: [0.58, -0.5],
  lwr: [-0.62, 0], rwr: [0.62, 0],
  lhip: [-0.25, 0], rhip: [0.25, 0],
  lkn: [-0.28, 0.9], rkn: [0.28, 0.9],
  lan: [-0.3, 1.8], ran: [0.3, 1.8],
};

export const SHAPES = {
  armsUp: { lel: [-0.62, -1.6], rel: [0.62, -1.6], lwr: [-0.72, -2.25], rwr: [0.72, -2.25] },
  plane: { lel: [-0.98, -1], rel: [0.98, -1], lwr: [-1.5, -1], rwr: [1.5, -1] },
  star: {
    lel: [-0.9, -1.45], rel: [0.9, -1.45], lwr: [-1.35, -1.95], rwr: [1.35, -1.95],
    lkn: [-0.55, 0.85], rkn: [0.55, 0.85], lan: [-0.85, 1.7], ran: [0.85, 1.7],
  },
  leftUp: { lel: [-0.62, -1.6], lwr: [-0.72, -2.25] },
  rightUp: { rel: [0.62, -1.6], rwr: [0.72, -2.25] },
  head: { lel: [-0.85, -1.55], rel: [0.85, -1.55], lwr: [-0.25, -1.85], rwr: [0.25, -1.85] },
  teapot: { lel: [-0.82, -0.55], rel: [0.82, -0.55], lwr: [-0.32, -0.05], rwr: [0.32, -0.05] },
  squat: {
    head: [0, -0.75], lsh: [-0.45, -0.3], rsh: [0.45, -0.3],
    lel: [-0.62, 0.15], rel: [0.62, 0.15], lwr: [-0.4, 0.55], rwr: [0.4, 0.55],
    lhip: [-0.3, 0.6], rhip: [0.3, 0.6], lkn: [-0.72, 0.95], rkn: [0.72, 0.95],
    lan: [-0.42, 1.8], ran: [0.42, 1.8],
  },
  run: {
    head: [0.12, -1.5], lsh: [-0.3, -1], rsh: [0.35, -1],
    lel: [-0.75, -0.7], lwr: [-0.6, -0.25], rel: [0.7, -1.3], rwr: [1.05, -1.6],
    lhip: [-0.2, 0], rhip: [0.2, 0], lkn: [-0.65, 0.6], lan: [-1.05, 1.2],
    rkn: [0.55, 0.75], ran: [0.4, 1.7],
  },
};

export function joints(name) {
  return { ...BASE, ...(SHAPES[name] || {}) };
}

const LIMBS = [
  ['lsh', 'lel'], ['lel', 'lwr'], ['rsh', 'rel'], ['rel', 'rwr'],
  ['lhip', 'lkn'], ['lkn', 'lan'], ['rhip', 'rkn'], ['rkn', 'ran'],
];

// Draws a thick silhouette. Uses the current fill and stroke colours, so it
// can also cut holes (globalCompositeOperation = 'destination-out').
export function figure(ctx, j, T, ox, oy, width = 0.42) {
  const P = (k) => [ox + j[k][0] * T, oy + j[k][1] * T];
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = T * width;
  ctx.beginPath();
  for (const [a, b] of LIMBS) {
    ctx.moveTo(...P(a));
    ctx.lineTo(...P(b));
  }
  const neck = [(j.lsh[0] + j.rsh[0]) / 2, (j.lsh[1] + j.rsh[1]) / 2];
  ctx.moveTo(ox + neck[0] * T, oy + neck[1] * T);
  ctx.lineTo(...P('head'));
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(...P('lsh'));
  ctx.lineTo(...P('rsh'));
  ctx.lineTo(...P('rhip'));
  ctx.lineTo(...P('lhip'));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(...P('head'), T * 0.4, 0, Math.PI * 2);
  ctx.fill();
}
