// ─────────────────────────────────────────────────────────────────────────────
//  config.js — every tunable number lives here. Tweak freely; nothing else
//  needs to change. Units: pixels, seconds, pixels/second.
// ─────────────────────────────────────────────────────────────────────────────

export const CONFIG = {
  VIEW: {
    W: 320, H: 200,          // classic DOS 320x200 internal resolution
    TILE: 16,
    HUD_TOP: 12,             // top status bar height
    HUD_BOTTOM: 28,          // bottom status bar height
  },

  FIXED_DT: 1 / 60,          // fixed-timestep simulation (60 Hz)
  MAX_FRAME: 0.25,           // clamp for long frames (tab switches)

  PHYSICS: {
    gravity: 900,
    maxFall: 420,
    runSpeed: 92,
    accelGround: 1100,
    accelAir: 700,
    friction: 1400,
    jumpVel: 330,            // apex ≈ 60px ≈ 3.75 tiles
    jumpCut: 0.45,           // release jump early → vy *= jumpCut (variable height)
    coyoteTime: 0.10,
    jumpBuffer: 0.12,
    water: { gravityScale: 0.35, maxFall: 70, jumpVel: 230, speedScale: 0.7 },
    windForce: 650,
  },

  PLAYER: {
    hitbox: { w: 10, h: 14 },
    startLives: 3,
    continues: 3,          // CONTINUE? screens per run before GAME OVER
    continueSeconds: 10,   // countdown on the CONTINUE? screen
    respawnGrace: 2.0,
    deathTime: 1.8,
    partnerGrace: 3.0,     // 2P: seconds a player blinks, safe, after coming back beside his partner
  },

  BOSS: {
    arenaWidth: 20,        // tiles added before the exit door of a boss stage
    playerHearts: 6,       // hits Deva can take in a boss fight before losing a life
    hurtGrace: 1.1,        // seconds of blinking after a hit
    slapReach: 18,         // slapping works in boss fights without the Singam power-up
    score: 2000,
  },

  POWERUPS: {
    singamDuration: 25,
    chillDuration: 8,
    chillSpeedMul: 1.6,
    jetpackFuelMax: 100,
    jetpackDrain: 11,        // fuel/second while flying
    jetpackSpeed: 95,
    jetpackAccel: 650,
    gunCooldown: 0.32,
    sodaSpeed: 230,
    punchCooldown: 0.4,
    punchActive: 0.16,
    punchReach: 22,
    punchKnock: { x: 460, y: -280 },
    powerupRespawn: 12,      // power-up pickups re-appear after N seconds (prevents soft-locks)
  },

  SCORING: {
    comboWindow: 2.6,        // seconds to keep a combo alive
    comboMilestones: [3, 5, 8, 12, 20],
    comboMaxMultiplier: 4,
    extraLifeEvery: 20000,
    levelClearBonus: 1000,
    noDeathBonus: 2000,
  },

  NEAR_MISS: { distance: 7, cooldown: 4.0, minSpeed: 25 },

  CAMERA: {
    mode: 'smooth',          // 'smooth' | 'room' (classic flip-screen)
    lerp: 7,
    deadzoneX: 20,
    deadzoneY: 18,
    lookAhead: 28,
    shakeDecay: 1.8,
    maxShake: 7,
  },

  AUDIO: {
    manifestUrl: 'assets/audio/manifest.json',
    basePath: 'assets/audio/',
    masterVolume: 0.85,
    sfxVolume: 0.9,
    bgmVolume: 0.42,
    maxVoices: 10,
    defaultCooldownMs: 220,
    discoverViaListing: true,   // parse the dev server's directory listing (no 404 spam)
    probeWithHead: true,        // fallback: HEAD-probe each manifest file
    manifestPollMs: 0,          // >0 → hot-reload the manifest every N ms
  },

  KEYS: {
    left: ['ArrowLeft', 'KeyA'],
    right: ['ArrowRight', 'KeyD'],
    up: ['ArrowUp', 'KeyW'],
    down: ['ArrowDown', 'KeyS'],
    jump: ['ArrowUp', 'KeyW', 'Space'],
    punch: ['KeyX'],
    shoot: ['KeyZ', 'ControlLeft', 'ControlRight'],
    jetpack: ['ShiftLeft', 'ShiftRight', 'KeyJ'],
    pause: ['KeyP', 'Escape'],
    mute: ['KeyM'],
    music: ['KeyB'],
    crt: ['KeyC'],
    soundboard: ['KeyT'],
    levels: ['KeyL'],
    hitbox: ['KeyH'],
    fullscreen: ['KeyF'],
    confirm: ['Enter', 'Space', 'NumpadEnter'],
  },

  FEATURES: {
    crt: true,
    nearMiss: true,
    combos: true,
    achievements: true,
    floatingText: true,
    screenShake: true,
    devTools: true,
    autoDiscoverAudio: true,
  },

  DEBUG: { hitboxes: false, showFps: false, godMode: false, unlockAllLevels: true },
};
