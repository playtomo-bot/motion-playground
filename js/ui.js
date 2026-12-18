// Buttons you press by holding a hand over them (or by tapping the screen).
import { sfx } from './audio.js';
import { rr, text, rgba } from './draw.js';

export class HoverButton {
  constructor(o) {
    Object.assign(this, {
      hold: 1.2, prog: 0, hot: false, x: 0, y: 0, w: 0, h: 0,
      color: '#ffffff', ink: '#13233f', label: '', icon: null, tapOnly: false, enabled: true,
    }, o);
  }

  layout(x, y, w, h) {
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    return this;
  }

  contains(px, py, pad = 0) {
    return px >= this.x - pad && px <= this.x + this.w + pad && py >= this.y - pad && py <= this.y + this.h + pad;
  }

  // Returns true when the button fired this frame.
  update(dt, players) {
    if (!this.enabled || this.tapOnly) {
      this.prog = 0;
      this.hot = false;
      return false;
    }
    const hit = players.some((p) => p.hands.some((h) => h.v > 0.5 && h.raised && this.contains(h.x, h.y, h.r * 0.4)));
    if (hit && !this.hot) sfx.tick();
    this.hot = hit;
    this.prog = Math.max(0, Math.min(1, this.prog + (hit ? dt / this.hold : -dt * 1.5)));
    if (this.prog >= 1) {
      this.prog = 0;
      this.hot = false;
      this.fire();
      return true;
    }
    return false;
  }

  fire() {
    sfx.select();
    this.onSelect?.();
  }

  draw(ctx) {
    if (!this.enabled) return;
    const { w, h } = this;
    const r = Math.min(w, h) * 0.2;
    const s = this.hot ? 1.05 : 1;
    ctx.save();
    ctx.translate(this.x + w / 2, this.y + h / 2);
    ctx.scale(s, s);
    ctx.translate(-w / 2, -h / 2);
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    rr(ctx, 0, Math.max(4, h * 0.04), w, h, r);
    ctx.fill();
    ctx.fillStyle = this.color;
    rr(ctx, 0, 0, w, h, r);
    ctx.fill();
    if (this.prog > 0) {
      ctx.save();
      rr(ctx, 0, 0, w, h, r);
      ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,.5)';
      ctx.fillRect(0, h * (1 - this.prog), w, h * this.prog);
      ctx.restore();
    }
    ctx.lineWidth = Math.max(3, Math.min(w, h) * 0.04);
    ctx.strokeStyle = this.hot ? '#ffffff' : rgba('#ffffff', 0.7);
    rr(ctx, 0, 0, w, h, r);
    ctx.stroke();
    const hasLabel = !!this.label;
    if (hasLabel && this.icon && w > h * 1.6) {
      // Wide, short button: icon on the left, words on the right.
      this.icon(ctx, h * 0.55, h / 2, h * 0.7);
      text(ctx, this.label, h * 1.0, h / 2 + 1, Math.min(h * 0.34, (w - h * 1.1) / (this.label.length * 0.52)), { color: this.ink, align: 'left' });
      ctx.restore();
      return;
    }
    if (this.icon) {
      const size = Math.min(w * 0.8, h * (hasLabel ? 0.56 : 0.78));
      this.icon(ctx, w / 2, hasLabel ? h * 0.42 : h / 2, size);
    }
    if (hasLabel) {
      const fs = Math.min(h * 0.14, (w * 1.7) / Math.max(6, this.label.length));
      text(ctx, this.label, w / 2, hasLabel && this.icon ? h * 0.84 : h / 2, fs, { color: this.ink });
    }
    ctx.restore();
  }
}
