# Thoothukudi Deva · தூத்துக்குடி தேவா 🧂🥙🏝️

### ▶ [Play now: mcmrobin.github.io/thoothukudi_deva](https://mcmrobin.github.io/thoothukudi_deva/)
Works in any modern browser on PC, Mac and phones (turn your phone sideways; touch buttons appear on screen). Tap **INSTALL APP** on the title screen (or "Add to Home Screen" on iPhone) to install it as an app that opens fullscreen in landscape.

**1 player or 2 players on your Wi-Fi.** In **2 PLAYERS · LAN**, Deva's device hosts and his friend **Sawyerpuram Samuel (சாயர்புரம் சாமுவேல்)** joins from another phone or computer on the same Wi-Fi. See [LAN 2-player](#lan-2-player).

Read the story behind it: [The computer in your pocket: do you still need the server?](https://robinsons.page/blog/no-server-webrtc/)

![The same 2-player game on two screens: Deva's laptop hosting, and Samuel's phone with touch controls](docs/screenshots/laptop-and-phone.png)

This is a proof of concept by [Robin](https://robinsons.page): how far a plain web page and WebRTC go without a game server, and how fast a game comes together with AI-assisted coding.

A retro 16-bit / DOS-style 2D arcade platformer inspired by the classic *Dangerous Dave* loop
(**grab the trophy → the door opens → go through the door**), rooted in **Thoothukudi (Tuticorin), Tamil Nadu**:
salt pans, the Old Bus Stand parotta kadais, WGC Road bakeries, SPIC Nagar, Muyal Theevu, Roche Park,
Panimaya Matha & VOC Harbour, and Koomapatti.

You play **Deva (தேவா)**: folded checkered lungi, crisp white shirt, cooling glass, handlebar
mustache and a thundu on the shoulder.

* Pure **HTML5 Canvas + vanilla JavaScript ES modules + CSS**. No build step, no dependencies.
* Every sprite, tile, background and the music are **procedurally generated**. Sound effects (Kenney, CC0) and Tamil voice lines (espeak-ng) ship in `assets/audio/`.
* All Tamil words and phrases are shown in **Tamil script** (bundled Noto Sans Tamil, rendered as crisp pixels).
* A **meme audio engine** lets you drop in dozens of your own `.mp3`/`.wav` clips later without touching code.

## Contents

- [Screenshots](#screenshots)
- [1. Run it locally](#1-run-it-locally)
- [2. Folder structure](#2-folder-structure)
- [3. Architecture in one minute](#3-architecture-in-one-minute)
- [4. Adding meme clips (audio)](#4-adding-meme-clips-audio)
- [5. Creating levels](#5-creating-levels)
- [6. Extending the game](#6-extending-the-game)
- [7. Gameplay notes](#7-gameplay-notes)
- [8. Tamil text](#8-tamil-text)
- [9. Troubleshooting](#9-troubleshooting)
- [10. Author](#10-author)
- [11. Licence, credits and disclaimer](#11-licence-credits-and-disclaimer)

## Screenshots

| Title screen | Stage 6: Muthu Nagar beach |
| --- | --- |
| ![The title screen: Thoothukudi Deva in Tamil script, with 1 player and 2 players LAN](docs/screenshots/title.png) | ![Muthu Nagar beach at sunset, with palm trees and a sundal stall](docs/screenshots/beach.png) |
| **Stage 7: church and harbour** | **Stage 1 boss** |
| ![Panimaya Matha church and the VOC Harbour container yard](docs/screenshots/harbour.png) | ![The Flex Banner Boss fight in the salt pans](docs/screenshots/boss.png) |

Inviting a second player: scan the code, then scan the reply.

![The host's invite window with a QR code and a box for the reply code](docs/screenshots/invite.png)

---

## 1. Run it locally

ES modules need an HTTP server (opening `index.html` via `file://` will not work).

```bash
cd thoothukudi_deva
python3 -m http.server 8000      # then open http://localhost:8000
# or
npx serve -l 8000 .               # same thing with Node
```

Click the screen or press **Enter** to start (browsers only allow audio after a key/click).

### Controls

| Action | Keys |
| --- | --- |
| Move | ← → / A D |
| Jump (coyote time + jump buffer, hold for higher) | ↑ / W / Space |
| Drop through a one-way platform | ↓ / S |
| Ondra Ton Punch (needs Singam power-up **W**) | X |
| Fire Goli Soda (needs launcher **G**) | Z / Ctrl |
| Toggle TVS 50 Jetpack (needs fuel **J**), fly with arrows | Shift / J |
| Pause | P / Esc |
| Continue after your last life (3 per run, 10 s countdown) | Enter / Space / tap |
| Meme Soundboard | T |
| Level Select & Custom ASCII Loader | L |
| Debug hitboxes + FPS | H |
| Fullscreen on / off | F (the game also goes fullscreen on your first click, tap or key) |
| Phones and tablets | on-screen d-pad, JUMP, PUNCH, SODA, JET and pause buttons; tap the screen for Enter |
| Mute SFX / Toggle music / Toggle CRT scanlines | M / B / C |

> Tip: prefer **Z** over Ctrl for shooting. Ctrl+W closes the browser tab, and browsers won't let a game block that.

---

## 2. Folder structure

```text
thoothukudi_deva/
├── index.html                  # viewport, CRT overlay, modal root for dev tools
├── style.css                   # DOS bezel, CRT scanlines, soundboard/level-loader styling
├── README.md
├── package.json                # `npm start` (serve) and `npm run validate`
├── assets/
│   ├── audio/                  # manifest.json (clip pools) + bundled mp3s + CREDITS.md
│   └── fonts/                  # Noto Sans Tamil (Tamil subset, woff2) + OFL licence
├── tools/
│   ├── validate-levels.mjs     # node tools/validate-levels.mjs [--map] [my-level.txt]
│   ├── generate-manifest.mjs   # rebuild manifest.json from memeCatalog.js
│   └── build_audio_pack.py     # rebuild the bundled mp3s (Kenney CC0 SFX + Tamil TTS)
├── docs/screenshots/           # the screenshots in this README
└── src/
    ├── main.js                 # bootloader, fixed 60 Hz timestep loop, state machine
    ├── eventBus.js             # typed Pub/Sub bus (Events.*)
    ├── config.js               # physics, scoring, keybindings, feature flags
    ├── session.js              # score, lives, combo multiplier, high score
    ├── engine/
    │   ├── physics.js          # AABB, axis-separated tile sweeping, one-way platforms, coyote/buffer
    │   ├── camera.js           # smooth or room-flip camera + trauma screen-shake
    │   ├── particles.js        # salt dust, parotta crumbs, fire sparks, shockwaves, Tanglish popups
    │   ├── input.js            # action-mapped keyboard input
    │   ├── world.js            # level runtime + GENERIC collision rules
    │   └── fxBindings.js       # bus → shake/particles/popups
    ├── entities/
    │   ├── player.js           # idle/run/jump/fall/jetpack/punch/dead state controller
    │   ├── enemyRegistry.js    # enemy configs + AI behaviours (patrol, charge, swoop, throw, hop, hover, fly, slide)
    │   └── itemRegistry.js     # pickups, power-ups, trophy, door, hazards
    ├── audio/
    │   ├── audioManager.js     # mp3 pool player + synth fallback + cooldowns + discovery
    │   ├── synthPresets.js     # 8-bit SFX + raga-based Carnatic/Gaana chiptune sequencer
    │   └── memeCatalog.js      # canonical event → clip pool catalog
    ├── graphics/
    │   ├── spriteAtlas.js      # ASCII-bitmap + painter sprites → offscreen canvases
    │   ├── tilesets.js         # tile semantics + 9 biome tilesets
    │   ├── backgrounds.js      # parallax landmarks & pixel signage per biome
    │   └── font.js             # 5x7 bitmap font + pixel-thresholded Tamil text runs
    ├── levels/
    │   ├── levelParser.js      # ASCII + JSON metadata parser + reachability validator
    │   └── campaign.js         # 8 handcrafted levels + custom level slot
    └── ui/
        ├── hud.js              # DOS status bars, combo meter, door banner, meme subtitle toasts
        ├── devTools.js         # Soundboard (T), Level Loader (L), hitboxes (H)
        ├── screenMode.js       # fill the window, fullscreen on first input, rotate-to-landscape prompt
        ├── touchControls.js    # on-screen d-pad + JUMP/PUNCH/SODA/JET/pause (touch devices only)
        └── achievements.js     # bus-driven achievements
```

---

## 3. Architecture in one minute

```
 gameplay (player/world)  ──emit──▶  eventBus  ──▶ audioManager  (clip pools / synth)
                                               ──▶ fxBindings    (shake, particles, popups)
                                               ──▶ hud           (captions, banners)
                                               ──▶ achievements, session scoring
```

* **Gameplay never calls audio or VFX.** It emits typed events (`Events.PLAYER_JUMP`, `POWERUP_PUNCH_HIT`,
  `COMBO_STREAK`, `PLAYER_DEATH`, `TROPHY_COLLECTED`, `NEAR_MISS`, …). To add a reaction, write one listener:

  ```js
  import { bus, Events } from './src/eventBus.js';
  bus.on(Events.NEAR_MISS, ({ x, y }) => console.log('Yeangaa!', x, y));
  ```
* **Registries:** enemies and items are config objects. Collision code in `world.js` is generic.
* **States:** `main.js` exposes `registerState(name, {enter, update, render, key})` for new game modes.
* `window.thoothukudiDeva` is the live game object, handy in the browser console
  (`thoothukudiDeva.startLevel(6)`, `thoothukudiDeva.world.player.refuel(100)`).

---

## 4. Adding meme clips (audio)

### How it works
1. Every **event key** (e.g. `PLAYER_DEATH`) has a **pool** of clips in `assets/audio/manifest.json`.
2. On boot the game reads the dev server's directory listing for `assets/audio/` (no 404 spam), or falls back
   to `HEAD` requests, to learn which files really exist.
3. A clip that exists is decoded and played through Web Audio with its own volume.
   A missing clip plays that event's **distinct 8-bit synth fallback** instead. The **meme caption toast still pops**.
4. Weighted random selection (never the same clip twice in a row), per-event `cooldownMs` against spam,
   and a global voice cap.
5. Press **T** to open the Soundboard: play every clip, compare it with the synth fallback, see
   **MP3 / MISSING** status per file, copy the list of missing filenames, and **Reload manifest + rescan**
   (hot-reload, no page refresh).

### Bundled audio pack
The repo ships a free audio pack: every event except `BGM_LOOP` already has its `.mp3` files.
* **Sound effects** come from Kenney's CC0 packs: Digital Audio, Impact Sounds and Interface Sounds.
* **Tamil voice lines** speak each caption. They are generated with espeak-ng's Tamil voice, so they sound robotic, in a retro way.
* **Background music** stays on the built-in raga sequencer.

Credits and licences are in `assets/audio/CREDITS.md`. To swap in your own clip, overwrite the file with the same name.
To rebuild the pack, or change which sound or line goes into each file, edit `PLAN` in `tools/build_audio_pack.py` and run it (it needs ffmpeg and `pip install espeakng_loader`).

### Event pools and drop-in filenames

| Event key | Drop-in files (`assets/audio/`) | Reference / vibe | Caption |
| --- | --- | --- | --- |
| `GAME_START` | `start_1.mp3`, `start_2.mp3` | GP Muthu "வணக்கம் நண்பர்களே!" / mass intro BGM sting | வணக்கம் நண்பர்களே! ஆட்டம் ஸ்டார்ட்! |
| `JUMP` | `jump_1.mp3` … `jump_3.mp3` | "அய்யோ!" / "என்ன பா!" / Vadivelu boing | அய்யோ! / HOP! |
| `DOUBLE_JUMP_JETPACK` | `jetpack_1.mp3`, `jetpack_2.mp3` | "வாங்க கூமாப்பட்டி போலாம்!" / TVS 50 rev | கூமாப்பட்டி எக்ஸ்பிரஸ்! |
| `PICKUP_MACAROON` | `macaroon_1.mp3`, `macaroon_2.mp3` | chime + "ஞானம் பேக்கரி மக்ரூன் வேற லெவல்!" | தூத்துக்குடி MACAROON! |
| `PICKUP_PAROTTA` | `parotta_1.mp3`, `parotta_2.mp3` | "ஏங்கா…" / Soori parotta comedy | ஏங்கா... பொரிச்ச பரோட்டா! |
| `PICKUP_PEARL` / `PICKUP_COFFEE` | `pearl_1.mp3` / `coffee_1.mp3` | shimmer / kaapi pour | முயல் தீவு முத்து! / ஃபில்டர் காபி! |
| `POWERUP_SINGAM` | `singam_power_1.mp3` | Singam roar + "ஓங்கி அடிச்சா ஒன்ற டன் வெயிட்டு டா!" | ஓங்கி அடிச்சா ஒன்ற டன் வெயிட்டு டா! |
| `POWERUP_JETPACK` / `_GUN` / `_CHILL` | `tvs50_1.mp3` / `goli_ready_1.mp3` / `chill_1.mp3` | power-up stings | |
| `PUNCH_SMASH` | `punch_hit_1.mp3`, `punch_hit_2.mp3` | bass thud + "ஒன்ற டன்!" / "போடா!" | ஒன்ற டன் IMPACT! |
| `SHOOT_SODA` | `soda_pop_1.mp3`, `soda_pop_2.mp3` | goli marble pop + "இந்தா புடிச்சுக்கோ!" | கோலி சோடா ATTACK! |
| `ENEMY_DEFEAT` | `enemy_die_1.mp3` … `_3.mp3` | "ஆஹான்!" / "போடா டேய்!" / "என்ன கொடுமை சரவணன் இது!" | என்ன கொடுமை சரவணன் இது! |
| `NEAR_MISS` | `nearmiss_1.mp3`, `nearmiss_2.mp3` | "ஏங்கா…" gasp / "மயிருல தப்பிச்சிட்டேன்!" | ஏங்கா... தப்பிச்சிட்டேன்! |
| `TROPHY_COLLECT` | `trophy_1.mp3`, `trophy_2.mp3` | brass/parai elevation + "தூத்துக்குடி மாஸ் டா!" | TROPHY கிடைச்சுது! |
| `PLAYER_DEATH` | `death_1.mp3` … `death_6.mp3` | the six classics (see `memeCatalog.js`) | செத்து போயிட்டேன்! / அரசியல்ல இதெல்லாம் சாதாரணமப்பா! |
| `LEVEL_CLEAR` | `clear_1.mp3`, `clear_2.mp3` | dappankuthu / parai victory beat | (shown on the clear screen) |
| `GAME_OVER` | `gameover_1.mp3`, `gameover_2.mp3` | sad nadhaswaram / "என்ன வாழ்க்கை டா இது!" | (shown on the game-over screen) |
| `COMBO_STREAK`, `EXTRA_LIFE`, `ACHIEVEMENT`, `DOOR_ENTER` | `combo_1.mp3`, `extralife_1.mp3`, `achievement_1.mp3`, `door_1.mp3` | extras | |
| `BGM_LOOP` | `bgm_1.mp3`, `bgm_2.mp3` | loopable 8-bit Carnatic/Gaana tracks; `"track"` maps a file to a biome track id | track name |

Biome track ids: `gaana_salt`, `night_kadai`, `island_breeze`, `harbour_mass`, `title`.
Until you add `bgm_*.mp3` files, the built-in raga sequencer plays (Mayamalavagowla, Kiravani, Mohanam, Kalyani).

> **What ships here:** only free audio: Kenney CC0 sound effects and voice lines generated with espeak-ng (see `assets/audio/CREDITS.md`).
> The "Reference / vibe" column describes the *feel* each slot was designed around; none of those recordings are included.
> If you swap in your own clips, use only audio you have the rights to share. **Do not commit film, TV or social-media clips to this public repo.**
> Keep personal meme clips local: they load from `assets/audio/` on your machine and never need to be committed.

### Trim clips with ffmpeg

Install: `brew install ffmpeg` / `sudo apt install ffmpeg` / `winget install ffmpeg`.

**1. Find the moment.** Play from a timestamp to locate the line:
```bash
ffplay -ss 00:01:23 -autoexit "downloaded-clip.mp4"
```

**2. Cut a 1–3 s clip** (start at 1:23.40, keep 2.2 s), drop video, mono 44.1 kHz, 128 kbps MP3:
```bash
ffmpeg -ss 00:01:23.40 -t 2.2 -i "downloaded-clip.mp4" -vn -ac 1 -ar 44100 -c:a libmp3lame -b:a 128k assets/audio/death_1.mp3
```

**Use an end time instead of a duration** (`-to`, both sample-accurate when placed after `-i`):
```bash
ffmpeg -i "downloaded-audio.mp3" -ss 00:00:07.80 -to 00:00:09.60 -vn -ac 1 -c:a libmp3lame -q:a 4 assets/audio/nearmiss_1.mp3
```

**3. Add tiny fades so clips don't click** (fade in 30 ms, fade out the last 250 ms of a 2.2 s clip):
```bash
ffmpeg -ss 83.4 -t 2.2 -i "downloaded-clip.mp4" -vn -ac 1 \
  -af "afade=t=in:st=0:d=0.03,afade=t=out:st=1.95:d=0.25" \
  -c:a libmp3lame -b:a 128k assets/audio/singam_power_1.mp3
```

**4. Normalise loudness** so every meme hits at the same volume (EBU R128, −16 LUFS):
```bash
ffmpeg -i assets/audio/death_1.mp3 -af "loudnorm=I=-16:TP=-1.5:LRA=11" -ar 44100 -c:a libmp3lame -b:a 128k assets/audio/death_1_norm.mp3 \
  && mv assets/audio/death_1_norm.mp3 assets/audio/death_1.mp3
```

**5. Strip leading silence** (snappier jump/punch sounds):
```bash
ffmpeg -i raw_jump.wav -af "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02" -ac 1 -c:a libmp3lame -b:a 128k assets/audio/jump_1.mp3
```

**6. Make a seamless BGM loop** (30 s with a short tail fade):
```bash
ffmpeg -ss 00:00:10 -t 30 -i "gaana-track.mp3" -vn -af "afade=t=in:d=0.05,afade=t=out:st=29.6:d=0.4" -c:a libmp3lame -b:a 160k assets/audio/bgm_1.mp3
```

**7. Batch-cut many clips from a list.** `cuts.txt` holds `start duration output` per line:
```text
00:00:12.0 1.8 jump_1.mp3
00:01:05.5 2.6 death_3.mp3
00:02:40.2 2.0 enemy_die_2.mp3
```
```bash
while read -r start dur out; do
  ffmpeg -nostdin -y -ss "$start" -t "$dur" -i "downloaded-clip.mp4" -vn -ac 1 \
    -af "afade=t=in:d=0.03,loudnorm=I=-16:TP=-1.5" -c:a libmp3lame -b:a 128k "assets/audio/$out"
done < cuts.txt
```

**8. WAV works too.** Either convert (`ffmpeg -i clip.wav -b:a 128k clip.mp3`) or just reference the
`.wav` filename in `manifest.json`.

Then press **T → Reload manifest + rescan**. The status pill flips from `MISSING → synth` to `MP3`.

### Editing `manifest.json`

```jsonc
"PLAYER_DEATH": {
  "cooldownMs": 800,          // anti-spam window for this event
  "volume": 1,                // event-level gain
  "clips": [
    { "file": "death_1.mp3", "weight": 2, "volume": 0.9, "caption": "செத்து போயிட்டேன்! நான் செத்துட்டேன்!" },
    { "file": "death_7.mp3", "weight": 1, "volume": 1.2, "caption": "MY NEW CLIP!" }   // new files just work
  ]
}
```

Add a brand-new event pool without touching JS. `triggers` lists event-bus names and `synth` names a fallback preset:

```jsonc
"PLAYER_LAND_HARD": { "triggers": ["PLAYER_LAND"], "synth": "land", "cooldownMs": 600,
  "clips": [{ "file": "thud_1.mp3", "caption": "டமால்!" }] }
```

Item and enemy configs can also name their own pool via `sound` / `deathSound` (for example give the goat a
`deathSound: "GOAT_DEFEAT"` and add a `GOAT_DEFEAT` pool to the manifest).
After changing `memeCatalog.js`, `node tools/generate-manifest.mjs` rewrites the manifest from it
(this overwrites manual manifest edits).

---

## 5. Creating levels

Levels are an ASCII grid plus JSON metadata in `src/levels/campaign.js`. Push another object onto `CAMPAIGN`
and it appears in the campaign and in the **L** menu.

```js
{
  id: 'my_level', name: 'Thermal Nagar Night Run', subtitle: 'Bonus', biome: 'roche',
  bgm: 'island_breeze', trophyName: 'Thermal Trophy', trophySprite: 'trophy_compass',
  goal: 'Get the trophy, reach the door', tip: 'Seagulls dive!',
  // optional: biome2: 'fortress', transitionCol: 40   (two-biome level)
  map: [
    '#..............................#',
    '#.................T............#',
    '#...............-----..........#',
    '#.........M.M..................#',
    '#........-----.........s.......#',
    '#S....C......g.....^^.....P..D.#',
    '################################',
  ],
}
```

### Legend

| Char | Meaning | Char | Meaning |
| --- | --- | --- | --- |
| `#` | solid ground (biome) | `S` | player start |
| `B` | alt solid (salt blocks, bricks, containers…) | `T` | level trophy (unlocks the door) |
| `-` | one-way platform (↓ to drop) | `D` | exit door |
| `:` | water / brine (swim with jump) | `M` `P` `O` `C` | macaroon 100, parotta 250, pearl 500, coffee 150 |
| `<` `>` | wind gusts | `W` `J` `G` `K` | Singam punch, TVS 50 jetpack, goli soda, chill mode |
| `F` | boiling salna cauldron | `g` `s` `r` `c` `h` | goat, seagull, rowdy, crab, hare |
| `~` | electrified cable | `d` `e` `f` `y` | drone, elite drone, flour sack, baking tray |
| `^` | sea urchins / broken glass | `.` or space | empty |

Biomes: `uppalam`, `busstand`, `bakery`, `spic`, `muyal`, `roche`, `harbour`, `koomapatti`, `fortress`.

### Validate

The validator checks for exactly the required markers and runs a reachability search using the real jump arc
(≈3 tiles up, 2–4 tiles across, swimming, and free flight once a jetpack is touched). It fails the level if the
trophy or door can't be reached, and warns about unreachable pickups.

```bash
node tools/validate-levels.mjs            # all campaign levels
node tools/validate-levels.mjs --map      # + reachability picture (· = reachable)
node tools/validate-levels.mjs my.txt     # an ASCII file (optional first-line JSON header)
```

In the browser press **L**, paste a grid (first line may be `{"name":"…","biome":"spic"}`), **Validate**, then
**▶ Play custom**. Your last custom level is saved in localStorage.

---

## 6. Extending the game

**New enemy** (`src/entities/enemyRegistry.js`, or any module imported at boot):
```js
registerEnemy({ id: 'autodriver', char: 'a', name: 'Share-Auto Driver', frames: ['rowdy_1', 'rowdy_2'],
  hp: 3, speed: 50, ai: 'charge', aiParams: { sight: 140, chargeMul: 2.5 }, hitbox: { w: 12, h: 15 },
  score: 500, deathSound: 'ENEMY_DEFEAT', deathParticles: 'enemyPoof' });
```

**New AI behaviour:**
```js
registerBehavior('zigzag', {
  init(e) { e.ai.t = 0; },
  update(e, dt, world) { e.ai.t += dt; e.vx = e.dir * e.def.speed; e.vy = Math.sin(e.ai.t * 6) * 60; moveBody(e, dt, world); if (e.hitWall) e.dir = -e.hitWall; },
});
```

**New pickup / power-up** (`src/entities/itemRegistry.js`):
```js
registerItem({ id: 'nannari', char: 'N', kind: 'powerup', frames: ['goli'], score: 300,
  sound: 'POWERUP_CHILL', float: 'நன்னாரி சர்பத்!', particles: 'sodaFizz', respawn: 15,
  onCollect: ({ player }) => player.startChill(4) });
```

**New sprite:** add ASCII rows to `BITMAPS` or a draw function to `PAINTERS` in `spriteAtlas.js`
(or `atlas.register(name, rowsOrFn)` at runtime).

**New biome:** add palettes to `BIOMES` in `tilesets.js` and a painter to `backgrounds.js`.

**New game mode:** `registerState('timeAttack', { enter, update, render, key })` in `main.js` and switch to it
with `game.setState('timeAttack')`.

**New achievement:** add `{ id, title, desc, on: Events.X, test(payload, stats) }` to `ACHIEVEMENTS`.

**Tuning:** physics, power-up durations, combo window, near-miss distance, camera mode
(`'smooth'` or classic `'room'` flip-screen), keybindings and feature flags all live in `src/config.js`.

---

## 7. Gameplay notes

* Collecting the level **Trophy (T)** opens the **Door (D)** and the bottom bar blinks
  **"DOOR OPEN ஆயிடுச்சு! போ! (GO THRU THE DOOR!)"**.
* 3 spare lives, +1 every 20,000 points. Dying respawns you at the level start; collected pickups stay collected.
* Chaining pickups and kills within 2.6 s builds a **combo multiplier** up to x4.
* **NEAR_MISS** fires when you brush past a hazard/enemy/projectile and survive.
* Power-ups respawn after 12 s so you can never soft-lock (e.g. running out of jetpack fuel at the harbour).
* Level 7 needs the jetpack. Level 8's elite drones need 4 soda hits or one Ondra Ton Punch.

### LAN 2-player

Pick **2 PLAYERS · LAN** on the title screen. It connects the same way as [Sadugudu](https://github.com/mcmrobin/kabaddi):
directly browser to browser (WebRTC), with no game server, no account and no STUN/TURN servers, so play stays on your network.

1. **Deva hosts:** HOST · I AM DEVA. The screen shows an invite QR code and a link.
2. **Samuel joins:** he scans the QR with his phone camera (or opens the link, or picks JOIN · I AM SAMUEL and pastes it). His screen shows a reply QR code.
3. Deva taps **SCAN REPLY** and points his camera at it (or pastes the reply code). Then **START**: Samuel's opening scene plays, then stage 1.
4. **Same computer, two tabs:** host in one tab, JOIN in the other; they find each other by themselves.

Rules are the same as 1 player, with one advantage: when one friend dies the stage does **not** restart.
If he has lives left he comes back **beside his friend** and blinks for 3 seconds, safe from damage. If both are down at once,
the next one back starts at the stage start (or the boss arena gate). A friend who runs out of lives sits out until an extra life
(it goes to whoever has fewer) brings him back; when both are out, the CONTINUE screen appears. Either friend opening the door clears the stage.

The host's device runs the game; Samuel's device sends its buttons and draws what the host sends. Camera scanning needs `https://`
(GitHub Pages) or `localhost`; over `http://<your-ip>` use the copy/paste codes. Guest or hotel Wi-Fi that isolates devices blocks
the link; a phone hotspot works instead.

### Stage bosses: calling out bad civic habits
Each boss stands for a public nuisance: the behaviour, never a community, faith, party or real person. A boss stage adds a one-screen arena before the exit door, and the door opens only after the trophy is collected **and** the boss is beaten.
In the arena Deva has **6 hearts** instead of dying in one touch, and can slap (X) without the Singam power-up. If he loses all 6, he loses a life and restarts at the arena, and the boss keeps the damage it has already taken.

| Stage | Boss | How to win | Thirukkural on the win card |
|---|---|---|---|
| 1 | **Flex Banner Boss** | Jump over him, smash all 3 flex banners (slap or soda), then slap him 6 times | 978 |
| 2 | **Litter & Spit Boss** | Clean every rubbish pile he throws (walk over them). He gets dizzy: slap him, 2 slaps per dizzy spell | 12 (துப்பார்க்குத் துப்பாய...) |
| 3 | **Plastic Bag Boss** | Catch every flying plastic bag (மஞ்சப்பை!), then slap him while he is dizzy | 319 |
| 4 | **Wrong-Side Rider** | Jump over the bike, grab the helmet, put it on him while he revs or stalls, then slap | 435 |
| 5 | **Nature Vandal** | Scrub the names off all 3 trees before he carves them again, then slap | 742 |
| 6 | **Water Waster** | Close all 4 running taps before he reopens them, then slap | 20 |
| 7 | **Horn & Loudspeaker Boss** | Switch off the 3 loudspeakers, dodge his honk blast, then slap | 100 |
| 8 | **Rumour Forwarder** (final, 8 hearts) | Pop 4 rumour bubbles to fact-check him, then slap | 423 |

Every win shows a card with the kural in Tamil, a short civic line and an English meaning, and the kural and civic line are spoken aloud (espeak-ng Tamil voice).

Bosses live in `src/entities/bossRegistry.js`: one `registerBoss({...})` each. A level opts in with `boss: 'id'` in `campaign.js`.

## 8. Tamil text

Any string the game draws on the canvas can mix Tamil and Latin, e.g. `'+250 பரோட்டா!'` or `'LEVEL CLEAR! தூத்துக்குடி மாஸ்!'`.
`font.js` splits it into runs: Latin runs use the 5x7 bitmap font, Tamil runs are drawn with the bundled
**Noto Sans Tamil** (Tamil-only subset in `assets/fonts/`, SIL Open Font License, see `assets/fonts/OFL.txt`) and then
alpha-thresholded so they look like crisp pixel art. Captions in `manifest.json` and `memeCatalog.js` can be written in
Tamil directly. Tamil lines need about 14px of height (vowel signs sit above and below the 5x7 cell): use
`lineHeight(text)` from `font.js` when stacking lines.

Convention used in the game: Tamil words and phrases are written in Tamil script, English words stay in English.

## 9. Troubleshooting

* **Blank page / module errors:** serve over HTTP (see §1); `file://` blocks ES modules.
* **No sound:** click the screen or press a key once (autoplay policy), check **M** (SFX) and **B** (music).
* **My clip shows MISSING:** the filename must match the manifest exactly (case-sensitive), and live in
  `assets/audio/`. Press **T → Reload manifest + rescan**.
* **Clip shows BAD FILE:** the browser couldn't decode it. Re-encode with the ffmpeg commands above.

## 10. Author

Built by **Robin** · [robinsons.page](https://robinsons.page) · [Blog post](https://robinsons.page/blog/no-server-webrtc/) · [LinkedIn](https://www.linkedin.com/in/chellakumar-mark-robinson-manonmani-09762722)

## 11. Licence, credits and disclaimer

* **Code** (everything outside `assets/` and `vendor/`): MIT, see [`LICENSE`](LICENSE). © 2026 Robin.
* **Sound effects:** Kenney (kenney.nl), CC0 1.0 public domain. **Voice lines:** generated with espeak-ng (the program is GPL-3.0 and is not included; its speech output is not covered by that licence). See [`assets/audio/CREDITS.md`](assets/audio/CREDITS.md).
* **Font:** Noto Sans Tamil, SIL Open Font License 1.1, see [`assets/fonts/OFL.txt`](assets/fonts/OFL.txt).
* **Art and music:** drawn and composed in code in this repo (MIT).
* **QR codes:** [`vendor/`](vendor/README.md) holds qrcode-generator by Kazuhiko Arase (MIT) and jsQR by Cosmo Wolfe (Apache-2.0, see `vendor/jsQR-LICENSE.txt`).

**Disclaimer.** Thoothukudi Deva is an unofficial, non-commercial fan project and a love letter to Thoothukudi.
It is not affiliated with, endorsed by or sponsored by any person, business, film, studio or brand that is named or
referenced in it (including the original *Dangerous Dave*, local shops and bakeries, TVS, or any actor or film).
Place, shop and product names are used only for local flavour. Short catch-phrases appear as text captions and
synthesized voice lines only; no film, TV or social-media audio or video is included. All trademarks belong to their owners.
If you own something referenced here and want it changed or removed, please open an issue.

