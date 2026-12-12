// Score, lives, combo meter and high score for one play-through.
import { CONFIG } from './config.js';
import { bus, Events } from './eventBus.js';

const S = CONFIG.SCORING;
const HS_KEY = 'thoothukudiDeva.highScore';

export class Session {
  constructor() {
    this.highScore = 0;
    try { this.highScore = +localStorage.getItem(HS_KEY) || 0; } catch { /* storage blocked */ }
    this.reset();
    this.onDeath = null; // set by the game state machine
  }

  reset(twoPlayer = false) {
    this.twoPlayer = twoPlayer;
    this.score = 0;
    this.lives = CONFIG.PLAYER.startLives;   // Deva's spare lives
    this.lives2 = CONFIG.PLAYER.startLives;  // Samuel's, in a 2-player game
    this.levelIndex = 0;
    this.combo = 0; this.comboT = 0; this.bestCombo = 0;
    this.nextLife = S.extraLifeEvery;
    this.totalDeaths = 0;
    this.continuesUsed = 0;
  }

  get continuesLeft() { return Math.max(0, CONFIG.PLAYER.continues - this.continuesUsed); }

  /** Spend a continue: full lives again, score kept, combo cleared. */
  useContinue() {
    this.continuesUsed++;
    this.lives = CONFIG.PLAYER.startLives;
    this.lives2 = CONFIG.PLAYER.startLives;
    this.combo = 0; this.comboT = 0;
  }

  livesOf(i) { return i === 1 ? this.lives2 : this.lives; }
  setLives(i, n) { if (i === 1) this.lives2 = n; else this.lives = n; }

  get multiplier() {
    if (!CONFIG.FEATURES.combos || this.combo < 2) return 1;
    return Math.min(S.comboMaxMultiplier, 1 + Math.floor((this.combo - 1) / 3));
  }

  /** Add points (with combo multiplier) and pop a floating text. */
  award(points, x, y, { float = null, combo = true } = {}) {
    if (combo && CONFIG.FEATURES.combos) {
      this.combo++; this.comboT = S.comboWindow;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      if (S.comboMilestones.includes(this.combo)) bus.emit(Events.COMBO_STREAK, { count: this.combo, multiplier: this.multiplier, x, y });
    }
    const mult = combo ? this.multiplier : 1;
    const delta = Math.round(points * mult);
    this.score += delta;
    if (CONFIG.FEATURES.floatingText) {
      const txt = (float || `+${delta}`) + (mult > 1 ? ` X${mult}` : '');
      bus.emit(Events.FLOAT_TEXT, { x, y, text: txt, color: mult > 1 ? '#ff8fb0' : '#ffd23b' });
    }
    while (this.score >= this.nextLife) {
      const who = this.twoPlayer && this.lives2 < this.lives ? 1 : 0; // the friend with fewer lives gets it
      this.setLives(who, this.livesOf(who) + 1); this.nextLife += S.extraLifeEvery;
      bus.emit(Events.EXTRA_LIFE, { lives: this.livesOf(who), pi: who });
    }
    if (this.score > this.highScore) {
      this.highScore = this.score;
      try { localStorage.setItem(HS_KEY, String(this.highScore)); } catch { /* ignore */ }
    }
    bus.emit(Events.SCORE_CHANGE, { score: this.score, delta });
  }

  update(dt) {
    if (this.comboT > 0) {
      this.comboT -= dt;
      if (this.comboT <= 0) {
        if (this.combo >= 3) bus.emit(Events.COMBO_END, { count: this.combo });
        this.combo = 0;
      }
    }
  }

  onPlayerDeath(world, cause) {
    this.totalDeaths++;
    this.combo = 0; this.comboT = 0;
    if (this.onDeath) this.onDeath(world, cause);
  }
}
