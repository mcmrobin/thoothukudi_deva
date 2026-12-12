// ─────────────────────────────────────────────────────────────────────────────
//  levelParser.js — ASCII grid + JSON metadata → runtime level description,
//  plus a reachability validator that proves the trophy and the door can be
//  reached with the player's real jump arc (and jetpack, once one is grabbed).
// ─────────────────────────────────────────────────────────────────────────────
import { TILE_DEFS, isTileChar } from '../graphics/tilesets.js';
import { getItemByChar, hazardChars } from '../entities/itemRegistry.js';
import { getEnemyByChar } from '../entities/enemyRegistry.js';
import { CONFIG } from '../config.js';

/**
 * Boss stages: insert a flat, one-screen arena before the right-hand wall and
 * move the exit door to the far end of it. The floor copies the level's last floor rows.
 */
function addBossArena(rows, width, W) {
  const H = rows.length;
  const solidEnd = (r) => { const ch = rows[r][width - 2]; return !!(TILE_DEFS[ch] && TILE_DEFS[ch].solid); };
  let floor = -1;
  for (let r = 1; r < H; r++) if (solidEnd(r) && !solidEnd(r - 1)) { floor = r; }
  if (floor < 1) return { rows, width, arena: null };
  const out = rows.map((row, r) => {
    const body = row.slice(0, width - 1).replace(/D/g, '.');
    let fill = r === 0 ? '.'.repeat(W) : (r >= floor ? '#'.repeat(W) : '.'.repeat(W));
    if (r === floor - 1) fill = fill.slice(0, W - 1) + 'D';
    return body + fill + row[width - 1];
  });
  return { rows: out, width: width + W, arena: { startCol: width - 1, width: W, standRow: floor - 1 } };
}

export const LEGEND = {
  '.': 'empty (space also works)',
  '#': 'solid ground (biome tile)', 'B': 'alt solid (bricks / salt blocks / containers)', '-': 'one-way platform (jump through, Down to drop)',
  ':': 'water / brine (swim)', '<': 'wind gust left', '>': 'wind gust right',
  'S': 'player start', 'T': 'level trophy (unlocks door)', 'D': 'exit door',
  'M': 'macaroon box 100', 'P': 'poricha parotta 250', 'O': 'pearl oyster 500', 'C': 'filter coffee 150',
  'W': 'Singam punch power-up', 'J': 'TVS 50 jetpack', 'G': 'goli soda launcher', 'K': 'Koomapatti chill mode',
  'F': 'boiling salna cauldron', '~': 'electrified cable', '^': 'sea urchins / broken glass',
  'g': 'goat', 's': 'seagull', 'r': 'rowdy', 'c': 'giant crab', 'h': 'hare', 'd': 'drone', 'e': 'elite drone', 'f': 'flour sack', 'y': 'baking tray',
};

/**
 * @param {{id,name,biome,map:string[]|string, ...meta}} def
 * @returns {{id,name,meta,width,height,tiles:string[],start,entities,errors,warnings}}
 */
export function parseLevel(def) {
  const errors = [], warnings = [];
  let rows = Array.isArray(def.map) ? def.map.slice() : String(def.map || '').split(/\r?\n/);
  rows = rows.map((r) => r.replace(/\s+$/, '').replace(/ /g, '.')).filter((r, i, a) => r.length > 0 || (i > 0 && i < a.length - 1));
  while (rows.length && rows[0].length === 0) rows.shift();
  while (rows.length && rows[rows.length - 1].length === 0) rows.pop();
  const height = rows.length;
  let width = rows.reduce((m, r) => Math.max(m, r.length), 0);
  if (!height || !width) errors.push('Map is empty.');
  if (rows.some((r) => r.length !== width)) warnings.push(`Rows have different lengths; padded to ${width} with empty space.`);
  let arena = null;
  if (def.boss && height && width) ({ rows, width, arena } = addBossArena(rows.map((r) => r.padEnd(width, '.')), width, def.arenaWidth || CONFIG.BOSS.arenaWidth));

  const tiles = [];
  const entities = [];
  let start = null;
  const counts = {};
  for (let ty = 0; ty < height; ty++) {
    let line = '';
    const row = rows[ty].padEnd(width, '.');
    for (let tx = 0; tx < width; tx++) {
      const ch = row[tx];
      counts[ch] = (counts[ch] || 0) + 1;
      if (ch === '.') { line += '.'; continue; }
      if (isTileChar(ch)) { line += ch; continue; }
      line += '.';
      if (ch === 'S') { if (start) warnings.push(`Extra start 'S' at ${tx},${ty} ignored.`); else start = { tx, ty }; continue; }
      const item = getItemByChar(ch);
      if (item) { entities.push({ kind: 'item', def: item, tx, ty }); continue; }
      const enemy = getEnemyByChar(ch);
      if (enemy) { entities.push({ kind: 'enemy', def: enemy, tx, ty }); continue; }
      warnings.push(`Unknown char '${ch}' at ${tx},${ty} treated as empty.`);
    }
    tiles.push(line);
  }
  if (!start) errors.push("No player start 'S'.");
  if (!counts.T) errors.push("No trophy 'T'.");
  if (!counts.D) errors.push("No exit door 'D'.");
  if ((counts.D || 0) > 1) warnings.push('More than one door: any of them works.');

  const { map, ...meta } = def;
  meta.biome = meta.biome || 'uppalam';
  if (arena) meta.arena = arena;
  return { id: def.id || 'custom', name: def.name || 'Custom Level', meta, width, height, tiles, start: start || { tx: 1, ty: 1 }, entities, errors, warnings };
}

/** Parse a pasted ASCII block. Optional first line: `{"name":"..","biome":".."}` JSON header. */
export function parseAscii(text, metaOverride = {}) {
  let lines = String(text).split(/\r?\n/);
  let meta = {};
  const first = lines.findIndex((l) => l.trim().length);
  if (first >= 0 && lines[first].trim().startsWith('{')) {
    try { meta = JSON.parse(lines[first]); lines = lines.slice(first + 1); }
    catch { /* not JSON; treat as map */ }
  }
  return parseLevel({ id: 'custom', name: 'Custom Level', biome: 'uppalam', trophyName: 'Custom Trophy', trophySprite: 'trophy_salt', goal: 'Get the trophy, reach the door!', ...meta, ...metaOverride, map: lines });
}

// ── Reachability validator ──────────────────────────────────────────────────
// Player ≈ one tile. From a standing cell it can walk, fall, or jump up to
// 3 tiles high with limited horizontal reach (matches CONFIG.PHYSICS jump arc).
// Once a jetpack 'J' is touched, every open cell adjacent to a reached cell is reachable.
const JUMP_REACH = { 1: 4, 2: 3, 3: 2 };

export function validateLevel(parsed) {
  const errors = [...parsed.errors], warnings = [...parsed.warnings];
  const { width: W, height: H, tiles } = parsed;
  if (errors.length) return { ok: false, errors, warnings, touched: new Set() };

  const hazards = new Set();
  const hz = new Set(hazardChars());
  const itemAt = new Map();
  for (const e of parsed.entities) {
    if (e.kind !== 'item') continue;
    if (hz.has(e.def.char)) hazards.add(e.ty * W + e.tx);
    else itemAt.set(e.ty * W + e.tx, e.def);
  }
  const tile = (x, y) => (y < 0 ? '.' : (y >= H ? '.' : (x < 0 || x >= W ? '#' : tiles[y][x])));
  const solid = (x, y) => !!(TILE_DEFS[tile(x, y)] || {}).solid;
  const oneWay = (x, y) => !!(TILE_DEFS[tile(x, y)] || {}).oneWay;
  const water = (x, y) => !!(TILE_DEFS[tile(x, y)] || {}).water;
  const open = (x, y) => x >= 0 && x < W && y >= -2 && y < H && !solid(x, y) && !hazards.has(y * W + x);
  const standing = (x, y) => open(x, y) && y >= 0 && (solid(x, y + 1) || oneWay(x, y + 1) || water(x, y));

  const touched = new Set();
  const touch = (x, y) => { if (y >= 0 && y < H) touched.add(y * W + x); };
  const seen = new Set();
  const queue = [];
  const push = (x, y, jet) => {
    const k = `${x},${y},${jet ? 1 : 0}`;
    if (seen.has(k)) return;
    seen.add(k); queue.push([x, y, jet]); touch(x, y);
  };
  const fall = (x, y, jet) => { // drop from (x,y) until standing
    for (let yy = y; yy < H; yy++) {
      if (!open(x, yy)) return;
      touch(x, yy);
      if (standing(x, yy)) { push(x, yy, jet || hasJet(x, yy)); return; }
    }
  };
  const hasJet = (x, y) => { const d = itemAt.get(y * W + x); return !!(d && d.id === 'jetpack'); };

  const s = parsed.start;
  if (!open(s.tx, s.ty)) errors.push('Player start is inside a wall or hazard.');
  fall(s.tx, s.ty, false);
  if (!queue.length) push(s.tx, s.ty, false);

  while (queue.length) {
    const [x, y, jetIn] = queue.shift();
    const jet = jetIn || hasJet(x, y);
    if (jet || water(x, y)) { // flying or swimming: move freely through open cells
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (ny >= 0 && open(nx, ny) && (jet || water(nx, ny) || standing(nx, ny) || dy < 0)) push(nx, ny, jet);
      }
    }
    if (!standing(x, y) && !jet) { fall(x, y, jet); continue; }
    // walk / step off ledge
    for (const dir of [-1, 1]) if (open(x + dir, y)) { touch(x + dir, y); if (standing(x + dir, y)) push(x + dir, y, jet); else fall(x + dir, y, jet); }
    // drop through one-way platform below
    if (oneWay(x, y + 1)) fall(x, y + 2, jet);
    // jumps
    const inWater = water(x, y);
    for (let h = 1; h <= 3; h++) {
      let clear = true;
      for (let k = 1; k <= h; k++) if (!open(x, y - k)) { clear = false; break; }
      if (!clear) break;
      touch(x, y - h);
      if (standing(x, y - h)) push(x, y - h, jet);
      if (inWater && h === 1) push(x, y - 1, jet);
      for (const dir of [-1, 1]) {
        for (let d = 1; d <= JUMP_REACH[h]; d++) {
          const nx = x + dir * d, ny = y - h;
          if (!open(nx, ny)) break;
          touch(nx, ny);
          if (standing(nx, ny)) push(nx, ny, jet); else fall(nx, ny + 1, jet);
        }
      }
    }
  }

  const find = (ch) => parsed.entities.filter((e) => e.def.char === ch);
  const trophies = find('T'), doors = find('D');
  const reached = (e) => touched.has(e.ty * W + e.tx);
  if (!trophies.some(reached)) errors.push('Trophy T is NOT reachable from the start.');
  if (!doors.some(reached)) errors.push('Exit door D is NOT reachable.');
  const missed = parsed.entities.filter((e) => e.kind === 'item' && !hz.has(e.def.char) && e.def.kind !== 'door' && e.def.kind !== 'trophy' && !reached(e));
  if (missed.length) warnings.push(`${missed.length} pickup(s) may be unreachable: ${missed.slice(0, 6).map((e) => `${e.def.char}@${e.tx},${e.ty}`).join(' ')}`);

  return {
    ok: errors.length === 0, errors, warnings, touched,
    stats: { width: W, height: H, enemies: parsed.entities.filter((e) => e.kind === 'enemy').length, items: parsed.entities.filter((e) => e.kind === 'item').length },
  };
}

/** Debug helper: ASCII picture of reachable cells (used by tools/tests). */
export function reachabilityMap(parsed, result) {
  return parsed.tiles.map((row, y) => [...row].map((ch, x) => (result.touched.has(y * parsed.width + x) && ch === '.' ? '·' : ch)).join('')).join('\n');
}
