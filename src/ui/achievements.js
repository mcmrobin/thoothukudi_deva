// Achievements: pure bus listeners. Add one = add an entry to ACHIEVEMENTS.
import { CONFIG } from '../config.js';
import { bus, Events } from '../eventBus.js';

const KEY = 'thoothukudiDeva.achievements';

/** { id, title, desc, on: busEvent, test(payload, stats) → bool } */
export const ACHIEVEMENTS = [
  { id: 'first_blood', title: 'முதல் அடி!', desc: 'Defeat your first enemy', on: Events.ENEMY_DEFEAT, test: () => true },
  { id: 'ondra_ton', title: 'ஒன்ற டன் வெயிட்டு', desc: 'Punch an enemy into orbit', on: Events.POWERUP_PUNCH_HIT, test: () => true },
  { id: 'parotta_premi', title: 'பரோட்டா பிரியர்', desc: 'Eat 5 poricha parottas', on: Events.PICKUP, test: (p, s) => p.itemId === 'parotta' && ++s.parotta >= 5 },
  { id: 'macaroon_king', title: 'MACAROON ராஜா', desc: 'Collect 15 macaroon boxes', on: Events.PICKUP, test: (p, s) => p.itemId === 'macaroon' && ++s.macaroon >= 15 },
  { id: 'thappichitten', title: 'மயிரிழையில் தப்பிச்சிட்டேன்', desc: '3 near misses', on: Events.NEAR_MISS, test: (p, s) => ++s.near >= 3 },
  { id: 'vera_level', title: 'வேற லெவல் COMBO', desc: 'Reach a x5 combo', on: Events.COMBO_STREAK, test: (p) => p.count >= 5 },
  { id: 'koomapatti', title: 'கூமாப்பட்டி EXPRESS', desc: 'Fire up the TVS 50 jetpack', on: Events.JETPACK_ON, test: () => true },
  { id: 'ore_adi', title: 'ஒரே அடி, ஒரே LEVEL', desc: 'Clear a level without dying', on: Events.LEVEL_CLEAR, test: (p) => p.deaths === 0 },
  { id: 'saadharanam', title: 'இதெல்லாம் சாதாரணம்', desc: 'Die 10 times. அரசியல்ல இதெல்லாம் சாதாரணமப்பா!', on: Events.PLAYER_DEATH, test: (p, s) => ++s.deaths >= 10 },
  { id: 'salt_baron', title: 'தூத்துக்குடி மாஸ்', desc: 'Defeat the Salt Baron and finish the game', on: Events.GAME_VICTORY, test: () => true },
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
