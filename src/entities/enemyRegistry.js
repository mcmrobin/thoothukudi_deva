// ─────────────────────────────────────────────────────────────────────────────
//  enemyRegistry.js — enemies are pure data + a named AI behaviour.
//  Add an enemy = one registerEnemy({...}) call. Add a new AI = one
//  registerBehavior(name, {init, update}). Collision/damage code never changes.
//
//  registerEnemy({
//    id, char, name,
//    frames: ['sprite_1','sprite_2'], animSpeed: 6,
//    hp: 1, speed: 30, ai: 'patrol', aiParams: {...},
//    hitbox: {w, h}, flying: false,
//    score: 200, deathSound: 'ENEMY_DEFEAT', deathParticles: 'enemyPoof',
//  })
// ─────────────────────────────────────────────────────────────────────────────
import { CONFIG } from '../config.js';
import { moveBody, ledgeAhead } from '../engine/physics.js';

const ENEMIES = new Map();
const BY_CHAR = new Map();
const BEHAVIORS = new Map();

export function registerEnemy(def) {
  const d = { hp: 1, speed: 30, ai: 'patrol', aiParams: {}, frames: [def.id], animSpeed: 6, hitbox: { w: 12, h: 12 },
    flying: false, score: 200, deathSound: 'ENEMY_DEFEAT', deathParticles: 'enemyPoof', ...def };
  ENEMIES.set(d.id, d);
  if (d.char) BY_CHAR.set(d.char, d);
  return d;
}
export function registerBehavior(name, impl) { BEHAVIORS.set(name, impl); }
export const getEnemy = (id) => ENEMIES.get(id);
export const getEnemyByChar = (ch) => BY_CHAR.get(ch);
export const getBehavior = (name) => BEHAVIORS.get(name) || BEHAVIORS.get('patrol');
export const allEnemies = () => [...ENEMIES.values()];

const G = () => CONFIG.PHYSICS.gravity;
const dirTo = (e, p) => (p.x + p.w / 2 < e.x + e.w / 2 ? -1 : 1);
const distX = (e, p) => Math.abs(p.x + p.w / 2 - (e.x + e.w / 2));
const distY = (e, p) => (p.y + p.h / 2) - (e.y + e.h / 2);

function walk(e, dt, world, speed, turnAtLedge = true) {
  e.vx = e.dir * speed;
  e.vy = Math.min(e.vy + G() * dt, CONFIG.PHYSICS.maxFall);
  if (e.onGround && turnAtLedge && ledgeAhead(e, e.dir, world)) e.dir *= -1, e.vx = e.dir * speed;
  moveBody(e, dt, world);
  if (e.hitWall) e.dir = -e.hitWall;
}

// ── Built-in behaviours ─────────────────────────────────────────────────────
registerBehavior('patrol', {
  update(e, dt, world) { walk(e, dt, world, e.def.speed, e.def.aiParams.turnAtLedge !== false); },
});

registerBehavior('charge', { // headbutting goat
  init(e) { e.ai.cool = 0; e.ai.charging = 0; },
  update(e, dt, world) {
    const p = world.player, a = e.ai;
    a.cool -= dt;
    if (a.charging > 0) {
      a.charging -= dt;
      walk(e, dt, world, e.def.speed * (e.def.aiParams.chargeMul || 3), true);
      if (e.hitWall) a.charging = 0;
      return;
    }
    if (a.cool <= 0 && p.alive && Math.abs(distY(e, p)) < 14 && distX(e, p) < (e.def.aiParams.sight || 110) && dirTo(e, p) === e.dir) {
      a.charging = 0.9; a.cool = 2.2;
      world.particles.emit('landDust', e.x + e.w / 2, e.y + e.h);
    }
    walk(e, dt, world, e.def.speed, true);
  },
});

registerBehavior('swoop', { // dive-bombing seagull
  init(e) { e.ai.homeX = e.x; e.ai.homeY = e.y; e.ai.t = Math.random() * 6; e.ai.state = 'hover'; e.ai.cool = 1; },
  update(e, dt, world) {
    const a = e.ai, p = world.player, range = e.def.aiParams.range || 56;
    a.t += dt; a.cool -= dt;
    if (a.state === 'hover') {
      const tx = a.homeX + Math.sin(a.t * 0.9) * range, ty = a.homeY + Math.sin(a.t * 2.3) * 6;
      e.vx = (tx - e.x) * 2.5; e.vy = (ty - e.y) * 3;
      e.dir = e.vx < 0 ? -1 : 1;
      if (a.cool <= 0 && p.alive && distX(e, p) < 44 && distY(e, p) > 8 && distY(e, p) < 110) {
        a.state = 'dive'; const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
        e.vx = (dx / d) * e.def.speed * 4; e.vy = (dy / d) * e.def.speed * 4; a.timer = 0.9;
      }
    } else if (a.state === 'dive') {
      a.timer -= dt;
      if (a.timer <= 0 || e.hitWall || e.onGround) { a.state = 'return'; }
    } else {
      e.vx = (a.homeX - e.x) * 1.8; e.vy = (a.homeY - e.y) * 1.8;
      if (Math.abs(a.homeY - e.y) < 3) { a.state = 'hover'; a.cool = 2.5; }
    }
    moveBody(e, dt, world);
  },
});

registerBehavior('throw', { // soda-throwing Old Bus Stand rowdy
  init(e) { e.ai.cool = 1 + Math.random(); e.ai.pause = 0; },
  update(e, dt, world) {
    const a = e.ai, p = world.player;
    a.cool -= dt;
    if (a.pause > 0) {
      a.pause -= dt; e.vx = 0; e.vy = Math.min(e.vy + G() * dt, CONFIG.PHYSICS.maxFall); moveBody(e, dt, world);
      e.frameOverride = 1;
      return;
    }
    e.frameOverride = null;
    if (a.cool <= 0 && p.alive && distX(e, p) < (e.def.aiParams.range || 150) && Math.abs(distY(e, p)) < 70) {
      e.dir = dirTo(e, p);
      const flight = 0.75, dx = p.x - e.x;
      world.spawnProjectile({ owner: 'enemy', x: e.x + e.w / 2 - 4, y: e.y, w: 6, h: 8, vx: dx / flight, vy: -260, gravity: 600, sprite: 'enemy_soda', life: 3 });
      a.cool = e.def.aiParams.every || 2.4; a.pause = 0.4;
    }
    walk(e, dt, world, e.def.speed, true);
  },
});

registerBehavior('hop', { // Muyal Theevu wild hares
  init(e) { e.ai.wait = 0.5 + Math.random(); },
  update(e, dt, world) {
    const a = e.ai;
    e.vy = Math.min(e.vy + G() * dt, CONFIG.PHYSICS.maxFall);
    if (e.onGround) {
      e.vx = 0; a.wait -= dt;
      if (a.wait <= 0) {
        if (ledgeAhead(e, e.dir, world) && Math.random() < 0.6) e.dir *= -1;
        e.vy = -(e.def.aiParams.jump || 230); e.vx = e.dir * e.def.speed; a.wait = 0.5 + Math.random() * 0.8;
      }
    }
    moveBody(e, dt, world);
    if (e.hitWall) e.dir = -e.hitWall;
    e.frameOverride = e.onGround ? 0 : 1;
  },
});

registerBehavior('hover', { // Salt Baron security drones
  init(e) { e.ai.homeX = e.x; e.ai.homeY = e.y; e.ai.t = Math.random() * 5; e.ai.cool = 1.5 + Math.random(); },
  update(e, dt, world) {
    const a = e.ai, p = world.player, leash = e.def.aiParams.leash || 90;
    a.t += dt; a.cool -= dt;
    let tx = a.homeX + Math.sin(a.t * 0.7) * 30, ty = a.homeY + Math.sin(a.t * 2) * 8;
    if (p.alive && Math.abs(p.x - a.homeX) < leash + 60 && Math.abs(p.y - a.homeY) < 100) tx = Math.max(a.homeX - leash, Math.min(a.homeX + leash, p.x));
    e.vx = (tx - e.x) * (e.def.aiParams.agility || 1.5); e.vy = (ty - e.y) * 2;
    e.vx = Math.max(-e.def.speed, Math.min(e.def.speed, e.vx));
    e.dir = dirTo(e, p);
    moveBody(e, dt, world);
    if (a.cool <= 0 && p.alive && Math.abs(p.x - e.x) < 150 && Math.abs(p.y - e.y) < 110) {
      const dx = p.x + p.w / 2 - (e.x + e.w / 2), dy = p.y + p.h / 2 - (e.y + e.h / 2), d = Math.hypot(dx, dy) || 1, s = e.def.aiParams.boltSpeed || 110;
      world.spawnProjectile({ owner: 'enemy', x: e.x + e.w / 2 - 2, y: e.y + e.h / 2 - 2, w: 4, h: 4, vx: (dx / d) * s, vy: (dy / d) * s, color: e.def.aiParams.boltColor || '#ff3030', life: 3 });
      a.cool = e.def.aiParams.every || 2.6;
    }
  },
});

registerBehavior('fly', { // flying flour sacks: horizontal sine glide, turn at walls
  init(e) { e.ai.baseY = e.y; e.ai.t = Math.random() * 6; },
  update(e, dt, world) {
    e.ai.t += dt;
    e.vx = e.dir * e.def.speed;
    e.vy = (e.ai.baseY + Math.sin(e.ai.t * 3) * (e.def.aiParams.amp || 10) - e.y) * 4;
    moveBody(e, dt, world);
    if (e.hitWall) e.dir = -e.hitWall;
    if (Math.abs(e.x - e.spawnX) > (e.def.aiParams.range || 999)) { e.dir = e.x > e.spawnX ? -1 : 1; }
  },
});

registerBehavior('slide', { // hot baking trays
  update(e, dt, world) {
    e.vx = e.dir * e.def.speed; e.vy = 0;
    moveBody(e, dt, world);
    if (e.hitWall) e.dir = -e.hitWall;
    if (Math.abs(e.x - e.spawnX) > (e.def.aiParams.range || 64)) e.dir = e.x > e.spawnX ? -1 : 1;
  },
});

// ── Built-in enemies ────────────────────────────────────────────────────────
registerEnemy({ id: 'goat', char: 'g', name: 'Headbutting Street Goat', frames: ['goat_1', 'goat_2'], hp: 2, speed: 28,
  ai: 'charge', aiParams: { sight: 120, chargeMul: 3.4 }, hitbox: { w: 13, h: 12 }, score: 200, deathParticles: 'enemyPoof' });
registerEnemy({ id: 'seagull', char: 's', name: 'Dive-bombing Harbour Seagull', frames: ['gull_1', 'gull_2'], animSpeed: 8, hp: 1, speed: 40,
  ai: 'swoop', aiParams: { range: 60 }, flying: true, hitbox: { w: 12, h: 7 }, hitboxOffsetY: 4, score: 250, deathParticles: 'feathers' });
registerEnemy({ id: 'rowdy', char: 'r', name: 'Soda-throwing Bus Stand Rowdy', frames: ['rowdy_1', 'rowdy_2'], animSpeed: 0, hp: 2, speed: 22,
  ai: 'throw', aiParams: { range: 150, every: 2.4 }, hitbox: { w: 10, h: 15 }, score: 300 });
registerEnemy({ id: 'crab', char: 'c', name: 'Armored Muyal Theevu Giant Crab', frames: ['crab_1', 'crab_2'], animSpeed: 5, hp: 3, speed: 20,
  ai: 'patrol', hitbox: { w: 14, h: 9 }, score: 350 });
registerEnemy({ id: 'hare', char: 'h', name: 'Wild Muyal (Hare)', frames: ['hare_1', 'hare_2'], animSpeed: 0, hp: 1, speed: 55,
  ai: 'hop', aiParams: { jump: 230 }, hitbox: { w: 12, h: 9 }, score: 150, deathParticles: 'landDust' });
registerEnemy({ id: 'drone', char: 'd', name: 'Salt Baron Security Drone', frames: ['drone_1', 'drone_2'], animSpeed: 14, hp: 2, speed: 55,
  ai: 'hover', aiParams: { leash: 70, every: 2.8 }, flying: true, hitbox: { w: 12, h: 9 }, hitboxOffsetY: 2, score: 400, deathParticles: 'sparks' });
registerEnemy({ id: 'elite', char: 'e', name: 'Salt Baron Elite Drone', frames: ['elite_1', 'elite_2'], animSpeed: 16, hp: 4, speed: 75,
  ai: 'hover', aiParams: { leash: 110, every: 1.8, agility: 2.2, boltSpeed: 140, boltColor: '#6fe8ff' }, flying: true,
  hitbox: { w: 12, h: 9 }, hitboxOffsetY: 2, score: 800, deathParticles: 'sparks' });
registerEnemy({ id: 'flour', char: 'f', name: 'Flying Flour Sack', frames: ['flour_1', 'flour_2'], animSpeed: 4, hp: 1, speed: 38,
  ai: 'fly', aiParams: { amp: 10, range: 96 }, flying: true, hitbox: { w: 10, h: 10 }, hitboxOffsetY: 3, score: 200, deathParticles: 'saltDust' });
registerEnemy({ id: 'tray', char: 'y', name: 'Hot Baking Tray', frames: ['tray_1', 'tray_2'], animSpeed: 8, hp: 2, speed: 45,
  ai: 'slide', aiParams: { range: 56 }, flying: true, hitbox: { w: 16, h: 6 }, hitboxOffsetY: 7, score: 250, deathParticles: 'fireSparks' });
