// Achievements: pure bus listeners. Add one = add an entry to ACHIEVEMENTS.
import { CONFIG } from '../config.js';
import { bus, Events } from '../eventBus.js';

const KEY = 'thoothukudiDave.achievements';

/** { id, title, desc, on: busEvent, test(payload, stats) → bool } */
export const ACHIEVEMENTS = [
  { id: 'first_blood', title: 'MUDHAL ADI!', desc: 'Defeat your first enemy', on: Events.ENEMY_DEFEAT, test: () => true },
  { id: 'ondra_ton', title: 'ONDRA TON WEIGHTU', desc: 'Punch an enemy into orbit', on: Events.POWERUP_PUNCH_HIT, test: () => true },
  { id: 'parotta_premi', title: 'PAROTTA PREMI', desc: 'Eat 5 poricha parottas', on: Events.PICKUP, test: (p, s) => p.itemId === 'parotta' && ++s.parotta >= 5 },
  { id: 'macaroon_king', title: 'MACAROON RAJA', desc: 'Collect 15 macaroon boxes', on: Events.PICKUP, test: (p, s) => p.itemId === 'macaroon' && ++s.macaroon >= 15 },
  { id: 'thappichitten', title: 'MAYIRIZHAIYIL THAPPICHITTEN', desc: '3 near misses', on: Events.NEAR_MISS, test: (p, s) => ++s.near >= 3 },
  { id: 'vera_level', title: 'VERA LEVEL COMBO', desc: 'Reach a x5 combo', on: Events.COMBO_STREAK, test: (p) => p.count >= 5 },
  { id: 'koomapatti', title: 'KOOMAPATTI EXPRESS', desc: 'Fire up the TVS 50 jetpack', on: Events.JETPACK_ON, test: () => true },
  { id: 'ore_adi', title: 'ORE ADI, ORE LEVEL', desc: 'Clear a level without dying', on: Events.LEVEL_CLEAR, test: (p) => p.deaths === 0 },
  { id: 'saadharanam', title: 'IDHELLAM SAADHARANAM', desc: 'Die 10 times. Arasiyalla idhellam saadharanamappa!', on: Events.PLAYER_DEATH, test: (p, s) => ++s.deaths >= 10 },
  { id: 'salt_baron', title: 'THOOTHUKUDI MASS', desc: 'Defeat the Salt Baron and finish the game', on: Events.GAME_VICTORY, test: () => true },
];

export class Achievements {
  constructor() {
    this.unlocked = new Set();
    try { this.unlocked = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { /* ignore */ }
    this.stats = { parotta: 0, macaroon: 0, near: 0, deaths: 0 };
    if (!CONFIG.FEATURES.achievements) return;
    for (const a of ACHIEVEMENTS) {
      bus.on(a.on, (payload) => {
        if (this.unlocked.has(a.id)) { a.test(payload || {}, this.stats); return; }
        if (a.test(payload || {}, this.stats)) this.unlock(a);
      });
    }
  }
  unlock(a) {
    this.unlocked.add(a.id);
    try { localStorage.setItem(KEY, JSON.stringify([...this.unlocked])); } catch { /* ignore */ }
    bus.emit(Events.ACHIEVEMENT, { id: a.id, title: a.title, desc: a.desc });
  }
  list() { return ACHIEVEMENTS.map((a) => ({ ...a, done: this.unlocked.has(a.id) })); }
}
