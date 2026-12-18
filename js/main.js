// Motion Playground: start-up, camera, the main loop and the menu screens.
import { Tracker } from './pose.js';
import { Players } from './players.js';
import { view, drawVideo, drawSkeleton } from './view.js';
import { unlockAudio, sfx, say } from './audio.js';
import { HoverButton } from './ui.js';
import { fx } from './fx.js';
import { Sim } from './sim.js';
import { GAMES } from './games/index.js';
import { circle, rr, star, text } from './draw.js';
import { iconAgain, iconCamera, iconHome, iconPlayers } from './icons.js';

const $ = (s) => document.querySelector(s);
const canvas = $('#stage');
const ctx = canvas.getContext('2d');
const video = $('#video');
const params = new URLSearchParams(location.search);
const SIM = params.has('sim');
const DEBUG = params.has('debug');

const store = {
  get(k, d) {
    try {
      const v = localStorage.getItem('mp.' + k);
      return v == null ? d : JSON.parse(v);
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem('mp.' + k, JSON.stringify(v));
    } catch {
      /* storage unavailable */
    }
  },
};

const players = new Players();
players.count = store.get('players', 1) === 2 ? 2 : 1;
const tracker = new Tracker();
let sim = null;
let scene = null;
let stream = null;
let camId = null;
let started = false;
let last = 0;
let lastVideoTime = -1;
let fps = 60;

// ---------- start screen ----------
const segBtns = [...document.querySelectorAll('#players button')];
const syncSeg = () => segBtns.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.n) === players.count)));
segBtns.forEach((b) => b.addEventListener('click', () => setPlayers(Number(b.dataset.n))));
syncSeg();
if (SIM) {
  const a = $('#simlink');
  a.textContent = 'Use the camera instead';
  a.href = location.pathname;
}

function setPlayers(n) {
  players.count = n;
  store.set('players', n);
  syncSeg();
  players.reset();
  if (tracker.lm) tracker.setNumPoses(n).catch((e) => console.warn(e));
}

const status = (t) => {
  $('#status').textContent = t;
};

$('#go').addEventListener('click', start);

async function start() {
  const btn = $('#go');
  btn.disabled = true;
  unlockAudio();
  say("Let's play!");
  try {
    await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' });
  } catch {
    /* not allowed here */
  }
  try {
    await screen.orientation?.lock?.('landscape');
  } catch {
    /* not supported */
  }
  keepAwake();
  try {
    if (SIM) {
      sim = new Sim(canvas);
    } else {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('nocam');
      status('Starting the camera…');
      const saved = store.get('cam', null);
      try {
        await startCamera(saved);
      } catch (e) {
        if (!saved) throw e;
        await startCamera(null);
      }
      status('Loading body tracking… 0%');
      await tracker.init(players.count, (k) => status(`Loading body tracking… ${Math.round(k * 100)}%`));
    }
  } catch (e) {
    console.error(e);
    btn.disabled = false;
    status(errorText(e));
    return;
  }
  try {
    await document.fonts.load('700 20px Fredoka');
  } catch {
    /* fallback font is fine */
  }
  status('');
  $('#start').hidden = true;
  started = true;
  resize();
  go(menuScene());
}

function errorText(e) {
  const n = e && e.name;
  if (n === 'NotAllowedError') return 'The camera is blocked. Tap the icon next to the web address, allow the camera, then press Start again.';
  if (n === 'NotFoundError' || e?.message === 'nocam') return 'No camera was found on this device.';
  if (n === 'NotReadableError') return 'Another app is using the camera. Close it and try again.';
  return 'Something went wrong: ' + (e?.message || e);
}

// ---------- camera ----------
async function startCamera(deviceId) {
  if (stream) stream.getTracks().forEach((t) => t.stop());
  const base = { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 } };
  const constraints = deviceId ? { ...base, deviceId: { exact: deviceId } } : { ...base, facingMode: 'user' };
  stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: constraints });
  video.srcObject = stream;
  await video.play();
  if (video.readyState < 2) await new Promise((r) => video.addEventListener('loadeddata', r, { once: true }));
  camId = stream.getVideoTracks()[0].getSettings().deviceId || null;
  refit();
}

async function switchCamera() {
  try {
    const devs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput');
    if (devs.length < 2) {
      say('There is only one camera.');
      return;
    }
    const i = devs.findIndex((d) => d.deviceId === camId);
    const next = devs[(i + 1) % devs.length];
    await startCamera(next.deviceId);
    store.set('cam', next.deviceId);
    players.reset();
  } catch (e) {
    console.warn('Could not switch camera', e);
  }
}

video.addEventListener('resize', () => refit());

let wakeLock = null;
async function keepAwake() {
  try {
    wakeLock = await navigator.wakeLock?.request('screen');
  } catch {
    wakeLock = null;
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && started) keepAwake();
});

// ---------- layout ----------
function resize() {
  view.W = innerWidth;
  view.H = innerHeight;
  view.dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(view.W * view.dpr);
  canvas.height = Math.round(view.H * view.dpr);
  refit();
}
function refit() {
  if (SIM) view.fit(1280, 720);
  else if (video.videoWidth) view.fit(video.videoWidth, video.videoHeight);
  else view.fit(16, 9);
}
addEventListener('resize', resize);
resize();

function drawCamera(dim = 0) {
  if (!SIM) {
    drawVideo(ctx, video, dim);
    return;
  }
  const g = ctx.createLinearGradient(0, 0, 0, view.H);
  g.addColorStop(0, '#5b6f99');
  g.addColorStop(0.64, '#8496bb');
  g.addColorStop(0.64, '#a3805f');
  g.addColorStop(1, '#7a5c42');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, view.W, view.H);
  if (dim) {
    ctx.fillStyle = `rgba(8,24,64,${dim})`;
    ctx.fillRect(0, 0, view.W, view.H);
  }
}

const api = {
  view, sfx, say, fx, players, video, sim: SIM,
  camera: drawCamera,
  skeleton: (p, a) => drawSkeleton(ctx, p, a),
};

// ---------- scenes ----------
function go(next) {
  scene?.exit?.();
  scene = next;
  scene.enter?.();
}

function menuScene() {
  const tiles = GAMES.map((def) => new HoverButton({ label: def.title, color: def.color, icon: def.icon, hold: 1.3, onSelect: () => go(gameScene(def)) }));
  const pBtn = new HoverButton({ color: '#ffffff', hold: 1.3 });
  const camBtn = new HoverButton({ color: '#ffffff', icon: iconCamera, tapOnly: true, enabled: !SIM, onSelect: switchCamera });
  const syncP = () => {
    pBtn.label = players.count === 1 ? '1 player' : '2 players';
    pBtn.icon = iconPlayers(players.count);
  };
  pBtn.onSelect = () => {
    setPlayers(players.count === 1 ? 2 : 1);
    syncP();
    say(players.count === 1 ? 'One player' : 'Two players');
  };
  syncP();
  const buttons = [...tiles, pBtn, camBtn];

  function layout() {
    const { W, H } = view;
    const m = Math.min(W, H) * 0.04;
    const gap = W * 0.02;
    const tw = (W - 2 * m - gap * (tiles.length - 1)) / tiles.length;
    const th = Math.min(H * 0.38, tw * 1.05);
    tiles.forEach((b, i) => b.layout(m + i * (tw + gap), H * 0.2, tw, th));
    const s = Math.min(H * 0.13, 76);
    pBtn.layout(W - m - s * 2.4, m * 0.7, s * 2.4, s);
    camBtn.layout(W - m - s * 2.4 - m * 0.6 - s, m * 0.7, s, s);
  }

  return {
    buttons,
    enter() {
      fx.clear();
      layout();
      say('Hold your hand on a game to play!');
    },
    update(dt) {
      layout();
      const act = players.active;
      for (const b of buttons) if (b.update(dt, act)) return;
    },
    draw() {
      const { W, H } = view;
      drawCamera(0.45);
      const m = Math.min(W, H) * 0.04;
      text(ctx, 'Motion Playground', m, m * 0.7 + Math.min(H * 0.065, 38), Math.min(H * 0.09, 52), { align: 'left', stroke: '#13233f' });
      for (const b of buttons) b.draw(ctx);
      for (const p of players.active) drawSkeleton(ctx, p, 0.7);
      const msg = players.active.length ? 'Hold your hand up on a game' : 'Stand in front of the camera';
      text(ctx, msg, W / 2, H * 0.78, Math.min(H * 0.07, 40), { stroke: '#13233f' });
      text(ctx, 'Grown-ups can tap too', W / 2, H * 0.87, Math.min(H * 0.045, 22), { weight: 500, color: 'rgba(255,255,255,.85)' });
    },
  };
}

function hudLayout() {
  const { W, H } = view;
  const m = Math.min(W, H) * 0.035;
  const s = Math.min(H * 0.13, 72);
  return { m, s, px: m + s + m * 0.6, pw: s * 2.1 };
}

function drawHud(game, def) {
  const { m, s, px, pw } = hudLayout();
  ctx.fillStyle = 'rgba(0,0,0,.2)';
  rr(ctx, px, m + 4, pw, s, s / 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  rr(ctx, px, m, pw, s, s / 2);
  ctx.fill();
  const b = 1 + fx.hud.bump * 0.25;
  fx.hud.x = px + s * 0.5;
  fx.hud.y = m + s / 2;
  star(ctx, fx.hud.x, fx.hud.y, s * 0.34 * b);
  text(ctx, String(game.stars), px + s * 0.95, m + s / 2 + 2, s * 0.55, { color: '#13233f', align: 'left' });
  const by = m + s + 10;
  ctx.fillStyle = 'rgba(19,35,63,.35)';
  rr(ctx, px, by, pw, 10, 5);
  ctx.fill();
  ctx.fillStyle = def.color;
  rr(ctx, px, by, Math.max(10, pw * Math.min(1, game.progress)), 10, 5);
  ctx.fill();
}

function centerCard(lines, def, k) {
  const { W, H } = view;
  const ch = Math.min(H * 0.6, 320);
  const cw = Math.min(W * 0.7, ch * 1.9);
  const x = W / 2 - cw / 2;
  const y = H / 2 - ch / 2;
  ctx.fillStyle = 'rgba(0,0,0,.25)';
  rr(ctx, x, y + 8, cw, ch, 32);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  rr(ctx, x, y, cw, ch, 32);
  ctx.fill();
  const r = ch * 0.22;
  const cx = W / 2;
  const cy = y + ch * 0.32;
  circle(ctx, cx, cy, r);
  ctx.fillStyle = def.color;
  ctx.fill();
  if (k != null) {
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#13233f';
    ctx.beginPath();
    ctx.arc(cx, cy, r + 8, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2);
    ctx.stroke();
  }
  def.icon(ctx, cx, cy, r * 1.4);
  text(ctx, lines[0], cx, y + ch * 0.66, ch * 0.14, { color: '#13233f' });
  if (lines[1]) text(ctx, lines[1], cx, y + ch * 0.84, Math.min(ch * 0.08, (cw * 1.6) / lines[1].length), { color: '#3b4a6b', weight: 500 });
}

function gameScene(def) {
  let game = null;
  let phase = 'intro';
  let t = 0;
  let absent = 0;
  let saidAway = false;
  const home = new HoverButton({ icon: iconHome, color: '#ffffff', hold: 2, onSelect: () => go(menuScene()) });

  return {
    buttons: [home],
    enter() {
      fx.clear();
      game = def.create(api);
      say(def.intro);
    },
    update(dt) {
      const { m, s } = hudLayout();
      home.layout(m, m, s, s);
      const act = players.active;
      if (home.update(dt, act)) return;
      if (phase === 'intro') {
        if (act.length) t += dt;
        if (t > 3.2) {
          phase = 'play';
          sfx.select();
        }
        return;
      }
      absent = act.length ? 0 : absent + dt;
      if (absent > 1.5) {
        if (!saidAway) say('Come back and play!');
        saidAway = true;
        return;
      }
      saidAway = false;
      game.update(dt, act);
      if (game.done) go(resultsScene(def, game.stars));
    },
    draw() {
      game.draw(ctx, players.active);
      fx.draw(ctx);
      drawHud(game, def);
      home.draw(ctx);
      if (phase === 'intro') {
        const here = players.active.length > 0;
        centerCard([def.title, here ? def.intro : 'Stand in front of the camera'], def, here ? t / 3.2 : null);
      } else if (absent > 1.5) {
        ctx.fillStyle = 'rgba(8,24,64,.45)';
        ctx.fillRect(0, 0, view.W, view.H);
        centerCard(['Paused', 'Come back in front of the camera'], def, null);
      }
    },
  };
}

function resultsScene(def, stars) {
  const again = new HoverButton({ label: 'Again', icon: iconAgain, color: def.color, hold: 1.3, onSelect: () => go(gameScene(def)) });
  const home = new HoverButton({ label: 'Home', icon: iconHome, color: '#ffffff', hold: 1.3, onSelect: () => go(menuScene()) });
  let t = 0;
  let burst = 2.5;

  function layout() {
    const { W, H } = view;
    const bw = Math.min(W * 0.22, H * 0.4);
    const bh = bw * 0.8;
    again.layout(W / 2 - bw - W * 0.03, H * 0.47, bw, bh);
    home.layout(W / 2 + W * 0.03, H * 0.47, bw, bh);
  }

  return {
    buttons: [again, home],
    enter() {
      layout();
      sfx.fanfare();
      fx.confetti();
      say(stars === 1 ? 'Amazing! You got one star!' : `Amazing! You got ${stars} stars!`);
    },
    update(dt) {
      t += dt;
      layout();
      burst -= dt;
      if (burst <= 0 && t < 9) {
        fx.confetti(40);
        burst = 2.5;
      }
      if (t < 1.5) return;
      for (const b of [again, home]) if (b.update(dt, players.active)) return;
    },
    draw() {
      const { W, H } = view;
      drawCamera(0.5);
      text(ctx, 'Well done!', W / 2, H * 0.15, Math.min(H * 0.13, 76), { stroke: '#13233f' });
      const s = Math.min(H * 0.12, 70);
      const pop = 1 + Math.max(0, 0.3 - t) * 2;
      star(ctx, W / 2 - s * 0.9, H * 0.36, s * 0.75 * pop);
      text(ctx, String(stars), W / 2 + s * 0.1, H * 0.37, s * 1.2, { align: 'left', stroke: '#13233f' });
      again.draw(ctx);
      home.draw(ctx);
      for (const p of players.active) drawSkeleton(ctx, p, 0.7);
      fx.draw(ctx);
    },
  };
}

// ---------- input ----------
canvas.addEventListener('pointerdown', (e) => {
  if (!scene?.buttons) return;
  unlockAudio();
  for (const b of scene.buttons) {
    if (b.enabled && b.contains(e.clientX, e.clientY)) {
      b.fire();
      break;
    }
  }
});

// ---------- main loop ----------
function debugOverlay() {
  const lines = [`${Math.round(fps)} fps  ${tracker.delegate || (SIM ? 'sim' : '')}`];
  for (const p of players.active) {
    const g = p.g;
    const on = Object.keys(g).filter((k) => g[k] === true).join(' ');
    lines.push(`P${p.id + 1} rise ${g.rise.toFixed(2)} drop ${g.drop.toFixed(2)} move ${p.energy.toFixed(2)} run ${p.run.toFixed(1)} ${on}`);
  }
  ctx.fillStyle = 'rgba(0,0,0,.6)';
  ctx.fillRect(0, view.H - 22 * lines.length - 8, view.W, 22 * lines.length + 8);
  lines.forEach((l, i) => text(ctx, l, 8, view.H - 22 * (lines.length - i) + 6, 15, { align: 'left', weight: 500 }));
}

function frame(now) {
  requestAnimationFrame(frame);
  if (now - last < 1000 / 62) return;
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  fps += (1 / Math.max(dt, 0.001) - fps) * 0.05;
  if (!started) return;
  if (SIM) {
    players.ingest(sim.poses(players.count, now, dt).map((p) => view.toScreen(p)), now);
  } else if (tracker.ready && video.readyState >= 2 && video.currentTime !== lastVideoTime) {
    lastVideoTime = video.currentTime;
    try {
      players.ingest(tracker.detect(video, now).map((p) => view.toScreen(p)), now);
    } catch (e) {
      console.warn(e);
    }
  }
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  scene.update(dt);
  fx.update(dt);
  scene.draw(ctx);
  if (DEBUG) debugOverlay();
}
requestAnimationFrame(frame);

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

// Handy for testing from the browser console.
window.__mp = { players, get scene() { return scene; }, go, GAMES, gameScene, menuScene, resultsScene, setPlayers };
