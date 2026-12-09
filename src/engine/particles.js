// ─────────────────────────────────────────────────────────────────────────────
//  particles.js — pixel particle system: salt dust, parotta crumbs, fire sparks,
//  soda fizz, shockwave rings, neon after-images and floating Tanglish text.
//  Add a preset to PARTICLE_PRESETS to create a new effect.
// ─────────────────────────────────────────────────────────────────────────────
import { drawText } from '../graphics/font.js';

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];

export const PARTICLE_PRESETS = {
  saltDust:      { count: 10, colors: ['#ffffff', '#e8f4ff', '#cfe0f0'], speed: [20, 70], angle: [-Math.PI, 0], gravity: 120, life: [0.3, 0.7], size: [1, 2], drag: 2 },
  landDust:      { count: 6, colors: ['#d8d0c0', '#b8b0a0'], speed: [15, 45], angle: [-Math.PI, 0], gravity: 60, life: [0.2, 0.45], size: [1, 2], drag: 4 },
  parottaCrumbs: { count: 14, colors: ['#e8b04a', '#c98a2a', '#fff0b0', '#8a4f1a'], speed: [40, 110], angle: [-Math.PI, 0], gravity: 320, life: [0.4, 0.9], size: [1, 2], drag: 1 },
  fireSparks:    { count: 8, colors: ['#ffdd33', '#ff8a1e', '#ff4020'], speed: [20, 60], angle: [-Math.PI * 0.85, -Math.PI * 0.15], gravity: -40, life: [0.3, 0.7], size: [1, 1], drag: 1 },
  sodaFizz:      { count: 10, colors: ['#bff6ff', '#7fe0ff', '#ffffff'], speed: [20, 80], angle: [-Math.PI, 0], gravity: -30, life: [0.3, 0.6], size: [1, 2], drag: 3 },
  sparkle:       { count: 12, colors: ['#fff6a0', '#ffd23b', '#ffffff'], speed: [30, 90], angle: [0, Math.PI * 2], gravity: 0, life: [0.3, 0.8], size: [1, 2], drag: 3 },
  pearlShine:    { count: 16, colors: ['#ffffff', '#f0e8ff', '#bfe8ff'], speed: [20, 70], angle: [0, Math.PI * 2], gravity: -10, life: [0.5, 1.0], size: [1, 2], drag: 2 },
  enemyPoof:     { count: 16, colors: ['#ffffff', '#c8c8c8', '#8f8f8f'], speed: [30, 100], angle: [0, Math.PI * 2], gravity: 40, life: [0.3, 0.7], size: [1, 3], drag: 3 },
  feathers:      { count: 10, colors: ['#ffffff', '#dfe4ea'], speed: [20, 60], angle: [0, Math.PI * 2], gravity: 30, life: [0.6, 1.2], size: [1, 2], drag: 2 },
  deathBurst:    { count: 30, colors: ['#ffffff', '#ff4a4a', '#ffd23b', '#2b4fd8'], speed: [40, 140], angle: [0, Math.PI * 2], gravity: 200, life: [0.5, 1.1], size: [1, 2], drag: 1 },
  jetFlame:      { count: 2, colors: ['#ffdd33', '#ff8a1e', '#ff3b1e', '#888888'], speed: [40, 90], angle: [Math.PI * 0.4, Math.PI * 0.6], gravity: 0, life: [0.12, 0.3], size: [1, 2], drag: 2 },
  splash:        { count: 12, colors: ['#8fe8ff', '#ffffff', '#3ab0d8'], speed: [30, 90], angle: [-Math.PI * 0.9, -Math.PI * 0.1], gravity: 300, life: [0.3, 0.6], size: [1, 2], drag: 1 },
  confetti:      { count: 40, colors: ['#ff4a4a', '#ffd23b', '#3bd46b', '#2bb4ff', '#ff5fb0', '#ffffff'], speed: [60, 160], angle: [-Math.PI * 0.95, -Math.PI * 0.05], gravity: 160, life: [0.8, 1.6], size: [1, 2], drag: 1 },
  sparks:        { count: 6, colors: ['#bff6ff', '#ffffff', '#ffef5a'], speed: [40, 120], angle: [0, Math.PI * 2], gravity: 200, life: [0.15, 0.35], size: [1, 1], drag: 1 },
};

export class ParticleSystem {
  constructor(max = 900) {
    this.max = max;
    this.parts = [];
    this.rings = [];
    this.texts = [];
    this.ghosts = [];
  }

  emit(presetName, x, y, opts = {}) {
    const p = { ...PARTICLE_PRESETS[presetName], ...opts };
    if (!p.colors) return;
    const n = p.count;
    for (let i = 0; i < n && this.parts.length < this.max; i++) {
      const a = rand(p.angle[0], p.angle[1]);
      const s = rand(p.speed[0], p.speed[1]);
      const life = rand(p.life[0], p.life[1]);
      this.parts.push({
        x: x + rand(-(p.spread || 2), p.spread || 2), y: y + rand(-(p.spread || 2), p.spread || 2),
        vx: Math.cos(a) * s + (p.vx || 0), vy: Math.sin(a) * s + (p.vy || 0),
        g: p.gravity, drag: p.drag || 0,
        life, max: life, size: Math.round(rand(p.size[0], p.size[1])), color: pick(p.colors),
      });
    }
  }

  ring(x, y, { color = '#ffd23b', radius = 40, life = 0.4, width = 2 } = {}) {
    this.rings.push({ x, y, color, radius, life, max: life, width });
  }

  text(x, y, str, { color = '#ffd23b', life = 1.1, vy = -28 } = {}) {
    this.texts.push({ x, y, str, color, life, max: life, vy });
  }

  ghost(canvas, x, y, flip, color) {
    this.ghosts.push({ canvas, x, y, flip, color, life: 0.3, max: 0.3 });
  }

  clear() { this.parts.length = 0; this.rings.length = 0; this.texts.length = 0; this.ghosts.length = 0; }

  update(dt) {
    for (const p of this.parts) {
      p.vy += p.g * dt;
      const d = Math.max(0, 1 - p.drag * dt);
      p.vx *= d; p.vy *= d;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.life -= dt;
    }
    this.parts = this.parts.filter((p) => p.life > 0);
    for (const r of this.rings) r.life -= dt;
    this.rings = this.rings.filter((r) => r.life > 0);
    for (const t of this.texts) { t.y += t.vy * dt; t.vy *= 0.97; t.life -= dt; }
    this.texts = this.texts.filter((t) => t.life > 0);
    for (const g of this.ghosts) g.life -= dt;
    this.ghosts = this.ghosts.filter((g) => g.life > 0);
  }

  render(ctx, cam) {
    const cx = cam.rx, cy = cam.ry;
    for (const g of this.ghosts) {
      ctx.save();
      ctx.globalAlpha = (g.life / g.max) * 0.55;
      if (g.flip) {
        ctx.translate(Math.round(g.x - cx) + g.canvas.width, Math.round(g.y - cy));
        ctx.scale(-1, 1);
        ctx.drawImage(g.canvas, 0, 0);
      } else ctx.drawImage(g.canvas, Math.round(g.x - cx), Math.round(g.y - cy));
      ctx.restore();
    }
    for (const p of this.parts) {
      ctx.globalAlpha = Math.min(1, (p.life / p.max) * 1.6);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x - cx), Math.round(p.y - cy), p.size, p.size);
    }
    ctx.globalAlpha = 1;
    for (const r of this.rings) {
      const k = 1 - r.life / r.max;
      ctx.globalAlpha = r.life / r.max;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.width;
      ctx.beginPath();
      ctx.arc(Math.round(r.x - cx), Math.round(r.y - cy), 2 + k * r.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const t of this.texts) {
      ctx.globalAlpha = Math.min(1, (t.life / t.max) * 2);
      drawText(ctx, t.str, Math.round(t.x - cx), Math.round(t.y - cy), t.color, { align: 'center', shadow: '#000' });
    }
    ctx.globalAlpha = 1;
  }
}
