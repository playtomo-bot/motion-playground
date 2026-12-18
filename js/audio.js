// Sound effects are synthesised with Web Audio, so there are no sound files.
// Spoken instructions use the phone's built-in text-to-speech voice.
let ac = null;
let master = null;

export function unlockAudio() {
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain();
      master.gain.value = 0.7;
      master.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
  } catch (e) {
    console.warn('Audio unavailable', e);
  }
}

function tone(freq, dur, { type = 'sine', vol = 0.3, slide = 0, delay = 0 } = {}) {
  if (!ac) return;
  const t = ac.currentTime + delay;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

let noiseBuf = null;
function noise(dur, { vol = 0.2, freq = 1000, q = 1, delay = 0 } = {}) {
  if (!ac) return;
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = ac.currentTime + delay;
  const src = ac.createBufferSource();
  const f = ac.createBiquadFilter();
  const g = ac.createGain();
  src.buffer = noiseBuf;
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = q;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t);
  src.stop(t + dur + 0.05);
}

export const sfx = {
  pop() {
    tone(500 + Math.random() * 400, 0.12, { slide: 2.4, vol: 0.35 });
    noise(0.06, { vol: 0.15, freq: 3500 });
  },
  star() {
    [880, 1175, 1568].forEach((f, i) => tone(f, 0.2, { type: 'triangle', vol: 0.22, delay: i * 0.07 }));
  },
  boing() {
    tone(320, 0.4, { slide: 0.45, vol: 0.3 });
  },
  whoosh() {
    noise(0.4, { vol: 0.25, freq: 700, q: 0.7 });
  },
  tick() {
    tone(1300, 0.05, { type: 'square', vol: 0.06 });
  },
  select() {
    tone(660, 0.1, { type: 'triangle', vol: 0.3 });
    tone(990, 0.16, { type: 'triangle', vol: 0.3, delay: 0.08 });
  },
  kick() {
    tone(160, 0.16, { slide: 0.5, vol: 0.55 });
    noise(0.08, { vol: 0.3, freq: 2200 });
  },
  crash() {
    noise(0.6, { vol: 0.35, freq: 450, q: 0.6 });
    tone(110, 0.3, { slide: 0.6, vol: 0.3 });
  },
  fanfare() {
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) =>
      tone(f, i === 5 ? 0.7 : 0.16, { type: 'triangle', vol: 0.25, delay: i * 0.13 })
    );
  },
};

let voice = null;
export function say(textToSay) {
  if (!('speechSynthesis' in window) || !textToSay) return;
  const s = window.speechSynthesis;
  s.cancel();
  if (!voice) {
    const vs = s.getVoices();
    voice = vs.find((v) => /en[-_]GB/i.test(v.lang)) || vs.find((v) => /^en/i.test(v.lang)) || null;
  }
  const u = new SpeechSynthesisUtterance(textToSay);
  if (voice) u.voice = voice;
  u.lang = voice ? voice.lang : 'en-GB';
  u.rate = 0.95;
  u.pitch = 1.2;
  s.speak(u);
}
