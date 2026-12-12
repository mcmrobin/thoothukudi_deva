// ─────────────────────────────────────────────────────────────────────────────
//  eventBus.js — tiny typed Pub/Sub bus.
//  Gameplay code only EMITS events. Audio, VFX, HUD, achievements and scoring
//  SUBSCRIBE. Adding a new reaction to something = registering one listener.
// ─────────────────────────────────────────────────────────────────────────────

/** Canonical event names. Payload shapes are documented inline. */
export const Events = Object.freeze({
  // flow
  GAME_START: 'GAME_START',               // {}
  LEVEL_START: 'LEVEL_START',             // {index, level}
  LEVEL_CLEAR: 'LEVEL_CLEAR',             // {index, level, deaths, time}
  GAME_OVER: 'GAME_OVER',                 // {score}
  GAME_VICTORY: 'GAME_VICTORY',           // {score}
  STATE_CHANGE: 'STATE_CHANGE',           // {from, to}

  // player
  PLAYER_JUMP: 'PLAYER_JUMP',             // {x, y, inWater}
  PLAYER_LAND: 'PLAYER_LAND',             // {x, y, impact}
  PLAYER_DEATH: 'PLAYER_DEATH',           // {x, y, cause, livesLeft}
  PLAYER_RESPAWN: 'PLAYER_RESPAWN',       // {x, y}
  JETPACK_ON: 'JETPACK_ON',               // {fuel}
  JETPACK_OFF: 'JETPACK_OFF',             // {fuel}
  JETPACK_EMPTY: 'JETPACK_EMPTY',         // {}
  NEAR_MISS: 'NEAR_MISS',                 // {x, y, source}

  // combat
  PUNCH_SWING: 'PUNCH_SWING',             // {x, y, facing}
  POWERUP_PUNCH_HIT: 'POWERUP_PUNCH_HIT', // {x, y, enemyId}
  SHOOT_SODA: 'SHOOT_SODA',               // {x, y, facing}
  ENEMY_HIT: 'ENEMY_HIT',                 // {x, y, enemyId, hp}
  ENEMY_DEFEAT: 'ENEMY_DEFEAT',           // {x, y, enemyId, by, score, sound?}

  // items
  PICKUP: 'PICKUP',                       // {x, y, itemId, score, sound?, caption?}
  POWERUP_COLLECT: 'POWERUP_COLLECT',     // {x, y, itemId, sound?}
  POWERUP_EXPIRE: 'POWERUP_EXPIRE',       // {power}
  TROPHY_COLLECTED: 'TROPHY_COLLECTED',   // {x, y, itemId, name}
  DOOR_OPEN: 'DOOR_OPEN',                 // {x, y}
  DOOR_ENTER: 'DOOR_ENTER',               // {x, y}

  // meta / scoring
  SCORE_CHANGE: 'SCORE_CHANGE',           // {score, delta}
  COMBO_STREAK: 'COMBO_STREAK',           // {count, multiplier}
  COMBO_END: 'COMBO_END',                 // {count}
  EXTRA_LIFE: 'EXTRA_LIFE',               // {lives}
  ACHIEVEMENT: 'ACHIEVEMENT',             // {id, title, desc}

  // presentation requests
  SCREEN_SHAKE: 'SCREEN_SHAKE',           // {amount}
  FLOAT_TEXT: 'FLOAT_TEXT',               // {x, y, text, color}
  BOSS_START: 'BOSS_START',               // {bossId, name}
  BOSS_HIT: 'BOSS_HIT',                   // {bossId, hp, x, y}
  BOSS_DEFEAT: 'BOSS_DEFEAT',             // {bossId, x, y}
  PLAYER_HURT: 'PLAYER_HURT',             // {hp, cause}
  MEME_CAPTION: 'MEME_CAPTION',           // {text, eventKey, source:'mp3'|'synth', file}
  BGM_CHANGE: 'BGM_CHANGE',               // {title, source}
  TOAST: 'TOAST',                         // {text, color, time}
});

class EventBus {
  constructor() {
    /** @type {Map<string, Set<Function>>} */
    this.listeners = new Map();
    this.log = [];          // ring buffer of recent events (dev tools)
    this.logSize = 60;
    this.debug = false;
  }

  /** Subscribe. Use type '*' to receive everything as fn(payload, type). Returns an unsubscribe fn. */
  on(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(fn);
    return () => this.off(type, fn);
  }

  once(type, fn) {
    const off = this.on(type, (p, t) => { off(); fn(p, t); });
    return off;
  }

  off(type, fn) {
    const set = this.listeners.get(type);
    if (set) set.delete(fn);
  }

  emit(type, payload = {}) {
    this.log.push({ type, t: performance.now() });
    if (this.log.length > this.logSize) this.log.shift();
    if (this.debug) console.debug('[bus]', type, payload);
    this._dispatch(this.listeners.get(type), payload, type);
    this._dispatch(this.listeners.get('*'), payload, type);
  }

  _dispatch(set, payload, type) {
    if (!set) return;
    for (const fn of [...set]) {
      try { fn(payload, type); }
      catch (err) { console.error(`[bus] listener for ${type} failed:`, err); }
    }
  }

  clear() { this.listeners.clear(); }
}

export const bus = new EventBus();
