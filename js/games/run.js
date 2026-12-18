// Reaction Run: your runner copies you. Jump, duck, step, reach and freeze
// to get past what's coming down the path.
import { view, drawPip } from '../view.js';
import { arrow, circle, clamp, pick, rand, rr, snowflake, star, text } from '../draw.js';
import { iconRun } from '../icons.js';

const ACTIONS = {
  jump: { say: 'Jump!', label: 'Jump!', icon: 'up', test: (p) => p.g.jump },
  duck: { say: 'Duck down low!', label: 'Duck!', icon: 'down', test: (p) => p.g.duck },
  left: { say: 'Step to the left!', label: 'This way!', icon: 'left', test: (p) => p.g.left },
  right: { say: 'Step to the right!', label: 'This way!', icon: 'right', test: (p) => p.g.right },
  reach: { say: 'Reach up high!', label: 'Reach up!', icon: 'star', test: (p) => p.g.handUp },
  freeze: { say: 'Freeze! Stand very still!', label: 'Freeze!', icon: 'snow', test: (p) => p.stillT > 1 },
};
const COUNT = 12;
const TRAVEL = 3.4;
const GAP = 4.6;
const D0 = 30;
const DP = 1.6;
const PRAISE = ['Great!', 'Yes!', 'Super!', 'Wow!', 'Brilliant!'];

function sequence() {
  const seq = ['jump', 'reach'];
  const pool = ['jump', 'duck', 'left', 'right', 'reach', 'freeze', 'jump', 'duck', 'reach'];
  let freezes = 0;
  while (seq.length < COUNT) {
    const a = pick(pool);
    if (a === seq[seq.length - 1]) continue;
    if (a === 'freeze' && freezes >= 2) continue;
    if (a === 'freeze') freezes++;
    seq.push(a);
  }
  return seq;
}

export default {
  id: 'run',
  title: 'Reaction Run',
  color: '#ffd23f',
  icon: iconRun,
  intro: 'Run on the spot! Then copy the moves!',

  create(api) {
    const seq = sequence();
    let time = 0;
    let nextT = 0.8;
    let spawned = 0;
    let resolved = 0;
    let scroll = 0;
    let boost = 0;
    let endT = 0;
    const obstacles = [];
    const avs = [0, 1].map((id) => ({ id, x: view.W / 2, lift: 0, squat: 0, phase: id * 1.3, wob: 0, hop: 0, armL: 0, armR: 0, seen: false }));
    const clouds = Array.from({ length: 5 }, () => ({ x: rand(0, 1), y: rand(0.06, 0.28), s: rand(0.7, 1.3) }));

    const hz = () => view.H * 0.42;
    const proj = (d) => {
      const s = 1 / (1 + Math.max(-0.8, d) / 3.2);
      return { s, y: hz() + (view.H - hz()) * s };
    };
    const roadHW = (s) => view.W * 0.04 + view.W * 0.4 * s;
    const unit = (s) => ((view.H * 0.26) / 0.667) * s;
    const laneX = (id) => view.W / 2 + (api.players.count === 2 ? (id === 0 ? -1 : 1) * view.W * 0.13 : 0);

    function praise(p) {
      const a = avs[p.id];
      g.stars++;
      api.sfx.star();
      const y = proj(DP).y - view.H * 0.3;
      api.fx.star(a.x, y);
      api.fx.word(a.x, y - 50, pick(PRAISE), '#ffd23f');
    }

    function resolve(o, ps) {
      o.resolved = true;
      resolved++;
      let any = false;
      for (const p of ps) {
        if (o.ok[p.id]) {
          any = true;
          if (o.type === 'jump') avs[p.id].hop = 0.5;
        } else {
          avs[p.id].wob = 0.7;
        }
      }
      if (ps.length && !any) {
        api.sfx.boing();
        if (Math.random() < 0.5) api.say('Oops! Try the next one!');
      }
    }

    const g = {
      stars: 0,
      done: false,
      get progress() {
        return resolved / COUNT;
      },
      update(dt, ps) {
        time += dt;
        if (spawned < COUNT && time >= nextT) {
          const type = seq[spawned++];
          obstacles.push({ type, t: 0, dist: D0, ok: [false, false], resolved: false });
          api.say(ACTIONS[type].say);
          nextT = time + GAP;
        }
        const run = ps.length ? Math.max(...ps.map((p) => p.run)) : 0;
        boost += (clamp(run / 3, 0, 1) - boost) * (1 - Math.exp(-dt * 2));
        const freezing = obstacles.some((o) => !o.resolved && o.type === 'freeze');
        scroll += dt * (freezing ? 3 : 8 + 14 * boost);

        for (const o of obstacles) {
          o.t += dt;
          o.dist = D0 - (D0 - DP) * (o.t / TRAVEL);
          if (o.resolved) continue;
          for (const p of ps) {
            if (o.t > 0.35 && !o.ok[p.id] && ACTIONS[o.type].test(p)) {
              o.ok[p.id] = true;
              praise(p);
            }
          }
          if (o.t >= TRAVEL + 0.2) resolve(o, ps);
        }
        for (let i = obstacles.length - 1; i >= 0; i--) if (obstacles[i].dist < -1.2) obstacles.splice(i, 1);

        for (const a of avs) {
          const p = ps.find((q) => q.id === a.id);
          a.seen = !!p;
          a.phase += dt * (7 + 9 * boost);
          a.wob = Math.max(0, a.wob - dt);
          a.hop = Math.max(0, a.hop - dt);
          if (!p) continue;
          const k = (r) => 1 - Math.exp(-dt * r);
          const tx = laneX(a.id) + clamp(p.g.shift * 0.8 + p.g.lean * 1.2, -1.6, 1.6) * view.W * 0.07;
          a.x += (tx - a.x) * k(10);
          a.lift += (clamp(p.g.rise, 0, 0.8) * view.H * 0.35 - a.lift) * k(14);
          a.squat += (clamp(p.g.drop / 0.9, 0, 1) - a.squat) * k(12);
          a.armL += ((p.g.leftUp ? 1 : 0) - a.armL) * k(12);
          a.armR += ((p.g.rightUp ? 1 : 0) - a.armR) * k(12);
        }

        if (spawned >= COUNT && obstacles.length === 0) {
          endT += dt;
          if (endT > 0.8) g.done = true;
        }
      },

      draw(ctx, ps) {
        const { W, H } = view;
        drawWorld(ctx);
        for (const o of obstacles) if (o.dist > DP) drawObstacle(ctx, o);
        const baseY = proj(DP).y;
        for (const a of avs) if (a.id < api.players.count) drawAvatar(ctx, a, api.players.list[a.id].color, baseY, a.seen);
        for (const o of obstacles) if (o.dist <= DP) drawObstacle(ctx, o);
        if (boost > 0.35) speedLines(ctx);
        const cur = obstacles.find((o) => !o.resolved);
        if (cur) banner(ctx, cur, ps);
        const pw = Math.min(W * 0.2, 240);
        drawPip(ctx, api.video, ps, W * 0.02, H - (pw * view.vh) / view.vw - W * 0.02, pw, api.sim);
      },
    };

    function drawWorld(ctx) {
      const { W, H } = view;
      const h0 = hz();
      const sky = ctx.createLinearGradient(0, 0, 0, h0);
      sky.addColorStop(0, '#3aa0f0');
      sky.addColorStop(1, '#c4ebff');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, h0 + 2);
      circle(ctx, W * 0.84, h0 * 0.36, H * 0.075);
      ctx.fillStyle = '#ffd23f';
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      for (const c of clouds) {
        const x = (((c.x - scroll * 0.0015) % 1.2) + 1.2) % 1.2 * W - W * 0.1;
        const y = c.y * H;
        const s = H * 0.05 * c.s;
        for (const [dx, dy, r] of [[0, 0, 1], [1, 0.2, 0.8], [-1, 0.25, 0.75], [0.4, -0.45, 0.7]]) {
          circle(ctx, x + dx * s, y + dy * s, r * s);
          ctx.fill();
        }
      }
      hills(ctx, '#8edb97', 5, 1.3, 0.09);
      hills(ctx, '#6cc979', 8, 4.1, 0.05);

      ctx.fillStyle = '#5fc46a';
      ctx.fillRect(0, h0, W, H - h0);
      const L = 2.5;
      const off = scroll % (2 * L);
      const cx = W / 2;
      for (let d = -off; d < 46; d += L) {
        const a = Math.max(d, -0.8);
        const b = d + L;
        if (b <= a) continue;
        const k = Math.round((d + off) / L) % 2;
        const A = proj(a);
        const B = proj(b);
        ctx.fillStyle = k ? '#58bd63' : '#66cb71';
        ctx.fillRect(0, B.y, W, A.y - B.y + 1);
        const ha = roadHW(A.s);
        const hb = roadHW(B.s);
        quad(ctx, cx - ha * 1.07, A.y, cx + ha * 1.07, A.y, cx + hb * 1.07, B.y, cx - hb * 1.07, B.y, k ? '#ffffff' : '#ff6b4a');
        quad(ctx, cx - ha, A.y, cx + ha, A.y, cx + hb, B.y, cx - hb, B.y, k ? '#d9c29f' : '#e3cda9');
        if (k === 0) quad(ctx, cx - ha * 0.03, A.y, cx + ha * 0.03, A.y, cx + hb * 0.03, B.y, cx - hb * 0.03, B.y, '#fff7e6');
      }
      // Trees and flowers along the path, far ones first.
      const props = [];
      for (let i = 0; i < 12; i++) {
        const d = ((((i * 4.2 - scroll) % 50.4) + 50.4) % 50.4) - 1;
        props.push({ d, side: i % 2 ? -1 : 1, kind: i % 3 === 0 ? 'flower' : 'tree' });
      }
      props.sort((a, b) => b.d - a.d);
      for (const p of props) {
        const P = proj(p.d);
        const u = unit(P.s);
        const x = cx + p.side * (roadHW(P.s) * 1.2 + u * 0.35);
        if (p.kind === 'tree') {
          ctx.fillStyle = '#8d5a3b';
          ctx.fillRect(x - u * 0.06, P.y - u * 0.6, u * 0.12, u * 0.6);
          ctx.fillStyle = '#2e9e48';
          for (const [dx, dy, r] of [[0, -0.95, 0.42], [-0.25, -0.7, 0.3], [0.25, -0.7, 0.3]]) {
            circle(ctx, x + dx * u, P.y + dy * u, r * u);
            ctx.fill();
          }
        } else {
          for (let f = 0; f < 3; f++) {
            const fx = x + (f - 1) * u * 0.2;
            circle(ctx, fx, P.y - u * 0.12, u * 0.07);
            ctx.fillStyle = ['#ff8fc7', '#ffd23f', '#ffffff'][f];
            ctx.fill();
          }
        }
      }
    }

    function hills(ctx, color, freq, phase, amp) {
      const { W, H } = view;
      const h0 = hz();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, h0 + 1);
      for (let x = 0; x <= W; x += W / 40) {
        ctx.lineTo(x, h0 - (Math.sin((x / W) * freq + phase) * 0.5 + 0.5) * H * amp - H * 0.01);
      }
      ctx.lineTo(W, h0 + 1);
      ctx.closePath();
      ctx.fill();
    }

    function quad(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x3, y3);
      ctx.lineTo(x4, y4);
      ctx.closePath();
      ctx.fill();
    }

    function drawObstacle(ctx, o) {
      const { s, y } = proj(o.dist);
      const hw = roadHW(s);
      const u = unit(s);
      const cx = view.W / 2;
      const fade = o.dist < 0 ? Math.max(0, 1 + o.dist / 1.2) : 1;
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.lineWidth = Math.max(2, u * 0.03);
      ctx.strokeStyle = '#13233f';
      if (o.type === 'jump') {
        rr(ctx, cx - hw * 0.85, y - u * 0.22, hw * 1.7, u * 0.22, u * 0.11);
        ctx.fillStyle = '#8d5a3b';
        ctx.fill();
        ctx.stroke();
        for (const sx of [-1, 1]) {
          circle(ctx, cx + sx * hw * 0.85, y - u * 0.11, u * 0.11);
          ctx.fillStyle = '#e0b07c';
          ctx.fill();
          ctx.stroke();
        }
      } else if (o.type === 'duck') {
        ctx.fillStyle = '#8d5a3b';
        for (const sx of [-1, 1]) ctx.fillRect(cx + sx * hw * 0.9 - u * 0.05, y - u * 1.0, u * 0.1, u * 1.0);
        const bx = cx - hw * 0.98;
        const by = y - u * 0.95;
        const bw = hw * 1.96;
        const bh = u * 0.2;
        ctx.save();
        rr(ctx, bx, by, bw, bh, bh / 2);
        ctx.clip();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = '#ff6b4a';
        for (let i = 0; i < 12; i++) {
          ctx.beginPath();
          ctx.moveTo(bx + (i / 12) * bw, by);
          ctx.lineTo(bx + ((i + 0.5) / 12) * bw, by);
          ctx.lineTo(bx + ((i + 0.5) / 12) * bw - bh, by + bh);
          ctx.lineTo(bx + (i / 12) * bw - bh, by + bh);
          ctx.fill();
        }
        ctx.restore();
        rr(ctx, bx, by, bw, bh, bh / 2);
        ctx.stroke();
      } else if (o.type === 'left' || o.type === 'right') {
        const side = o.type === 'left' ? 1 : -1;
        ctx.beginPath();
        ctx.ellipse(cx + side * hw * 0.35, y - u * 0.25, hw * 0.65, u * 0.3, 0, Math.PI, 0);
        ctx.closePath();
        ctx.fillStyle = '#8c9bb0';
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(cx + side * hw * 0.25, y - u * 0.38, hw * 0.25, u * 0.08, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#b3c0d2';
        ctx.fill();
        arrow(ctx, cx - side * hw * 0.55, y - u * 0.75, u * 0.55, o.type);
      } else if (o.type === 'reach') {
        const bob = Math.sin(o.t * 4) * u * 0.05;
        for (const dx of [-0.45, 0, 0.45]) star(ctx, cx + dx * hw, y - u * 1.25 + bob + Math.abs(dx) * u * 0.2, u * 0.16);
      } else if (o.type === 'freeze') {
        ctx.fillStyle = '#4a4f5c';
        ctx.fillRect(cx - u * 0.04, y - u * 1.15, u * 0.08, u * 1.15);
        rr(ctx, cx - u * 0.18, y - u * 1.85, u * 0.36, u * 0.78, u * 0.08);
        ctx.fillStyle = '#2b2f3a';
        ctx.fill();
        const cols = ['#ff3b30', '#5a4a20', '#1f4a2a'];
        cols.forEach((c, i) => {
          circle(ctx, cx, y - u * (1.72 - i * 0.25), u * 0.095);
          ctx.fillStyle = c;
          ctx.fill();
        });
        if (!o.resolved) {
          circle(ctx, cx, y - u * 1.72, u * 0.17);
          ctx.fillStyle = 'rgba(255,59,48,.3)';
          ctx.fill();
        }
      }
      ctx.restore();
    }

    function drawAvatar(ctx, a, color, baseY, seen) {
      const u = view.H * 0.26;
      const hopLift = a.hop > 0 ? Math.sin(Math.PI * (1 - a.hop / 0.5)) * view.H * 0.12 : 0;
      const wobX = a.wob > 0 ? Math.sin(a.wob * 40) * u * 0.1 * a.wob : 0;
      const x = a.x + wobX;
      const up = a.lift + hopLift;
      const feet = baseY - up;
      const h = u * (1 - a.squat * 0.42);
      ctx.save();
      ctx.globalAlpha = seen ? 1 : 0.35;
      ctx.beginPath();
      ctx.ellipse(x, baseY, u * 0.26 * (1 - Math.min(0.5, up / u)), u * 0.05, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,.22)';
      ctx.fill();
      const legL = h * 0.36;
      const hipY = feet - legL;
      const bodyH = h * 0.36;
      const shY = hipY - bodyH;
      const headR = u * 0.14;
      const sw = Math.sin(a.phase);
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#2a3a66';
      ctx.lineWidth = u * 0.1;
      for (const sd of [-1, 1]) {
        const raise = up > 4 ? 0 : Math.max(0, sw * sd) * u * 0.07;
        ctx.beginPath();
        ctx.moveTo(x + sd * u * 0.07, hipY);
        ctx.lineTo(x + sd * u * (0.09 + a.squat * 0.1), feet - raise);
        ctx.stroke();
        circle(ctx, x + sd * u * (0.09 + a.squat * 0.1), feet - raise, u * 0.065);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = u * 0.085;
      for (const [sd, arm] of [[-1, a.armL], [1, a.armR]]) {
        const sx = x + sd * u * 0.14;
        const sy = shY + u * 0.06;
        const swing = sw * sd * u * 0.08;
        const hx = sx + sd * u * 0.1;
        const hy = sy + (1 - arm) * (bodyH * 0.8 + swing) - arm * u * 0.32;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(hx, hy);
        ctx.stroke();
        circle(ctx, hx, hy, u * 0.045);
        ctx.fillStyle = '#f2c29b';
        ctx.fill();
      }
      rr(ctx, x - u * 0.15, shY, u * 0.3, bodyH + u * 0.03, u * 0.1);
      ctx.fillStyle = color;
      ctx.fill();
      for (const sd of [-1, 1]) {
        circle(ctx, x + sd * headR * 0.95, shY - headR * 0.85, headR * 0.28);
        ctx.fillStyle = '#f2c29b';
        ctx.fill();
      }
      circle(ctx, x, shY - headR * 0.9, headR);
      ctx.fillStyle = '#5b3a29';
      ctx.fill();
      ctx.restore();
    }

    function speedLines(ctx) {
      const { W, H } = view;
      ctx.strokeStyle = `rgba(255,255,255,${(boost - 0.35) * 0.9})`;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (let i = 0; i < 8; i++) {
        const y = H * (0.5 + 0.06 * i);
        const ph = ((scroll * 0.9 + i * 37) % 60) / 60;
        for (const sd of [-1, 1]) {
          const x = W / 2 + sd * W * (0.38 + ph * 0.14);
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + sd * W * 0.06, y + H * 0.03);
          ctx.stroke();
        }
      }
    }

    function banner(ctx, o, ps) {
      const { W, H } = view;
      const A = ACTIONS[o.type];
      const ch = Math.min(H * 0.17, 110);
      const cw = ch * 3.4;
      const x = W / 2 - cw / 2;
      const y = H * 0.04;
      const pulse = 1 + Math.sin(o.t * 8) * 0.03;
      ctx.save();
      ctx.translate(W / 2, y + ch / 2);
      ctx.scale(pulse, pulse);
      ctx.translate(-W / 2, -(y + ch / 2));
      ctx.fillStyle = 'rgba(0,0,0,.2)';
      rr(ctx, x, y + 5, cw, ch, ch * 0.3);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      rr(ctx, x, y, cw, ch, ch * 0.3);
      ctx.fill();
      const ix = x + ch * 0.6;
      const iy = y + ch / 2;
      circle(ctx, ix, iy, ch * 0.38);
      ctx.fillStyle = o.type === 'freeze' ? '#2b9bf4' : '#13233f';
      ctx.fill();
      if (A.icon === 'star') star(ctx, ix, iy, ch * 0.26);
      else if (A.icon === 'snow') snowflake(ctx, ix, iy, ch * 0.55);
      else arrow(ctx, ix, iy, ch * 0.5, A.icon, '#ffd23f', '#ffd23f');
      text(ctx, A.label, x + ch * 1.15, iy, ch * 0.46, { color: '#13233f', align: 'left' });
      ctx.restore();
      if (o.type === 'freeze') {
        for (const p of ps) {
          if (o.ok[p.id]) continue;
          const a = avs[p.id];
          const k = clamp(p.stillT / 1, 0, 1);
          const cy = proj(DP).y - view.H * 0.32;
          ctx.lineWidth = 8;
          ctx.strokeStyle = 'rgba(255,255,255,.4)';
          circle(ctx, a.x, cy, 26);
          ctx.stroke();
          ctx.strokeStyle = '#2b9bf4';
          ctx.beginPath();
          ctx.arc(a.x, cy, 26, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    return g;
  },
};
