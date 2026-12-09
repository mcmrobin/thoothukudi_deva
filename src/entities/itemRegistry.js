// ─────────────────────────────────────────────────────────────────────────────
//  itemRegistry.js — every pickup, power-up, trophy, hazard and door is ONE
//  config object. Collision is generic (world.js); behaviour lives in onCollect.
//
//  registerItem({
//    id, char,                  // ASCII map character
//    kind: 'pickup'|'powerup'|'trophy'|'hazard'|'door',
//    frames: ['sprite_a','sprite_b'], animSpeed,
//    hitbox: {x,y,w,h},         // inside the 16x16 tile (default full tile)
//    score, sound,              // sound = memeCatalog key played via PICKUP payload
//    float: 'TEXT',             // floating Tanglish popup
//    particles: 'presetName',
//    respawn: seconds,          // optional re-appear timer
//    onCollect({world, player, item, session}) // optional custom effect
//  })
// ─────────────────────────────────────────────────────────────────────────────
import { CONFIG } from '../config.js';

const BY_ID = new Map();
const BY_CHAR = new Map();

export function registerItem(def) {
  const d = { kind: 'pickup', frames: [def.sprite || def.id], animSpeed: 0, score: 0, hitbox: { x: 2, y: 2, w: 12, h: 12 }, ...def };
  if (BY_CHAR.has(d.char) && BY_CHAR.get(d.char).id !== d.id) console.warn(`[items] char '${d.char}' re-assigned to ${d.id}`);
  BY_ID.set(d.id, d);
  if (d.char) BY_CHAR.set(d.char, d);
  return d;
}

export const getItem = (id) => BY_ID.get(id);
export const getItemByChar = (ch) => BY_CHAR.get(ch);
export const allItems = () => [...BY_ID.values()];
export const hazardChars = () => allItems().filter((d) => d.kind === 'hazard').map((d) => d.char);

const P = CONFIG.POWERUPS;

// ── Thoothukudi signature pickups ───────────────────────────────────────────
registerItem({ id: 'macaroon', char: 'M', name: 'Gnanam / Ganesh Bakery Macaroon Box', frames: ['macaroon'], score: 100,
  sound: 'PICKUP_MACAROON', float: '+100 MACAROON!', particles: 'sparkle' });
registerItem({ id: 'parotta', char: 'P', name: 'Poricha Parotta & Salna', frames: ['parotta'], score: 250,
  sound: 'PICKUP_PAROTTA', float: '+250 பரோட்டா!', particles: 'parottaCrumbs' });
registerItem({ id: 'oyster', char: 'O', name: 'Muyal Theevu Mutthu (Pearl Oyster)', frames: ['oyster'], score: 500,
  sound: 'PICKUP_PEARL', float: '+500 முத்து!', particles: 'pearlShine' });
registerItem({ id: 'coffee', char: 'C', name: 'Brass Filter Coffee & Karupatti Mittai', frames: ['coffee'], score: 150,
  sound: 'PICKUP_COFFEE', float: '+150 ஃபில்டர் காபி!', particles: 'sparkle' });

// ── Power-ups ───────────────────────────────────────────────────────────────
registerItem({ id: 'singam', char: 'W', kind: 'powerup', name: 'Ondra Ton Punch / Singam Power', frames: ['singam'], score: 200,
  sound: 'POWERUP_SINGAM', float: 'சிங்கம் MODE! [X]', particles: 'sparkle', respawn: P.powerupRespawn,
  onCollect: ({ player }) => player.grantSingam(P.singamDuration) });
registerItem({ id: 'jetpack', char: 'J', kind: 'powerup', name: 'Modified TVS 50 Turbo Jetpack', frames: ['jetpack'], score: 200,
  sound: 'POWERUP_JETPACK', float: 'TVS 50 JETPACK! [SHIFT]', particles: 'sparkle', respawn: P.powerupRespawn,
  onCollect: ({ player }) => player.refuel(P.jetpackFuelMax) });
registerItem({ id: 'goli', char: 'G', kind: 'powerup', name: 'Goli Soda Launcher', frames: ['goli'], score: 200,
  sound: 'POWERUP_GUN', float: 'கோலி சோடா! [Z]', particles: 'sodaFizz', respawn: P.powerupRespawn,
  onCollect: ({ player }) => player.giveGun() });
registerItem({ id: 'chill', char: 'K', kind: 'powerup', name: 'Koomapatti Chill Mode', frames: ['chill'], score: 200,
  sound: 'POWERUP_CHILL', float: 'கூமாப்பட்டி CHILL!', particles: 'confetti', respawn: P.powerupRespawn,
  onCollect: ({ player }) => player.startChill(P.chillDuration) });

// ── Trophy & door (the classic Dave loop) ───────────────────────────────────
registerItem({ id: 'trophy', char: 'T', kind: 'trophy', name: 'Level Trophy', frames: ['trophy_salt'], score: 1000,
  hitbox: { x: 1, y: 1, w: 14, h: 14 }, particles: 'confetti', float: 'TROPHY! DOOR OPEN!' });
registerItem({ id: 'door', char: 'D', kind: 'door', name: 'Exit Door', frames: ['door_closed'], hitbox: { x: 4, y: 2, w: 8, h: 14 } });

// ── Hazards (instant death unless Chill Mode) ───────────────────────────────
registerItem({ id: 'cauldron', char: 'F', kind: 'hazard', name: 'Boiling Salna Cauldron', frames: ['cauldron_1', 'cauldron_2'], animSpeed: 5,
  hitbox: { x: 1, y: 6, w: 14, h: 10 }, cause: 'சால்னால விழுந்துட்டேன்!', emits: 'fireSparks' });
registerItem({ id: 'cable', char: '~', kind: 'hazard', name: 'Electrified Harbour Cable', frames: ['cable_1', 'cable_2'], animSpeed: 12,
  hitbox: { x: 0, y: 5, w: 16, h: 6 }, cause: 'ஷாக் அடிச்சுடுச்சு!', emits: 'sparks' });
registerItem({ id: 'spikes', char: '^', kind: 'hazard', name: 'Sea Urchins & Broken Soda Glass', frames: ['spikes'],
  hitbox: { x: 1, y: 9, w: 14, h: 7 }, cause: 'கால்ல குத்திடுச்சு!' });
