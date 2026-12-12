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
      { file: 'start_1.mp3', caption: 'வணக்கம் நண்பர்களே! ஆட்டம் ஸ்டார்ட்!', ref: 'GP Muthu enthusiastic intro: "வணக்கம் நண்பர்களே!"' },
      { file: 'start_2.mp3', caption: 'வணக்கம் நண்பர்களே! ஆட்டம் ஸ்டார்ட்!', ref: 'Mass Rajini / Vijay intro BGM sting' },
    ],
  },
  JUMP: {
    category: 'Movement', triggers: ['PLAYER_JUMP'], synth: 'jump', cooldownMs: 120, priority: 1, captionChance: 0.12,
    clips: [
      { file: 'jump_1.mp3', caption: 'அய்யோ!', ref: 'GP Muthu startled "அய்யோ!"' },
      { file: 'jump_2.mp3', caption: 'என்ன பா!', ref: 'GP Muthu "என்ன பா!"' },
      { file: 'jump_3.mp3', caption: 'HOP!', ref: 'Vadivelu spring-boing grunt' },
    ],
  },
  DOUBLE_JUMP_JETPACK: {
    category: 'Movement', triggers: ['JETPACK_ON'], synth: 'jetpack', cooldownMs: 1200, priority: 3,
    clips: [
      { file: 'jetpack_1.mp3', caption: 'கூமாப்பட்டி எக்ஸ்பிரஸ்!', ref: 'Koomapatti viral reel: "வாங்க கூமாப்பட்டி போலாம்!"' },
      { file: 'jetpack_2.mp3', caption: 'வேற லெவல் வாழ்க்கை!', ref: '"வேற லெவல் வாழ்க்கை!" / TVS 50 revving' },
    ],
  },
  PICKUP_MACAROON: {
    category: 'Pickups', triggers: [], synth: 'chime', cooldownMs: 150, priority: 2,
    clips: [
      { file: 'macaroon_1.mp3', caption: 'தூத்துக்குடி MACAROON!', ref: 'Crisp chime + "ஞானம் பேக்கரி மக்ரூன் வேற லெவல்!"' },
      { file: 'macaroon_2.mp3', caption: 'சூப்பர்! MACAROON!', ref: 'Crisp chime + "சூப்பர்!"' },
    ],
  },
  PICKUP_PAROTTA: {
    category: 'Pickups', triggers: [], synth: 'parotta', cooldownMs: 400, priority: 3,
    clips: [
      { file: 'parotta_1.mp3', caption: 'ஏங்கா... பொரிச்ச பரோட்டா!', ref: 'Viral "ஏங்கா..." / Soori parotta comedy exclamation' },
      { file: 'parotta_2.mp3', caption: 'ஆழ்வார் கடை சால்னா!', ref: '"ஆழ்வார் கடை சால்னா!"' },
    ],
  },
  PICKUP_PEARL: {
    category: 'Pickups', triggers: [], synth: 'pearl', cooldownMs: 300, priority: 3,
    clips: [{ file: 'pearl_1.mp3', caption: 'முயல் தீவு முத்து!', ref: 'Shimmering harp sting / "முத்து டா!"' }],
  },
  PICKUP_COFFEE: {
    category: 'Pickups', triggers: [], synth: 'coffee', cooldownMs: 300, priority: 2,
    clips: [{ file: 'coffee_1.mp3', caption: 'ஃபில்டர் காபி + கருப்பட்டி!', ref: 'Coffee-pour + "ஆஹா, காபி!"' }],
  },
  POWERUP_SINGAM: {
    category: 'Power-ups', triggers: [], synth: 'roar', cooldownMs: 1500, priority: 6,
    clips: [{ file: 'singam_power_1.mp3', caption: 'ஓங்கி அடிச்சா ஒன்ற டன் வெயிட்டு டா!', ref: 'Singam (Surya) mass lion roar + "ஓங்கி அடிச்சா ஒன்ற டன் வெயிட்டு டா!"' }],
  },
  POWERUP_JETPACK: {
    category: 'Power-ups', triggers: [], synth: 'powerup:1', cooldownMs: 800, priority: 4,
    clips: [{ file: 'tvs50_1.mp3', caption: 'TVS 50 TURBO READY!', ref: 'TVS 50 kick-start + rev' }],
  },
  POWERUP_GUN: {
    category: 'Power-ups', triggers: [], synth: 'powerup:2', cooldownMs: 800, priority: 4,
    clips: [{ file: 'goli_ready_1.mp3', caption: 'கோலி சோடா LOADED!', ref: 'Marble pop + "இந்தா புடிச்சுக்கோ!"' }],
  },
  POWERUP_CHILL: {
    category: 'Power-ups', triggers: [], synth: 'powerup:3', cooldownMs: 800, priority: 4,
    clips: [{ file: 'chill_1.mp3', caption: 'கூமாப்பட்டி CHILL MODE!', ref: 'Koomapatti reel "சில் பண்ணுங்க!" + breezy whistle' }],
  },
  PUNCH_SMASH: {
    category: 'Combat', triggers: ['POWERUP_PUNCH_HIT'], synth: 'punch', cooldownMs: 120, priority: 5,
    clips: [
      { file: 'punch_hit_1.mp3', caption: 'ஒன்ற டன் IMPACT!', ref: 'Heavy bass slapstick thud + "ஒன்ற டன்!"' },
      { file: 'punch_hit_2.mp3', caption: 'போடா!', ref: 'Thud + "போடா!" impact' },
    ],
  },
  SHOOT_SODA: {
    category: 'Combat', triggers: ['SHOOT_SODA'], synth: 'soda', cooldownMs: 90, priority: 2, captionChance: 0.15,
    clips: [
      { file: 'soda_pop_1.mp3', caption: 'கோலி சோடா ATTACK!', ref: 'Goli soda marble pop' },
      { file: 'soda_pop_2.mp3', caption: 'இந்தா புடிச்சுக்கோ!', ref: '"இந்தா புடிச்சுக்கோ!"' },
    ],
  },
  ENEMY_DEFEAT: {
    category: 'Combat', triggers: ['ENEMY_DEFEAT'], synth: 'enemy_die', cooldownMs: 250, priority: 4,
    clips: [
      { file: 'enemy_die_1.mp3', caption: 'ஆஹான்!', ref: 'Vadivelu "ஆஹான்!"' },
      { file: 'enemy_die_2.mp3', caption: 'போடா டேய்!', ref: 'Goundamani "போடா டேய்!"' },
      { file: 'enemy_die_3.mp3', caption: 'என்ன கொடுமை சரவணன் இது!', ref: 'Vivek "என்ன கொடுமை சரவணன் இது!"' },
    ],
  },
  NEAR_MISS: {
    category: 'Combat', triggers: ['NEAR_MISS'], synth: 'near_miss', cooldownMs: 3000, priority: 4,
    clips: [
      { file: 'nearmiss_1.mp3', caption: 'ஏங்கா... தப்பிச்சிட்டேன்!', ref: 'Viral "ஏங்கா..." shocked gasp' },
      { file: 'nearmiss_2.mp3', caption: 'மயிருல தப்பிச்சிட்டேன்!', ref: 'GP Muthu "மயிருல தப்பிச்சிட்டேன்!"' },
    ],
  },
  TROPHY_COLLECT: {
    category: 'Flow', triggers: ['TROPHY_COLLECTED'], synth: 'trophy', cooldownMs: 1000, priority: 8,
    clips: [
      { file: 'trophy_1.mp3', caption: 'TROPHY கிடைச்சுது!', ref: 'Mass Tamil cinema brass/parai elevation BGM' },
      { file: 'trophy_2.mp3', caption: 'தூத்துக்குடி மாஸ் டா!', ref: '"தூத்துக்குடி மாஸ் டா!"' },
    ],
  },
  PLAYER_DEATH: {
    category: 'Flow', triggers: ['PLAYER_DEATH'], synth: 'death', cooldownMs: 800, priority: 9,
    clips: [
      { file: 'death_1.mp3', caption: 'செத்து போயிட்டேன்! நான் செத்துட்டேன்!', ref: 'GP Muthu: "செத்து போயிட்டேன்! நான் செத்துட்டேன்!"', synth: 'death:0' },
      { file: 'death_2.mp3', caption: 'என்ன பா இப்படி பண்ணிட்டீங்க!', ref: 'GP Muthu: "என்ன பா இப்படி பண்ணிட்டீங்க!"', synth: 'death:1' },
      { file: 'death_3.mp3', caption: 'ஆஹான்! முடியல!', ref: 'Vadivelu: "ஆஹான்! முடியல!"', synth: 'death:2' },
      { file: 'death_4.mp3', caption: 'வேணாம்... வலிக்குது... அழுதுருவேன்!', ref: 'Vadivelu: "வேணாம்... வலிக்குது... அழுதுருவேன்!"', synth: 'death:3' },
      { file: 'death_5.mp3', caption: 'அரசியல்ல இதெல்லாம் சாதாரணமப்பா!', ref: 'Goundamani: "அரசியல்ல இதெல்லாம் சாதாரணமப்பா!"', synth: 'death:4' },
      { file: 'death_6.mp3', caption: 'அய்யய்யோ போச்சு!', ref: 'Viral Tamil meme: "அய்யய்யோ போச்சு!"', synth: 'death:5' },
    ],
  },
  LEVEL_CLEAR: {
    category: 'Flow', triggers: ['LEVEL_CLEAR'], synth: 'clear', cooldownMs: 1500, priority: 9, captionChance: 0, // the clear screen shows its own text
    clips: [
      { file: 'clear_1.mp3', caption: 'LEVEL CLEAR! தூத்துக்குடி மாஸ்!', ref: 'Thoothukudi dappankuthu / parai victory beat' },
      { file: 'clear_2.mp3', caption: 'LEVEL CLEAR! கூமாப்பட்டி கொண்டாட்டம்!', ref: 'Koomapatti celebration vibe' },
    ],
  },
  GAME_OVER: {
    category: 'Flow', triggers: ['GAME_OVER'], synth: 'gameover', cooldownMs: 2000, priority: 10, captionChance: 0, // the game-over screen shows its own text
    clips: [
      { file: 'gameover_1.mp3', caption: 'என்ன வாழ்க்கை டா இது... GAME OVER', ref: 'Sad Nadhaswaram sting + GP Muthu "என்ன வாழ்க்கை டா இது!"' },
      { file: 'gameover_2.mp3', caption: 'என்ன வாழ்க்கை டா இது... GAME OVER', ref: 'Vadivelu crying wail' },
    ],
  },
  COMBO_STREAK: {
    category: 'Meta', triggers: ['COMBO_STREAK'], synth: 'combo', cooldownMs: 600, priority: 4,
    clips: [{ file: 'combo_1.mp3', caption: 'வேற லெவல் COMBO!', ref: '"வேற லெவல்!" hype shout' }],
  },
  EXTRA_LIFE: {
    category: 'Meta', triggers: ['EXTRA_LIFE'], synth: 'powerup:0', cooldownMs: 1000, priority: 6,
    clips: [{ file: 'extralife_1.mp3', caption: 'இன்னொரு உயிர்!', ref: '"நான் திரும்பி வந்துட்டேன்!"' }],
  },
  ACHIEVEMENT: {
    category: 'Meta', triggers: ['ACHIEVEMENT'], synth: 'achievement', cooldownMs: 800, priority: 5, captionChance: 0, // HUD shows its own achievement banner
    clips: [{ file: 'achievement_1.mp3', caption: 'ACHIEVEMENT UNLOCKED!', ref: 'Short mass BGM sting' }],
  },
  DOOR_ENTER: {
    category: 'Flow', triggers: ['DOOR_ENTER'], synth: 'door', cooldownMs: 800, priority: 6, captionChance: 0,
    clips: [{ file: 'door_1.mp3', caption: 'போ! போ!', ref: 'Door creak + "போ போ!"' }],
  },
  BOSS_START: {
    category: 'Boss', triggers: ['BOSS_START'], synth: 'roar', cooldownMs: 1500, priority: 8, captionChance: 0, // the HUD shows the boss name
    clips: [{ file: 'boss_start_1.mp3', caption: 'BOSS!', ref: 'Alarm sting' }],
  },
  BOSS_HIT: {
    category: 'Boss', triggers: ['BOSS_HIT'], synth: 'punch', cooldownMs: 120, priority: 6, captionChance: 0,
    clips: [{ file: 'boss_hit_1.mp3', caption: 'அடி!', ref: 'Big slap' }],
  },
  PLAYER_HURT: {
    category: 'Boss', triggers: ['PLAYER_HURT'], synth: 'enemy', cooldownMs: 200, priority: 6, captionChance: 0,
    clips: [{ file: 'hurt_1.mp3', caption: 'அய்யோ!', ref: 'Oof' }],
  },
  BOSS_FLEX_WIN: {
    category: 'Boss', triggers: [], synth: 'trophy', cooldownMs: 3000, priority: 9, captionChance: 0, // shown on the victory card
    clips: [{ file: 'boss_flex_win_1.mp3', caption: 'திருக்குறள் 978', ref: 'The kural and the lesson, spoken' }],
  },
  BOSS_LITTER_WIN: {
    category: 'Boss', triggers: [], synth: 'trophy', cooldownMs: 3000, priority: 9, captionChance: 0,
    clips: [{ file: 'boss_litter_win_1.mp3', caption: 'திருக்குறள் 12', ref: 'The kural and the lesson, spoken' }],
  },
  BOSS_PLASTIC_WIN: {
    category: 'Boss', triggers: [], synth: 'trophy', cooldownMs: 3000, priority: 9, captionChance: 0,
    clips: [{ file: 'boss_plastic_win_1.mp3', caption: 'திருக்குறள் 319', ref: 'The kural and the lesson, spoken' }],
  },
  BOSS_RIDER_WIN: {
    category: 'Boss', triggers: [], synth: 'trophy', cooldownMs: 3000, priority: 9, captionChance: 0,
    clips: [{ file: 'boss_rider_win_1.mp3', caption: 'திருக்குறள் 435', ref: 'The kural and the lesson, spoken' }],
  },
  BOSS_VANDAL_WIN: {
    category: 'Boss', triggers: [], synth: 'trophy', cooldownMs: 3000, priority: 9, captionChance: 0,
    clips: [{ file: 'boss_vandal_win_1.mp3', caption: 'திருக்குறள் 742', ref: 'The kural and the lesson, spoken' }],
  },
  BOSS_WATER_WIN: {
    category: 'Boss', triggers: [], synth: 'trophy', cooldownMs: 3000, priority: 9, captionChance: 0,
    clips: [{ file: 'boss_water_win_1.mp3', caption: 'திருக்குறள் 20', ref: 'The kural and the lesson, spoken' }],
  },
  BOSS_HORN_WIN: {
    category: 'Boss', triggers: [], synth: 'trophy', cooldownMs: 3000, priority: 9, captionChance: 0,
    clips: [{ file: 'boss_horn_win_1.mp3', caption: 'திருக்குறள் 100', ref: 'The kural and the lesson, spoken' }],
  },
  BOSS_RUMOUR_WIN: {
    category: 'Boss', triggers: [], synth: 'trophy', cooldownMs: 3000, priority: 9, captionChance: 0,
    clips: [{ file: 'boss_rumour_win_1.mp3', caption: 'திருக்குறள் 423', ref: 'The kural and the lesson, spoken' }],
  },
  BGM_LOOP: {
    category: 'Music', type: 'music', triggers: [], synth: 'music', volume: 1,
    clips: [
      { file: 'bgm_1.mp3', caption: 'தூத்துக்குடி 8-Bit கானா', ref: 'Loopable 8-bit Carnatic/Gaana folk chiptune', track: 'gaana_salt' },
      { file: 'bgm_2.mp3', caption: 'கடை Night குத்து', ref: 'Loopable night-market kuthu chiptune', track: 'night_kadai' },
    ],
  },
};

/** Map biome BGM track ids → BGM_LOOP clip file (used when the mp3 exists). */
export const TRACK_FILES = { gaana_salt: 'bgm_1.mp3', night_kadai: 'bgm_2.mp3', island_breeze: 'bgm_1.mp3', harbour_mass: 'bgm_2.mp3', title: 'bgm_1.mp3' };
