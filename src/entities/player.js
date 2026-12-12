// ─────────────────────────────────────────────────────────────────────────────
//  player.js — "Thoothukudi Deva" (தூத்துக்குடி தேவா): state-driven controller.
//  States: idle, run, jump, fall, jetpack, punch, dead, exit.
//  The player never plays sounds or shakes the screen itself — it emits events.
// ─────────────────────────────────────────────────────────────────────────────
import { CONFIG } from '../config.js';
import { bus, Events } from '../eventBus.js';
import { moveBody, JumpAssist, approach } from '../engine/physics.js';

const PH = CONFIG.PHYSICS, PW = CONFIG.POWERUPS;

export class Player {
  constructor(x, y, skin = 'player') {
    this.skin = skin; // 'player' = Deva, 'samuel' = Sawyerpuram Samuel (2-player LAN)
    this.out = false;
    this.w = CONFIG.PLAYER.hitbox.w; this.h = CONFIG.PLAYER.hitbox.h;
    this.jump = new JumpAssist();
    this.hasGun = false;
    this.fuel = 0;
    this.maxHp = CONFIG.BOSS.playerHearts;
    this.spawn(x, y);
  }

  /** (x,y) = top-left of the spawn tile */
  spawn(tx, ty) {
    this.x = tx + (16 - this.w) / 2; this.y = ty + 16 - this.h;
    this.vx = 0; this.vy = 0;
    this.facing = 1;
    this.state = 'idle';
    this.alive = true;
    this.onGround = false;
    this.jetOn = false;
    this.singam = 0; this.chill = 0;
    this.grace = CONFIG.PLAYER.respawnGrace;
    this.punchT = 0; this.punchCool = 0; this.shootCool = 0;
    this.deadT = 0; this.animT = 0;
    this.inWater = false; this.wasInWater = false;
    this.jump.reset();
    this.exiting = false;
    this.jetTime = 0;
    this.hp = this.maxHp;
  }

  // ── power-up API (called from itemRegistry.onCollect) ─────────────────────
  grantSingam(d) { this.singam = Math.max(this.singam, d); }
  refuel(amount) { this.fuel = Math.min(PW.jetpackFuelMax, this.fuel + amount); }
  giveGun() { this.hasGun = true; }
  startChill(d) { this.chill = Math.max(this.chill, d); bus.emit(Events.TOAST, { text: 'INVINCIBLE + SPEED BOOST!', color: '#6fe878' }); }

  get invulnerable() { return this.chill > 0 || this.grace > 0 || CONFIG.DEBUG.godMode; }
  get punching() { return this.punchT > 0; }

  /** Punch hitbox in front of the player (only while the swing is active). */
  punchBox() {
    const r = PW.punchReach;
    return { x: this.facing > 0 ? this.x + this.w - 2 : this.x - r + 2, y: this.y - 2, w: r, h: this.h + 4 };
  }

  update(dt, input, world) {
    this.animT += dt;
    if (!this.alive) { this.updateDead(dt); return; }
    if (this.exiting) { this.vx = 0; this.vy = 0; return; }

    // timers
    this.grace = Math.max(0, this.grace - dt);
    if (this.singam > 0) { this.singam -= dt; if (this.singam <= 0) { this.singam = 0; bus.emit(Events.POWERUP_EXPIRE, { power: 'singam' }); } }
    if (this.chill > 0) { this.chill -= dt; if (this.chill <= 0) { this.chill = 0; bus.emit(Events.POWERUP_EXPIRE, { power: 'chill' }); } }
    this.punchT = Math.max(0, this.punchT - dt);
    this.punchCool = Math.max(0, this.punchCool - dt);
    this.shootCool = Math.max(0, this.shootCool - dt);

    const ax = input.axisX();
    if (ax !== 0) this.facing = ax;
    const speedMul = (this.chill > 0 ? PW.chillSpeedMul : 1) * (this.inWater ? PH.water.speedScale : 1);
    const maxRun = PH.runSpeed * speedMul;

    // jetpack toggle
    if (input.wasPressed('jetpack')) {
      if (this.jetOn) this.setJet(false);
      else if (this.fuel > 0) this.setJet(true);
      else bus.emit(Events.TOAST, { text: 'NO PETROL! FIND A TVS 50', color: '#ff8a1e' });
    }

    if (this.jetOn) {
      this.fuel -= PW.jetpackDrain * dt;
      this.jetTime += dt;
      if (this.fuel <= 0) { this.fuel = 0; this.setJet(false); bus.emit(Events.JETPACK_EMPTY, {}); }
      const ay = input.axisY() || (input.isDown('jump') ? -1 : 0);
      this.vx = approach(this.vx, ax * PW.jetpackSpeed * speedMul, PW.jetpackAccel * dt);
      this.vy = approach(this.vy, ay * PW.jetpackSpeed, PW.jetpackAccel * dt);
      if (ay === 0) this.vy = approach(this.vy, Math.sin(this.animT * 4) * 8, PW.jetpackAccel * dt);
      world.particles.emit('jetFlame', this.x + (this.facing > 0 ? 2 : this.w - 2), this.y + this.h - 1);
    } else {
      // horizontal
      const accel = this.onGround ? PH.accelGround : PH.accelAir;
      if (ax !== 0) this.vx = approach(this.vx, ax * maxRun, accel * dt);
      else this.vx = approach(this.vx, 0, (this.onGround ? PH.friction : PH.accelAir * 0.5) * dt);

      // wind
      const wind = world.windAt(this);
      if (wind) this.vx += wind * PH.windForce * dt;

      // gravity
      const gScale = this.inWater ? PH.water.gravityScale : 1;
      const maxFall = this.inWater ? PH.water.maxFall : PH.maxFall;
      this.vy = Math.min(this.vy + PH.gravity * gScale * dt, maxFall);

      // jump (coyote time + buffer; water = swim-jump anytime)
      this.jump.update(dt, this.onGround || this.inWater, input.wasPressed('jump'));
      if (this.jump.ready) {
        this.jump.consume();
        this.vy = -(this.inWater ? PH.water.jumpVel : PH.jumpVel);
        this.onGround = false;
        bus.emit(Events.PLAYER_JUMP, { x: this.x + this.w / 2, y: this.y + this.h, inWater: this.inWater });
      }
      if (input.wasReleased('jump') && this.vy < 0 && !this.inWater) this.vy *= PH.jumpCut;
      // drop through one-way platforms with Down
      this.dropThrough = input.isDown('down') && this.onGround;
    }

    // attacks
    if (input.wasPressed('punch')) {
      const canSlap = this.singam > 0 || world.bossFight; // boss fights: bare-handed slaps work too
      if (canSlap && this.punchCool <= 0) {
        this.punchT = PW.punchActive; this.punchCool = PW.punchCooldown; this.punchHits = new Set(); this.bossHitDone = false;
        bus.emit(Events.PUNCH_SWING, { x: this.x + this.w / 2, y: this.y + this.h / 2, facing: this.facing });
      } else if (!canSlap) bus.emit(Events.TOAST, { text: 'GET THE சிங்கம் POWER TO PUNCH!', color: '#ffd23b' });
    }
    if (input.wasPressed('shoot')) {
      if (this.hasGun && this.shootCool <= 0) {
        this.shootCool = PW.gunCooldown;
        world.spawnProjectile({ owner: 'player', x: this.x + (this.facing > 0 ? this.w : -10), y: this.y + 3, w: 10, h: 5,
          vx: this.facing * PW.sodaSpeed + this.vx * 0.3, vy: 0, sprite: 'soda_proj', spriteOffX: -3, spriteOffY: -6, flip: this.facing < 0, life: 1.6 });
        bus.emit(Events.SHOOT_SODA, { x: this.x + this.w / 2, y: this.y + 4, facing: this.facing });
      } else if (!this.hasGun) bus.emit(Events.TOAST, { text: 'NO கோலி சோடா YET!', color: '#8fe0b0' });
    }

    // integrate
    const wasGround = this.onGround, fallV = this.vy;
    moveBody(this, dt, world);
    if (this.onGround && !wasGround && fallV > 120) {
      bus.emit(Events.PLAYER_LAND, { x: this.x + this.w / 2, y: this.y + this.h, impact: fallV });
    }
    if (this.jetOn && this.onGround && input.axisY() > 0) this.setJet(false);

    // water state
    this.inWater = world.isWaterAt(this);
    if (this.inWater && !this.wasInWater && fallV > 60) world.particles.emit('splash', this.x + this.w / 2, this.y + this.h);
    this.wasInWater = this.inWater;

    // neon after-images in chill mode
    if (this.chill > 0 && Math.floor(this.animT * 30) % 3 === 0) world.particles.ghost(world.atlas.get(this.spriteName()), this.drawX(), this.drawY(), this.facing < 0);

    // derive anim state
    if (this.punchT > 0) this.state = 'punch';
    else if (this.jetOn) this.state = 'jetpack';
    else if (!this.onGround) this.state = this.vy < 0 ? 'jump' : 'fall';
    else this.state = Math.abs(this.vx) > 8 ? 'run' : 'idle';
  }

  setJet(on) {
    if (on === this.jetOn) return;
    this.jetOn = on;
    bus.emit(on ? Events.JETPACK_ON : Events.JETPACK_OFF, { fuel: this.fuel });
  }

  kill(cause = 'UNKNOWN') {
    if (!this.alive) return false;
    this.alive = false;
    this.jetOn = false;
    this.deadT = 0;
    this.vx = 0; this.vy = -200;
    this.deathCause = cause;
    return true;
  }

  updateDead(dt) {
    this.deadT += dt;
    this.vy += PH.gravity * 0.6 * dt;
    this.y += this.vy * dt;
  }

  spriteName() {
    switch (this.state) {
      case 'run': return this.skin + (Math.floor(this.animT * 10) % 2 ? '_run1' : '_run2');
      case 'jump': case 'fall': case 'jetpack': return this.skin + '_jump';
      case 'punch': return this.skin + '_punch';
      default: return this.skin + '_idle';
    }
  }
  drawX() { return Math.round(this.x + this.w / 2 - 8); }
  drawY() { return Math.round(this.y + this.h - 16); }

  render(ctx, cam, atlas, t) {
    const sx = this.drawX() - cam.rx, sy = this.drawY() - cam.ry;
    if (!this.alive) {
      ctx.save();
      ctx.translate(sx + 8, sy + 8);
      ctx.rotate(this.deadT * 8);
      ctx.drawImage(atlas.get(this.skin + '_jump'), -8, -8);
      ctx.restore();
      return;
    }
    if (this.grace > 0 && Math.floor(t * 20) % 2 === 0) return; // respawn blink
    const flip = this.facing < 0;
    if (this.jetOn || this.state === 'jetpack') atlas.draw(ctx, 'jet_overlay', sx + (flip ? 8 : 0), sy, { flip });
    if (this.chill > 0) {
      ctx.save(); ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 20);
      ctx.fillStyle = '#6fe878'; ctx.fillRect(sx + 3, sy + 15, 10, 1); ctx.restore();
    }
    atlas.draw(ctx, this.spriteName(), sx, sy, { flip, flash: this.singam > 0 && this.singam < 3 && Math.floor(t * 10) % 2 === 0 });
    if (this.singam > 0) {
      // glowing golden fist
      const fx = flip ? sx - (this.punching ? 6 : 0) : sx + 11 + (this.punching ? 6 : 0);
      ctx.save(); ctx.globalAlpha = 0.35 + 0.2 * Math.sin(t * 12); ctx.fillStyle = '#ffd23b';
      ctx.fillRect(fx - 1, sy + 7, 8, 7); ctx.restore();
      atlas.draw(ctx, 'fist_glow', fx, sy + 8, { flip });
    }
  }
}
