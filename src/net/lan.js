// ─────────────────────────────────────────────────────────────────────────────
//  lan.js — 2-player game over the local network, the same way as Sadugudu:
//  a direct browser-to-browser WebRTC link (see peer.js), no game server.
//
//  The host (Deva) runs the only real game. The guest (Samuel) sends his buttons
//  to the host and draws what the host sends back: a snapshot every frame on the
//  fast channel, and the game's events (sounds, sparks, captions) on the reliable one.
// ─────────────────────────────────────────────────────────────────────────────
import { bus } from '../eventBus.js';

export const ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'punch', 'shoot', 'jetpack'];

/** The guest's buttons, as the host's game reads them: same API as engine/input.js. */
export class RemoteInput {
  constructor() { this.down = new Set(); this.pressed = new Set(); this.released = new Set(); this.count = {}; }
  /** m.d = actions held, m.c = how many times each action has been pressed so far. */
  apply(m) {
    const now = new Set(m.d || []);
    for (const a of this.down) if (!now.has(a)) this.released.add(a);
    for (const [a, n] of Object.entries(m.c || {})) {
      if ((this.count[a] || 0) < n) { this.pressed.add(a); if (!now.has(a)) this.released.add(a); }
      this.count[a] = Math.max(this.count[a] || 0, n);
    }
    this.down = now;
  }
  clear() { this.down.clear(); this.pressed.clear(); this.released.clear(); }
  isDown(a) { return this.down.has(a); }
  wasPressed(a) { return this.pressed.has(a); }
  wasReleased(a) { return this.released.has(a); }
  axisX() { return (this.isDown('right') ? 1 : 0) - (this.isDown('left') ? 1 : 0); }
  axisY() { return (this.isDown('down') ? 1 : 0) - (this.isDown('up') ? 1 : 0); }
  endStep() { this.pressed.clear(); this.released.clear(); }
}

/** Guest side: turns the local keys into small input messages. */
export class InputSender {
  constructor() { this.count = {}; this.lastKey = ''; this.lastAt = 0; }
  /** Call once per fixed step, before input.endStep(). Returns a message to send, or null. */
  step(input, now) {
    for (const a of ACTIONS) if (input.wasPressed(a)) this.count[a] = (this.count[a] || 0) + 1;
    const d = ACTIONS.filter((a) => input.isDown(a));
    const key = d.join() + '|' + ACTIONS.map((a) => this.count[a] || 0).join();
    if (key === this.lastKey && now - this.lastAt < 80) return null; // resend now and then: the fast channel can drop
    this.lastKey = key; this.lastAt = now;
    return { t: 'in', d, c: { ...this.count } };
  }
}

const r1 = (v) => Math.round(v * 10) / 10;
const PLAYER_KEYS = ['x', 'y', 'vx', 'vy', 'facing', 'state', 'alive', 'out', 'gone', 'animT', 'deadT', 'grace', 'jetOn',
  'punchT', 'singam', 'chill', 'hp', 'hasGun', 'fuel', 'exiting', 'onGround'];
const PROJ_KEYS = ['x', 'y', 'w', 'h', 'sprite', 'color', 'flip', 'spriteOffX', 'spriteOffY', 'owner'];
const plain = (o, keys) => { const r = {}; for (const k of keys) if (o[k] !== undefined) r[k] = typeof o[k] === 'number' ? r1(o[k]) : o[k]; return r; };

/** Host side: everything the guest needs to draw this frame. */
export function snapshot(g, seq) {
  const s = g.session;
  const S = {
    t: 's', q: seq, st: g.stateName, lid: g.levelId, lv: g.levelIndex,
    g: { intro: g.intro, clearT: g.clearT, contT: g.contT, overT: g.overT, vicT: g.vicT, sIntroT: g.sIntroT },
    s: { score: s.score, lives: s.lives, lives2: s.lives2, combo: s.combo, comboT: s.comboT, bestCombo: s.bestCombo, continuesUsed: s.continuesUsed },
  };
  if (g.stateName === 'clear') S.ci = g.clearInfo;
  const w = g.world;
  if (w && g.twoPlayer) {
    S.w = { time: r1(w.time), tc: w.trophyCollected, bs: w.bossState, bi: w.bossIntro || 0, wall: w.arenaWallCol, deaths: w.deaths, msg: w.bossMsg };
    S.P = w.players.map((p) => plain(p, PLAYER_KEYS));
    S.E = w.enemies.map((e) => [e.uid, r1(e.x), r1(e.y), e.dir, e.flash > 0 ? 1 : 0, e.dying ? 1 : 0, r1(e.spin || 0), e.frameOverride ?? null, r1(e.animT)]);
    S.I = w.items.map((it) => (it.alive ? 1 : 0)).join('');
    S.R = w.projectiles.map((pr) => plain(pr, PROJ_KEYS));
    if (w.boss) {
      const b = {};
      for (const [k, v] of Object.entries(w.boss)) if (k !== 'def' && typeof v !== 'function') b[k] = v;
      S.B = b;
    }
  }
  return S;
}

/** Guest side: copy a snapshot's world into the local (never simulated) world. */
export function applyWorld(g, S) {
  const w = g.world;
  if (!w || !S.w) return;
  const W = S.w;
  w.time = W.time; w.trophyCollected = W.tc; w.deaths = W.deaths; w.bossIntro = W.bi;
  if (W.bs !== w.bossState) {
    w.bossState = W.bs;
    const T = 16;
    w.camera.setBounds(w.pixelW, w.pixelH, W.bs === 'fight' && w.arena ? (w.arena.startCol + 1) * T : 0);
  }
  w.arenaWallCol = W.wall;
  w.bossMsg = W.msg || null;
  S.P.forEach((sp, i) => {
    const p = w.players[i];
    if (!p) return;
    Object.assign(p, sp);
    if (p.jetOn && p.alive && Math.random() < 0.6) w.particles.emit('jetFlame', p.x + (p.facing > 0 ? 2 : p.w - 2), p.y + p.h - 1);
  });
  const byId = new Map(w.enemies.map((e) => [e.uid, e]));
  const keep = [];
  for (const [uid, x, y, dir, flash, dying, spin, fo, animT] of S.E) {
    const e = byId.get(uid);
    if (!e) continue;
    e.x = x; e.y = y; e.dir = dir; e.flash = flash ? 0.05 : 0; e.dying = !!dying; e.spin = spin; e.frameOverride = fo; e.animT = animT;
    keep.push(e);
  }
  w.enemies = keep;
  for (let i = 0; i < w.items.length; i++) w.items[i].alive = S.I[i] === '1';
  w.projectiles = S.R;
  if (w.boss && S.B) Object.assign(w.boss, S.B);
}

// Events the guest makes for itself (or that would double up) are not relayed.
const LOCAL_ONLY = new Set(['STATE_CHANGE', 'LEVEL_START', 'GAME_START', 'GAME_OVER', 'GAME_VICTORY', 'ACHIEVEMENT', 'MEME_CAPTION', 'BGM_CHANGE']);

/** Host side: collect the game's events while a guest is connected; flush() sends them once a frame. */
export class EventRelay {
  constructor() {
    this.queue = []; this.on = false;
    bus.on('*', (payload, type) => {
      if (!this.on || LOCAL_ONLY.has(type)) return;
      try { this.queue.push([type, JSON.parse(JSON.stringify(payload ?? {}))]); } catch { /* not plain data */ }
    });
  }
  flush(link) {
    if (!this.queue.length) return;
    if (link) link.send({ t: 'ev', E: this.queue });
    this.queue = [];
  }
}

/** Guest side: play the host's events here (sounds, sparks, shakes, captions, toasts). */
export function replayEvents(E) { for (const [type, payload] of E) bus.emit(type, payload); }
