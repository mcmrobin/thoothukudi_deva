// ─────────────────────────────────────────────────────────────────────────────
//  synthPresets.js — built-in 8-bit chiptune + Carnatic/Gaana fallback synth.
//  Every catalog event has a distinct procedural sound so the game is fully
//  playable (and funny) before a single .mp3 is dropped in.
//  Add a preset: PRESETS.myName = (synth, t, variant) => durationSeconds
// ─────────────────────────────────────────────────────────────────────────────

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

export const RAGAS = {
  mayamalavagowla: [0, 1, 4, 5, 7, 8, 11],
  mohanam: [0, 2, 4, 7, 9],
  kalyani: [0, 2, 4, 6, 7, 9, 11],
  shankarabharanam: [0, 2, 4, 5, 7, 9, 11],
  hindolam: [0, 3, 5, 8, 10],
  sivaranjani: [0, 2, 3, 7, 9],
  kiravani: [0, 2, 3, 5, 7, 8, 11],
};

export class Synth {
  constructor(ctx, out) {
    this.ctx = ctx; this.out = out;
    const len = ctx.sampleRate;
    this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }

  _env(g, t, vol, attack, dur, release) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + attack);
    g.gain.setValueAtTime(Math.max(0.0002, vol), t + Math.max(attack, dur - release));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }

  /** Oscillator voice with optional glide, vibrato (gamaka) and filter. */
  tone(t, { type = 'square', f = 440, f2 = null, dur = 0.15, vol = 0.18, attack = 0.004, release = 0.05, vib = 0, vibRate = 6, filter = null, q = 1, detune = 0, dest = null }) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.detune.value = detune;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    if (vib) {
      const l = c.createOscillator(), lg = c.createGain();
      l.frequency.value = vibRate; lg.gain.value = vib;
      l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + dur + 0.05);
    }
    let node = o;
    if (filter) { const bq = c.createBiquadFilter(); bq.type = filter.type || 'lowpass'; bq.frequency.setValueAtTime(filter.f, t); if (filter.f2) bq.frequency.exponentialRampToValueAtTime(filter.f2, t + dur); bq.Q.value = q; node.connect(bq); node = bq; }
    node.connect(g).connect(dest || this.out);
    this._env(g, t, vol, attack, dur, release);
    o.start(t); o.stop(t + dur + 0.05);
  }

  noise(t, { dur = 0.2, vol = 0.2, type = 'bandpass', f = 1200, f2 = null, q = 1, attack = 0.002, release = 0.08, dest = null }) {
    const c = this.ctx, s = c.createBufferSource(), bq = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; s.loop = true;
    bq.type = type; bq.frequency.setValueAtTime(f, t); if (f2) bq.frequency.exponentialRampToValueAtTime(f2, t + dur); bq.Q.value = q;
    s.connect(bq).connect(g).connect(dest || this.out);
    this._env(g, t, vol, attack, dur, release);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }

  arp(t, notes, step, opts) { notes.forEach((n, i) => this.tone(t + i * step, { ...opts, f: mtof(n), dur: opts.dur || step * 0.95 })); return notes.length * step; }

  // drum kit (shared by SFX + music)
  kick(t, vol = 0.5, dest) { this.tone(t, { type: 'sine', f: 140, f2: 40, dur: 0.18, vol, attack: 0.002, release: 0.12, dest }); }
  tappu(t, vol = 0.25, dest) { // parai / thappu frame drum: slap + body
    this.noise(t, { dur: 0.09, vol, f: 1800, q: 0.8, dest });
    this.tone(t, { type: 'triangle', f: 220, f2: 140, dur: 0.1, vol: vol * 0.8, dest });
  }
  hat(t, vol = 0.07, dest) { this.noise(t, { dur: 0.04, vol, type: 'highpass', f: 7000, dest }); }

  /** Play preset "name" or "name:variant". Returns duration (s). */
  play(spec, variant = 0) {
    let [name, v] = String(spec).split(':');
    if (v !== undefined) variant = +v;
    const fn = PRESETS[name] || PRESETS.blip;
    return fn(this, this.ctx.currentTime + 0.01, variant | 0);
  }
}

// ── SFX presets ─────────────────────────────────────────────────────────────
export const PRESETS = {
  blip(s, t) { s.tone(t, { f: 880, dur: 0.06 }); return 0.06; },

  start(s, t, v) { // mass intro sting
    const root = [57, 60, 55][v % 3];
    s.kick(t); s.kick(t + 0.3); s.tappu(t + 0.15); s.tappu(t + 0.45);
    s.arp(t, [root, root + 4, root + 7, root + 12, root + 16, root + 19], 0.08, { type: 'sawtooth', vol: 0.12, filter: { f: 2400 } });
    s.tone(t + 0.5, { type: 'square', f: mtof(root + 24), dur: 0.5, vol: 0.12, vib: 8 });
    s.tone(t + 0.5, { type: 'sawtooth', f: mtof(root + 12), dur: 0.5, vol: 0.1, filter: { f: 1800 } });
    return 1.0;
  },
  jump(s, t, v) {
    if (v === 2) { s.tone(t, { type: 'sine', f: 300, f2: 900, dur: 0.18, vol: 0.2, vib: 40, vibRate: 25 }); return 0.18; } // boing
    if (v === 1) { s.tone(t, { type: 'square', f: 500, f2: 300, dur: 0.06, vol: 0.12 }); s.tone(t + 0.05, { type: 'square', f: 400, f2: 800, dur: 0.08, vol: 0.12 }); return 0.13; } // "enna pa"
    s.tone(t, { type: 'square', f: 280, f2: 720, dur: 0.12, vol: 0.13 }); return 0.12;
  },
  jetpack(s, t, v) { // TVS 50 rev
    s.tone(t, { type: 'sawtooth', f: 70 + v * 10, f2: 180, dur: 0.7, vol: 0.14, vib: 12, vibRate: 30, filter: { f: 900 } });
    s.noise(t, { dur: 0.7, vol: 0.08, type: 'lowpass', f: 600, f2: 1500 });
    s.tone(t + 0.35, { type: 'square', f: 600, f2: 900, dur: 0.25, vol: 0.06 });
    return 0.7;
  },
  chime(s, t, v) { const b = v ? 79 : 76; return s.arp(t, [b, b + 4, b + 7, b + 12], 0.05, { type: 'square', vol: 0.1 }); },
  parotta(s, t, v) { // tawa sizzle + "yeangaa" vocal-ish glide
    s.noise(t, { dur: 0.35, vol: 0.12, type: 'highpass', f: 4000 });
    s.tone(t + 0.05, { type: 'sawtooth', f: v ? 520 : 440, f2: v ? 260 : 220, dur: 0.4, vol: 0.12, filter: { type: 'bandpass', f: 1100 }, q: 4, vib: 10, vibRate: 7 });
    s.tone(t + 0.3, { type: 'square', f: mtof(84), dur: 0.08, vol: 0.08 });
    return 0.45;
  },
  pearl(s, t) { s.arp(t, [84, 88, 91, 96, 91, 96, 100], 0.045, { type: 'triangle', vol: 0.12 }); return 0.35; },
  coffee(s, t) { s.noise(t, { dur: 0.25, vol: 0.1, f: 700, f2: 1800, q: 3 }); s.tone(t + 0.22, { type: 'sine', f: 1568, dur: 0.25, vol: 0.12 }); return 0.5; },
  roar(s, t) { // singam lion roar + mass hit
    s.tone(t, { type: 'sawtooth', f: 90, f2: 55, dur: 1.0, vol: 0.25, vib: 18, vibRate: 22, filter: { f: 300, f2: 1400 }, q: 3 });
    s.noise(t, { dur: 0.9, vol: 0.2, type: 'lowpass', f: 400, f2: 2000 });
    s.kick(t + 0.05, 0.6); s.tappu(t + 0.5, 0.3); s.tappu(t + 0.65, 0.3);
    s.tone(t + 0.8, { type: 'square', f: mtof(69), dur: 0.4, vol: 0.1 }); s.tone(t + 0.8, { type: 'square', f: mtof(76), dur: 0.4, vol: 0.08 });
    return 1.2;
  },
  punch(s, t, v) {
    s.kick(t, 0.7); s.noise(t, { dur: 0.15, vol: 0.35, type: 'lowpass', f: 1200, f2: 200 });
    s.tone(t, { type: 'square', f: v ? 160 : 120, f2: 40, dur: 0.2, vol: 0.18 });
    return 0.25;
  },
  soda(s, t, v) { // goli marble pop + fizz
    s.tone(t, { type: 'sine', f: 1200 - v * 200, f2: 250, dur: 0.06, vol: 0.25 });
    s.noise(t + 0.03, { dur: 0.25, vol: 0.06, type: 'highpass', f: 5000 });
    return 0.28;
  },
  enemy_die(s, t, v) {
    if (v === 0) { s.tone(t, { type: 'square', f: 300, f2: 600, dur: 0.12, vol: 0.12 }); s.tone(t + 0.12, { type: 'square', f: 600, f2: 200, dur: 0.2, vol: 0.12 }); return 0.32; } // "aahaan"
    if (v === 1) { s.arp(t, [72, 67, 60], 0.07, { type: 'square', vol: 0.12 }); return 0.21; } // "poda dai"
    s.tone(t, { type: 'sawtooth', f: 700, f2: 90, dur: 0.45, vol: 0.12, vib: 25, vibRate: 12, filter: { f: 2000 } }); return 0.45; // "enna koduma"
  },
  near_miss(s, t, v) {
    s.noise(t, { dur: 0.25, vol: 0.15, f: 600, f2: 3000, q: 2 });
    s.tone(t + 0.1, { type: 'triangle', f: v ? 500 : 400, f2: v ? 1100 : 900, dur: 0.25, vol: 0.12 });
    return 0.35;
  },
  trophy(s, t, v) { // brass fanfare + parai elevation
    const r = v ? 62 : 60;
    [[0, 0.12], [4, 0.12], [7, 0.12], [12, 0.45]].forEach(([n, d], i) => {
      s.tone(t + i * 0.12, { type: 'sawtooth', f: mtof(r + n), dur: d, vol: 0.12, filter: { f: 2600 } });
      s.tone(t + i * 0.12, { type: 'square', f: mtof(r + n + 12), dur: d, vol: 0.06, detune: 8 });
    });
    for (let i = 0; i < 6; i++) s.tappu(t + i * 0.1, 0.18);
    s.kick(t + 0.36, 0.5);
    return 0.9;
  },
  death(s, t, v) { // six distinct death stings
    switch (v % 6) {
      case 0: return s.arp(t, [72, 71, 70, 69, 68, 67, 66, 65], 0.07, { type: 'square', vol: 0.13 }) + 0.1; // classic DOS descent
      case 1: [67, 66, 65, 62].forEach((n, i) => s.tone(t + i * 0.22, { type: 'sawtooth', f: mtof(n), f2: mtof(n) * (i === 3 ? 0.8 : 1), dur: i === 3 ? 0.6 : 0.2, vol: 0.14, filter: { f: 600, f2: 1600 }, vib: 6, vibRate: 5 })); return 1.3; // wah-wah
      case 2: s.tone(t, { type: 'square', f: 500, f2: 120, dur: 0.6, vol: 0.13, vib: 20, vibRate: 9 }); return 0.6; // "mudiyala" glide
      case 3: s.tone(t, { type: 'triangle', f: 700, f2: 300, dur: 0.9, vol: 0.15, vib: 40, vibRate: 7 }); s.tone(t + 0.9, { type: 'triangle', f: 320, f2: 250, dur: 0.3, vol: 0.12 }); return 1.2; // crying wobble
      case 4: s.arp(t, [64, 60, 64, 60, 55], 0.12, { type: 'square', vol: 0.12 }); s.kick(t + 0.6); return 0.8; // "saadharanam" shrug
      default: [0, 1].forEach((i) => { s.tone(t + i * 0.3, { type: 'square', f: 900, f2: 500, dur: 0.15, vol: 0.12 }); s.tone(t + i * 0.3 + 0.15, { type: 'square', f: 700, f2: 300, dur: 0.15, vol: 0.12 }); }); return 0.65; // "ayyayo" siren
    }
  },
  clear(s, t, v) { // dappankuthu victory beat (3-3-2)
    const bt = 0.15, mel = v ? [67, 69, 72, 74, 76, 74, 72, 79] : [64, 67, 69, 72, 69, 72, 76, 79];
    for (let bar = 0; bar < 2; bar++) [0, 3, 6].forEach((st) => { s.kick(t + (bar * 8 + st) * bt, 0.45); s.tappu(t + (bar * 8 + st + 1) * bt, 0.2); });
    mel.forEach((n, i) => s.tone(t + i * bt * 2, { type: 'square', f: mtof(n), dur: bt * 1.8, vol: 0.1, vib: 5 }));
    s.tone(t + 16 * bt, { type: 'sawtooth', f: mtof(84), dur: 0.5, vol: 0.1, filter: { f: 2500 } });
    return 16 * bt + 0.5;
  },
  gameover(s, t, v) { // sad nadhaswaram (double-reed: saw through bandpass + vibrato) in Sivaranjani
    const notes = v ? [74, 72, 69, 67, 63, 62] : [69, 67, 64, 62, 60, 57];
    notes.forEach((n, i) => {
      s.tone(t + i * 0.38, { type: 'sawtooth', f: mtof(n + 0.5) * 0.97, f2: mtof(n), dur: 0.42, vol: 0.14, filter: { type: 'bandpass', f: 1300 }, q: 2.5, vib: 7, vibRate: 5.5 });
    });
    s.tone(t, { type: 'sawtooth', f: mtof(45), dur: 2.4, vol: 0.06, filter: { f: 500 } }); // drone (sruti)
    return 2.4;
  },
  combo(s, t, v) { const b = 72 + Math.min(v, 8) * 2; return s.arp(t, [b, b + 7, b + 12], 0.05, { type: 'square', vol: 0.1 }); },
  powerup(s, t, v) { const b = [60, 62, 65, 67][v % 4]; return s.arp(t, [b, b + 4, b + 7, b + 12, b + 16, b + 19, b + 24], 0.04, { type: 'square', vol: 0.11 }); },
  achievement(s, t) { s.arp(t, [72, 76, 79, 84], 0.08, { type: 'triangle', vol: 0.14 }); s.tappu(t + 0.32); return 0.5; },
  door(s, t) { s.tone(t, { type: 'sawtooth', f: 110, f2: 220, dur: 0.3, vol: 0.08, filter: { f: 800 } }); s.arp(t + 0.25, [79, 84], 0.08, { type: 'square', vol: 0.1 }); return 0.45; },
  hit(s, t) { s.tone(t, { type: 'square', f: 220, f2: 110, dur: 0.06, vol: 0.12 }); return 0.06; },
  land(s, t) { s.noise(t, { dur: 0.05, vol: 0.08, type: 'lowpass', f: 600 }); return 0.05; },
  music(s, t) { return PRESETS.chime(s, t, 0); },
};

// ── Generative chiptune BGM (Carnatic ragas over Gaana / kuthu grooves) ─────
export const MUSIC_TRACKS = {
  title:         { title: 'Thoothukudi Dave Theme', raga: 'mohanam', root: 62, bpm: 118, seed: 3, kick: 'x.......x.x.....', tap: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', lead: 'square' },
  gaana_salt:    { title: 'Uppalam 8-Bit Gaana', raga: 'mayamalavagowla', root: 60, bpm: 132, seed: 11, kick: 'x..x..x.x..x..x.', tap: '..x..x....x..x..', hat: 'x.x.x.x.x.x.x.x.', lead: 'square' },
  night_kadai:   { title: 'Kadai Night Kuthu', raga: 'kiravani', root: 57, bpm: 140, seed: 27, kick: 'x..x..x.x..x..x.', tap: '.xx.x.xx.xx.x.xx', hat: '..x...x...x...x.', lead: 'sawtooth' },
  island_breeze: { title: 'Muyal Theevu Breeze', raga: 'mohanam', root: 65, bpm: 108, seed: 42, kick: 'x.......x.......', tap: '....x..x....x...', hat: 'x...x...x...x...', lead: 'triangle' },
  harbour_mass:  { title: 'VOC Harbour Mass', raga: 'kalyani', root: 58, bpm: 150, seed: 77, kick: 'x...x...x...x...', tap: '..x..xx...x..x.x', hat: 'xxxxxxxxxxxxxxxx', lead: 'square' },
};

function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909), (s ^= s >>> 16) >>> 0) / 4294967296); }

/** Builds a 4-bar AABA-ish melody from a raga with a seeded random walk. */
function composeTrack(tr) {
  const r = rng(tr.seed), scale = RAGAS[tr.raga];
  const degToMidi = (d) => tr.root + 12 + scale[((d % scale.length) + scale.length) % scale.length] + 12 * Math.floor(d / scale.length);
  const phrase = () => {
    const out = []; let d = Math.floor(r() * scale.length);
    for (let i = 0; i < 16; i++) {
      if (r() < 0.22 && i % 4 !== 0) { out.push(null); continue; }
      d += [-2, -1, -1, 0, 1, 1, 2][Math.floor(r() * 7)];
      d = Math.max(-2, Math.min(scale.length + 3, d));
      out.push(degToMidi(d));
    }
    return out;
  };
  const A = phrase(), B = phrase();
  const melody = [...A, ...A, ...B, ...A];
  const prog = [0, 3, 4, 0].map((dg) => tr.root - 12 + scale[dg % scale.length]);
  return { melody, prog };
}

export class MusicSequencer {
  constructor(synth, dest) {
    this.synth = synth; this.dest = dest;
    this.timer = null; this.track = null;
  }
  start(trackId) {
    this.stop();
    const tr = MUSIC_TRACKS[trackId] || MUSIC_TRACKS.gaana_salt;
    this.track = tr; this.trackId = trackId;
    this.song = composeTrack(tr);
    this.step = 0;
    this.stepDur = 60 / tr.bpm / 4; // 16th notes
    this.nextT = this.synth.ctx.currentTime + 0.1;
    this.timer = setInterval(() => this._schedule(), 25);
    return tr.title;
  }
  stop() { if (this.timer) clearInterval(this.timer); this.timer = null; }
  get playing() { return !!this.timer; }

  _schedule() {
    const s = this.synth, tr = this.track, d = this.dest;
    while (this.nextT < s.ctx.currentTime + 0.12) {
      const st = this.step % 128, i16 = st % 16, t = this.nextT;
      if (tr.kick[i16] === 'x') s.kick(t, 0.32, d);
      if (tr.tap[i16] === 'x') s.tappu(t, 0.12, d);
      if (tr.hat[i16] === 'x') s.hat(t, 0.035, d);
      const bass = this.song.prog[Math.floor(st / 32)];
      if (i16 % 4 === 0) s.tone(t, { type: 'triangle', f: mtof(bass), dur: this.stepDur * 3, vol: 0.16, dest: d });
      if (i16 % 4 === 2) s.tone(t, { type: 'triangle', f: mtof(bass + 7), dur: this.stepDur * 1.5, vol: 0.1, dest: d });
      if (st % 2 === 0) {
        const n = this.song.melody[st / 2];
        if (n) {
          const f = mtof(n);
          // gamaka: approach the note from slightly below
          s.tone(t, { type: tr.lead, f: f * 0.972, f2: f, dur: this.stepDur * 1.9, vol: tr.lead === 'triangle' ? 0.12 : 0.06, vib: 4, vibRate: 6, attack: 0.01, dest: d });
        }
      }
      this.nextT += this.stepDur;
      this.step++;
    }
  }
}
