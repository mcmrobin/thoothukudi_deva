// ─────────────────────────────────────────────────────────────────────────────
//  world.js — runtime for one parsed level: tiles, entities, projectiles and
//  the GENERIC collision rules. It knows nothing about specific enemies/items:
//  everything comes from the registries' config objects.
// ─────────────────────────────────────────────────────────────────────────────
import { CONFIG } from '../config.js';
import { bus, Events } from '../eventBus.js';
import { aabb, aabbGap } from './physics.js';
import { TILE_DEFS } from '../graphics/tilesets.js';
import { Tileset, BIOMES } from '../graphics/tilesets.js';
import { Background } from '../graphics/backgrounds.js';
import { getBehavior } from '../entities/enemyRegistry.js';
import { Player } from '../entities/player.js';

const T = CONFIG.VIEW.TILE;

export class World {
  /**
   * @param parsed  output of levelParser.parseLevel()
   * @param deps    { atlas, particles, camera, session }
   */
  constructor(parsed, deps) {
    Object.assign(this, deps);
    this.level = parsed;
    this.meta = parsed.meta;
    this.width = parsed.width; this.height = parsed.height;
    this.grid = parsed.tiles;           // array of strings (tile chars only)
    this.pixelW = this.width * T; this.pixelH = this.height * T;
    this.time = 0;
    this.trophyCollected = false;
    this.deaths = 0;

    this.tileset = new Tileset(this.meta.biome);
    this.background = new Background(this.meta.biome, BIOMES[this.tileset.id]);
    if (this.meta.biome2) {
      this.tileset2 = new Tileset(this.meta.biome2);
      this.background2 = new Background(this.meta.biome2, BIOMES[this.tileset2.id]);
    }

    this.items = []; this.enemies = []; this.projectiles = [];
    for (const ent of parsed.entities) {
      if (ent.kind === 'item') this.spawnItem(ent.def, ent.tx, ent.ty);
      else if (ent.kind === 'enemy') this.spawnEnemy(ent.def, ent.tx, ent.ty);
    }
    this.door = this.items.find((i) => i.def.kind === 'door');
    this.player = new Player(parsed.start.tx * T, parsed.start.ty * T);
    this.camera.setBounds(this.pixelW, this.pixelH);
    this.camera.snapTo(this.player);
    this.near = new Map();   // near-miss tracking
    this.nearCool = 0;
  }

  // ── tile queries (physics map interface) ──────────────────────────────────
  tileAt(tx, ty) {
    if (ty < 0 || ty >= this.height) return '.';
    if (tx < 0 || tx >= this.width) return '#';
    return this.grid[ty][tx];
  }
  isSolid(tx, ty) {
    if (tx < 0 || tx >= this.width) return true;
    if (ty < 0 || ty >= this.height) return false;
    const d = TILE_DEFS[this.grid[ty][tx]];
    return !!(d && d.solid);
  }
  isOneWay(tx, ty) { const d = TILE_DEFS[this.tileAt(tx, ty)]; return !!(d && d.oneWay); }
  isWater(tx, ty) { const d = TILE_DEFS[this.tileAt(tx, ty)]; return !!(d && d.water); }
  isWaterAt(b) { return this.isWater(Math.floor((b.x + b.w / 2) / T), Math.floor((b.y + b.h / 2) / T)); }
  windAt(b) { const d = TILE_DEFS[this.tileAt(Math.floor((b.x + b.w / 2) / T), Math.floor((b.y + b.h / 2) / T))]; return d && d.wind ? d.wind : 0; }

  // ── spawning ──────────────────────────────────────────────────────────────
  spawnItem(def, tx, ty) {
    const hb = def.hitbox;
    this.items.push({ def, tx, ty, x: tx * T + hb.x, y: ty * T + hb.y, w: hb.w, h: hb.h, alive: true, respawnT: 0, t: Math.random() * 3 });
  }

  spawnEnemy(def, tx, ty) {
    const hb = def.hitbox, offY = def.hitboxOffsetY || 0;
    const e = {
      def, id: def.id, w: hb.w, h: hb.h,
      x: tx * T + (T - hb.w) / 2,
      y: def.flying ? ty * T + offY : ty * T + T - hb.h,
      vx: 0, vy: 0, dir: -1, hp: def.hp, alive: true, dying: false, flash: 0, animT: Math.random(), ai: {}, onGround: false,
      spriteDY: def.flying ? -offY : -(T - hb.h),
    };
    e.spawnX = e.x; e.spawnY = e.y;
    const beh = getBehavior(def.ai);
    if (beh.init) beh.init(e, this);
    this.enemies.push(e);
    return e;
  }

  spawnProjectile(p) {
    this.projectiles.push({ gravity: 0, life: 2, alive: true, ...p });
  }

  // ── main update ───────────────────────────────────────────────────────────
  update(dt, input) {
    this.time += dt;
    const p = this.player;
    p.update(dt, input, this);

    for (const e of this.enemies) {
      e.animT += dt;
      e.flash = Math.max(0, e.flash - dt);
      if (e.dying) { // launched by Ondra Ton punch: fly off-screen spinning
        e.vy += CONFIG.PHYSICS.gravity * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.spin = (e.spin || 0) + dt * 18;
        if (e.y > this.pixelH + 64 || e.x < -64 || e.x > this.pixelW + 64) e.alive = false;
        continue;
      }
      getBehavior(e.def.ai).update(e, dt, this);
      if (e.y > this.pixelH + 32) e.alive = false;
    }

    this.updateProjectiles(dt);
    this.updateItems(dt);
    if (p.alive) this.resolvePlayerCollisions(dt);
    this.enemies = this.enemies.filter((e) => e.alive);
    this.projectiles = this.projectiles.filter((pr) => pr.alive);

    // fall out of the world
    if (p.alive && p.y > this.pixelH + 8) this.killPlayer('பள்ளத்துல விழுந்துட்டேன்!');

    // ambient hazard particles
    if (Math.random() < 0.3) {
      const hz = this.items.filter((i) => i.def.emits && i.alive);
      if (hz.length) { const h = hz[(Math.random() * hz.length) | 0]; this.particles.emit(h.def.emits, h.tx * T + 8, h.ty * T + 6, { count: 1 }); }
    }
  }

  updateProjectiles(dt) {
    for (const pr of this.projectiles) {
      pr.life -= dt;
      pr.vy += pr.gravity * dt;
      pr.x += pr.vx * dt; pr.y += pr.vy * dt;
      if (pr.life <= 0) { pr.alive = false; continue; }
      const tx = Math.floor((pr.x + pr.w / 2) / T), ty = Math.floor((pr.y + pr.h / 2) / T);
      if (this.isSolid(tx, ty)) {
        pr.alive = false;
        this.particles.emit(pr.owner === 'player' ? 'sodaFizz' : 'sparks', pr.x + pr.w / 2, pr.y + pr.h / 2);
        continue;
      }
      if (pr.owner === 'player') {
        for (const e of this.enemies) {
          if (!e.dying && aabb(pr, e)) { pr.alive = false; this.particles.emit('sodaFizz', pr.x + pr.w / 2, pr.y); this.damageEnemy(e, 1, 'soda'); break; }
        }
      }
    }
  }

  updateItems(dt) {
    for (const it of this.items) {
      it.t += dt;
      if (!it.alive && it.respawnT > 0) {
        it.respawnT -= dt;
        if (it.respawnT <= 0) { it.alive = true; this.particles.emit('sparkle', it.x + it.w / 2, it.y + it.h / 2, { count: 6 }); }
      }
    }
  }

  resolvePlayerCollisions(dt) {
    const p = this.player;

    // items, power-ups, trophy, door, hazards
    for (const it of this.items) {
      if (!it.alive || !aabb(p, it)) continue;
      const k = it.def.kind;
      if (k === 'hazard') { if (!p.invulnerable) return this.killPlayer(it.def.cause || 'அய்யோ!'); continue; }
      if (k === 'door') {
        if (this.trophyCollected && !p.exiting) { p.exiting = true; bus.emit(Events.DOOR_ENTER, { x: it.x, y: it.y }); }
        continue;
      }
      this.collectItem(it);
    }

    // punch
    if (p.punching) {
      const box = p.punchBox();
      for (const e of this.enemies) {
        if (e.dying || p.punchHits.has(e) || !aabb(box, e)) continue;
        p.punchHits.add(e);
        bus.emit(Events.POWERUP_PUNCH_HIT, { x: e.x + e.w / 2, y: e.y + e.h / 2, enemyId: e.id });
        this.damageEnemy(e, 99, 'punch');
      }
    }

    // enemies & enemy projectiles
    for (const e of this.enemies) {
      if (e.dying || !aabb(p, e)) continue;
      if (p.chill > 0) { this.damageEnemy(e, 99, 'chill'); continue; }
      if (!p.invulnerable) return this.killPlayer(`${e.def.name.toUpperCase()} ATTACK!`);
    }
    for (const pr of this.projectiles) {
      if (pr.owner !== 'enemy' || !aabb(p, pr)) continue;
      pr.alive = false;
      if (!p.invulnerable) return this.killPlayer('சோடா பாட்டில் அடி!');
    }

    if (CONFIG.FEATURES.nearMiss) this.checkNearMiss(dt);
  }

  /** NEAR_MISS fires when the player gets very close to danger and SURVIVES moving away. */
  checkNearMiss(dt) {
    const p = this.player, NM = CONFIG.NEAR_MISS;
    this.nearCool = Math.max(0, this.nearCool - dt);
    if (p.invulnerable) { this.near.clear(); return; }
    const speed = Math.hypot(p.vx, p.vy);
    const dangers = [];
    for (const it of this.items) if (it.alive && it.def.kind === 'hazard' && Math.abs(it.x - p.x) < 40 && Math.abs(it.y - p.y) < 40) dangers.push(it);
    for (const e of this.enemies) if (!e.dying && Math.abs(e.x - p.x) < 48 && Math.abs(e.y - p.y) < 48) dangers.push(e);
    for (const pr of this.projectiles) if (pr.owner === 'enemy' && Math.abs(pr.x - p.x) < 40) dangers.push(pr);
    const nowNear = new Set();
    for (const d of dangers) {
      const gap = aabbGap(p, d);
      if (gap > 0 && gap < NM.distance) { nowNear.add(d); if (!this.near.has(d)) this.near.set(d, true); }
    }
    for (const d of [...this.near.keys()]) {
      if (!nowNear.has(d)) {
        this.near.delete(d);
        if (this.nearCool <= 0 && speed > NM.minSpeed && (d.alive !== false)) {
          this.nearCool = NM.cooldown;
          bus.emit(Events.NEAR_MISS, { x: p.x + p.w / 2, y: p.y, source: d.def ? d.def.id : 'projectile' });
        }
      }
    }
  }

  collectItem(it) {
    const d = it.def, p = this.player;
    it.alive = false;
    if (d.respawn) it.respawnT = d.respawn;
    const cx = it.x + it.w / 2, cy = it.y + it.h / 2;
    if (d.particles) this.particles.emit(d.particles, cx, cy);
    if (d.onCollect) d.onCollect({ world: this, player: p, item: it, session: this.session });
    if (d.score) this.session.award(d.score, cx, cy - 8, { float: d.float, combo: d.kind !== 'trophy' });
    else if (d.float && CONFIG.FEATURES.floatingText) bus.emit(Events.FLOAT_TEXT, { x: cx, y: cy - 8, text: d.float, color: '#ffffff' });

    if (d.kind === 'trophy') {
      this.trophyCollected = true;
      bus.emit(Events.TROPHY_COLLECTED, { x: cx, y: cy, itemId: d.id, name: this.meta.trophyName });
      if (this.door) bus.emit(Events.DOOR_OPEN, { x: this.door.x, y: this.door.y });
    } else if (d.kind === 'powerup') {
      bus.emit(Events.POWERUP_COLLECT, { x: cx, y: cy, itemId: d.id, sound: d.sound });
    } else {
      bus.emit(Events.PICKUP, { x: cx, y: cy, itemId: d.id, score: d.score, sound: d.sound });
    }
  }

  damageEnemy(e, amount, by) {
    if (e.dying || !e.alive) return;
    e.hp -= amount; e.flash = 0.12;
    const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
    if (e.hp > 0) { bus.emit(Events.ENEMY_HIT, { x: cx, y: cy, enemyId: e.id, hp: e.hp }); e.x += (by === 'soda' ? 3 : 0) * Math.sign(this.player.facing); return; }
    if (by === 'punch' || by === 'chill') {
      const K = CONFIG.POWERUPS.punchKnock;
      e.dying = true; e.vx = Math.sign(cx - (this.player.x + this.player.w / 2) || 1) * K.x; e.vy = K.y;
      this.particles.ring(cx, cy, { color: '#ffd23b', radius: 46, life: 0.45, width: 3 });
      this.particles.ring(cx, cy, { color: '#ffffff', radius: 26, life: 0.3, width: 1 });
    } else {
      e.alive = false;
    }
    this.particles.emit(e.def.deathParticles || 'enemyPoof', cx, cy);
    this.session.award(e.def.score, cx, cy - 10, { float: `+${e.def.score}`, combo: true });
    bus.emit(Events.ENEMY_DEFEAT, { x: cx, y: cy, enemyId: e.id, by, score: e.def.score, sound: e.def.deathSound });
  }

  killPlayer(cause) {
    const p = this.player;
    if (!p.kill(cause)) return;
    this.deaths++;
    this.particles.emit('deathBurst', p.x + p.w / 2, p.y + p.h / 2);
    this.session.onPlayerDeath(this, cause);
  }

  respawnPlayer() {
    const s = this.level.start;
    this.player.spawn(s.tx * T, s.ty * T);
    this.projectiles.length = 0;
    this.camera.snapTo(this.player);
    bus.emit(Events.PLAYER_RESPAWN, { x: this.player.x, y: this.player.y });
  }

  // ── rendering ─────────────────────────────────────────────────────────────
  render(ctx, viewW, viewH) {
    const cam = this.camera, cx = cam.rx, cy = cam.ry, t = this.time;

    // background (crossfade for two-biome levels, e.g. Koomapatti → Fortress)
    if (this.background2) {
      const split = (this.meta.transitionCol || this.width / 2) * T;
      const k = Math.max(0, Math.min(1, (cx + viewW / 2 - split + 80) / 160));
      this.background.render(ctx, cx, cy, t, viewW, viewH, 1);
      if (k > 0) this.background2.render(ctx, cx, cy, t, viewW, viewH, k);
    } else this.background.render(ctx, cx, cy, t, viewW, viewH);

    // tiles
    const x0 = Math.max(0, Math.floor(cx / T)), x1 = Math.min(this.width - 1, Math.floor((cx + viewW) / T));
    const y0 = Math.max(0, Math.floor(cy / T)), y1 = Math.min(this.height - 1, Math.floor((cy + viewH) / T));
    const split = this.meta.transitionCol ?? Infinity;
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        const ch = this.grid[ty][tx];
        if (ch === '.') continue;
        const sx = tx * T - cx, sy = ty * T - cy;
        const ts = this.tileset2 && tx >= split ? this.tileset2 : this.tileset;
        const def = TILE_DEFS[ch];
        if (!def) continue;
        if (def.water) ts.drawWater(ctx, sx, sy, t, !this.isWater(tx, ty - 1));
        else if (def.wind) ts.drawWind(ctx, sx, sy, t, def.wind, tx, ty);
        else ts.draw(ctx, ch, tx, ty, sx, sy, !this.isSolid(tx, ty - 1) && !this.isOneWay(tx, ty - 1));
      }
    }

    // items
    for (const it of this.items) {
      if (!it.alive) continue;
      const d = it.def;
      const sx = it.tx * T - cx, sy = it.ty * T - cy;
      if (sx < -16 || sx > viewW || sy < -16 || sy > viewH) continue;
      let sprite = d.frames[d.animSpeed ? Math.floor(it.t * d.animSpeed) % d.frames.length : 0];
      let bob = 0;
      if (d.kind === 'trophy') { sprite = this.meta.trophySprite || sprite; bob = Math.round(Math.sin(it.t * 3) * 2); }
      else if (d.kind === 'pickup' || d.kind === 'powerup') bob = Math.round(Math.sin(it.t * 4) * 1);
      if (d.kind === 'door') sprite = this.trophyCollected ? 'door_open' : 'door_closed';
      if (d.kind === 'trophy' || d.kind === 'powerup') {
        ctx.globalAlpha = 0.25 + 0.15 * Math.sin(it.t * 6);
        ctx.fillStyle = d.kind === 'trophy' ? '#ffd23b' : '#ffffff';
        ctx.fillRect(sx + 1, sy + 1 + bob, 14, 14);
        ctx.globalAlpha = 1;
      }
      this.atlas.draw(ctx, sprite, sx, sy + bob);
      if (d.kind === 'door' && this.trophyCollected && Math.floor(t * 4) % 2) { ctx.strokeStyle = '#ffd23b'; ctx.strokeRect(sx + 0.5, sy + 0.5, 15, 15); }
    }

    // enemies
    for (const e of this.enemies) {
      const sx = Math.round(e.x + e.w / 2 - 8 - cx), sy = Math.round(e.y + e.spriteDY - cy);
      if (sx < -32 || sx > viewW + 16 || sy < -32 || sy > viewH + 16) continue;
      const d = e.def;
      const fi = e.frameOverride != null ? e.frameOverride : (d.animSpeed ? Math.floor(e.animT * d.animSpeed) % d.frames.length : 0);
      const name = d.frames[Math.min(fi, d.frames.length - 1)];
      const flip = e.dir < 0;
      if (e.dying) {
        ctx.save(); ctx.translate(sx + 8, sy + 8); ctx.rotate(e.spin || 0);
        ctx.drawImage(this.atlas.white(name, flip), -8, -8); ctx.restore();
      } else this.atlas.draw(ctx, name, sx, sy, { flip, flash: e.flash > 0 });
    }

    // projectiles
    for (const pr of this.projectiles) {
      const sx = Math.round(pr.x - cx), sy = Math.round(pr.y - cy);
      if (pr.sprite) this.atlas.draw(ctx, pr.sprite, sx + (pr.spriteOffX ?? -(8 - pr.w / 2)), sy + (pr.spriteOffY ?? -(8 - pr.h / 2)), { flip: pr.flip });
      else { ctx.fillStyle = pr.color || '#ff3030'; ctx.fillRect(sx, sy, pr.w, pr.h); ctx.fillStyle = '#ffffff'; ctx.fillRect(sx + 1, sy + 1, 1, 1); }
    }

    this.player.render(ctx, cam, this.atlas, t);
    this.particles.render(ctx, cam);
    if (CONFIG.DEBUG.hitboxes) this.renderHitboxes(ctx);
  }

  renderHitboxes(ctx) {
    const cx = this.camera.rx, cy = this.camera.ry;
    const box = (b, col) => { ctx.strokeStyle = col; ctx.strokeRect(Math.round(b.x - cx) + 0.5, Math.round(b.y - cy) + 0.5, b.w - 1, b.h - 1); };
    for (const it of this.items) if (it.alive) box(it, it.def.kind === 'hazard' ? '#ff3030' : '#30ff60');
    for (const e of this.enemies) box(e, '#ff30ff');
    for (const pr of this.projectiles) box(pr, '#ffff30');
    box(this.player, '#30d0ff');
    if (this.player.punching) box(this.player.punchBox(), '#ffd23b');
  }
}
