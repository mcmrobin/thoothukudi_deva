// ─────────────────────────────────────────────────────────────────────────────
//  main.js — bootloader, fixed-timestep loop (60 Hz) and state machine.
//  States are plain objects in STATES; add a game mode with registerState().
// ─────────────────────────────────────────────────────────────────────────────
import { CONFIG } from './config.js';
import { bus, Events } from './eventBus.js';
import { Input } from './engine/input.js';
import { Camera } from './engine/camera.js';
import { ParticleSystem } from './engine/particles.js';
import { World } from './engine/world.js';
import { bindFx } from './engine/fxBindings.js';
import { SpriteAtlas } from './graphics/spriteAtlas.js';
import { Background } from './graphics/backgrounds.js';
import { BIOMES } from './graphics/tilesets.js';
import { drawText, wrapText, loadFonts } from './graphics/font.js';
import { AudioManager } from './audio/audioManager.js';
import { CAMPAIGN } from './levels/campaign.js';
import { parseLevel } from './levels/levelParser.js';
import { HUD } from './ui/hud.js';
import { DevTools } from './ui/devTools.js';
import { Achievements } from './ui/achievements.js';
import { Session } from './session.js';
import { initScreenMode, toggleFullscreen } from './ui/screenMode.js';
import { initTouchControls } from './ui/touchControls.js';

const V = CONFIG.VIEW;
const PLAY_H = V.H - V.HUD_TOP - V.HUD_BOTTOM;
const ATTRIB_Y = 184; // title-screen credit line; a click or tap on it opens the author's site
const AUTHOR_URL = 'https://robinsons.page/';

// ── boss victory card: the lesson, in Tamil first ──────────────────────────
function renderBossCard(g, ctx, m) {
  const a = Math.min(1, m.t * 3);
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(0,0,30,0.93)'; ctx.fillRect(8, V.HUD_TOP + 6, V.W - 16, PLAY_H - 12);
  ctx.strokeStyle = '#ffd23b'; ctx.strokeRect(8.5, V.HUD_TOP + 6.5, V.W - 17, PLAY_H - 13);
  let y = V.HUD_TOP + 12;
  drawText(ctx, m.title, V.W / 2, y, '#55ff55', { align: 'center' }); y += 14;
  if (m.header) { drawText(ctx, m.header, V.W / 2, y, '#aaaaff', { align: 'center' }); y += 16; }
  for (const l of m.tamil.flatMap((t) => wrapText(t, V.W - 28))) { drawText(ctx, l, V.W / 2, y, '#ffd23b', { align: 'center', shadow: '#000' }); y += 15; }
  if (m.civic) for (const l of wrapText(m.civic, V.W - 28)) { y += 2; drawText(ctx, l, V.W / 2, y, '#6fe878', { align: 'center' }); y += 14; }
  y += 4;
  for (const l of m.note) { drawText(ctx, l, V.W / 2, y, '#ffffff', { align: 'center' }); y += 10; }
  if (m.t > 2 && Math.floor(m.t * 2.5) % 2 === 0) drawText(ctx, 'PRESS ENTER', V.W / 2, V.HUD_TOP + PLAY_H - 18, '#ffff55', { align: 'center' });
  ctx.globalAlpha = 1;
}

// ── state registry ──────────────────────────────────────────────────────────
export const STATES = {};
export function registerState(name, impl) { STATES[name] = impl; }

registerState('title', {
  enter(g) { g.world = null; g.titleBg = g.titleBg || new Background('uppalam', BIOMES.uppalam, { signs: false }); g.audio.playMusic('title'); },
  update(g, dt) { g.titleT += dt; },
  key(g, code) { if (g.input.matches('confirm', code)) g.newGame(); },
  render(g, ctx) {
    g.titleBg.render(ctx, g.titleT * 30, 0, g.titleT, V.W, V.H);
    ctx.fillStyle = 'rgba(0,0,40,0.66)'; ctx.fillRect(0, 0, V.W, V.H);
    drawText(ctx, 'தூத்துக்குடி', V.W / 2 + 2, 12, '#7a3a00', { align: 'center', scale: 3 });
    drawText(ctx, 'தூத்துக்குடி', V.W / 2, 10, '#ffd23b', { align: 'center', scale: 3 });
    drawText(ctx, 'தேவா', V.W / 2 + 2, 52, '#7a0000', { align: 'center', scale: 3 });
    drawText(ctx, 'தேவா', V.W / 2, 50, '#ff5555', { align: 'center', scale: 3 });
    const bob = Math.round(Math.sin(g.titleT * 4) * 2);
    g.atlas.draw(ctx, Math.floor(g.titleT * 6) % 2 ? 'player_run1' : 'player_run2', V.W / 2 - 8, 98 + bob);
    ['macaroon', 'parotta', 'oyster', 'coffee'].forEach((s, i) => g.atlas.draw(ctx, s, V.W / 2 - 70 + i * 40 + (i > 1 ? 24 : 0), 100));
    if (Math.floor(g.titleT * 2.5) % 2 === 0) drawText(ctx, 'PRESS ENTER TO START', V.W / 2, 136, '#ffff55', { align: 'center', shadow: '#000' });
    drawText(ctx, `HI-SCORE ${String(g.session.highScore).padStart(7, '0')}`, V.W / 2, 160, '#55ffff', { align: 'center' });
    drawText(ctx, 'BY ROBIN · ROBINSONS.PAGE', V.W / 2, ATTRIB_Y, '#9a9ab0', { align: 'center' });
  },
});

registerState('play', {
  enter(g, p = {}) { g.intro = p.intro ?? 2.6; },
  key(g, code) {
    if (g.intro > 0 && (g.input.matches('confirm', code) || g.input.matches('jump', code))) g.intro = 0.0001;
    const msg = g.world && g.world.bossMsg;
    if (msg && msg.t > 2 && g.input.matches('confirm', code)) g.world.bossMsg = null;
  },
  update(g, dt) {
    g.hud.update(dt);
    if (g.intro > 0) { g.intro -= dt; g.world.time += dt; return; }
    if (g.hitstop > 0) { g.hitstop -= dt; return; }
    const w = g.world;
    if (w.bossMsg) { w.bossMsg.t += dt; w.time += dt; g.particles.update(dt); if (w.bossMsg.t > 14) w.bossMsg = null; return; } // victory card: the world waits
    w.update(dt, g.input);
    g.session.update(dt);
    if (w.player.alive) g.camera.follow(w.player, dt);
    g.camera.update(dt);
    g.particles.update(dt);
    if (g.pendingDeath) {
      g.pendingDeath.t -= dt;
      if (g.pendingDeath.t <= 0) {
        const over = g.pendingDeath.gameOver;
        g.pendingDeath = null;
        if (over) g.setState(g.session.continuesLeft > 0 ? 'continue' : 'gameover');
        else { g.session.lives--; w.respawnPlayer(); }
      }
    }
    if (w.player.exiting) {
      g.exitT = (g.exitT || 0) + dt;
      if (g.exitT > 0.6) { g.exitT = 0; g.levelComplete(); }
    }
  },
  render(g, ctx) {
    g.renderWorld(ctx);
    if (g.intro > 0) {
      const m = g.world.meta, a = Math.min(1, g.intro * 2);
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, V.HUD_TOP + 36, V.W, 84);
      drawText(ctx, g.levelIndex >= 0 ? `LEVEL ${g.levelIndex + 1}` : 'CUSTOM LEVEL', V.W / 2, V.HUD_TOP + 42, '#55ffff', { align: 'center' });
      drawText(ctx, (m.name || g.world.level.name).slice(0, 50), V.W / 2, V.HUD_TOP + 55, '#ffd23b', { align: 'center', shadow: '#000' });
      wrapText(`GOAL: ${m.goal || 'GET THE TROPHY'}`, 300).slice(0, 2).forEach((l, i) => drawText(ctx, l, V.W / 2, V.HUD_TOP + 72 + i * 13, '#ffffff', { align: 'center' }));
      if (m.tip) drawText(ctx, `TIP: ${m.tip}`.slice(0, 60), V.W / 2, V.HUD_TOP + 102, '#aaffaa', { align: 'center' });
      ctx.globalAlpha = 1;
    }
    if (g.world.bossMsg) renderBossCard(g, ctx, g.world.bossMsg);
  },
});

registerState('paused', {
  key(g, code) { if (g.input.matches('pause', code) || g.input.matches('confirm', code)) g.setState('play', { intro: 0 }); },
  update(g, dt) { g.hud.update(dt); },
  render(g, ctx) {
    g.renderWorld(ctx);
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, V.HUD_TOP, V.W, PLAY_H);
    drawText(ctx, 'PAUSED', V.W / 2, 70, '#ffff55', { align: 'center', scale: 2 });
    drawText(ctx, 'என்ன ஆச்சு? டீ பிரேக்கா?', V.W / 2, 96, '#ffffff', { align: 'center' });
  },
});

registerState('clear', {
  enter(g, p) { g.clearT = 0; g.clearInfo = p; },
  key(g, code) { if (g.clearT > 0.8 && g.input.matches('confirm', code)) g.nextLevel(); },
  update(g, dt) { g.clearT += dt; g.hud.update(dt); g.particles.update(dt); if (g.clearT > 5) g.nextLevel(); },
  render(g, ctx) {
    g.renderWorld(ctx);
    const i = g.clearInfo;
    ctx.fillStyle = 'rgba(0,0,40,0.94)'; ctx.fillRect(20, 40, V.W - 40, 110);
    ctx.strokeStyle = '#ffd23b'; ctx.strokeRect(20.5, 40.5, V.W - 41, 109);
    drawText(ctx, 'LEVEL CLEAR!', V.W / 2, 50, '#ffd23b', { align: 'center', scale: 2 });
    drawText(ctx, 'தூத்துக்குடி மாஸ்!', V.W / 2, 68, '#ff8fb0', { align: 'center' });
    drawText(ctx, `${i.trophy} SECURED`, V.W / 2, 86, '#ffffff', { align: 'center' });
    drawText(ctx, `CLEAR BONUS     +${i.bonus}`, V.W / 2, 102, '#55ff55', { align: 'center' });
    drawText(ctx, i.noDeath ? `NO-DEATH BONUS  +${i.noDeathBonus}` : `DEATHS: ${i.deaths}`, V.W / 2, 112, i.noDeath ? '#55ff55' : '#ff5555', { align: 'center' });
    if (g.clearT > 0.8 && Math.floor(g.clearT * 3) % 2 === 0) drawText(ctx, 'PRESS ENTER', V.W / 2, 132, '#ffff55', { align: 'center' });
  },
});

registerState('continue', {
  enter(g) { g.contT = CONFIG.PLAYER.continueSeconds; g.contLast = Math.ceil(g.contT); g.audio.stopMusic(); },
  key(g, code) {
    if (!g.input.matches('confirm', code) || g.contT > CONFIG.PLAYER.continueSeconds - 0.4) return; // ignore a held key
    g.session.useContinue();
    g.restartLevel();
  },
  update(g, dt) {
    g.contT -= dt; g.hud.update(dt); g.particles.update(dt);
    const n = Math.ceil(g.contT);
    if (n !== g.contLast) { g.contLast = n; if (n > 0) g.audio.play('COMBO_STREAK', { forceSynth: true, ignoreCooldown: true, caption: false }); }
    if (g.contT <= 0) g.setState('gameover');
  },
  render(g, ctx) {
    g.renderWorld(ctx);
    ctx.fillStyle = 'rgba(0,0,40,0.9)'; ctx.fillRect(0, V.HUD_TOP, V.W, PLAY_H);
    drawText(ctx, 'CONTINUE?', V.W / 2, 34, '#ffff55', { align: 'center', scale: 2 });
    const n = Math.max(0, Math.ceil(g.contT));
    const urgent = n <= 3;
    drawText(ctx, String(n), V.W / 2, 58, urgent && Math.floor(g.contT * 6) % 2 ? '#ffffff' : (urgent ? '#ff5555' : '#55ffff'), { align: 'center', scale: 5 });
    // the CONTINUE button: its bar drains with the countdown
    const bw = 140, bh = 22, bx = Math.round(V.W / 2 - bw / 2), by = 108;
    const f = Math.max(0, g.contT / CONFIG.PLAYER.continueSeconds);
    ctx.fillStyle = '#000000'; ctx.fillRect(bx + 3, by + 3, bw, bh);
    ctx.fillStyle = '#7a5a00'; ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = urgent ? '#ff5555' : '#ffd23b'; ctx.fillRect(bx, by, Math.round(bw * f), bh);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
    drawText(ctx, 'CONTINUE', V.W / 2, by + 8, '#141414', { align: 'center' });
    const left = g.session.continuesLeft;
    drawText(ctx, `${left} CONTINUE${left === 1 ? '' : 'S'} LEFT`, V.W / 2, 140, '#aaaaff', { align: 'center' });
  },
});

registerState('gameover', {
  enter(g) { g.overT = 0; bus.emit(Events.GAME_OVER, { score: g.session.score }); g.audio.stopMusic(); },
  key(g, code) { if (g.overT > 1.2 && g.input.matches('confirm', code)) g.setState('title'); },
  update(g, dt) { g.overT += dt; g.hud.update(dt); g.particles.update(dt); },
  render(g, ctx) {
    g.renderWorld(ctx);
    ctx.fillStyle = 'rgba(40,0,0,0.92)'; ctx.fillRect(0, V.HUD_TOP, V.W, PLAY_H);
    drawText(ctx, 'GAME OVER', V.W / 2, 60, '#ff5555', { align: 'center', scale: 2 });
    drawText(ctx, 'என்ன வாழ்க்கை டா இது...', V.W / 2, 86, '#ffffff', { align: 'center' });
    drawText(ctx, `FINAL SCORE ${g.session.score}`, V.W / 2, 104, '#ffd23b', { align: 'center' });
    if (g.overT > 1.2) drawText(ctx, 'PRESS ENTER', V.W / 2, 126, '#ffff55', { align: 'center' });
  },
});

registerState('victory', {
  enter(g) { g.vicT = 0; bus.emit(Events.GAME_VICTORY, { score: g.session.score }); g.audio.playMusic('harbour_mass'); },
  key(g, code) { if (g.vicT > 2 && g.input.matches('confirm', code)) g.setState('title'); },
  update(g, dt) {
    g.vicT += dt; g.hud.update(dt); g.particles.update(dt);
    if (Math.random() < 0.15) g.particles.emit('confetti', g.camera.x + Math.random() * V.W, g.camera.y + 10);
  },
  render(g, ctx) {
    g.renderWorld(ctx);
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, V.HUD_TOP, V.W, PLAY_H);
    drawText(ctx, 'வெற்றி!', V.W / 2, 40, '#ffd23b', { align: 'center', scale: 2 });
    ['THE SALT BARON IS DEFEATED.', 'தூத்துக்குடி IS FREE. பரோட்டா FOR EVERYONE!', '', `FINAL SCORE ${g.session.score}`, `BEST COMBO X${g.session.bestCombo}`]
      .forEach((l, i) => drawText(ctx, l, V.W / 2, 70 + i * 14, i === 3 ? '#55ffff' : '#ffffff', { align: 'center' }));
    if (g.vicT > 2) drawText(ctx, 'PRESS ENTER', V.W / 2, 140, '#ffff55', { align: 'center' });
  },
});

// ── Game ────────────────────────────────────────────────────────────────────
class Game {
  constructor(canvas, modalRoot) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.input = new Input(CONFIG.KEYS);
    this.camera = new Camera(V.W, PLAY_H);
    this.particles = new ParticleSystem();
    this.atlas = new SpriteAtlas().build();
    this.session = new Session();
    this.audio = new AudioManager();
    this.hud = new HUD(this.session, this.atlas);
    this.achievements = new Achievements();
    this.dev = new DevTools(this, modalRoot);
    this.state = null; this.stateName = '';
    this.world = null; this.levelIndex = 0;
    this.titleT = 0; this.hitstop = 0;
    this.fps = 0; this._fpsAcc = 0; this._fpsN = 0;
    bindFx(this);

    this.session.onDeath = (world, cause) => {
      const gameOver = this.session.lives <= 0;
      bus.emit(Events.PLAYER_DEATH, { x: world.player.x, y: world.player.y, cause, livesLeft: gameOver ? 0 : this.session.lives - 1 });
      bus.emit(Events.TOAST, { text: cause, color: '#ff5555', time: 2 });
      this.pendingDeath = { t: CONFIG.PLAYER.deathTime, gameOver };
    };

    bus.on(Events.BOSS_DEFEAT, (p) => { if (p.sound) this.audio.play(p.sound, { caption: false, ignoreCooldown: true }); });
    this.input.onKey((code) => this.onKey(code));
    const unlock = () => this.audio.unlock();
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
  }

  async boot() {
    await loadFonts();
    this.setState('title');
    this.audio.init().catch((e) => console.warn('[audio] init failed', e));
    this.last = performance.now();
    this.acc = 0;
    requestAnimationFrame((t) => this.frame(t));
  }

  setState(name, params) {
    const from = this.stateName;
    if (this.state && this.state.exit) this.state.exit(this);
    this.state = STATES[name]; this.stateName = name;
    if (this.state.enter) this.state.enter(this, params);
    bus.emit(Events.STATE_CHANGE, { from, to: name });
  }

  onKey(code) {
    const I = this.input;
    if (code === 'Escape' && this.dev.isOpen) { this.dev.close(); return; }
    if (CONFIG.FEATURES.devTools) {
      if (I.matches('soundboard', code)) return this.dev.toggleSoundboard();
      if (I.matches('levels', code)) return this.dev.toggleLevels();
      if (I.matches('hitbox', code)) return this.dev.toggleHitboxes();
    }
    if (this.dev.isOpen) { if (code === 'KeyR' && this.dev.open === 'sound') this.audio.reloadManifest().then(() => this.dev.renderSoundboard()); return; }
    if (I.matches('mute', code)) return this.audio.toggleMute();
    if (I.matches('music', code)) return this.audio.toggleMusic();
    if (I.matches('crt', code)) return this.toggleCrt();
    if (I.matches('fullscreen', code)) return toggleFullscreen();
    if (I.matches('pause', code) && this.stateName === 'play' && this.world) return this.setState('paused');
    if (this.state && this.state.key) this.state.key(this, code);
  }

  toggleCrt() {
    const on = document.body.classList.toggle('crt-off');
    bus.emit(Events.TOAST, { text: on ? 'CRT SCANLINES OFF' : 'CRT SCANLINES ON' });
  }

  newGame() {
    this.audio.unlock();
    this.session.reset();
    bus.emit(Events.GAME_START, {});
    this.startLevel(0);
  }

  /** Play the current stage again from its start (used by CONTINUE). */
  restartLevel() { this.startLevel(this.levelIndex, this.levelIndex < 0 ? this.levelParsed : null); }

  /** index -1 = custom parsed level */
  startLevel(index, customParsed = null) {
    const parsed = customParsed || parseLevel(CAMPAIGN[index]);
    this.levelParsed = parsed;
    if (parsed.errors.length) { console.error('Level errors', parsed.errors); bus.emit(Events.TOAST, { text: 'LEVEL HAS ERRORS - SEE CONSOLE', color: '#ff5555' }); return; }
    this.levelIndex = customParsed ? -1 : index;
    this.session.levelIndex = this.levelIndex;
    this.particles.clear();
    this.pendingDeath = null; this.exitT = 0; this.hitstop = 0;
    this.world = new World(parsed, { atlas: this.atlas, particles: this.particles, camera: this.camera, session: this.session });
    bus.emit(Events.LEVEL_START, { index: this.levelIndex, level: parsed.meta });
    this.audio.playMusic(parsed.meta.bgm || (BIOMES[parsed.meta.biome] || BIOMES.uppalam).bgm);
    this.setState('play', { intro: 2.6 });
  }

  levelComplete() {
    const w = this.world, S = CONFIG.SCORING;
    const noDeath = w.deaths === 0;
    const bonus = S.levelClearBonus * Math.max(1, this.levelIndex + 1);
    this.session.award(bonus, w.player.x, w.player.y - 20, { float: 'CLEAR BONUS!', combo: false });
    if (noDeath) this.session.award(S.noDeathBonus, w.player.x, w.player.y - 32, { float: 'NO DEATH BONUS!', combo: false });
    bus.emit(Events.LEVEL_CLEAR, { index: this.levelIndex, level: w.meta, deaths: w.deaths, time: w.time });
    this.setState('clear', { bonus, noDeath, noDeathBonus: S.noDeathBonus, deaths: w.deaths, trophy: (w.meta.trophyName || 'TROPHY').toUpperCase() });
  }

  nextLevel() {
    if (this.levelIndex < 0) return this.setState('title');
    const next = this.levelIndex + 1;
    if (next >= CAMPAIGN.length) this.setState('victory');
    else this.startLevel(next);
  }

  frame(now) {
    let dt = (now - this.last) / 1000;
    this.last = now;
    if (dt > CONFIG.MAX_FRAME) dt = CONFIG.MAX_FRAME;
    this.acc += dt;
    this._fpsAcc += dt; this._fpsN++;
    if (this._fpsAcc > 0.5) { this.fps = Math.round(this._fpsN / this._fpsAcc); this._fpsAcc = 0; this._fpsN = 0; }
    const step = CONFIG.FIXED_DT;
    while (this.acc >= step) {
      if (!this.dev.isOpen) this.state.update(this, step);
      else this.hud.update(step);
      this.input.endStep();
      this.acc -= step;
    }
    this.render();
    requestAnimationFrame((t) => this.frame(t));
  }

  renderWorld(ctx) {
    if (!this.world) return;
    ctx.save();
    ctx.translate(0, V.HUD_TOP);
    ctx.beginPath(); ctx.rect(0, 0, V.W, PLAY_H); ctx.clip();
    this.world.render(ctx, V.W, PLAY_H);
    ctx.restore();
    this.hud.render(ctx, this.world, this.levelIndex >= 0 ? this.levelIndex + 1 : 'C');
  }

  render() {
    const ctx = this.ctx;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, V.W, V.H);
    this.state.render(this, ctx);
    if (!this.world) this.hud.renderOverlays(ctx);
    if (CONFIG.DEBUG.showFps) drawText(ctx, `${this.fps} FPS`, V.W - 2, V.HUD_TOP + 2, '#55ff55', { align: 'right', shadow: '#000' });
  }
}

// ── scaling: fill the window, keeping the 16:10 shape ──────────────────────
function fit(canvas) {
  const full = document.body.classList.contains('full');
  const vv = window.visualViewport;
  const w = vv ? vv.width : window.innerWidth, h = vv ? vv.height : window.innerHeight;
  const availW = full ? w : w - 40, availH = full ? h : h - 90;
  let s = Math.min(availW / V.W, availH / V.H);
  // whole-number steps keep pixels even on a desktop window; fullscreen and phones use every pixel
  if (!full && s >= 2) s = Math.floor(s * 2) / 2;
  s = Math.max(0.5, s);
  canvas.style.width = `${Math.floor(V.W * s)}px`;
  canvas.style.height = `${Math.floor(V.H * s)}px`;
}

window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game');
  canvas.width = V.W; canvas.height = V.H;
  if (!CONFIG.FEATURES.crt) document.body.classList.add('crt-off');
  const game = new Game(canvas, document.getElementById('modal-root'));
  initScreenMode({
    onFit: () => fit(canvas),
    onPortrait: () => { if (game.stateName === 'play' && game.world) game.setState('paused'); },
  });
  initTouchControls(game.input, { isBlocked: () => game.dev.isOpen });
  // phones have no keyboard: a tap on the screen does what Enter does (start, continue)
  const onCredit = (e) => {
    if (game.stateName !== 'title') return false;
    const r = canvas.getBoundingClientRect();
    return (e.clientY - r.top) / r.height * V.H >= ATTRIB_Y - 4;
  };
  canvas.addEventListener('pointerup', (e) => {
    if (game.dev.isOpen) return;
    if (onCredit(e)) { window.open(AUTHOR_URL, '_blank', 'noopener'); return; }
    if (e.pointerType !== 'mouse') game.onKey('Enter');
  });
  canvas.addEventListener('pointermove', (e) => { canvas.style.cursor = onCredit(e) ? 'pointer' : ''; });
  window.thoothukudiDeva = game; // handy for console tinkering & automated tests
  game.boot();
});
