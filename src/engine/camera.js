// Smooth (or classic room-flip) camera with trauma-based screen shake.
import { CONFIG } from '../config.js';

export class Camera {
  constructor(w, h) {
    this.w = w; this.h = h;
    this.x = 0; this.y = 0;
    this.worldW = w; this.worldH = h;
    this.trauma = 0;
    this.ox = 0; this.oy = 0;
    this.mode = CONFIG.CAMERA.mode;
  }

  setBounds(worldW, worldH, minX = 0) { this.worldW = worldW; this.worldH = worldH; this.minX = minX; }

  clamp() {
    const maxX = this.worldW - this.w, maxY = this.worldH - this.h;
    const minX = Math.min(this.minX || 0, maxX);
    this.x = maxX <= 0 ? maxX / 2 : Math.max(minX, Math.min(this.x, maxX));
    this.y = maxY <= 0 ? maxY / 2 : Math.max(0, Math.min(this.y, maxY));
  }

  snapTo(t) {
    this.x = t.x + t.w / 2 - this.w / 2;
    this.y = t.y + t.h / 2 - this.h / 2;
    if (this.mode === 'room') this._room(t);
    this.clamp();
  }

  _room(t) {
    const cx = t.x + t.w / 2, cy = t.y + t.h / 2;
    const stepX = this.w / 2, stepY = this.h / 2;
    this.x = Math.floor((cx - this.w / 4) / stepX) * stepX;
    this.y = Math.floor((cy - this.h / 4) / stepY) * stepY;
  }

  follow(t, dt) {
    const C = CONFIG.CAMERA;
    if (this.mode === 'room') {
      const cx = t.x + t.w / 2, cy = t.y + t.h / 2;
      if (cx < this.x + 24 || cx > this.x + this.w - 24 || cy < this.y + 16 || cy > this.y + this.h - 16) this._room(t);
      this.clamp();
      return;
    }
    const look = (t.facing || 1) * C.lookAhead * Math.min(1, Math.abs(t.vx || 0) / 60);
    const cx = t.x + t.w / 2 + look - this.w / 2;
    const cy = t.y + t.h / 2 - this.h / 2 - 8;
    let tx = this.x, ty = this.y;
    if (cx - this.x > C.deadzoneX) tx = cx - C.deadzoneX;
    else if (this.x - cx > C.deadzoneX) tx = cx + C.deadzoneX;
    if (cy - this.y > C.deadzoneY) ty = cy - C.deadzoneY;
    else if (this.y - cy > C.deadzoneY) ty = cy + C.deadzoneY;
    const k = 1 - Math.exp(-C.lerp * dt);
    this.x += (tx - this.x) * k;
    this.y += (ty - this.y) * k;
    this.clamp();
  }

  shake(amount) {
    if (!CONFIG.FEATURES.screenShake) return;
    this.trauma = Math.min(1, this.trauma + amount);
  }

  update(dt) {
    this.trauma = Math.max(0, this.trauma - CONFIG.CAMERA.shakeDecay * dt);
    const s = this.trauma * this.trauma * CONFIG.CAMERA.maxShake;
    this.ox = (Math.random() * 2 - 1) * s;
    this.oy = (Math.random() * 2 - 1) * s;
  }

  get rx() { return Math.round(this.x + this.ox); }
  get ry() { return Math.round(this.y + this.oy); }
}
