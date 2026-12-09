// ─────────────────────────────────────────────────────────────────────────────
//  fxBindings.js — visual reactions to gameplay events (screen-shake, particles,
//  floating Tanglish popups). Pure listeners: delete a line to remove an effect,
//  add a line to create one. Gameplay code is untouched either way.
// ─────────────────────────────────────────────────────────────────────────────
import { CONFIG } from '../config.js';
import { bus, Events } from '../eventBus.js';

export function bindFx(game) {
  const P = () => game.particles, cam = () => game.camera;
  const pop = (x, y, text, color = '#ffffff') => CONFIG.FEATURES.floatingText && P().text(x, y, text, { color });
  const biome = () => (game.world ? game.world.meta.biome : 'uppalam');

  bus.on(Events.FLOAT_TEXT, (p) => pop(p.x, p.y, p.text, p.color));
  bus.on(Events.SCREEN_SHAKE, (p) => cam().shake(p.amount || 0.3));

  bus.on(Events.PLAYER_JUMP, (p) => P().emit(biome() === 'uppalam' ? 'saltDust' : 'landDust', p.x, p.y, { count: 5 }));
  bus.on(Events.PLAYER_LAND, (p) => { P().emit(biome() === 'uppalam' ? 'saltDust' : 'landDust', p.x, p.y); if (p.impact > 330) cam().shake(0.12); });
  bus.on(Events.PUNCH_SWING, (p) => { P().ring(p.x + p.facing * 14, p.y, { color: '#ffd23b', radius: 14, life: 0.18 }); });
  bus.on(Events.POWERUP_PUNCH_HIT, (p) => {
    cam().shake(0.75); game.hitstop = 0.07;
    P().ring(p.x, p.y, { color: '#ffffff', radius: 60, life: 0.5, width: 2 });
    P().emit('sparkle', p.x, p.y, { count: 20 });
    pop(p.x, p.y - 18, 'ஒன்ற டன்!', '#ffd23b');
  });
  bus.on(Events.SHOOT_SODA, (p) => P().emit('sodaFizz', p.x + p.facing * 10, p.y, { count: 5 }));
  bus.on(Events.ENEMY_HIT, (p) => { cam().shake(0.08); P().emit('sparks', p.x, p.y, { count: 4 }); });
  bus.on(Events.ENEMY_DEFEAT, () => cam().shake(0.18));
  bus.on(Events.NEAR_MISS, (p) => pop(p.x, p.y - 14, 'தப்பிச்சிட்டேன்!', '#6fe8ff'));
  bus.on(Events.COMBO_STREAK, (p) => { pop(p.x ?? game.world.player.x, (p.y ?? game.world.player.y) - 20, `COMBO X${p.count}! வேற லெவல்!`, '#ff8fb0'); cam().shake(0.2); });
  bus.on(Events.TROPHY_COLLECTED, (p) => { cam().shake(0.35); P().emit('confetti', p.x, p.y); P().ring(p.x, p.y, { color: '#ffd23b', radius: 80, life: 0.7, width: 3 }); });
  bus.on(Events.PLAYER_DEATH, () => cam().shake(0.6));
  bus.on(Events.EXTRA_LIFE, () => { const pl = game.world && game.world.player; if (pl) pop(pl.x + 5, pl.y - 20, '1UP! இன்னொரு உயிர்!', '#3bd46b'); });
  bus.on(Events.JETPACK_ON, () => cam().shake(0.1));
  bus.on(Events.POWERUP_COLLECT, (p) => P().ring(p.x, p.y, { color: '#ffffff', radius: 30, life: 0.4 }));
  bus.on(Events.LEVEL_CLEAR, () => { const pl = game.world.player; P().emit('confetti', pl.x, pl.y - 20); });
}
