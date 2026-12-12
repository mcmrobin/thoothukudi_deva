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
//    win: { sound, title, header, tamil: [kural lines], civic, note: [...] }   victory card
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
    sound: 'BOSS_FLEX_WIN', title: 'FLEX BANNER BOSS DEFEATED!', header: 'திருக்குறள் 978',
    tamil: ['பணியுமாம் என்றும் பெருமை சிறுமை', 'அணியுமாம் தன்னை வியந்து.'],
    civic: 'வாழ்த்து சொல்லுங்க, வழியை மறைக்காதீங்க!',
    note: ['TRUE GREATNESS IS HUMBLE; SMALLNESS SHOWS OFF.', 'BIG BANNERS BLOCK FOOTPATHS, THEN BECOME WASTE.'],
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
    tamil: ['துப்பார்க்குத் துப்பாய துப்பாக்கித் துப்பார்க்குத்', 'துப்பாய தூஉம் மழை.'],
    civic: 'குப்பை போடாதீங்க! பொது இடத்துல துப்பாதீங்க!',
    note: ['RAIN GROWS OUR FOOD AND IS ITSELF OUR DRINK.', 'KEEP STREETS CLEAN: NO LITTER, NO SPITTING.'],
  },
});

// ── shared helpers for stages 3–8 ───────────────────────────────────────────
/** Slap/soda against breakable arena objects (o.breakable, o.hp). */
function hitBreakables(b, world, box, onBreak) {
  for (const o of b.objs) {
    if (!o.alive || !o.breakable || o.hp <= 0 || !aabb(box, o)) continue;
    o.hp--; o.flash = 0.15;
    world.particles.emit('sparks', o.x + o.w / 2, o.y + 6, { count: 5 });
    if (o.hp <= 0) { onBreak(o); world.camera.shake(0.2); world.session.award(150, o.x + o.w / 2, o.y, { combo: true }); }
    return true;
  }
  return false;
}
const fadeFlash = (b, dt) => { for (const o of b.objs) o.flash = Math.max(0, (o.flash || 0) - dt); };
const say = (text, color = '#6fe878') => bus.emit(Events.TOAST, { text, color, time: 1.6 });
const face = (b, p) => { b.dir = (p.x + p.w / 2) < (b.x + b.w / 2) ? -1 : 1; };
/** Generic person sprite: shirt colour, optional prop drawer. */
function person(ctx, b, x, y, shirt, extra) {
  const f = b.dir < 0, fl = b.flash > 0, col = (c) => (fl ? '#ffffff' : c);
  const H = b.h;
  px(ctx, col('#2a2a2a'), x + 3, y + H - 4, 5, 4); px(ctx, col('#2a2a2a'), x + b.w - 8, y + H - 4, 5, 4);
  px(ctx, col(shirt), x + 2, y + 10, b.w - 4, H - 14);
  px(ctx, col('#b07448'), x + 4, y + 1, b.w - 8, 9);
  px(ctx, col('#141414'), x + 4, y, b.w - 8, 2);
  px(ctx, '#141414', x + (f ? 5 : b.w - 9), y + 4, 2, 2); px(ctx, '#141414', x + (f ? 8 : b.w - 6), y + 4, 2, 2);
  px(ctx, '#5a2a1a', x + (f ? 5 : b.w - 9), y + 7, 4, 1);
  px(ctx, col('#b07448'), x, y + 11, 2, 7); px(ctx, col('#b07448'), x + b.w - 2, y + 11, 2, 7);
  if (extra) extra(f, col);
  if (b.dizzy) for (let i = 0; i < 3; i++) { const a = performance.now() / 200 + i * 2.1; px(ctx, '#ffd23b', x + b.w / 2 + Math.cos(a) * 9, y - 4 + Math.sin(a) * 3, 2, 2); }
}
/** Rounds of "clear the hazards → dizzy → 2 slaps". */
const dizzyRules = {
  vulnerable: (b) => !!b.dizzy,
  onDamaged(b) { b.slaps = (b.slaps || 0) + 1; if (b.slaps >= 2 && b.hp > 0) { b.dizzy = 0; b.slaps = 0; b.stun = 0.5; this.nextRound(b); } },
};

// ── 3. PLASTIC BAG BOSS (bakery) ────────────────────────────────────────────
registerBoss({
  id: 'plastic', name: 'PLASTIC BAG BOSS', hp: 6, w: 20, h: 28, ...dizzyRules,
  shieldHint: 'CATCH THE PLASTIC BAGS FIRST!',
  harmless: (b) => !!b.dizzy,
  objective(b) {
    if (b.dizzy) return 'HE IS STUCK! SLAP HIM!';
    const n = b.objs.filter((o) => o.alive).length;
    return n ? `CATCH THE FLYING PLASTIC BAGS! ${n} LEFT` : 'DODGE THE BAGS!';
  },
  init(b, world) { const A = world.arena; b.x = A.x0 + 13 * T; b.y = A.floorY - b.h; b.round = 0; this.nextRound(b, world); },
  nextRound(b) { b.round++; b.toRelease = Math.min(2 + b.round, 5); b.cool = 0.6; b.throwCool = 2.2; },
  update(b, dt, world) {
    const A = world.arena, p = world.player;
    for (const o of b.objs) { // bags drift on the breeze
      if (!o.alive) continue;
      o.t += dt; o.x += o.vx * dt; o.y = o.baseY + Math.sin(o.t * 2 + o.ph) * 10;
      if (o.x < A.x0 + 2 || o.x > A.x1 - 14) o.vx = -o.vx;
    }
    if (b.stun > 0) { b.vx *= 0.85; fall(b, dt, world); keepInArena(b, world); return; }
    if (b.dizzy) { b.dizzy -= dt; b.vx = 0; if (b.dizzy <= 0) { b.dizzy = 0; this.nextRound(b); } fall(b, dt, world); return; }
    face(b, p); b.cool -= dt; b.throwCool -= dt;
    b.vx = b.dir * 24; if (Math.abs(p.x - b.x) < 50) b.vx = -b.dir * 30;
    if (b.toRelease > 0 && b.cool <= 0) {
      b.toRelease--; b.cool = 0.45;
      b.objs.push({ x: b.x + b.w / 2 - 6, y: 0, baseY: A.floorY - 26 - Math.random() * 38, w: 12, h: 10, vx: (Math.random() < 0.5 ? -1 : 1) * (20 + Math.random() * 25), t: 0, ph: Math.random() * 6, alive: true, touch: true });
    }
    if (b.throwCool <= 0 && p.alive) { // a bag that floats at you
      b.throwCool = 2.6;
      world.spawnProjectile({ owner: 'enemy', x: b.x + b.w / 2, y: b.y + 6, w: 8, h: 8, vx: b.dir * 60, vy: 10, gravity: 8, life: 4.5, color: '#e8e8f0', bag: true });
    }
    if (!b.toRelease && !b.objs.some((o) => o.alive)) { b.dizzy = 4.5; b.slaps = 0; b.objs = []; say('மஞ்சப்பை வந்தாச்சு! HE IS STUCK!'); }
    fall(b, dt, world); keepInArena(b, world);
  },
  touchObj(b, world, o) {
    o.alive = false;
    world.particles.emit('sparkle', o.x + 6, o.y + 4, { count: 8 });
    world.session.award(50, o.x + 6, o.y - 4, { combo: true });
    bus.emit(Events.FLOAT_TEXT, { x: o.x + 6, y: o.y - 12, text: 'மஞ்சப்பை!', color: '#ffd23b' });
  },
  render(ctx, b, world, cx, cy) {
    for (const o of b.objs) {
      if (!o.alive) continue;
      const x = Math.round(o.x - cx), y = Math.round(o.y - cy);
      px(ctx, '#f4f4fa', x + 1, y + 3, 10, 7); px(ctx, '#f4f4fa', x + 1, y, 3, 4); px(ctx, '#f4f4fa', x + 8, y, 3, 4);
      px(ctx, '#c8c8d8', x + 2, y + 8, 8, 1); px(ctx, '#d42a2a', x + 4, y + 5, 4, 2);
    }
    const x = Math.round(b.x - cx), y = Math.round(b.y - cy);
    person(ctx, b, x, y, '#d42a2a', (f, col) => { // arms full of plastic bags
      px(ctx, col('#f4f4fa'), f ? x - 6 : x + b.w, y + 12, 7, 8); px(ctx, col('#f4f4fa'), f ? x + b.w - 2 : x - 4, y + 14, 5, 6);
    });
    if (b.dizzy) { px(ctx, '#ffd23b', x - 2, y + 12, b.w + 4, 6); px(ctx, '#d4a020', x - 2, y + 14, b.w + 4, 1); } // wrapped in a மஞ்சப்பை
  },
  win: {
    sound: 'BOSS_PLASTIC_WIN', title: 'PLASTIC BAG BOSS DEFEATED!', header: 'திருக்குறள் 319',
    tamil: ['பிறர்க்கின்னா முற்பகல் செய்யின் தமக்கின்னா', 'பிற்பகல் தாமே வரும்.'],
    civic: 'மஞ்சப்பை எடுங்க, பிளாஸ்டிக் பையை விடுங்க!',
    note: ['HARM DONE TO OTHERS COMES BACK TO US.', 'PLASTIC BAGS CLOG DRAINS. CARRY A CLOTH BAG.'],
  },
});

// ── 4. WRONG-SIDE RIDER (SPIC Nagar beach road) ─────────────────────────────
registerBoss({
  id: 'rider', name: 'WRONG-SIDE RIDER', hp: 6, w: 26, h: 20, ...dizzyRules,
  shieldHint: 'GET A HELMET ON HIM FIRST!',
  harmless: (b) => b.state !== 'ride',
  objective(b) {
    if (b.dizzy) return 'HELMET ON! NOW SLAP HIM!';
    if (b.carry) return b.state === 'ride' ? 'JUMP OVER THE BIKE!' : 'PUT THE HELMET ON HIM, QUICK!';
    return 'GRAB THE HELMET!';
  },
  init(b, world) { const A = world.arena; b.x = A.x1 - b.w - 4; b.y = A.floorY - b.h; b.dir = -1; b.state = 'rev'; b.t = 1.6; b.passes = 0; b.carry = false; this.spawnHelmet(b, world); },
  nextRound(b, world) { b.state = 'rev'; b.t = 1.2; },
  spawnHelmet(b, world) {
    const A = world.arena;
    b.objs = [{ x: A.x0 + 24 + Math.random() * (A.x1 - A.x0 - 60), y: A.floorY - 10, w: 12, h: 10, alive: true, touch: true, kind: 'helmet' }];
  },
  update(b, dt, world) {
    const A = world.arena;
    if (b.stun > 0) { b.vx *= 0.85; fall(b, dt, world); keepInArena(b, world); return; }
    if (b.dizzy) { b.dizzy -= dt; b.vx = 0; if (b.dizzy <= 0) { b.dizzy = 0; b.helmet = false; this.nextRound(b, world); } fall(b, dt, world); return; }
    if (!b.carry && !b.objs.some((o) => o.alive)) this.spawnHelmet(b, world);
    b.t -= dt;
    if (b.state === 'rev' || b.state === 'stall') {
      b.vx = 0;
      if (Math.random() < 0.3) world.particles.emit('landDust', b.x + (b.dir > 0 ? 0 : b.w), b.y + b.h - 2, { count: 1 });
      if (b.t <= 0) { b.state = 'ride'; }
    } else if (b.state === 'ride') {
      b.vx = b.dir * 165;
      const atEnd = b.dir > 0 ? b.x + b.w >= A.x1 - 4 : b.x <= A.x0 + 4;
      b.passes += 0;
      if (!b.midDone && b.passes % 2 === 1 && Math.abs((b.x + b.w / 2) - (A.x0 + A.x1) / 2) < 6) { b.state = 'stall'; b.t = 2.4; b.midDone = true; say('BIKE STALLED!', '#ffd23b'); }
      if (atEnd) { b.passes++; b.midDone = false; b.dir = -b.dir; b.state = 'rev'; b.t = 1.1; world.camera.shake(0.15); }
    }
    fall(b, dt, world); keepInArena(b, world);
  },
  touchObj(b, world, o) { o.alive = false; b.carry = true; say('HELMET கிடைச்சுது!', '#ffd23b'); },
  onTouchBoss(b, world) {
    if (b.carry && b.state !== 'ride' && !b.dizzy) {
      b.carry = false; b.helmet = true; b.dizzy = 4.5; b.slaps = 0;
      world.particles.emit('sparkle', b.x + b.w / 2, b.y, { count: 10 });
      say('HELMET போட்டாச்சு! SAFETY FIRST!');
    }
  },
  render(ctx, b, world, cx, cy) {
    for (const o of b.objs) {
      if (!o.alive) continue;
      const x = Math.round(o.x - cx), y = Math.round(o.y - cy) + Math.round(Math.sin(world.time * 4));
      px(ctx, '#d42a2a', x + 1, y + 2, 10, 7); px(ctx, '#d42a2a', x + 3, y, 6, 2); px(ctx, '#6fe8ff', x + 6, y + 3, 5, 3); px(ctx, '#141414', x + 1, y + 9, 10, 1);
    }
    const x = Math.round(b.x - cx), y = Math.round(b.y - cy), f = b.dir < 0, fl = b.flash > 0;
    const col = (c) => (fl ? '#ffffff' : c);
    px(ctx, '#141414', x + 1, y + 14, 7, 6); px(ctx, '#141414', x + 18, y + 14, 7, 6);       // wheels
    px(ctx, '#8a8a9a', x + 3, y + 16, 3, 2); px(ctx, '#8a8a9a', x + 20, y + 16, 3, 2);
    px(ctx, col('#1a5a9a'), x + 4, y + 10, 18, 5); px(ctx, col('#2a2a2a'), x + 8, y + 8, 10, 3); // bike body + seat
    px(ctx, col('#c0c0c8'), f ? x + 2 : x + 22, y + 4, 2, 8);                                   // handlebar
    px(ctx, col('#5a7a3a'), x + 9, y - 2, 8, 10); px(ctx, col('#b07448'), x + 10, y - 9, 6, 7);  // rider
    px(ctx, '#141414', x + (f ? 10 : 14), y - 7, 2, 1);
    if (b.helmet) { px(ctx, '#d42a2a', x + 9, y - 11, 8, 4); px(ctx, '#6fe8ff', x + (f ? 9 : 14), y - 8, 3, 2); }
    else px(ctx, '#141414', x + 10, y - 10, 6, 2);
    if (b.state === 'rev' && Math.floor(b.t * 10) % 2) px(ctx, '#ffd23b', f ? x + 24 : x - 3, y + 12, 3, 3); // revving
    if (b.dizzy) for (let i = 0; i < 3; i++) { const a = world.time * 5 + i * 2.1; px(ctx, '#ffd23b', x + 13 + Math.cos(a) * 9, y - 14 + Math.sin(a) * 3, 2, 2); }
  },
  win: {
    sound: 'BOSS_RIDER_WIN', title: 'WRONG-SIDE RIDER DEFEATED!', header: 'திருக்குறள் 435',
    tamil: ['வருமுன்னர்க் காவாதான் வாழ்க்கை எரிமுன்னர்', 'வைத்தூறு போலக் கெடும்.'],
    civic: 'ஹெல்மெட் போடுங்க, சரியான பக்கம் போங்க!',
    note: ['GUARD AGAINST DANGER BEFORE IT COMES.', 'RIDE ON THE CORRECT SIDE, WEAR A HELMET.'],
  },
});

// ── 5. NATURE VANDAL (Hare Island) ──────────────────────────────────────────
registerBoss({
  id: 'vandal', name: 'NATURE VANDAL', hp: 6, w: 18, h: 26,
  shieldHint: 'SCRUB OFF THE CARVINGS FIRST!',
  vulnerable: (b) => !b.objs.some((o) => o.hp > 0),
  objective(b) {
    const n = b.objs.filter((o) => o.hp > 0).length;
    return n ? `SCRUB THE NAMES OFF THE TREES! ${n} LEFT` : 'TREES CLEAN! SLAP HIM BEFORE HE CARVES AGAIN!';
  },
  init(b, world) {
    const A = world.arena;
    b.x = A.x0 + 9 * T; b.y = A.floorY - b.h; b.cool = 2; b.carveT = 0;
    b.objs = [3, 9, 15].map((c) => ({ x: A.x0 + c * T, y: A.floorY - 40, w: 14, h: 40, hp: 2, alive: true, breakable: true, flash: 0 }));
  },
  update(b, dt, world) {
    const p = world.player; fadeFlash(b, dt);
    if (b.stun > 0) { b.vx *= 0.85; b.carveT = 0; fall(b, dt, world); keepInArena(b, world); return; }
    b.cool -= dt;
    const clean = b.objs.filter((o) => o.hp <= 0);
    if (clean.length) { // walks to a clean tree to carve it again
      const tgt = clean.reduce((m, o) => (Math.abs(o.x - b.x) < Math.abs(m.x - b.x) ? o : m));
      const dx = (tgt.x + tgt.w / 2) - (b.x + b.w / 2);
      if (Math.abs(dx) > 6) { b.dir = Math.sign(dx); b.vx = b.dir * 34; b.carveT = 0; }
      else { b.vx = 0; b.carveT += dt; if (b.carveT > 2.2) { tgt.hp = 2; b.carveT = 0; say('அய்யோ! மறுபடியும் கிறுக்கிட்டான்!', '#ff8a1e'); } }
    } else { face(b, p); b.vx = b.dir * 20; b.carveT = 0; }
    if (b.cool <= 0 && p.alive) { b.cool = 2.4; lob(world, b, p.x + p.w / 2, 0.85, { color: '#8a8a7a', w: 6, h: 6 }); } // throws pebbles
    fall(b, dt, world); keepInArena(b, world);
  },
  hitObj(b, world, box) { return hitBreakables(b, world, box, (o) => { o.flash = 0.3; world.particles.emit('sparkle', o.x + 7, o.y + 20, { count: 10 }); }); },
  render(ctx, b, world, cx, cy) {
    for (const o of b.objs) {
      const x = Math.round(o.x - cx), y = Math.round(o.y - cy);
      px(ctx, '#2a7a3a', x - 8, y - 6, 30, 16); px(ctx, '#3a9a4a', x - 4, y - 10, 22, 8); px(ctx, '#1a5a2a', x - 6, y + 8, 26, 3); // canopy
      px(ctx, o.flash > 0 ? '#ffffff' : '#7a5030', x + 3, y + 10, 8, 30);
      if (o.hp > 0) { px(ctx, '#3a2010', x + 4, y + 16, 6, 1); px(ctx, '#3a2010', x + 4, y + 19, 5, 1); px(ctx, '#3a2010', x + 5, y + 22, 4, 1); px(ctx, '#d42a2a', x + 6, y + 25, 2, 2); } // carved "A+B ♥"
    }
    const x = Math.round(b.x - cx), y = Math.round(b.y - cy);
    person(ctx, b, x, y, '#8a3a8a', (f, col) => { px(ctx, col('#c0c0c8'), f ? x - 4 : x + b.w, y + 12, 4, 2); }); // pocket knife
    if (b.carveT > 0 && Math.floor(b.carveT * 8) % 2) px(ctx, '#ffd23b', x + (b.dir > 0 ? b.w + 2 : -4), y + 10, 2, 2);
  },
  win: {
    sound: 'BOSS_VANDAL_WIN', title: 'NATURE VANDAL DEFEATED!', header: 'திருக்குறள் 742',
    tamil: ['மணிநீரும் மண்ணும் மலையும் அணிநிழற்', 'காடும் உடைய தரண்.'],
    civic: 'மரத்துல பேர் எழுதாதீங்க, இயற்கையை காப்போம்!',
    note: ['CLEAR WATER, LAND, HILLS AND FORESTS PROTECT US.', 'DO NOT CARVE TREES OR ROCKS.'],
  },
});

// ── 6. WATER WASTER (Roche Park) ────────────────────────────────────────────
registerBoss({
  id: 'water', name: 'WATER WASTER', hp: 6, w: 18, h: 26,
  shieldHint: 'CLOSE ALL THE TAPS FIRST!',
  vulnerable: (b) => !b.objs.some((o) => o.open),
  objective(b) {
    const n = b.objs.filter((o) => o.open).length;
    return n ? `CLOSE THE RUNNING TAPS! ${n} LEFT` : 'TAPS CLOSED! SLAP HIM!';
  },
  init(b, world) {
    const A = world.arena;
    b.x = A.x0 + 10 * T; b.y = A.floorY - b.h; b.cool = 2; b.openT = 0;
    b.objs = [3, 7, 12, 16].map((c) => ({ x: A.x0 + c * T, y: A.floorY - 14, w: 10, h: 14, alive: true, touch: true, open: true }));
  },
  update(b, dt, world) {
    const p = world.player, A = world.arena;
    for (const o of b.objs) if (o.open && Math.random() < 0.5) world.particles.emit('sodaFizz', o.x + 8, o.y + 4, { count: 1 });
    if (b.stun > 0) { b.vx *= 0.85; b.openT = 0; fall(b, dt, world); keepInArena(b, world); return; }
    b.cool -= dt;
    const closed = b.objs.filter((o) => !o.open);
    if (closed.length && !(b.objs.every((o) => !o.open) && b.restT > 0)) {
      const tgt = closed.reduce((m, o) => (Math.abs(o.x - b.x) < Math.abs(m.x - b.x) ? o : m));
      const dx = (tgt.x + tgt.w / 2) - (b.x + b.w / 2);
      if (Math.abs(dx) > 5) { b.dir = Math.sign(dx); b.vx = b.dir * 30; b.openT = 0; }
      else { b.vx = 0; b.openT += dt; if (b.openT > 1.6) { tgt.open = true; b.openT = 0; say('மறுபடியும் திறந்துட்டான்!', '#ff8a1e'); } }
    } else { face(b, p); b.vx = 0; }
    b.restT = Math.max(0, (b.restT || 0) - dt);
    if (b.cool <= 0 && p.alive) { // hose squirt
      face(b, p); b.cool = 2.1;
      world.spawnProjectile({ owner: 'enemy', x: b.x + (b.dir > 0 ? b.w : -8), y: A.floorY - 10, w: 8, h: 4, vx: b.dir * 120, vy: 0, gravity: 0, life: 2.4, color: '#6fc8ff' });
    }
    fall(b, dt, world); keepInArena(b, world);
  },
  touchObj(b, world, o) {
    if (!o.open) return;
    o.open = false;
    world.session.award(50, o.x + 5, o.y - 4, { combo: true });
    if (!b.objs.some((t) => t.open)) { b.restT = 3.2; say('எல்லா TAP-உம் CLOSED!'); }
  },
  render(ctx, b, world, cx, cy) {
    for (const o of b.objs) {
      const x = Math.round(o.x - cx), y = Math.round(o.y - cy);
      px(ctx, '#7a7a8a', x + 3, y + 4, 3, 10); px(ctx, '#a0a0b0', x, y + 2, 10, 3); px(ctx, o.open ? '#d42a2a' : '#3bd46b', x + 2, y, 5, 2);
      if (o.open) { px(ctx, '#6fc8ff', x + 8, y + 5, 2, 9); px(ctx, '#3a8acc', x + 5, y + 13, 9, 1); }
    }
    const x = Math.round(b.x - cx), y = Math.round(b.y - cy);
    person(ctx, b, x, y, '#1a5a9a', (f, col) => { px(ctx, col('#3bd46b'), f ? x - 5 : x + b.w, y + 14, 6, 2); }); // hose
  },
  win: {
    sound: 'BOSS_WATER_WIN', title: 'WATER WASTER DEFEATED!', header: 'திருக்குறள் 20',
    tamil: ['நீரின்றி அமையாது உலகெனின் யார்யார்க்கும்', 'வானின்று அமையாது ஒழுக்கு.'],
    civic: 'தண்ணீரை வீணாக்காதீங்க!',
    note: ['WITHOUT WATER THE WORLD CANNOT GO ON.', 'CLOSE THE TAP. EVERY DROP COUNTS.'],
  },
});

// ── 7. HORN & LOUDSPEAKER BOSS (harbour) ────────────────────────────────────
registerBoss({
  id: 'horn', name: 'HORN & LOUDSPEAKER BOSS', hp: 6, w: 22, h: 28,
  shieldHint: 'SWITCH OFF THE LOUDSPEAKERS FIRST!',
  vulnerable: (b) => !b.objs.some((o) => o.hp > 0),
  objective(b) {
    const n = b.objs.filter((o) => o.hp > 0).length;
    return n ? `SWITCH OFF THE LOUDSPEAKERS! ${n} LEFT` : 'QUIET AT LAST! SLAP HIM!';
  },
  init(b, world) {
    const A = world.arena;
    b.x = A.x0 + 8 * T; b.y = A.floorY - b.h; b.honkCool = 2.5; b.honk = 0; b.blast = 0;
    b.objs = [4, 11, 16].map((c, i) => ({ x: A.x0 + c * T, y: A.floorY - 44, w: 14, h: 12, hp: 2, alive: true, breakable: true, flash: 0, cool: 1.2 + i * 0.9 }));
  },
  update(b, dt, world) {
    const p = world.player, A = world.arena; fadeFlash(b, dt);
    for (const o of b.objs) { // speakers blast sound waves
      if (o.hp <= 0) continue;
      o.cool -= dt;
      if (o.cool <= 0 && p.alive) {
        o.cool = 3.2;
        const d = (p.x < o.x) ? -1 : 1;
        world.spawnProjectile({ owner: 'enemy', x: o.x + 7, y: A.floorY - 13, w: 6, h: 12, vx: d * 75, vy: 0, gravity: 0, life: 3.5, color: '#ff8fb0', wave: true });
      }
    }
    b.blast = Math.max(0, b.blast - dt);
    if (b.stun > 0) { b.vx *= 0.85; fall(b, dt, world); keepInArena(b, world); return; }
    face(b, p); b.vx = b.honk > 0 ? 0 : b.dir * 26;
    b.honkCool -= dt;
    if (b.honk > 0) {
      b.honk -= dt;
      if (b.honk <= 0) { // HONK: pushes back anyone close
        b.blast = 0.35; world.camera.shake(0.3);
        world.particles.ring(b.x + b.w / 2, b.y + 10, { color: '#ffd23b', radius: 64, life: 0.35, width: 2 });
        const d = Math.abs((p.x + p.w / 2) - (b.x + b.w / 2));
        if (d < 64 && Math.abs(p.y - b.y) < 40) world.hurtPlayer('ஹாரன் சத்தம்!', b.x + b.w / 2);
      }
    } else if (b.honkCool <= 0) { b.honk = 0.7; b.honkCool = 3.4; }
    fall(b, dt, world); keepInArena(b, world);
  },
  hitObj(b, world, box) { return hitBreakables(b, world, box, (o) => world.particles.emit('sparks', o.x + 7, o.y + 6, { count: 10 })); },
  render(ctx, b, world, cx, cy) {
    const A = world.arena;
    for (const o of b.objs) {
      const x = Math.round(o.x - cx), y = Math.round(o.y - cy);
      px(ctx, '#5a5a6a', x + 6, y + 12, 2, Math.round(A.floorY - cy) - y - 12); // pole
      if (o.hp <= 0) { px(ctx, '#3a3a3a', x + 2, y + 4, 10, 6); continue; }
      px(ctx, o.flash > 0 ? '#ffffff' : '#c0c0c8', x, y + 2, 4, 8); px(ctx, o.flash > 0 ? '#ffffff' : '#e8e8f0', x + 4, y, 10, 12);
      if (o.cool < 0.4) px(ctx, '#ff8fb0', x + 14, y + 3, 2, 6);
    }
    const x = Math.round(b.x - cx), y = Math.round(b.y - cy);
    person(ctx, b, x, y, '#ff8a1e', (f, col) => { // holding a big horn
      px(ctx, col('#ffd23b'), f ? x - 8 : x + b.w, y + 8, 8, 4); px(ctx, col('#141414'), f ? x - 9 : x + b.w + 7, y + 6, 2, 8);
    });
    if (b.honk > 0 && Math.floor(b.honk * 12) % 2) px(ctx, '#ffffff', x + b.w / 2 - 1, y - 8, 2, 5);
  },
  win: {
    sound: 'BOSS_HORN_WIN', title: 'HORN & LOUDSPEAKER BOSS DEFEATED!', header: 'திருக்குறள் 100',
    tamil: ['இனிய உளவாக இன்னாத கூறல்', 'கனியிருப்பக் காய்கவர்ந் தற்று.'],
    civic: 'தேவையில்லாம ஹாரன் அடிக்காதீங்க!',
    note: ['WHY CHOOSE HARSH SOUNDS WHEN GENTLE ONES EXIST?', 'HONK ONLY WHEN NEEDED, KEEP SPEAKERS LOW.'],
  },
});

// ── 8. RUMOUR FORWARDER (final boss, the Salt Baron's fortress) ─────────────
registerBoss({
  id: 'rumour', name: 'RUMOUR FORWARDER', hp: 8, w: 20, h: 28, ...dizzyRules,
  shieldHint: 'POP HIS RUMOUR BUBBLES FIRST!',
  harmless: (b) => !!b.dizzy,
  objective(b) {
    if (b.dizzy) return 'FACTS WIN! SLAP HIM!';
    return `FACT-CHECK: POP ${Math.max(0, b.need - b.popped)} RUMOUR BUBBLES!`;
  },
  init(b, world) { const A = world.arena; b.x = A.x0 + 12 * T; b.y = A.floorY - b.h; b.round = 0; this.nextRound(b); },
  nextRound(b) { b.round++; b.need = 4; b.popped = 0; b.cool = 0.8; },
  update(b, dt, world) {
    const p = world.player, A = world.arena;
    for (const o of b.objs) { // bubbles drift toward Deva
      if (!o.alive) continue;
      o.t += dt;
      const dx = (p.x + p.w / 2) - (o.x + o.w / 2), dy = (p.y) - o.y;
      o.x += Math.sign(dx) * 22 * dt; o.y += (Math.sign(dy) * 12 + Math.sin(o.t * 3) * 14) * dt;
      o.y = Math.max(A.floorY - 70, Math.min(A.floorY - o.h, o.y));
      if (o.t > 9) o.alive = false;
    }
    b.objs = b.objs.filter((o) => o.alive);
    if (b.stun > 0) { b.vx *= 0.85; fall(b, dt, world); keepInArena(b, world); return; }
    if (b.dizzy) { b.dizzy -= dt; b.vx = 0; if (b.dizzy <= 0) { b.dizzy = 0; this.nextRound(b); } fall(b, dt, world); return; }
    face(b, p); b.vx = b.dir * 22; if (Math.abs(p.x - b.x) < 56) b.vx = -b.dir * 32;
    b.cool -= dt;
    const fast = b.hp <= 4;
    if (b.cool <= 0 && b.objs.length < (fast ? 6 : 5)) {
      b.cool = fast ? 1.1 : 1.5;
      b.objs.push({ x: b.x + b.w / 2 - 7, y: b.y - 6, w: 14, h: 12, t: 0, alive: true, breakable: true, hp: 1, harm: true, txt: ['??', '!!', 'FWD'][Math.floor(Math.random() * 3)] });
    }
    if (b.popped >= b.need) { b.dizzy = 4.5; b.slaps = 0; b.objs = []; say('FACT CHECKED! HE IS CONFUSED!'); }
    fall(b, dt, world); keepInArena(b, world);
  },
  hitObj(b, world, box) {
    return hitBreakables(b, world, box, (o) => { o.alive = false; b.popped++; world.particles.emit('sparkle', o.x + 7, o.y + 6, { count: 10 }); bus.emit(Events.FLOAT_TEXT, { x: o.x + 7, y: o.y - 6, text: 'FACT!', color: '#6fe878' }); });
  },
  render(ctx, b, world, cx, cy) {
    for (const o of b.objs) {
      const x = Math.round(o.x - cx), y = Math.round(o.y - cy);
      px(ctx, '#ffffff', x + 1, y, o.w - 2, o.h - 2); px(ctx, '#ffffff', x, y + 1, o.w, o.h - 4); px(ctx, '#ffffff', x + 3, y + o.h - 2, 3, 2);
      px(ctx, '#ff5555', x + 3, y + 4, o.w - 6, 2); px(ctx, '#ff5555', x + 3, y + 7, o.w - 8, 1);
    }
    const x = Math.round(b.x - cx), y = Math.round(b.y - cy);
    person(ctx, b, x, y, '#4a4a8a', (f, col) => { px(ctx, col('#141414'), f ? x - 3 : x + b.w - 1, y + 10, 4, 7); px(ctx, '#3bd46b', f ? x - 2 : x + b.w, y + 11, 2, 4); }); // phone
    b.dizzy && null;
  },
  win: {
    sound: 'BOSS_RUMOUR_WIN', title: 'RUMOUR FORWARDER DEFEATED!', header: 'திருக்குறள் 423',
    tamil: ['எப்பொருள் யார்யார்வாய்க் கேட்பினும் அப்பொருள்', 'மெய்ப்பொருள் காண்பது அறிவு.'],
    civic: 'உண்மை தெரியாம FORWARD பண்ணாதீங்க!',
    note: ['WISDOM IS FINDING THE TRUTH, WHOEVER SAYS IT.', 'CHECK BEFORE YOU SHARE.'],
  },
});
