// ─────────────────────────────────────────────────────────────────────────────
//  tilesets.js — tile semantics (TILE_DEFS) + biome-specific procedural tile art.
//  Add a biome: add an entry to BIOMES with palettes + styles. Add a tile type:
//  add to TILE_DEFS and give it a style painter.
// ─────────────────────────────────────────────────────────────────────────────

/** Physical meaning of each ASCII tile character. */
export const TILE_DEFS = {
  '#': { name: 'solid', solid: true, slot: 'solid' },
  'B': { name: 'alt solid', solid: true, slot: 'alt' },
  '-': { name: 'one-way platform', oneWay: true, slot: 'oneway' },
  ':': { name: 'water / brine', water: true },
  '<': { name: 'wind gust (left)', wind: -1 },
  '>': { name: 'wind gust (right)', wind: 1 },
};
export const isTileChar = (ch) => Object.prototype.hasOwnProperty.call(TILE_DEFS, ch);

// Seeded hash → deterministic noise per tile
export function hash2(x, y, s = 0) {
  let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

// ── style painters: (ctx, pal, variant) on a 16x16 canvas ───────────────────
const px = (c, col, x, y, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
function speckle(c, col, n, v, seed) {
  for (let i = 0; i < n; i++) px(c, col, Math.floor(hash2(i, v, seed) * 16), Math.floor(hash2(v, i, seed + 7) * 16));
}

const STYLES = {
  earth(c, p, v) { px(c, p.base, 0, 0, 16, 16); speckle(c, p.dark, 14, v, 1); speckle(c, p.light, 8, v, 2); },
  saltblock(c, p, v) {
    px(c, p.base, 0, 0, 16, 16); px(c, p.light, 0, 0, 16, 1); px(c, p.light, 0, 0, 1, 16);
    px(c, p.dark, 0, 15, 16, 1); px(c, p.dark, 15, 0, 1, 16); speckle(c, p.dark, 6, v, 3); speckle(c, '#ffffff', 6, v, 4);
  },
  brick(c, p, v) {
    px(c, p.mortar || p.dark, 0, 0, 16, 16);
    for (let row = 0; row < 4; row++) {
      const off = (row % 2) * 4;
      for (let col = -1; col < 3; col++) px(c, hash2(col, row, v) > 0.5 ? p.base : p.light, col * 8 + off + 1, row * 4 + 1, 7, 3);
    }
  },
  concrete(c, p, v) {
    px(c, p.base, 0, 0, 16, 16); speckle(c, p.dark, 18, v, 5); speckle(c, p.light, 6, v, 6);
    if (v % 2) px(c, p.dark, 3 + v, 2, 1, 6);
  },
  tiles(c, p, v) {
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) px(c, (x + y + v) % 2 ? p.base : p.light, x * 8, y * 8, 8, 8);
    px(c, p.dark, 0, 7, 16, 1); px(c, p.dark, 7, 0, 1, 16);
  },
  sand(c, p, v) {
    px(c, p.base, 0, 0, 16, 16); speckle(c, p.dark, 10, v, 7); speckle(c, p.light, 10, v, 8);
    px(c, p.dark, (v * 5) % 12, 6 + (v % 3) * 3, 4, 1);
  },
  coral(c, p, v) {
    px(c, p.base, 0, 0, 16, 16);
    for (let i = 0; i < 5; i++) { const x = Math.floor(hash2(i, v, 9) * 13), y = Math.floor(hash2(v, i, 10) * 13); px(c, p.dark, x, y, 3, 2); px(c, p.light, x, y, 1, 1); }
  },
  wood(c, p, v) {
    px(c, p.base, 0, 0, 16, 16);
    for (let y = 0; y < 16; y += 4) px(c, p.dark, 0, y + 3, 16, 1);
    px(c, p.light, (v * 3) % 14, 1, 2, 1); px(c, p.dark, (v * 7) % 13, 9, 1, 1);
  },
  container(c, p, v) {
    const cols = p.variants || [p.base];
    const col = cols[v % cols.length];
    px(c, col, 0, 0, 16, 16);
    for (let x = 1; x < 16; x += 3) px(c, 'rgba(0,0,0,0.25)', x, 1, 1, 14);
    px(c, 'rgba(255,255,255,0.25)', 0, 0, 16, 1); px(c, 'rgba(0,0,0,0.4)', 0, 15, 16, 1);
  },
  steel(c, p, v) {
    px(c, p.base, 0, 0, 16, 16); px(c, p.light, 0, 0, 16, 1); px(c, p.dark, 0, 15, 16, 1);
    px(c, p.dark, 15, 0, 1, 16); px(c, p.light, 2, 2, 1, 1); px(c, p.light, 13, 2, 1, 1); px(c, p.light, 2, 13, 1, 1); px(c, p.light, 13, 13, 1, 1);
    if (v % 3 === 0) px(c, p.accent || p.dark, 4, 7, 8, 2);
  },
  wall(c, p, v) {
    px(c, p.base, 0, 0, 16, 16); px(c, p.dark, 0, 15, 16, 1); speckle(c, p.dark, 5, v, 11);
    if (v % 4 === 1) { px(c, p.accent || '#3a5a8a', 4, 4, 8, 7); px(c, p.dark, 7, 4, 1, 7); px(c, p.dark, 4, 7, 8, 1); }
  },
  // one-way styles (drawn in the top 5px)
  planks(c, p) { px(c, p.base, 0, 0, 16, 4); px(c, p.light, 0, 0, 16, 1); px(c, p.dark, 0, 3, 16, 1); px(c, p.dark, 7, 0, 1, 4); px(c, p.dark, 3, 4, 2, 4); px(c, p.dark, 11, 4, 2, 4); },
  awning(c, p) { for (let x = 0; x < 16; x += 4) { px(c, p.base, x, 0, 2, 4); px(c, p.light, x + 2, 0, 2, 4); } px(c, p.dark, 0, 4, 16, 1); },
  shelf(c, p) { px(c, p.base, 0, 0, 16, 3); px(c, p.light, 0, 0, 16, 1); px(c, 'rgba(180,230,255,0.35)', 0, 3, 16, 5); px(c, p.dark, 0, 3, 1, 5); px(c, p.dark, 15, 3, 1, 5); },
  branch(c, p) { px(c, p.base, 0, 1, 16, 3); px(c, p.light, 0, 0, 16, 1); for (let x = 1; x < 16; x += 3) px(c, p.leaf || '#2fae4f', x, 4, 2, 2); },
  girder(c, p) { px(c, p.base, 0, 0, 16, 2); px(c, p.base, 0, 5, 16, 1); for (let x = 0; x < 16; x += 4) { px(c, p.dark, x, 2, 1, 3); px(c, p.base, x + 1, 2, 1, 1); px(c, p.base, x + 2, 3, 1, 1); px(c, p.base, x + 3, 4, 1, 1); } },
  roots(c, p) { px(c, p.base, 0, 0, 16, 3); px(c, p.light, 0, 0, 16, 1); px(c, p.dark, 2, 3, 1, 6); px(c, p.dark, 8, 3, 1, 4); px(c, p.dark, 13, 3, 1, 7); },
};

/** Biome definitions: sky gradient, tile styles & palettes, water colour, BGM track id. */
export const BIOMES = {
  uppalam: {
    name: 'Thoothukudi Uppalam', sky: ['#4aa8ff', '#bfe6ff'], bgm: 'gaana_salt',
    solid: { style: 'earth', base: '#9c8a74', dark: '#7a6a58', light: '#b8a890', cap: '#ffffff', capShade: '#dfe8f0' },
    alt: { style: 'saltblock', base: '#eef4fb', dark: '#c8d4e0', light: '#ffffff' },
    oneway: { style: 'planks', base: '#9a6a3a', dark: '#5a3a1a', light: '#c08a50' },
    water: 'rgba(240,170,200,0.55)', waterTop: '#ffd0e4',
  },
  busstand: {
    name: 'Old Bus Stand', sky: ['#0a0a2a', '#2a1a4a'], bgm: 'night_kadai',
    solid: { style: 'concrete', base: '#56565f', dark: '#3c3c44', light: '#6e6e78', cap: '#ffd23b', capShade: '#141414', capStripe: true },
    alt: { style: 'brick', base: '#9a3a2a', dark: '#4a1a12', light: '#b04a32', mortar: '#3a1a12' },
    oneway: { style: 'awning', base: '#d42a2a', light: '#f8f8f8', dark: '#6a1010' },
    water: 'rgba(80,80,140,0.55)', waterTop: '#8080c0',
  },
  bakery: {
    name: 'WGC Road Bakery', sky: ['#3a1a10', '#7a3a1a'], bgm: 'night_kadai',
    solid: { style: 'tiles', base: '#b0603a', dark: '#5a2a1a', light: '#c8784a', cap: '#e8b070', capShade: '#8a4a2a' },
    alt: { style: 'brick', base: '#7a2a1a', dark: '#2a0a05', light: '#9a3a22', mortar: '#2a120a' },
    oneway: { style: 'shelf', base: '#c8a070', dark: '#6a4a2a', light: '#f0d0a0' },
    water: 'rgba(240,220,180,0.5)', waterTop: '#fff0d0',
  },
  spic: {
    name: 'SPIC Nagar', sky: ['#5ab0f0', '#f0e0b0'], bgm: 'gaana_salt',
    solid: { style: 'sand', base: '#e0c080', dark: '#c0a060', light: '#f0d8a0', cap: '#f8e8b8', capShade: '#d8b878' },
    alt: { style: 'wall', base: '#e8dcc0', dark: '#b8a888', accent: '#4a6a9a' },
    oneway: { style: 'branch', base: '#6b4a2a', light: '#8a6a3a', leaf: '#2f7e3f' },
    water: 'rgba(60,170,220,0.55)', waterTop: '#bff0ff',
  },
  muyal: {
    name: 'Muyal Theevu', sky: ['#3ac0e8', '#c8f4ff'], bgm: 'island_breeze',
    solid: { style: 'coral', base: '#d8a08a', dark: '#a86a5a', light: '#f8d0c0', cap: '#f0e0c0', capShade: '#c8a888' },
    alt: { style: 'wood', base: '#5a3a1a', dark: '#3a2010', light: '#7a5a2a' },
    oneway: { style: 'roots', base: '#6a4a2a', dark: '#3a2010', light: '#8a6a3a' },
    water: 'rgba(20,200,210,0.55)', waterTop: '#bffcff',
  },
  roche: {
    name: 'Roche Park', sky: ['#3a1a5a', '#ff9a4a'], bgm: 'island_breeze',
    solid: { style: 'concrete', base: '#8a6a6a', dark: '#6a4a4a', light: '#a88a7a', cap: '#d8b090', capShade: '#8a5a4a' },
    alt: { style: 'wood', base: '#6a4a3a', dark: '#4a2a1a', light: '#8a6a4a' },
    oneway: { style: 'planks', base: '#b07a4a', dark: '#6a4a2a', light: '#d09a6a' },
    water: 'rgba(60,80,160,0.55)', waterTop: '#ffb07a',
  },
  harbour: {
    name: 'VOC Harbour', sky: ['#2a6ab0', '#a8d8f0'], bgm: 'harbour_mass',
    solid: { style: 'concrete', base: '#6a6e78', dark: '#4a4e58', light: '#8a8e98', cap: '#ffd23b', capShade: '#141414', capStripe: true },
    alt: { style: 'container', base: '#c83a2a', variants: ['#c83a2a', '#2a6ac8', '#2a9a5a', '#e88a1a', '#8a3aa8', '#d8c82a'] },
    oneway: { style: 'girder', base: '#ffc81e', dark: '#8a6a0a' },
    water: 'rgba(20,60,120,0.6)', waterTop: '#80c0ff',
  },
  koomapatti: {
    name: 'Koomapatti', sky: ['#5ac8f0', '#e0f8d0'], bgm: 'harbour_mass',
    solid: { style: 'earth', base: '#7a4a2a', dark: '#5a3418', light: '#9a6a3a', cap: '#3bae4b', capShade: '#1f7a2f' },
    alt: { style: 'brick', base: '#a0502a', dark: '#6a2a12', light: '#b8643a', mortar: '#5a2a12' },
    oneway: { style: 'branch', base: '#6b4a2a', light: '#8a6a3a', leaf: '#3bae4b' },
    water: 'rgba(40,150,120,0.55)', waterTop: '#c0ffd8',
  },
  fortress: {
    name: "Salt Baron's Fortress", sky: ['#1a0a2a', '#5a2a3a'], bgm: 'harbour_mass',
    solid: { style: 'steel', base: '#3a3a4a', dark: '#1a1a24', light: '#5a5a6a', accent: '#d4a017', cap: '#8a8a9a', capShade: '#2a2a34' },
    alt: { style: 'saltblock', base: '#e8e8f0', dark: '#a8a8b8', light: '#ffffff' },
    oneway: { style: 'girder', base: '#8a8a9a', dark: '#3a3a4a' },
    water: 'rgba(120,20,40,0.55)', waterTop: '#ff6080',
  },
};

const VARIANTS = 4;

/** Pre-renders every tile style for a biome into small canvases. */
export class Tileset {
  constructor(biomeId) {
    this.id = BIOMES[biomeId] ? biomeId : 'uppalam';
    this.biome = BIOMES[this.id];
    this.tiles = { solid: [], alt: [], oneway: [] };
    for (const slot of ['solid', 'alt', 'oneway']) {
      const pal = this.biome[slot];
      const n = slot === 'oneway' ? 1 : (pal.variants ? pal.variants.length : VARIANTS);
      for (let v = 0; v < n; v++) {
        const cv = document.createElement('canvas');
        cv.width = 16; cv.height = 16;
        STYLES[pal.style](cv.getContext('2d'), pal, v);
        this.tiles[slot].push(cv);
      }
    }
  }

  /** Draw tile `ch` at screen (sx,sy); `exposedTop` adds the biome's surface crust. */
  draw(ctx, ch, tx, ty, sx, sy, exposedTop) {
    const def = TILE_DEFS[ch];
    if (!def || !def.slot) return;
    const list = this.tiles[def.slot];
    const v = list.length > 1 ? Math.floor(hash2(tx, ty, 3) * list.length) : 0;
    ctx.drawImage(list[v], sx, sy);
    if (exposedTop && def.slot === 'solid') {
      const p = this.biome.solid;
      if (p.capStripe) {
        for (let x = 0; x < 16; x += 4) { ctx.fillStyle = ((tx * 4 + x) / 4) % 2 ? p.cap : p.capShade; ctx.fillRect(sx + x, sy, 4, 3); }
      } else {
        ctx.fillStyle = p.cap; ctx.fillRect(sx, sy, 16, 3);
        ctx.fillStyle = p.capShade; ctx.fillRect(sx, sy + 3, 16, 1);
        if (hash2(tx, ty, 8) > 0.5) ctx.fillRect(sx + Math.floor(hash2(tx, 1, 9) * 12), sy + 4, 3, 1);
      }
    }
  }

  drawWater(ctx, sx, sy, t, surface) {
    ctx.fillStyle = this.biome.water;
    ctx.fillRect(sx, sy, 16, 16);
    if (surface) {
      ctx.fillStyle = this.biome.waterTop;
      for (let x = 0; x < 16; x += 2) {
        const h = Math.round(1 + Math.sin(t * 3 + (sx + x) * 0.35));
        ctx.fillRect(sx + x, sy + 1 + h, 2, 1);
      }
    }
  }

  drawWind(ctx, sx, sy, t, dir, tx, ty) {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    const phase = ((t * 60 * dir + hash2(tx, ty) * 16) % 16 + 16) % 16;
    ctx.fillRect(sx + Math.floor(phase), sy + 4 + Math.floor(hash2(ty, tx) * 8), 5, 1);
  }
}
