// ─────────────────────────────────────────────────────────────────────────────
//  memeCatalog.js — the canonical Tamil cinema & viral-meme audio catalog.
//
//  Each entry = one audio EVENT KEY with a POOL of drop-in clips.
//    triggers : event-bus events that play this pool (gameplay never calls audio)
//    synth    : procedural fallback preset (synthPresets.js) used when a clip's
//               file is missing; per-clip `synth: 'preset:variant'` overrides it
//    clips[]  : { file, weight, volume, caption, ref }
//               caption = on-screen comic toast; ref = what to put in the clip
//    cooldownMs / priority : anti-spam
//
//  assets/audio/manifest.json can override any field or add brand-new keys
//  without touching this file (see README → "Adding meme clips").
//  NOTE: no copyrighted audio ships with the game; only filenames + references.
// ─────────────────────────────────────────────────────────────────────────────

export const MEME_CATALOG = {
  GAME_START: {
    category: 'Flow', triggers: ['GAME_START'], synth: 'start', cooldownMs: 1500, priority: 5,
    clips: [
      { file: 'start_1.mp3', caption: 'VANAKKAM NANBARGALE! AATTAM START!', ref: 'GP Muthu enthusiastic intro: "Vanakkam nanbargale!"' },
      { file: 'start_2.mp3', caption: 'VANAKKAM NANBARGALE! AATTAM START!', ref: 'Mass Rajini / Vijay intro BGM sting' },
    ],
  },
  JUMP: {
    category: 'Movement', triggers: ['PLAYER_JUMP'], synth: 'jump', cooldownMs: 120, priority: 1, captionChance: 0.12,
    clips: [
      { file: 'jump_1.mp3', caption: 'AYYO!', ref: 'GP Muthu startled "Ayyo!"' },
      { file: 'jump_2.mp3', caption: 'ENNA PA!', ref: 'GP Muthu "Enna pa!"' },
      { file: 'jump_3.mp3', caption: 'HOP!', ref: 'Vadivelu spring-boing grunt' },
    ],
  },
  DOUBLE_JUMP_JETPACK: {
    category: 'Movement', triggers: ['JETPACK_ON'], synth: 'jetpack', cooldownMs: 1200, priority: 3,
    clips: [
      { file: 'jetpack_1.mp3', caption: 'KOOMAPATTI EXPRESS!', ref: 'Koomapatti viral reel: "Vaanga Koomapatti polam!"' },
      { file: 'jetpack_2.mp3', caption: 'VERA LEVEL VAAZHKAI!', ref: '"Vera level vaazhkai!" / TVS 50 revving' },
    ],
  },
  PICKUP_MACAROON: {
    category: 'Pickups', triggers: [], synth: 'chime', cooldownMs: 150, priority: 2,
    clips: [
      { file: 'macaroon_1.mp3', caption: '+100 THOOTHUKUDI MACAROON!', ref: 'Crisp chime + "Gnanam bakery macaroon vera level!"' },
      { file: 'macaroon_2.mp3', caption: 'SUPER! +100 MACAROON!', ref: 'Crisp chime + "Super!"' },
    ],
  },
  PICKUP_PAROTTA: {
    category: 'Pickups', triggers: [], synth: 'parotta', cooldownMs: 400, priority: 3,
    clips: [
      { file: 'parotta_1.mp3', caption: 'YEANGAA... PORICHA PAROTTA!', ref: 'Viral "Yeangaa..." / Soori parotta comedy exclamation' },
      { file: 'parotta_2.mp3', caption: 'AALVAR KADAI SALNA!', ref: '"Aalvar kadai salna!"' },
    ],
  },
  PICKUP_PEARL: {
    category: 'Pickups', triggers: [], synth: 'pearl', cooldownMs: 300, priority: 3,
    clips: [{ file: 'pearl_1.mp3', caption: '+500 MUYAL THEEVU MUTTHU!', ref: 'Shimmering harp sting / "Mutthu da!"' }],
  },
  PICKUP_COFFEE: {
    category: 'Pickups', triggers: [], synth: 'coffee', cooldownMs: 300, priority: 2,
    clips: [{ file: 'coffee_1.mp3', caption: 'FILTER KAAPI + KARUPATTI!', ref: 'Coffee-pour + "Aaha, kaapi!"' }],
  },
  POWERUP_SINGAM: {
    category: 'Power-ups', triggers: [], synth: 'roar', cooldownMs: 1500, priority: 6,
    clips: [{ file: 'singam_power_1.mp3', caption: 'OANGI ADICHA ONDRA TON WEIGHTU DA!', ref: 'Singam (Surya) mass lion roar + "Oangi adicha ondra ton weightu da!"' }],
  },
  POWERUP_JETPACK: {
    category: 'Power-ups', triggers: [], synth: 'powerup:1', cooldownMs: 800, priority: 4,
    clips: [{ file: 'tvs50_1.mp3', caption: 'TVS 50 TURBO READY! (SHIFT)', ref: 'TVS 50 kick-start + rev' }],
  },
  POWERUP_GUN: {
    category: 'Power-ups', triggers: [], synth: 'powerup:2', cooldownMs: 800, priority: 4,
    clips: [{ file: 'goli_ready_1.mp3', caption: 'GOLI SODA LOADED! (Z)', ref: 'Marble pop + "Innaa pudichikko!"' }],
  },
  POWERUP_CHILL: {
    category: 'Power-ups', triggers: [], synth: 'powerup:3', cooldownMs: 800, priority: 4,
    clips: [{ file: 'chill_1.mp3', caption: 'KOOMAPATTI CHILL MODE!', ref: 'Koomapatti reel "Chill pannunga!" + breezy whistle' }],
  },
  PUNCH_SMASH: {
    category: 'Combat', triggers: ['POWERUP_PUNCH_HIT'], synth: 'punch', cooldownMs: 120, priority: 5,
    clips: [
      { file: 'punch_hit_1.mp3', caption: 'ONDRA TON IMPACT!', ref: 'Heavy bass slapstick thud + "Ondra ton!"' },
      { file: 'punch_hit_2.mp3', caption: 'PODA!', ref: 'Thud + "Poda!" impact' },
    ],
  },
  SHOOT_SODA: {
    category: 'Combat', triggers: ['SHOOT_SODA'], synth: 'soda', cooldownMs: 90, priority: 2, captionChance: 0.15,
    clips: [
      { file: 'soda_pop_1.mp3', caption: 'GOLI SODA ATTACK!', ref: 'Goli soda marble pop' },
      { file: 'soda_pop_2.mp3', caption: 'INNAA PUDICHIKKO!', ref: '"Innaa pudichikko!"' },
    ],
  },
  ENEMY_DEFEAT: {
    category: 'Combat', triggers: ['ENEMY_DEFEAT'], synth: 'enemy_die', cooldownMs: 250, priority: 4,
    clips: [
      { file: 'enemy_die_1.mp3', caption: 'AAHAAN!', ref: 'Vadivelu "Aahaan!"' },
      { file: 'enemy_die_2.mp3', caption: 'PODA DAI!', ref: 'Goundamani "Poda dai!"' },
      { file: 'enemy_die_3.mp3', caption: 'ENNA KODUMA SARAVANAN IDHU!', ref: 'Vivek "Enna koduma Saravanan idhu!"' },
    ],
  },
  NEAR_MISS: {
    category: 'Combat', triggers: ['NEAR_MISS'], synth: 'near_miss', cooldownMs: 3000, priority: 4,
    clips: [
      { file: 'nearmiss_1.mp3', caption: 'YEANGAA... THAPPICHITTEN!', ref: 'Viral "Yeangaa..." shocked gasp' },
      { file: 'nearmiss_2.mp3', caption: 'MAYIRULA THAPPICHITTEN!', ref: 'GP Muthu "Mayirula thappichitten!"' },
    ],
  },
  TROPHY_COLLECT: {
    category: 'Flow', triggers: ['TROPHY_COLLECTED'], synth: 'trophy', cooldownMs: 1000, priority: 8,
    clips: [
      { file: 'trophy_1.mp3', caption: 'TROPHY COLLECTED! DOOR OPEN!', ref: 'Mass Tamil cinema brass/parai elevation BGM' },
      { file: 'trophy_2.mp3', caption: 'THOOTHUKUDI MASS DA!', ref: '"Thoothukudi mass da!"' },
    ],
  },
  PLAYER_DEATH: {
    category: 'Flow', triggers: ['PLAYER_DEATH'], synth: 'death', cooldownMs: 800, priority: 9,
    clips: [
      { file: 'death_1.mp3', caption: 'SETTHU POITEN! NAAN SETHUTEN!', ref: 'GP Muthu: "Setthu poiten! Naan sethuten!"', synth: 'death:0' },
      { file: 'death_2.mp3', caption: 'ENNA PA IPDI PANNITEENGA!', ref: 'GP Muthu: "Enna pa ipdi panniteenga!"', synth: 'death:1' },
      { file: 'death_3.mp3', caption: 'AAHAAN! MUDIYALA!', ref: 'Vadivelu: "Aahaan! Mudiyala!"', synth: 'death:2' },
      { file: 'death_4.mp3', caption: 'VENAAM... VALIKKUDHU... AZHUDHURUVEN!', ref: 'Vadivelu: "Venaam... valikkudhu... azhudhuruven!"', synth: 'death:3' },
      { file: 'death_5.mp3', caption: 'ARASIYALLA IDHELLAM SAADHARANAMAPPA!', ref: 'Goundamani: "Arasiyalla idhellam saadharanamappa!"', synth: 'death:4' },
      { file: 'death_6.mp3', caption: 'AYYAYO POCHU!', ref: 'Viral Tamil meme: "Ayyayo pochu!"', synth: 'death:5' },
    ],
  },
  LEVEL_CLEAR: {
    category: 'Flow', triggers: ['LEVEL_CLEAR'], synth: 'clear', cooldownMs: 1500, priority: 9,
    clips: [
      { file: 'clear_1.mp3', caption: 'LEVEL CLEAR! THOOTHUKUDI MASS!', ref: 'Thoothukudi dappankuthu / parai victory beat' },
      { file: 'clear_2.mp3', caption: 'LEVEL CLEAR! KOOMAPATTI CELEBRATION!', ref: 'Koomapatti celebration vibe' },
    ],
  },
  GAME_OVER: {
    category: 'Flow', triggers: ['GAME_OVER'], synth: 'gameover', cooldownMs: 2000, priority: 10,
    clips: [
      { file: 'gameover_1.mp3', caption: 'ENNA VAZHKAI DA IDHU... GAME OVER', ref: 'Sad Nadhaswaram sting + GP Muthu "Enna vazhkai da idhu!"' },
      { file: 'gameover_2.mp3', caption: 'ENNA VAZHKAI DA IDHU... GAME OVER', ref: 'Vadivelu crying wail' },
    ],
  },
  COMBO_STREAK: {
    category: 'Meta', triggers: ['COMBO_STREAK'], synth: 'combo', cooldownMs: 600, priority: 4,
    clips: [{ file: 'combo_1.mp3', caption: 'VERA LEVEL COMBO!', ref: '"Vera level!" hype shout' }],
  },
  EXTRA_LIFE: {
    category: 'Meta', triggers: ['EXTRA_LIFE'], synth: 'powerup:0', cooldownMs: 1000, priority: 6,
    clips: [{ file: 'extralife_1.mp3', caption: 'INNORU UYIR! EXTRA LIFE!', ref: '"Naan thirumbi vandhuten!"' }],
  },
  ACHIEVEMENT: {
    category: 'Meta', triggers: ['ACHIEVEMENT'], synth: 'achievement', cooldownMs: 800, priority: 5, captionChance: 0, // HUD shows its own achievement banner
    clips: [{ file: 'achievement_1.mp3', caption: 'ACHIEVEMENT UNLOCKED!', ref: 'Short mass BGM sting' }],
  },
  DOOR_ENTER: {
    category: 'Flow', triggers: ['DOOR_ENTER'], synth: 'door', cooldownMs: 800, priority: 6, captionChance: 0,
    clips: [{ file: 'door_1.mp3', caption: 'PO! PO!', ref: 'Door creak + "Po po!"' }],
  },
  BGM_LOOP: {
    category: 'Music', type: 'music', triggers: [], synth: 'music', volume: 1,
    clips: [
      { file: 'bgm_1.mp3', caption: 'Now Playing: Thoothukudi 8-Bit Gaana', ref: 'Loopable 8-bit Carnatic/Gaana folk chiptune', track: 'gaana_salt' },
      { file: 'bgm_2.mp3', caption: 'Now Playing: Kadai Night Kuthu', ref: 'Loopable night-market kuthu chiptune', track: 'night_kadai' },
    ],
  },
};

/** Map biome BGM track ids → BGM_LOOP clip file (used when the mp3 exists). */
export const TRACK_FILES = { gaana_salt: 'bgm_1.mp3', night_kadai: 'bgm_2.mp3', island_breeze: 'bgm_1.mp3', harbour_mass: 'bgm_2.mp3', title: 'bgm_1.mp3' };
