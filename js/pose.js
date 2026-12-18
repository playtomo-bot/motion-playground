// Body tracking with Google's MediaPipe Pose Landmarker, running on the phone.
import { PoseLandmarker, FilesetResolver } from '../vendor/mediapipe/vision_bundle.mjs';

const MODEL = 'models/pose_landmarker_lite.task';

async function fetchWithProgress(url, onProgress) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not load ${url} (${res.status})`);
  const total = Number(res.headers.get('content-length')) || 5.8e6;
  const reader = res.body.getReader();
  const chunks = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    got += value.length;
    onProgress?.(Math.min(1, got / total));
  }
  const out = new Uint8Array(got);
  let o = 0;
  for (const c of chunks) {
    out.set(c, o);
    o += c.length;
  }
  return out;
}

export class Tracker {
  constructor() {
    this.ready = false;
    this.numPoses = 1;
  }

  async init(numPoses, onProgress) {
    this.numPoses = numPoses;
    const [fileset, model] = await Promise.all([
      FilesetResolver.forVisionTasks('vendor/mediapipe/wasm'),
      fetchWithProgress(MODEL, onProgress),
    ]);
    const opts = (delegate) => ({
      baseOptions: { modelAssetBuffer: model, delegate },
      runningMode: 'VIDEO',
      numPoses,
      minPoseDetectionConfidence: 0.5,
      minPosePresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
    try {
      this.lm = await PoseLandmarker.createFromOptions(fileset, opts('GPU'));
      this.delegate = 'GPU';
    } catch (e) {
      console.warn('GPU tracking failed, using CPU', e);
      this.lm = await PoseLandmarker.createFromOptions(fileset, opts('CPU'));
      this.delegate = 'CPU';
    }
    this.ready = true;
  }

  async setNumPoses(n) {
    if (!this.lm || n === this.numPoses) return;
    this.numPoses = n;
    this.ready = false;
    try {
      await this.lm.setOptions({ numPoses: n });
    } finally {
      this.ready = true;
    }
  }

  detect(video, now) {
    return this.lm.detectForVideo(video, now).landmarks || [];
  }
}
