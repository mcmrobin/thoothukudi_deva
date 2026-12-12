// ─────────────────────────────────────────────────────────────────────────────
//  spriteAtlas.js — procedural pixel art. Every sprite is either a palette-
//  indexed ASCII bitmap or a tiny draw function, rendered once to an offscreen
//  canvas. To add a sprite: add an entry to BITMAPS or PAINTERS. No image files.
// ─────────────────────────────────────────────────────────────────────────────

export const PALETTE = {
  k: '#141414', K: '#3a3a4a', s: '#b06a3b', S: '#84492a', w: '#f8f8f8', g: '#c4c8d8',
  G: '#8a8f9e', t: '#d42a2a', r: '#8a1a1a', y: '#ffd23b', o: '#ff8a1e', b: '#7b4a22',
  B: '#3d2410', c: '#6fe8ff', n: '#2fae4f', N: '#0d4f22', u: '#2a4fd8', U: '#16297a',
  p: '#ff8fb0', z: '#f3e2b3', Z: '#c9b080', m: '#ffe27a', M: '#d4a017', x: '#e04020',
  v: '#9a5ad8', e: '#ff3030', a: '#6a6a7a',
};

// 'L' = checkered lungi (procedural 2x2 check)
const LUNGI_A = '#2a5fd0', LUNGI_B = '#e8f0ff';

const PLAYER_HEAD = [
  '......kkkkk.....',
  '.....kkkkkkk....',
  '.....ksssssss...',
  '.....skcckcck...',
  '.....ksssssssk..',
  '.....skkkkkkk...',
  '......sssssS....',
  '.......SSS......',
];
const PLAYER_BODY = [
  '....tywwwwwww...',
  '....ytwwwwwwws..',
  '....tywwgwwwws..',
  '.....swwwwwwws..',
  '.....LLLLLLLL...',
  '.....LLLLLLLL...',
];

const BITMAPS = {
  player_idle: [...PLAYER_HEAD, ...PLAYER_BODY, '......SS..SS....', '.....bbb..bbb...'],
  player_run1: [...PLAYER_HEAD, ...PLAYER_BODY, '.....SS....SS...', '....bbb....bbb..'],
  player_run2: [...PLAYER_HEAD, ...PLAYER_BODY, '.......SSSS.....', '.......bbbb.....'],
  player_jump: [...PLAYER_HEAD,
    '....tywwwwwwws..', '....ytwwwwwwwws.', '....tywwgwwww.s.', '.....wwwwwwww...',
    '.....LLLLLLLL...', '....LLLLLLLLLL..', '....SS......SS..', '....bb......bb..'],
  player_punch: [...PLAYER_HEAD,
    '....tywwwwwww...', '....ytwwwwwwwsss', '....tywwgwwwwsss', '.....swwwwwww...',
    '.....LLLLLLLL...', '.....LLLLLLLL...', '.....SS....SS...', '....bbb....bbb..'],

  goat_1: [
    '................', '................', '................', '............G.G.',
    '...........GwwG.', '...........wwkw.', '..........wwwwwz', '..wwwwwwwwwwwzz.',
    '.wwwwwwwwwwww...', '.gwwwwwwwwwwg...', '..wwwwwwwwwww...', '..gwwwgwwwwgw...',
    '..gg.gg...gg.g..', '..GG.GG...GG.G..', '..GG.GG...GG.G..', '..kk.kk...kk.k..'],
  goat_2: [
    '................', '................', '................', '............G.G.',
    '...........GwwG.', '...........wwkw.', '..........wwwwwz', '..wwwwwwwwwwwzz.',
    '.wwwwwwwwwwww...', '.gwwwwwwwwwwg...', '..wwwwwwwwwww...', '..gwwwgwwwwgw...',
    '...gg.gg.gg.gg..', '...GG.GG.GG.GG..', '...GG.GG.GG.GG..', '...kk.kk.kk.kk..'],

  gull_1: [
    '................', '..G.........G...', '..gG.......Gg...', '...gg.....gg....',
    '....gg...gg.....', '.....gwwwg.ww...', '....wwwwwwwwkoo.', '...Gwwwwwwwww...',
    '....wwwwwwww....', '......oo........', '................', '................',
    '................', '................', '................', '................'],
  gull_2: [
    '................', '................', '................', '................',
    '................', '......www..ww...', '....wwwwwwwwkoo.', '...Gwwwwwwwww...',
    '....gggwwgggg...', '...gg..oo...gg..', '..G.........G...', '................',
    '................', '................', '................', '................'],

  rowdy_1: [
    '......kkkk......', '.....kkkkkk.....', '.....ksssss.....', '.....sskssk.....',
    '.....ssssss.....', '.....skkkks.....', '......ssss......', '....rttttttr....',
    '...stttrttrts...', '...sttrtttrtsn..', '...s.ttrttr.sn..', '.....KKKKKK.....',
    '.....KKK.KKK....', '.....KK...KK....', '.....KK...KK....', '....bbb...bbb...'],
  rowdy_2: [
    '......kkkk......', '.....kkkkkk.....', '.....ksssss.....', '.....sskssk.....',
    '.....ssssss.....', '.....skkkks.....', '......ssss....n.', '....rttttttr.sn.',
    '...stttrttrtss..', '...sttrtttrt....', '...s.ttrttr.....', '.....KKKKKK.....',
    '.....KKK.KKK....', '.....KK...KK....', '.....KK...KK....', '....bbb...bbb...'],

  crab_1: [
    '................', '................', '................', '................',
    '................', '................', '..x..........x..', '.xxx........xxx.',
    '.x.x..k..k..x.x.', '..x...k..k...x..', '...xxxxxxxxxx...', '..xoooooooooox..',
    '.xooxoooooxooox.', '..xxxxxxxxxxxx..', '.x..x..x..x..x..', 'x..x..x..x..x..x'],
  crab_2: [
    '................', '................', '................', '................',
    '................', '................', '.x............x.', 'xxx..........xxx',
    'x.x...k..k...x.x', '.x....k..k....x.', '...xxxxxxxxxx...', '..xoooooooooox..',
    '.xooxoooooxooox.', '..xxxxxxxxxxxx..', '..x..x..x..x..x.', '.x..x..x..x..x..'],

  drone_1: [
    '................', '................', '..GGGG....GGGG..', '....K......K....',
    '....KKKKKKKK....', '...KggggggggK...', '...KgkkeekkgK...', '...KgkeeeekgK...',
    '...KggggggggK...', '....KKKKKKKK....', '.....K....K.....', '....KK....KK....',
    '................', '................', '................', '................'],
  drone_2: [
    '................', '................', '...GG......GG...', '....K......K....',
    '....KKKKKKKK....', '...KggggggggK...', '...KgkkeekkgK...', '...KgkeeeekgK...',
    '...KggggggggK...', '....KKKKKKKK....', '.....K....K.....', '....KK....KK....',
    '................', '................', '................', '................'],

  hare_1: [
    '................', '................', '................', '...........gg...',
    '...........gp...', '...........gg...', '..........ggg...', '..........gkgg..',
    '...gggggggggggp.', '..gggggggggggg..', '.wgggggggggggg..', '.wggggggggggg...',
    '..ggggggggggg...', '..gggg....ggg...', '..gg.......gg...', '.ggg......ggg...'],
  hare_2: [
    '................', '................', '..........gg....', '..........gp....',
    '..........gg....', '.........ggg....', '.........gkgg...', '..gggggggggggp..',
    '.wgggggggggggg..', '.wggggggggggg...', '..ggggggggggg...', '..gg.......gg...',
    '.gg.........gg..', 'gg...........gg.', '................', '................'],
};

/** Palette swaps: create variants without re-drawing. */
const RECOLORS = {
  elite_1: { from: 'drone_1', map: { g: 'M', K: 'B', e: 'c' } },
  elite_2: { from: 'drone_2', map: { g: 'M', K: 'B', e: 'c' } },
  // Sawyerpuram Samuel (player 2): orange shirt, green collar, plain dark-blue veshti
  ...Object.fromEntries(['idle', 'run1', 'run2', 'jump', 'punch'].map((f) => [`samuel_${f}`, { from: `player_${f}`, map: { w: 'o', g: 'x', t: 'n', y: 'N', L: 'U' } }])),
};

// ── procedural painters (16x16 unless size given) ────────────────────────────
const px = (c, col, x, y, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(x, y, w, h); };

const PAINTERS = {
  // ---------- pickups ----------
  macaroon(c) { // Gnanam / Ganesh bakery macaroon box
    px(c, '#d8b070', 2, 6, 12, 8); px(c, '#b08040', 2, 13, 12, 1); px(c, '#f0d090', 2, 6, 12, 1);
    px(c, '#d42a2a', 2, 9, 12, 2); px(c, '#ffffff', 5, 9, 6, 2);
    px(c, '#fff3dc', 4, 3, 3, 3); px(c, '#fff3dc', 9, 2, 3, 4); px(c, '#e8d0a8', 4, 5, 3, 1); px(c, '#e8d0a8', 9, 5, 3, 1);
    px(c, '#c98a3a', 5, 3, 1, 1); px(c, '#c98a3a', 10, 2, 1, 1);
  },
  parotta(c) { // poricha parotta + salna bowl
    px(c, '#e0e0e8', 1, 11, 14, 2); px(c, '#b0b0c0', 2, 13, 12, 1);
    px(c, '#e8b04a', 2, 7, 9, 4); px(c, '#c98a2a', 3, 8, 7, 1); px(c, '#fff0b0', 3, 7, 4, 1); px(c, '#c98a2a', 4, 10, 5, 1);
    px(c, '#8a4f1a', 10, 6, 5, 5); px(c, '#d06a20', 11, 7, 3, 2); px(c, '#ff8a1e', 11, 6, 2, 1);
    px(c, '#ffffff', 5, 4, 1, 2); px(c, '#ffffff', 8, 3, 1, 2);
  },
  oyster(c) { // Muyal Theevu pearl oyster
    px(c, '#7a6a8a', 2, 8, 12, 5); px(c, '#a898b8', 3, 7, 10, 2); px(c, '#5a4a6a', 2, 12, 12, 1);
    px(c, '#c8b8d8', 3, 4, 10, 3); px(c, '#9a8aaa', 4, 3, 8, 1);
    px(c, '#ffffff', 7, 8, 3, 3); px(c, '#e8e8ff', 7, 10, 3, 1); px(c, '#ffffff', 8, 7, 1, 1);
  },
  coffee(c) { // brass filter coffee + karupatti mittai
    px(c, '#c8962a', 3, 5, 6, 8); px(c, '#ffd23b', 4, 5, 1, 8); px(c, '#8a6418', 3, 12, 6, 1);
    px(c, '#c8962a', 2, 11, 9, 3); px(c, '#ffd23b', 2, 11, 9, 1);
    px(c, '#6a3a18', 4, 5, 4, 1); px(c, '#ffffff', 5, 2, 1, 2); px(c, '#ffffff', 7, 1, 1, 2);
    px(c, '#3d2410', 11, 9, 4, 4); px(c, '#6b3b1b', 12, 9, 2, 1);
  },
  // ---------- power-ups ----------
  singam(c) { // golden fist
    px(c, '#d4a017', 4, 4, 9, 8); px(c, '#ffe27a', 5, 4, 7, 2); px(c, '#ffe27a', 4, 6, 1, 4);
    px(c, '#a07010', 5, 7, 7, 1); px(c, '#a07010', 7, 4, 1, 3); px(c, '#a07010', 10, 4, 1, 3);
    px(c, '#d4a017', 6, 12, 5, 3); px(c, '#a07010', 6, 14, 5, 1); px(c, '#ffffff', 6, 5, 1, 1);
  },
  jetpack(c) { // modified TVS 50 turbo pack
    px(c, '#3a3a4a', 3, 3, 10, 9); px(c, '#d42a2a', 4, 4, 8, 6); px(c, '#ffd23b', 5, 5, 6, 1);
    px(c, '#c4c8d8', 4, 11, 3, 3); px(c, '#c4c8d8', 9, 11, 3, 3); px(c, '#ff8a1e', 5, 14, 1, 2); px(c, '#ff8a1e', 10, 14, 1, 2);
    px(c, '#ffffff', 5, 7, 6, 1); px(c, '#141414', 6, 8, 4, 1);
  },
  goli(c) { // goli soda bottle
    px(c, '#8fe0b0', 5, 4, 6, 10); px(c, '#bff6d8', 6, 5, 1, 8); px(c, '#4fae7f', 5, 13, 6, 1);
    px(c, '#8fe0b0', 6, 1, 4, 3); px(c, '#3a7fd0', 7, 2, 2, 2); px(c, '#ffffff', 7, 2, 1, 1);
    px(c, '#d42a2a', 5, 8, 6, 2);
  },
  chill(c) { // Koomapatti chill: neon coconut with cooling glass
    px(c, '#2fae4f', 3, 4, 10, 10); px(c, '#0d4f22', 3, 13, 10, 1); px(c, '#6fe878', 4, 4, 3, 2);
    px(c, '#141414', 4, 7, 8, 2); px(c, '#6fe8ff', 5, 7, 2, 1); px(c, '#6fe8ff', 9, 7, 2, 1);
    px(c, '#ff5fb0', 10, 1, 1, 4); px(c, '#ffffff', 10, 1, 1, 1);
  },
  // ---------- trophies (one per level) ----------
  trophy_salt(c) {
    px(c, '#ffe27a', 7, 1, 2, 2); px(c, '#ffd23b', 5, 3, 6, 3); px(c, '#ffffff', 6, 3, 2, 2);
    px(c, '#d4a017', 4, 6, 8, 4); px(c, '#ffe27a', 5, 6, 2, 3); px(c, '#a07010', 6, 10, 4, 2); px(c, '#d4a017', 4, 12, 8, 2);
  },
  trophy_crown(c) {
    px(c, '#d4a017', 2, 8, 12, 5); px(c, '#ffd23b', 2, 4, 2, 4); px(c, '#ffd23b', 7, 2, 2, 6); px(c, '#ffd23b', 12, 4, 2, 4);
    px(c, '#e8b04a', 4, 9, 8, 2); px(c, '#d42a2a', 7, 10, 2, 2); px(c, '#ffffff', 3, 8, 1, 1);
  },
  trophy_tin(c) {
    px(c, '#c8962a', 2, 5, 12, 9); px(c, '#ffd23b', 2, 4, 12, 2); px(c, '#d42a2a', 2, 8, 12, 3);
    px(c, '#ffffff', 4, 9, 8, 1); px(c, '#ffe27a', 3, 6, 2, 7);
  },
  trophy_pearl(c) {
    px(c, '#d4a017', 4, 11, 8, 3); px(c, '#ffd23b', 6, 9, 4, 2);
    px(c, '#f0f0ff', 4, 2, 8, 7); px(c, '#ffffff', 5, 3, 3, 3); px(c, '#c8c8e8', 9, 6, 2, 2);
  },
  trophy_oyster(c) {
    px(c, '#ffd23b', 2, 8, 12, 5); px(c, '#ffe27a', 3, 4, 10, 4); px(c, '#a07010', 2, 12, 12, 1);
    px(c, '#ffffff', 6, 6, 4, 4); px(c, '#6fe8ff', 7, 7, 1, 1);
  },
  trophy_compass(c) {
    px(c, '#d4a017', 2, 2, 12, 12); px(c, '#fff3dc', 3, 3, 10, 10); px(c, '#d42a2a', 7, 3, 2, 5);
    px(c, '#141414', 7, 8, 2, 5); px(c, '#d4a017', 7, 7, 2, 2); px(c, '#ffe27a', 2, 2, 12, 1);
  },
  trophy_wheel(c) {
    c.strokeStyle = '#d4a017'; c.lineWidth = 2; c.beginPath(); c.arc(8, 8, 5, 0, Math.PI * 2); c.stroke();
    px(c, '#ffd23b', 7, 0, 2, 16); px(c, '#ffd23b', 0, 7, 16, 2); px(c, '#a07010', 6, 6, 4, 4); px(c, '#ffe27a', 7, 7, 2, 2);
  },
  trophy_gate(c) {
    px(c, '#ffd23b', 3, 2, 10, 12); px(c, '#a07010', 5, 4, 2, 10); px(c, '#a07010', 9, 4, 2, 10);
    px(c, '#ffe27a', 3, 2, 10, 2); px(c, '#ffffff', 4, 3, 1, 1);
  },
  // ---------- door ----------
  door_closed(c) {
    px(c, '#5a3a1a', 1, 0, 14, 16); px(c, '#8a5a2a', 2, 1, 12, 15); px(c, '#6b4420', 7, 1, 2, 15);
    px(c, '#ffd23b', 10, 8, 2, 2); px(c, '#3d2410', 3, 4, 3, 1); px(c, '#3d2410', 10, 4, 3, 1);
  },
  door_open(c) {
    px(c, '#5a3a1a', 1, 0, 14, 16); px(c, '#141414', 2, 1, 12, 15); px(c, '#ffd23b', 3, 2, 10, 13);
    px(c, '#fff3a0', 5, 4, 6, 9); px(c, '#ffffff', 7, 6, 2, 5);
  },
  // ---------- hazards ----------
  cauldron_1(c) { // boiling salna cauldron
    px(c, '#2a2a30', 1, 8, 14, 7); px(c, '#4a4a55', 2, 9, 12, 1); px(c, '#141414', 3, 15, 2, 1); px(c, '#141414', 11, 15, 2, 1);
    px(c, '#d06a20', 2, 6, 12, 3); px(c, '#ff8a1e', 3, 6, 4, 1); px(c, '#ffb040', 9, 5, 2, 2);
    px(c, '#ffdd33', 5, 3, 1, 2); px(c, '#ff4020', 0, 9, 1, 3); px(c, '#ff4020', 15, 9, 1, 3);
  },
  cauldron_2(c) {
    px(c, '#2a2a30', 1, 8, 14, 7); px(c, '#4a4a55', 2, 9, 12, 1); px(c, '#141414', 3, 15, 2, 1); px(c, '#141414', 11, 15, 2, 1);
    px(c, '#d06a20', 2, 6, 12, 3); px(c, '#ff8a1e', 8, 6, 4, 1); px(c, '#ffb040', 4, 5, 2, 2);
    px(c, '#ffdd33', 10, 2, 1, 2); px(c, '#ff4020', 0, 9, 1, 3); px(c, '#ff4020', 15, 9, 1, 3);
  },
  cable_1(c) { // electrified harbour cable
    px(c, '#3a3a4a', 0, 7, 16, 2); px(c, '#6fe8ff', 2, 5, 1, 2); px(c, '#ffffff', 3, 4, 1, 1); px(c, '#6fe8ff', 9, 9, 1, 3); px(c, '#ffef5a', 12, 5, 1, 2);
    px(c, '#6fe8ff', 5, 8, 3, 1);
  },
  cable_2(c) {
    px(c, '#3a3a4a', 0, 7, 16, 2); px(c, '#6fe8ff', 6, 4, 1, 3); px(c, '#ffffff', 7, 3, 1, 1); px(c, '#6fe8ff', 13, 9, 1, 2); px(c, '#ffef5a', 1, 9, 1, 2);
    px(c, '#6fe8ff', 10, 8, 3, 1);
  },
  spikes(c) { // sea urchins & broken soda glass
    px(c, '#2a1a3a', 2, 11, 6, 5); px(c, '#2a1a3a', 9, 10, 6, 6);
    for (const [x, y] of [[1, 9], [4, 8], [7, 10], [3, 13], [9, 8], [12, 7], [15, 9], [11, 12]]) px(c, '#5a3a7a', x, y, 1, 2);
    px(c, '#8fe0b0', 5, 13, 2, 3); px(c, '#bff6d8', 13, 13, 2, 3); px(c, '#ffffff', 5, 13, 1, 1);
  },
  // ---------- projectiles / misc ----------
  soda_proj(c) { px(c, '#8fe0b0', 5, 6, 6, 4); px(c, '#bff6d8', 6, 6, 3, 1); px(c, '#3a7fd0', 11, 7, 2, 2); },
  enemy_soda(c) { px(c, '#2fae4f', 6, 5, 4, 6); px(c, '#0d4f22', 6, 10, 4, 1); px(c, '#ffffff', 7, 6, 1, 3); },
  flour_1(c) {
    px(c, '#f3e2b3', 3, 4, 10, 10); px(c, '#c9b080', 3, 13, 10, 1); px(c, '#ffffff', 4, 4, 3, 2);
    px(c, '#c9b080', 6, 2, 4, 2); px(c, '#d42a2a', 5, 8, 6, 2); px(c, '#ffffff', 6, 8, 4, 1);
    px(c, '#141414', 5, 6, 1, 1); px(c, '#141414', 10, 6, 1, 1);
  },
  flour_2(c) {
    px(c, '#f3e2b3', 3, 5, 10, 9); px(c, '#c9b080', 3, 13, 10, 1); px(c, '#ffffff', 4, 5, 3, 2);
    px(c, '#c9b080', 6, 3, 4, 2); px(c, '#d42a2a', 5, 9, 6, 2);
    px(c, '#141414', 5, 7, 1, 1); px(c, '#141414', 10, 7, 1, 1); px(c, '#ffffff', 1, 12, 1, 1); px(c, '#ffffff', 14, 11, 1, 1);
  },
  tray_1(c) {
    px(c, '#4a4a5a', 0, 9, 16, 4); px(c, '#8a8f9e', 0, 9, 16, 1); px(c, '#ff8a1e', 1, 10, 14, 2);
    px(c, '#e8b04a', 2, 7, 3, 2); px(c, '#e8b04a', 7, 7, 3, 2); px(c, '#e8b04a', 12, 7, 3, 2);
  },
  tray_2(c) {
    px(c, '#4a4a5a', 0, 9, 16, 4); px(c, '#8a8f9e', 0, 9, 16, 1); px(c, '#ffd23b', 1, 10, 14, 2);
    px(c, '#e8b04a', 2, 7, 3, 2); px(c, '#e8b04a', 7, 7, 3, 2); px(c, '#e8b04a', 12, 7, 3, 2); px(c, '#ff4020', 5, 5, 1, 2);
  },
  heart(c) { px(c, '#ff3b3b', 2, 3, 4, 3); px(c, '#ff3b3b', 9, 3, 4, 3); px(c, '#ff3b3b', 1, 5, 13, 3); px(c, '#ff3b3b', 3, 8, 9, 2); px(c, '#ff3b3b', 5, 10, 5, 2); px(c, '#ff3b3b', 7, 12, 1, 1); px(c, '#ffffff', 3, 4, 1, 1); },
  jet_overlay(c) { px(c, '#3a3a4a', 2, 8, 4, 6); px(c, '#d42a2a', 3, 9, 2, 3); px(c, '#c4c8d8', 2, 14, 4, 1); },
  fist_glow(c) { px(c, '#ffd23b', 0, 0, 6, 5); px(c, '#ffe27a', 1, 1, 4, 2); px(c, '#a07010', 1, 4, 4, 1); },
};

export class SpriteAtlas {
  constructor() {
    this.cache = new Map();
    this.flipCache = new Map();
    this.whiteCache = new Map();
  }

  build() {
    for (const name of Object.keys(BITMAPS)) this.cache.set(name, renderBitmap(BITMAPS[name]));
    for (const [name, rc] of Object.entries(RECOLORS)) this.cache.set(name, renderBitmap(BITMAPS[rc.from], rc.map));
    for (const [name, fn] of Object.entries(PAINTERS)) {
      const cv = makeCanvas(16, 16);
      fn(cv.getContext('2d'));
      this.cache.set(name, cv);
    }
    return this;
  }

  has(name) { return this.cache.has(name); }
  get(name) { return this.cache.get(name) || this.cache.get('heart'); }

  /** Register a sprite at runtime (mods): either ASCII rows or a draw fn. */
  register(name, source) {
    if (typeof source === 'function') { const cv = makeCanvas(16, 16); source(cv.getContext('2d')); this.cache.set(name, cv); }
    else this.cache.set(name, renderBitmap(source));
    this.flipCache.delete(name); this.whiteCache.delete(name);
  }

  flipped(name) {
    let f = this.flipCache.get(name);
    if (!f) {
      const src = this.get(name);
      f = makeCanvas(src.width, src.height);
      const c = f.getContext('2d');
      c.translate(src.width, 0); c.scale(-1, 1); c.drawImage(src, 0, 0);
      this.flipCache.set(name, f);
    }
    return f;
  }

  white(name, flip) {
    const key = name + (flip ? ':f' : '');
    let w = this.whiteCache.get(key);
    if (!w) {
      const src = flip ? this.flipped(name) : this.get(name);
      w = makeCanvas(src.width, src.height);
      const c = w.getContext('2d');
      c.drawImage(src, 0, 0);
      c.globalCompositeOperation = 'source-in';
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, w.width, w.height);
      this.whiteCache.set(key, w);
    }
    return w;
  }

  /** Draw with optional horizontal flip / white flash / alpha. */
  draw(ctx, name, x, y, { flip = false, flash = false, alpha = 1 } = {}) {
    const img = flash ? this.white(name, flip) : (flip ? this.flipped(name) : this.get(name));
    if (alpha !== 1) ctx.globalAlpha = alpha;
    ctx.drawImage(img, Math.round(x), Math.round(y));
    if (alpha !== 1) ctx.globalAlpha = 1;
  }
}

function makeCanvas(w, h) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  return cv;
}

function renderBitmap(rows, remap = null) {
  const cv = makeCanvas(16, 16);
  const c = cv.getContext('2d');
  rows.forEach((rowRaw, y) => {
    const row = rowRaw.padEnd(16, '.').slice(0, 16);
    for (let x = 0; x < 16; x++) {
      let ch = row[x];
      if (ch === '.') continue;
      if (remap && remap[ch]) ch = remap[ch];
      if (ch === 'L') c.fillStyle = (((x >> 1) + (y >> 1)) & 1) ? LUNGI_A : LUNGI_B;
      else c.fillStyle = PALETTE[ch] || '#ff00ff';
      c.fillRect(x, y, 1, 1);
    }
  });
  return cv;
}

export const SPRITE_NAMES = () => [...Object.keys(BITMAPS), ...Object.keys(RECOLORS), ...Object.keys(PAINTERS)];
export const _BITMAPS = BITMAPS; // exposed for automated sprite checks
