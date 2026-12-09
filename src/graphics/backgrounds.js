// ─────────────────────────────────────────────────────────────────────────────
//  backgrounds.js — procedural parallax backdrops + landmark pixel signage for
//  each Thoothukudi biome. Each painter fills a far and a mid layer (tileable,
//  LAYER_W wide) and may add per-frame animation (beams, boats, neon flicker).
// ─────────────────────────────────────────────────────────────────────────────
import { drawText, measureText, hasTamil } from './font.js';
import { hash2 } from './tilesets.js';

export const LAYER_W = 640;
const H = 160;
const px = (c, col, x, y, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

let signsOn = true; // the title screen paints its background without signboards
function sign(c, text, x, y, { bg = '#141414', fg = '#ffd23b', border = '#ffffff', pad = 3, glow = null } = {}) {
  if (!signsOn) return;
  const tamil = hasTamil(text);
  const w = measureText(text) + pad * 2, h = (tamil ? 13 : 7) + pad * 2;
  if (glow) { c.fillStyle = glow; c.fillRect(x - 2, y - 2, w + 4, h + 4); }
  px(c, border, x - 1, y - 1, w + 2, h + 2);
  px(c, bg, x, y, w, h);
  drawText(c, text, x + pad, y + pad + (tamil ? 2 : 0), fg);
  return w;
}

function hills(c, color, baseY, amp, freq, seed) {
  c.fillStyle = color;
  for (let x = 0; x < LAYER_W; x++) {
    const y = baseY - amp * (0.5 + 0.5 * Math.sin((x / LAYER_W) * Math.PI * 2 * freq + seed)) - amp * 0.3 * Math.sin((x / LAYER_W) * Math.PI * 2 * freq * 3 + seed * 2);
    c.fillRect(x, Math.round(y), 1, H - Math.round(y));
  }
}

function palm(c, x, baseY, h, col = '#141414') {
  for (let i = 0; i < h; i++) px(c, col, x + Math.round(Math.sin(i / h * 1.4) * 4), baseY - i, 2, 1);
  const tx = x + Math.round(Math.sin(1.4) * 4), ty = baseY - h;
  for (const [dx, dy] of [[-8, 3], [8, 3], [-6, -2], [6, -2], [0, -4], [-10, 6], [10, 6]]) {
    const steps = 8;
    for (let s = 0; s < steps; s++) px(c, col, tx + dx * s / steps, ty + dy * s / steps + (s * s) / 14, 2, 1);
  }
}

function casuarina(c, x, baseY, h, col) {
  px(c, '#4a3020', x, baseY - h, 1, h);
  for (let i = 0; i < h - 4; i += 2) { const w = Math.round((h - i) / 3); px(c, col, x - w, baseY - i - 4, w * 2 + 1, 2); }
}

const PAINTERS = {
  uppalam: {
    far(c) {
      hills(c, '#9fcfe8', 130, 10, 2, 1);
      // salt pyramids (white mounds)
      for (let i = 0; i < 14; i++) {
        const x = i * 46 + 10, w = 26 + (i % 3) * 8, h = 18 + (i % 4) * 5;
        for (let y = 0; y < h; y++) px(c, y < 3 ? '#ffffff' : (y % 5 ? '#f4f8ff' : '#dfe8f0'), x + (h - y) * w / h / 2 - w / 2 + w / 2, 132 - h + y, Math.max(1, (y / h) * w), 1);
      }
    },
    mid(c) {
      // brine pans (pink/blue rectangles) + salt cart tracks
      for (let i = 0; i < 10; i++) { px(c, i % 2 ? '#f6b8d0' : '#a8d8f0', i * 64, 138, 60, 10); px(c, '#ffffff', i * 64, 137, 60, 1); }
      px(c, '#5a3a1a', 0, 150, LAYER_W, 2);
      for (let x = 0; x < LAYER_W; x += 8) px(c, '#8a5a2a', x, 149, 4, 4);
      // salt cart
      px(c, '#8a5a2a', 200, 136, 22, 8); px(c, '#ffffff', 202, 130, 18, 6); px(c, '#141414', 203, 144, 5, 5); px(c, '#141414', 214, 144, 5, 5);
      // weighbridge gate
      px(c, '#3a3a4a', 470, 100, 4, 50); px(c, '#3a3a4a', 560, 100, 4, 50); px(c, '#d42a2a', 470, 98, 94, 4);
      sign(c, 'உப்பளம் WEIGHBRIDGE', 459, 80, { bg: '#1a3a8a', fg: '#ffffff' });
      sign(c, 'தூத்துக்குடி SALT', 60, 100, { bg: '#ffffff', fg: '#1a3a8a', border: '#1a3a8a' });
    },
    animate(ctx, t, camX) { // seagull silhouettes far away
      for (let i = 0; i < 3; i++) {
        const x = ((t * 12 + i * 120 - camX * 0.1) % 360 + 360) % 360 - 20, y = 30 + i * 9 + Math.sin(t * 2 + i) * 3;
        px(ctx, '#ffffff', x, y, 3, 1); px(ctx, '#ffffff', x + 3, y + 1, 1, 1); px(ctx, '#ffffff', x - 1, y + 1, 1, 1);
      }
    },
  },

  busstand: {
    far(c) {
      for (let i = 0; i < 80; i++) px(c, '#ffffff', hash2(i, 1) * LAYER_W, hash2(1, i) * 60, 1, 1);
      px(c, '#f0f0d0', 560, 16, 10, 10); px(c, '#0a0a2a', 563, 15, 9, 9); // crescent moon
      for (let i = 0; i < 16; i++) { const h = 30 + hash2(i, 5) * 40, w = 30 + hash2(5, i) * 20; px(c, '#1a1a3a', i * 42, 150 - h, w, h); for (let j = 0; j < 6; j++) if (hash2(i, j) > 0.5) px(c, '#ffd86a', i * 42 + 4 + (j % 3) * 8, 150 - h + 6 + Math.floor(j / 3) * 10, 3, 4); }
    },
    mid(c) {
      // Old Bus Stand arches
      px(c, '#c8c0a8', 0, 70, 300, 8);
      for (let i = 0; i < 6; i++) { px(c, '#c8c0a8', i * 50, 78, 8, 70); px(c, '#a89878', i * 50 + 6, 78, 2, 70); }
      for (let i = 0; i < 5; i++) for (let a = 0; a < 21; a++) px(c, '#c8c0a8', i * 50 + 8 + a * 2, 78 + Math.round(Math.sin(a / 20 * Math.PI) * -6) + 6, 2, 2);
      sign(c, 'தூத்துக்குடி OLD BUS STAND', 64, 50, { bg: '#1a5a2a', fg: '#ffffff' });
      // TN-69 town bus
      px(c, '#2a6ab0', 20, 112, 90, 34); px(c, '#f0f0f0', 20, 112, 90, 6); px(c, '#ffd23b', 20, 132, 90, 3);
      for (let w = 0; w < 7; w++) px(c, '#9fd8ff', 26 + w * 12, 119, 9, 9);
      px(c, '#141414', 32, 144, 12, 6); px(c, '#141414', 86, 144, 12, 6);
      drawText(c, 'TN-69 N 1234', 30, 136, '#141414');
      // parotta kadai neon boards
      sign(c, 'ஆழ்வார் பரோட்டா கடை', 330, 56, { bg: '#2a0a2a', fg: '#ff5fb0', border: '#ff5fb0', glow: 'rgba(255,95,176,0.25)' });
      sign(c, 'FAMOUS பரோட்டா கடை', 470, 82, { bg: '#0a2a2a', fg: '#6fe8ff', border: '#6fe8ff', glow: 'rgba(111,232,255,0.25)' });
      // tawa + salna pots
      px(c, '#3a3a3a', 360, 120, 50, 6); px(c, '#e8b04a', 366, 117, 12, 3); px(c, '#e8b04a', 384, 117, 12, 3);
      for (let i = 0; i < 3; i++) { px(c, '#8a8a9a', 420 + i * 16, 112 - i * 4, 14, 14 + i * 4); px(c, '#d06a20', 421 + i * 16, 112 - i * 4, 12, 3); }
      px(c, '#2a2a3a', 330, 126, 200, 24);
    },
    animate(ctx, t, camX) { // flickering neon glow
      if (Math.sin(t * 13) > 0.85) { ctx.fillStyle = 'rgba(255,95,176,0.06)'; ctx.fillRect(0, 0, 320, 160); }
    },
  },

  bakery: {
    far(c) {
      px(c, '#5a2a1a', 0, 0, LAYER_W, 160);
      for (let x = 0; x < LAYER_W; x += 32) for (let y = 0; y < 160; y += 16) px(c, '#6a3420', x + ((y / 16) % 2) * 16, y, 30, 14);
    },
    mid(c) {
      // display cases with macaroons
      for (let i = 0; i < 4; i++) {
        const x = 20 + i * 160;
        px(c, '#c8a070', x, 100, 110, 48); px(c, 'rgba(200,240,255,0.5)', x + 4, 104, 102, 24);
        for (let m = 0; m < 12; m++) { px(c, '#fff3dc', x + 8 + m * 8, 118, 6, 6); px(c, '#c98a3a', x + 10 + m * 8, 118, 1, 1); }
        for (let m = 0; m < 6; m++) px(c, '#e8b04a', x + 10 + m * 16, 108, 10, 5);
      }
      // brick ovens
      px(c, '#3a120a', 140, 50, 40, 40); px(c, '#ff8a1e', 150, 70, 20, 16); px(c, '#ffdd33', 155, 76, 10, 8);
      sign(c, 'GANESH BAKERY', 20, 30, { bg: '#d42a2a', fg: '#ffffff', border: '#ffd23b', glow: 'rgba(255,210,59,0.25)' });
      sign(c, 'GNANAM BAKERY', 340, 30, { bg: '#1a3a8a', fg: '#ffd23b', border: '#ffffff', glow: 'rgba(255,255,255,0.2)' });
      sign(c, 'FAMOUS MACAROONS', 330, 60, { bg: '#fff3dc', fg: '#8a4a2a', border: '#8a4a2a' });
      sign(c, 'WGC ROAD', 220, 74, { bg: '#ffffff', fg: '#141414', border: '#141414' });
    },
    animate(ctx, t) { // floating flour dust
      for (let i = 0; i < 12; i++) px(ctx, 'rgba(255,250,235,0.6)', (i * 37 + t * 8) % 320, (i * 23 + Math.sin(t + i) * 10 + 160) % 160, 1, 1);
    },
  },

  spic: {
    far(c) {
      // industrial plant silhouettes
      for (let i = 0; i < 5; i++) {
        const x = i * 130 + 20;
        px(c, '#8a9ab0', x, 70, 50, 80); px(c, '#8a9ab0', x + 54, 40, 10, 110); px(c, '#8a9ab0', x + 70, 55, 16, 95);
        px(c, '#d42a2a', x + 54, 46, 10, 3); px(c, '#ffffff', x + 54, 52, 10, 3);
        for (let r = 0; r < 4; r++) px(c, '#a8b8c8', x + 4, 76 + r * 16, 42, 2);
      }
      sign(c, 'SPIC', 40, 60, { bg: '#ffffff', fg: '#1a5aa0', border: '#1a5aa0' });
    },
    mid(c) {
      hills(c, '#f0d8a0', 150, 14, 3, 2);
      for (let i = 0; i < 18; i++) casuarina(c, i * 36 + 10, 146, 36 + (i % 3) * 8, '#2f6e3f');
      // SPIC Nagar quarters
      for (let i = 0; i < 3; i++) { const x = 100 + i * 180; px(c, '#e8dcc0', x, 112, 50, 34); px(c, '#a84a2a', x - 4, 106, 58, 6); px(c, '#4a6a9a', x + 8, 120, 10, 10); px(c, '#4a6a9a', x + 30, 120, 10, 10); px(c, '#6b4a2a', x + 21, 130, 8, 16); }
      sign(c, 'SPIC நகர் BEACH', 400, 80, { bg: '#1a5aa0', fg: '#ffffff' });
    },
    animate(ctx, t, camX) { // chimney smoke
      for (let i = 0; i < 8; i++) {
        const k = (t * 0.25 + i / 8) % 1, x = ((59 - camX * 0.2) % 130 + 130) % 130 + k * 30;
        ctx.fillStyle = `rgba(230,230,230,${0.5 * (1 - k)})`;
        ctx.fillRect(Math.round(x), Math.round(38 - k * 30), 4 + k * 6, 3 + k * 4);
      }
    },
  },

  muyal: {
    far(c) {
      px(c, '#1ab8c8', 0, 96, LAYER_W, 64); px(c, '#5ad8e0', 0, 96, LAYER_W, 2);
      for (let i = 0; i < 40; i++) px(c, '#8ff0f0', hash2(i, 9) * LAYER_W, 100 + hash2(9, i) * 50, 6, 1);
      // island + lighthouse
      hills(c, '#3a8a4a', 100, 10, 1, 4);
      px(c, '#ffffff', 300, 40, 10, 58); px(c, '#d42a2a', 300, 52, 10, 6); px(c, '#d42a2a', 300, 70, 10, 6); px(c, '#141414', 298, 32, 14, 8); px(c, '#ffef5a', 301, 34, 8, 5);
    },
    mid(c) {
      // mangrove roots + coral ledges
      for (let i = 0; i < 12; i++) {
        const x = i * 54 + 6;
        px(c, '#2f7e3f', x, 100, 30, 18); px(c, '#3bae4b', x + 4, 96, 22, 8);
        for (let r = 0; r < 5; r++) px(c, '#5a3a1a', x + 2 + r * 6, 118, 1, 26 - (r % 2) * 6);
      }
      sign(c, 'முயல் தீவு', 180, 66, { bg: '#ffffff', fg: '#1a7a8a', border: '#1a7a8a' });
      sign(c, 'GULF OF MANNAR', 470, 78, { bg: '#1a7a8a', fg: '#ffffff' });
    },
    animate(ctx, t, camX) { // rotating lighthouse beam
      const lx = ((305 - camX * 0.2) % LAYER_W + LAYER_W) % LAYER_W;
      const a = Math.sin(t * 1.2) * 0.9;
      ctx.fillStyle = 'rgba(255,250,180,0.25)';
      ctx.beginPath(); ctx.moveTo(lx, 36); ctx.lineTo(lx + Math.cos(a) * 160, 36 + Math.sin(a) * 30 - 12); ctx.lineTo(lx + Math.cos(a) * 160, 36 + Math.sin(a) * 30 + 12); ctx.fill();
      ctx.beginPath(); ctx.moveTo(lx, 36); ctx.lineTo(lx - Math.cos(a) * 160, 36 - Math.sin(a) * 30 - 12); ctx.lineTo(lx - Math.cos(a) * 160, 36 - Math.sin(a) * 30 + 12); ctx.fill();
    },
  },

  roche: {
    far(c) {
      px(c, '#ffcf5a', 300, 80, 40, 20); px(c, '#ff9a3a', 296, 90, 48, 12); // setting sun
      px(c, '#3a2a6a', 0, 100, LAYER_W, 60);
      for (let i = 0; i < 30; i++) px(c, '#ffb07a', hash2(i, 3) * LAYER_W, 102 + hash2(3, i) * 40, 10, 1);
    },
    mid(c) {
      for (let i = 0; i < 10; i++) palm(c, i * 66 + 20, 140, 40 + (i % 3) * 8, '#1a0a2a');
      // boardwalk railings
      px(c, '#2a1a3a', 0, 128, LAYER_W, 2);
      for (let x = 0; x < LAYER_W; x += 10) px(c, '#2a1a3a', x, 128, 2, 20);
      // sundal cart
      px(c, '#d42a2a', 250, 122, 30, 14); px(c, '#ffd23b', 248, 112, 34, 4); px(c, '#3a3a3a', 252, 116, 2, 6); px(c, '#3a3a3a', 276, 116, 2, 6);
      px(c, '#141414', 254, 136, 6, 6); px(c, '#141414', 270, 136, 6, 6);
      sign(c, 'சுண்டல்', 246, 94, { bg: '#ffd23b', fg: '#d42a2a', border: '#d42a2a', pad: 2 });
      sign(c, 'ROCHE PARK', 400, 70, { bg: '#2a1a3a', fg: '#ffcf5a', border: '#ffcf5a' });
      sign(c, 'முத்து நகர் BEACH', 30, 72, { bg: '#ffcf5a', fg: '#2a1a3a', border: '#2a1a3a' });
    },
    animate(ctx, t, camX) { // passing harbour tugboats
      for (let i = 0; i < 2; i++) {
        const x = ((t * (8 + i * 5) + i * 200 - camX * 0.15) % 420 + 420) % 420 - 50, y = 96 + i * 8;
        px(ctx, '#141414', x, y, 28, 5); px(ctx, '#141414', x + 6, y - 5, 12, 5); px(ctx, '#141414', x + 10, y - 10, 3, 5);
        px(ctx, '#ffcf5a', x + 8, y - 3, 2, 2); px(ctx, 'rgba(200,200,200,0.5)', x + 10 + Math.sin(t * 3) * 2, y - 15, 4, 3);
      }
    },
  },

  harbour: {
    far(c) {
      // Our Lady of Snows Basilica (Panimaya Matha)
      const bx = 60;
      px(c, '#f4f4f8', bx, 70, 90, 80); px(c, '#dfe0ea', bx, 70, 90, 3);
      for (const sx of [bx + 4, bx + 70]) { px(c, '#f4f4f8', sx, 30, 16, 40); for (let y = 0; y < 16; y++) px(c, '#f4f4f8', sx + y / 2, 14 + y, 16 - y, 1); px(c, '#d4a017', sx + 7, 6, 2, 10); px(c, '#d4a017', sx + 4, 9, 8, 2); }
      px(c, '#6a8aba', bx + 36, 90, 18, 30); px(c, '#4a6a9a', bx + 40, 120, 10, 30);
      for (let i = 0; i < 4; i++) px(c, '#6a8aba', bx + 26 + i * 12, 78, 6, 8);
      // gantry cranes
      for (let i = 0; i < 4; i++) {
        const x = 230 + i * 100;
        px(c, '#d8a82a', x, 30, 4, 120); px(c, '#d8a82a', x + 40, 30, 4, 120); px(c, '#d8a82a', x - 30, 30, 100, 6);
        for (let d = 0; d < 10; d++) px(c, '#b88818', x + d * 4, 40 + d * 10, 4, 2);
      }
    },
    mid(c) {
      for (let i = 0; i < 26; i++) {
        const cols = ['#c83a2a', '#2a6ac8', '#2a9a5a', '#e88a1a', '#8a3aa8'];
        const stack = 1 + (i * 7) % 3;
        for (let s = 0; s < stack; s++) { const col = cols[(i + s) % cols.length]; px(c, col, i * 26, 148 - (s + 1) * 14, 24, 13); for (let r = 2; r < 24; r += 3) px(c, 'rgba(0,0,0,0.25)', i * 26 + r, 148 - (s + 1) * 14 + 1, 1, 11); }
      }
      sign(c, 'V.O. CHIDAMBARANAR PORT', 330, 60, { bg: '#1a3a6a', fg: '#ffffff' });
      sign(c, 'பனிமய மாதா', 40, 46, { bg: '#ffffff', fg: '#1a3a6a', border: '#d4a017' });
    },
    animate(ctx, t) {
      ctx.fillStyle = Math.sin(t * 4) > 0 ? '#ff3030' : '#601010';
      ctx.fillRect(60, 8, 3, 3);
    },
  },

  koomapatti: {
    far(c) {
      hills(c, '#3a7a5a', 90, 40, 2, 0.5); // Western Ghats foothills
      hills(c, '#4a9a5a', 120, 22, 3, 1.5);
    },
    mid(c) {
      px(c, '#3aa8b8', 0, 140, LAYER_W, 20); for (let x = 0; x < LAYER_W; x += 12) px(c, '#8fe8f0', x, 141, 6, 1);
      for (let i = 0; i < 12; i++) palm(c, i * 54 + 14, 140, 50 + (i % 4) * 6, '#1f6a2f');
      sign(c, 'கூமாப்பட்டி', 220, 62, { bg: '#ffd23b', fg: '#1f6a2f', border: '#1f6a2f' });
      sign(c, 'வாங்க போலாம்!', 470, 76, { bg: '#1f6a2f', fg: '#ffffff' });
    },
  },

  fortress: {
    far(c) {
      for (let i = 0; i < 60; i++) px(c, '#ff8aa0', hash2(i, 2) * LAYER_W, hash2(2, i) * 50, 1, 1);
      px(c, '#2a1a2a', 0, 60, LAYER_W, 100);
      for (let x = 0; x < LAYER_W; x += 20) px(c, '#2a1a2a', x, 52, 12, 8);
      for (let x = 30; x < LAYER_W; x += 80) { px(c, '#ffcf5a', x, 80, 6, 10); px(c, '#ffcf5a', x + 30, 100, 6, 10); }
    },
    mid(c) {
      for (let i = 0; i < 8; i++) { const x = i * 80; px(c, '#e8e8f0', x + 10, 110, 50, 40); for (let y = 0; y < 20; y++) px(c, '#f4f4ff', x + 10 + y, 110 - y, 50 - y * 2, 1); }
      sign(c, "SALT BARON'S WAREHOUSE", 160, 50, { bg: '#5a0a1a', fg: '#ffd23b', border: '#ffd23b' });
      sign(c, 'NO ENTRY!', 480, 76, { bg: '#d42a2a', fg: '#ffffff' });
    },
    animate(ctx, t) { // searchlights
      ctx.fillStyle = 'rgba(255,240,200,0.12)';
      for (let i = 0; i < 2; i++) { const a = Math.sin(t * 0.8 + i * 2) * 0.5; ctx.beginPath(); ctx.moveTo(80 + i * 160, 160); ctx.lineTo(80 + i * 160 + Math.sin(a) * 200 - 20, 0); ctx.lineTo(80 + i * 160 + Math.sin(a) * 200 + 20, 0); ctx.fill(); }
    },
  },
};

/** Renders a biome's sky + parallax layers. */
export class Background {
  constructor(biomeId, biome, { signs = true } = {}) {
    this.biomeId = PAINTERS[biomeId] ? biomeId : 'uppalam';
    this.biome = biome;
    const p = PAINTERS[this.biomeId];
    signsOn = signs;
    this.far = layer((c) => p.far && p.far(c));
    this.mid = layer((c) => p.mid && p.mid(c));
    signsOn = true;
    this.animate = p.animate || null;
    this.sky = document.createElement('canvas');
    this.sky.width = 1; this.sky.height = H;
    const sc = this.sky.getContext('2d');
    const g = sc.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, biome.sky[0]); g.addColorStop(1, biome.sky[1]);
    sc.fillStyle = g; sc.fillRect(0, 0, 1, H);
  }

  render(ctx, camX, camY, t, w, h, alpha = 1) {
    ctx.globalAlpha = alpha;
    ctx.drawImage(this.sky, 0, 0, w, h);
    const yOff = Math.round(Math.min(0, -camY * 0.05));
    drawRepeat(ctx, this.far, camX * 0.2, yOff, w);
    drawRepeat(ctx, this.mid, camX * 0.45, yOff, w);
    if (this.animate) this.animate(ctx, t, camX);
    ctx.globalAlpha = 1;
  }
}

function layer(paint) {
  const cv = document.createElement('canvas');
  cv.width = LAYER_W; cv.height = H;
  paint(cv.getContext('2d'));
  return cv;
}

function drawRepeat(ctx, img, scroll, y, w) {
  let x = -(((Math.round(scroll) % LAYER_W) + LAYER_W) % LAYER_W);
  while (x < w) { ctx.drawImage(img, x, y); x += LAYER_W; }
}
