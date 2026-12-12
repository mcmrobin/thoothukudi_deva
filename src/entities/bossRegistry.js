// ─────────────────────────────────────────────────────────────────────────────
//  bossRegistry.js — end-of-stage bosses. Each one calls out a bad civic habit
//  (the behaviour, never a community, faith, party or real person).
//
//  A level opts in with `boss: 'flex'` in campaign.js; the parser then adds a
//  one-screen arena before the exit door. In the arena Deva has hearts
//  (CONFIG.BOSS.playerHearts) instead of dying in one touch, can slap without
//  the Singam power-up, and the door stays shut until the boss is beaten.
//
//  registerBoss({
//    id, name, hp, w, h,
//    init(b, world), update(b, dt, world), render(ctx, b, world, cx, cy),
//    vulnerable(b)        → can slaps hurt it right now?
//    objective(b)         → short line for the HUD banner
//    shieldHint           → toast when a slap bounces off
//    hitObj(b, world, box, by) → a slap / soda hit something in the arena? (return true)
//    touchObj(b, world, o)     → player walked into an arena object (o.touch = true)
//    harmless(b)          → body contact does not hurt (e.g. dizzy)
//    onDamaged(b, world)
//    win: { sound, title, tamil: [...lines], note: [...lines] }   shown after victory
//  })
// ─────────────────────────────────────────────────────────────────────────────
import { CONFIG } from '../config.js';
import { bus, Events } from '../eventBus.js';
import { moveBody, aabb } from '../engine/physics.js';

const BOSSES = new Map();
export function registerBoss(def) { BOSSES.set(def.id, def); }
export const getBoss = (id) => BOSSES.get(id);

const T = CONFIG.VIEW.TILE;
const G = () => CONFIG.PHYSICS.gravity;
const px = (c, col, x, y, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };

function fall(b, dt, world) {
  b.vy = Math.min(b.vy + G() * dt, CONFIG.PHYSICS.maxFall);
  moveBody(b, dt, world);
}
function keepInArena(b, world) {
  const A = world.arena;
  if (b.x < A.x0 + 2) { b.x = A.x0 + 2; b.dir = 1; }
  if (b.x + b.w > A.x1 - 2) { b.x = A.x1 - 2 - b.w; b.dir = -1; }
}
/** Lob a projectile at (tx) so it lands there after `flight` seconds. */
function lob(world, b, tx, flight, extra) {
  const g = 520, x = b.x + b.w / 2 - 4, y = b.y + 4;
  world.spawnProjectile({ owner: 'enemy', x, y, w: 8, h: 6, vx: (tx - x) / flight, vy: -g * flight / 2 - 20, gravity: g, life: 4, ...extra });
}

// ── 1. FLEX BANNER BOSS ─────────────────────────────────────────────────────
// Giant printed flex boards for birthdays, weddings, festivals and film
// releases block footpaths, hide traffic signs and end up as plastic waste.
const BANNER_TEXT = [
  { top: 'HAPPY', bottom: 'B\'DAY', bg: '#ff5fb0' },
  { top: 'WEDDING', bottom: 'WISHES', bg: '#ffd23b' },
  { top: 'GRAND', bottom: 'WELCOME', bg: '#6fe8ff' },
];

registerBoss({
  id: 'flex', name: 'FLEX BANNER BOSS', hp: 6, w: 22, h: 30,
  shieldHint: 'BREAK THE BANNERS FIRST!',
  vulnerable: (b) => !b.objs.some((o) => o.alive),
  objective(b) {
    const n = b.objs.filter((o) => o.alive).length;
    return n ? `SMASH THE FLEX BANNERS! ${n} LEFT` : 'BANNERS DOWN! NOW SLAP HIM!';
  },
  init(b, world) {
    const A = world.arena;
    b.x = A.x0 + 6 * T; b.y = A.floorY - b.h;
    b.cool = 2.2; b.chargeCool = 2; b.windup = 0; b.charge = 0;
    // banners stand behind the boss: jump over him to reach them
    b.objs = [10, 13, 16].map((col, i) => ({ x: A.x0 + col * T - 2, y: A.floorY - 30, w: 18, h: 30, hp: 2, alive: true, flash: 0, ...BANNER_TEXT[i] }));
  },
  update(b, dt, world) {
    const p = world.player, exposed = this.vulnerable(b);
    for (const o of b.objs) o.flash = Math.max(0, o.flash - dt);
    if (b.stun > 0) { b.vx *= 0.85; fall(b, dt, world); keepInArena(b, world); return; }
    const dx = (p.x + p.w / 2) - (b.x + b.w / 2), dy = p.y - b.y;
    b.chargeCool -= dt; b.cool -= dt;
    if (b.charge > 0) { b.charge -= dt; b.vx = b.dir * 135; }
    else if (b.windup > 0) { b.windup -= dt; b.vx = 0; if (b.windup <= 0) b.charge = 0.55; }
    else {
      b.dir = dx < 0 ? -1 : 1;
      b.vx = b.dir * (exposed ? 40 : 28);
      if (Math.abs(dx) < 46 && Math.abs(dy) < 24 && b.chargeCool <= 0 && p.alive) { b.windup = 0.55; b.chargeCool = exposed ? 2.4 : 3.2; }
      else if (b.cool <= 0 && p.alive) {
        // throws a rolled-up flex banner
        lob(world, b, p.x + p.w / 2 + p.vx * 0.3, 0.95, { color: '#f0f0f8', roll: true });
        b.cool = exposed ? 1.9 : 2.7; b.throwT = 0.3;
      }
    }
    b.throwT = Math.max(0, (b.throwT || 0) - dt);
    fall(b, dt, world);
    keepInArena(b, world);
  },
  hitObj(b, world, box) {
    for (const o of b.objs) {
      if (!o.alive || !aabb(box, o)) continue;
      o.hp--; o.flash = 0.15;
      world.particles.emit('sparks', o.x + o.w / 2, o.y + 10, { count: 6 });
      if (o.hp <= 0) {
        o.alive = false;
        world.particles.emit('confetti', o.x + o.w / 2, o.y + 8);
        world.camera.shake(0.25);
        world.session.award(200, o.x + o.w / 2, o.y, { combo: true });
      }
      return true;
    }
    return false;
  },
  render(ctx, b, world, cx, cy) {
    for (const o of b.objs) {
      if (!o.alive) continue;
      const x = Math.round(o.x - cx), y = Math.round(o.y - cy);
      px(ctx, '#5a3a1a', x + 2, y + 16, 2, 14); px(ctx, '#5a3a1a', x + o.w - 4, y + 16, 2, 14); // bamboo legs
      px(ctx, o.flash > 0 ? '#ffffff' : o.bg, x, y, o.w, 18);
      px(ctx, '#141414', x, y, o.w, 1); px(ctx, '#141414', x, y + 17, o.w, 1);
      // generic smiley face, never a real person
      px(ctx, '#ffe0b0', x + 2, y + 4, 6, 6); px(ctx, '#141414', x + 3, y + 6, 1, 1); px(ctx, '#141414', x + 6, y + 6, 1, 1); px(ctx, '#141414', x + 4, y + 8, 2, 1);
      px(ctx, '#ffffff', x + 9, y + 4, 8, 2); px(ctx, '#ffffff', x + 9, y + 8, 7, 2); px(ctx, '#ffffff', x + 2, y + 12, 14, 3);
      if (o.hp < 2) { px(ctx, '#141414', x + 5, y + 2, 1, 6); px(ctx, '#141414', x + 6, y + 8, 1, 6); px(ctx, '#141414', x + 12, y + 6, 1, 5); } // torn
    }
    const x = Math.round(b.x - cx), y = Math.round(b.y - cy), f = b.dir < 0;
    const fl = b.flash > 0, warn = b.windup > 0 && Math.floor(b.windup * 16) % 2;
    const col = (c) => (fl || warn ? '#ffffff' : c);
    // a walking roll of flex: banner body with arms, holding a frame overhead
    px(ctx, col('#2a2a2a'), x + 4, y + 26, 5, 4); px(ctx, col('#2a2a2a'), x + 13, y + 26, 5, 4); // feet
    px(ctx, col('#e8e8f0'), x + 2, y + 6, 18, 21);  // banner body
    px(ctx, col('#d42a2a'), x + 2, y + 10, 18, 3); px(ctx, col('#1a3a8a'), x + 2, y + 20, 18, 3);
    px(ctx, col('#141414'), x + 2, y + 6, 18, 1); px(ctx, col('#141414'), x + 2, y + 26, 18, 1);
    // angry eyes
    px(ctx, '#141414', x + (f ? 5 : 9), y + 14, 3, 2); px(ctx, '#141414', x + (f ? 11 : 15) - 2, y + 14, 3, 2);
    px(ctx, '#141414', x + (f ? 4 : 8), y + 13, 4, 1); px(ctx, '#141414', x + (f ? 10 : 14) - 2, y + 13, 4, 1);
    px(ctx, '#141414', x + 7, y + 18, 8, 1);
    // arms + a frame held overhead (or thrown)
    px(ctx, col('#c98a5a'), x, y + 12, 2, 8); px(ctx, col('#c98a5a'), x + 20, y + 12, 2, 8);
    if (!b.throwT) { px(ctx, col('#8a5a2a'), x - 2, y - 2, 26, 8); px(ctx, col('#ffd23b'), x, y, 22, 4); }
    if (!this.vulnerable(b)) { // shield while banners stand
      ctx.globalAlpha = 0.28 + 0.12 * Math.sin(world.time * 8);
      ctx.strokeStyle = '#6fe8ff'; ctx.lineWidth = 1; ctx.strokeRect(x - 4.5, y - 5.5, b.w + 9, b.h + 9);
      ctx.globalAlpha = 1;
    }
  },
  win: {
    sound: 'BOSS_FLEX_WIN', title: 'FLEX BANNER BOSS DEFEATED!',
    tamil: ['வாழ்த்து சொல்லுங்க,', 'வழியை மறைக்காதீங்க!'],
    note: ['BIG FLEX BANNERS BLOCK FOOTPATHS AND', 'TRAFFIC SIGNS, THEN TURN INTO PLASTIC WASTE.'],
  },
});

// ── 2. LITTER & SPIT BOSS ───────────────────────────────────────────────────
// Throws rubbish everywhere and spits on the street. Clean up every pile and he
// gets dizzy: that is when slaps land.
registerBoss({
  id: 'litter', name: 'LITTER & SPIT BOSS', hp: 6, w: 18, h: 26,
  shieldHint: 'CLEAN UP THE LITTER FIRST!',
  vulnerable: (b) => b.state === 'dizzy',
  harmless: (b) => b.state === 'dizzy',
  objective(b) {
    const n = b.objs.filter((o) => o.alive).length + b.inFlight;
    if (b.state === 'dizzy') return 'HE IS DIZZY! SLAP HIM!';
    return n ? `CLEAN UP THE LITTER! ${n} LEFT` : 'DODGE THE SPIT!';
  },
  init(b, world) {
    const A = world.arena;
    b.x = A.x0 + 14 * T; b.y = A.floorY - b.h;
    b.state = 'throw'; b.round = 0; b.toThrow = 3; b.cool = 1.2; b.inFlight = 0; b.slaps = 0; b.objs = [];
  },
  startThrow(b) { b.state = 'throw'; b.round++; b.toThrow = Math.min(3 + b.round, 5); b.cool = 0.8; b.slaps = 0; },
  update(b, dt, world) {
    const p = world.player, A = world.arena;
    if (b.stun > 0) { b.vx *= 0.85; fall(b, dt, world); keepInArena(b, world); return; }
    const dx = (p.x + p.w / 2) - (b.x + b.w / 2);
    b.cool -= dt; b.mouthT = Math.max(0, (b.mouthT || 0) - dt);
    const piles = b.objs.filter((o) => o.alive).length;
    if (b.state === 'throw') {
      b.vx = 0; b.dir = dx < 0 ? -1 : 1;
      if (b.cool <= 0 && b.toThrow > 0) {
        b.toThrow--; b.cool = 0.5; b.inFlight++; b.mouthT = 0.25;
        // land somewhere in the arena, away from the boss's feet
        let tx = A.x0 + 24 + Math.random() * (A.x1 - A.x0 - 64);
        if (Math.abs(tx - b.x) < 30) tx = (tx + 120 - A.x0) % (A.x1 - A.x0 - 48) + A.x0 + 24;
        lob(world, b, tx, 0.9, { color: '#2a2a2a', bag: true, onLand: (pr, w) => {
          b.inFlight = Math.max(0, b.inFlight - 1);
          const x = Math.max(A.x0 + 4, Math.min(A.x1 - 16, pr.x - 2));
          b.objs.push({ x, y: A.floorY - 7, w: 12, h: 7, alive: true, touch: true, kind: Math.random() < 0.5 ? 'bag' : 'cups' });
          w.particles.emit('landDust', pr.x, A.floorY, { count: 5 });
        } });
      }
      if (b.toThrow <= 0 && b.cool <= 0) { b.state = 'spit'; b.cool = 1.2; }
    } else if (b.state === 'spit') {
      b.dir = dx < 0 ? -1 : 1;
      b.vx = b.dir * 22;
      if (Math.abs(dx) < 40) b.vx = -b.dir * 26; // keeps his distance
      if (b.cool <= 0 && p.alive) {
        b.cool = 1.6; b.mouthT = 0.3;
        world.spawnProjectile({ owner: 'enemy', x: b.x + (b.dir > 0 ? b.w : -5), y: b.y + 15, w: 5, h: 3, vx: b.dir * 115, vy: 0, gravity: 0, life: 2.6, color: '#a8d860', spit: true });
      }
      if (!piles && !b.inFlight) { b.state = 'dizzy'; b.dizzyT = 4.5; b.slaps = 0; b.vx = 0; bus.emit(Events.TOAST, { text: 'சுத்தமாச்சு! HE IS DIZZY!', color: '#6fe878', time: 1.6 }); }
    } else if (b.state === 'dizzy') {
      b.vx = 0; b.dizzyT -= dt;
      if (b.dizzyT <= 0) this.startThrow(b);
    }
    fall(b, dt, world);
    keepInArena(b, world);
  },
  touchObj(b, world, o) {
    o.alive = false;
    world.particles.emit('sparkle', o.x + 6, o.y + 2, { count: 8 });
    world.session.award(50, o.x + 6, o.y - 6, { combo: true });
  },
  onDamaged(b) {
    b.slaps++;
    if (b.slaps >= 2 && b.hp > 0) { b.stun = 0.5; this.startThrow(b); }
  },
  render(ctx, b, world, cx, cy) {
    for (const o of b.objs) {
      if (!o.alive) continue;
      const x = Math.round(o.x - cx), y = Math.round(o.y - cy);
      if (o.kind === 'bag') { px(ctx, '#2a2a2a', x + 1, y + 1, 10, 6); px(ctx, '#4a4a4a', x + 3, y, 4, 2); px(ctx, '#d42a2a', x + 8, y + 3, 3, 3); }
      else { px(ctx, '#e8e8f0', x, y + 3, 4, 4); px(ctx, '#e8e8f0', x + 6, y + 4, 5, 3); px(ctx, '#8a4f1a', x + 3, y + 5, 4, 2); px(ctx, '#ffd23b', x + 1, y + 4, 2, 1); }
      // stink lines
      if (Math.floor(world.time * 3 + o.x) % 2) px(ctx, '#a8d860', x + 4, y - 3, 1, 2);
    }
    const x = Math.round(b.x - cx), y = Math.round(b.y - cy), f = b.dir < 0;
    const fl = b.flash > 0, col = (c) => (fl ? '#ffffff' : c);
    px(ctx, col('#2a2a2a'), x + 3, y + 22, 5, 4); px(ctx, col('#2a2a2a'), x + 11, y + 22, 5, 4);
    px(ctx, col('#5a7a3a'), x + 2, y + 10, 14, 13); // grubby shirt
    px(ctx, col('#3a5a2a'), x + 2, y + 16, 14, 1);
    px(ctx, col('#b07448'), x + 4, y + 1, 10, 9);    // head
    px(ctx, col('#141414'), x + 4, y, 10, 2);
    px(ctx, '#141414', x + (f ? 5 : 9), y + 4, 2, 2); px(ctx, '#141414', x + (f ? 9 : 13) - 1, y + 4, 2, 2);
    px(ctx, b.mouthT ? '#d42a2a' : '#5a2a1a', x + (f ? 5 : 9), y + 7, 4, b.mouthT ? 2 : 1);
    px(ctx, col('#b07448'), x, y + 11, 2, 7); px(ctx, col('#b07448'), x + 16, y + 11, 2, 7);
    if (b.state === 'throw' && b.cool > 0.3) px(ctx, '#2a2a2a', f ? x - 4 : x + 16, y + 6, 6, 6); // bag in hand
    if (b.state === 'dizzy') { // circling stars
      for (let i = 0; i < 3; i++) { const a = world.time * 5 + i * 2.1; px(ctx, '#ffd23b', x + 9 + Math.cos(a) * 9, y - 4 + Math.sin(a) * 3, 2, 2); }
    }
  },
  win: {
    sound: 'BOSS_LITTER_WIN', title: 'LITTER & SPIT BOSS DEFEATED!', header: 'திருக்குறள் 12',
    tamil: ['துப்பார்க்குத் துப்பாய துப்பாக்கித்', 'துப்பார்க்குத் துப்பாய தூஉம் மழை.'],
    note: ['RAIN GROWS THE FOOD WE EAT, AND IS ITSELF', 'OUR DRINK. KEEP OUR STREETS CLEAN: NO', 'LITTERING, NO SPITTING IN PUBLIC.'],
  },
});
