// ─────────────────────────────────────────────────────────────────────────────
//  audioManager.js — hybrid Web Audio player.
//   • Subscribes to the event bus: gameplay never calls audio directly.
//   • Each catalog key owns a weighted clip POOL with volume + cooldown.
//   • Auto-discovers which manifest files really exist in assets/audio/
//     (directory listing first, HEAD probes as fallback) and decodes them.
//   • Missing / undecodable clip → distinct procedural synth preset instead,
//     and the meme caption toast still fires. 100% playable out of the box.
// ─────────────────────────────────────────────────────────────────────────────
import { CONFIG } from '../config.js';
import { bus, Events } from '../eventBus.js';
import { MEME_CATALOG, TRACK_FILES } from './memeCatalog.js';
import { Synth, MusicSequencer, MUSIC_TRACKS } from './synthPresets.js';

const A = CONFIG.AUDIO;
const SILENT_EVENTS = new Set([Events.MEME_CAPTION, Events.BGM_CHANGE, Events.TOAST, Events.FLOAT_TEXT, Events.SCORE_CHANGE, Events.SCREEN_SHAKE, Events.STATE_CHANGE]);

export class AudioManager {
  constructor() {
    this.catalog = {};
    this.triggerIndex = new Map();
    this.available = new Map();   // file → 'found' | 'missing' | 'unknown' | 'error'
    this.buffers = new Map();     // file → AudioBuffer
    this.fetches = new Map();     // file → Promise<ArrayBuffer|null>
    this.lastPlay = new Map();
    this.lastClip = new Map();
    this.voices = 0;
    this.sfxMuted = false;
    this.musicOn = true;
    this.ctx = null;
    this.discovery = 'not run';
    this.manifestInfo = 'built-in catalog only';
    this.wantedTrack = null;
    this.bgmSource = null;
    this.buildCatalog(null);
  }

  async init() {
    await this.loadManifest();
    if (CONFIG.FEATURES.autoDiscoverAudio) await this.discover();
    bus.on('*', (payload, type) => this.onEvent(type, payload));
    if (A.manifestPollMs > 0) setInterval(() => this.reloadManifest(true), A.manifestPollMs);
  }

  // ── catalog + manifest ────────────────────────────────────────────────────
  buildCatalog(manifest) {
    const cat = JSON.parse(JSON.stringify(MEME_CATALOG));
    const defaults = (manifest && manifest.defaults) || {};
    for (const [key, ov] of Object.entries((manifest && manifest.events) || {})) {
      if (key.startsWith('_')) continue;
      const base = cat[key] || { category: 'Custom', triggers: [], synth: 'blip', clips: [] };
      const merged = { ...base, ...ov };
      if (Array.isArray(ov.clips)) {
        merged.clips = ov.clips.map((c) => (typeof c === 'string' ? { file: c } : c))
          .map((c) => ({ ...(base.clips.find((b) => b.file === c.file) || {}), ...c }));
      }
      cat[key] = merged;
    }
    this.triggerIndex.clear();
    for (const [key, e] of Object.entries(cat)) {
      e.cooldownMs = e.cooldownMs ?? defaults.cooldownMs ?? A.defaultCooldownMs;
      e.volume = e.volume ?? defaults.volume ?? 1;
      e.priority = e.priority ?? 3;
      e.clips = (e.clips || []).map((c) => ({ weight: 1, volume: 1, ...c }));
      for (const t of e.triggers || []) {
        if (!this.triggerIndex.has(t)) this.triggerIndex.set(t, []);
        this.triggerIndex.get(t).push(key);
      }
    }
    this.catalog = cat;
    this.basePath = (manifest && manifest.basePath) || A.basePath;
  }

  async loadManifest(bust = false) {
    try {
      const res = await fetch(A.manifestUrl + (bust ? `?t=${Date.now()}` : ''), { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const man = await res.json();
      this.buildCatalog(man);
      this.manifestInfo = `manifest.json v${man.version || '?'} loaded`;
    } catch (err) {
      this.buildCatalog(null);
      this.manifestInfo = `manifest.json unavailable (${err.message}); using built-in catalog`;
    }
  }

  allFiles() {
    const set = new Set();
    for (const e of Object.values(this.catalog)) for (const c of e.clips) if (c.file) set.add(c.file);
    return [...set];
  }

  /** Find which clip files actually exist, without spamming 404s when possible. */
  async discover() {
    const files = this.allFiles();
    let names = null;
    if (A.discoverViaListing) {
      try {
        const res = await fetch(this.basePath, { cache: 'no-store' });
        const type = res.headers.get('content-type') || '';
        if (res.ok && type.includes('html')) {
          const html = await res.text();
          const found = new Set([...html.matchAll(/href\s*=\s*["']([^"']+)["']/gi)].map((m) => {
            try { return decodeURIComponent(m[1].split('?')[0].split('/').filter(Boolean).pop() || ''); } catch { return ''; }
          }));
          if (found.has('manifest.json')) names = found; // sanity check: it is a real listing
        }
      } catch { /* no listing */ }
    }
    if (names) {
      this.discovery = 'directory listing';
      for (const f of files) this.available.set(f, names.has(f) ? 'found' : 'missing');
    } else if (A.probeWithHead && location.protocol.startsWith('http')) {
      this.discovery = 'HEAD probes';
      await Promise.all(files.map(async (f) => {
        try { const r = await fetch(this.basePath + f, { method: 'HEAD', cache: 'no-store' }); this.available.set(f, r.ok ? 'found' : 'missing'); }
        catch { this.available.set(f, 'missing'); }
      }));
    } else {
      this.discovery = 'unavailable (open via a local HTTP server to use mp3 clips)';
      for (const f of files) this.available.set(f, 'unknown');
    }
    for (const f of files) if (this.available.get(f) === 'found' && !this.fetches.has(f)) this.prefetch(f);
    if (this.ctx) await this.decodeAll();
  }

  prefetch(file) {
    const p = fetch(this.basePath + file).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
    this.fetches.set(file, p);
    return p;
  }

  async decodeAll() {
    await Promise.all([...this.fetches.entries()].map(async ([file, p]) => {
      if (this.buffers.has(file)) return;
      const data = await p;
      if (!data) { this.available.set(file, 'error'); return; }
      try { this.buffers.set(file, await this.ctx.decodeAudioData(data.slice(0))); }
      catch { this.available.set(file, 'error'); }
    }));
  }

  /** Must be called from a user gesture (browser autoplay policy). */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = A.masterVolume;
    this.master.connect(this.ctx.destination);
    this.sfxGain = this.ctx.createGain(); this.sfxGain.gain.value = this.sfxMuted ? 0 : A.sfxVolume;
    this.musicGain = this.ctx.createGain(); this.musicGain.gain.value = A.bgmVolume;
    this.sfxGain.connect(this.master); this.musicGain.connect(this.master);
    this.synth = new Synth(this.ctx, this.sfxGain);
    this.musicSynth = new Synth(this.ctx, this.musicGain);
    this.sequencer = new MusicSequencer(this.musicSynth, this.musicGain);
    this.decodeAll().then(() => { if (this.wantedTrack) this.playMusic(this.wantedTrack, true); });
    if (this.wantedTrack) this.playMusic(this.wantedTrack, true);
  }

  // ── event routing ─────────────────────────────────────────────────────────
  onEvent(type, payload) {
    if (SILENT_EVENTS.has(type)) return;
    if (payload && payload.sound && this.catalog[payload.sound]) { this.play(payload.sound, { payload }); return; }
    const keys = this.triggerIndex.get(type);
    if (keys) for (const k of keys) this.play(k, { payload });
  }

  pickClip(key, e) {
    const clips = e.clips;
    if (clips.length <= 1) return 0;
    const last = this.lastClip.get(key);
    let total = 0;
    for (let i = 0; i < clips.length; i++) if (i !== last) total += clips[i].weight;
    let r = Math.random() * total;
    for (let i = 0; i < clips.length; i++) {
      if (i === last) continue;
      r -= clips[i].weight;
      if (r <= 0) return i;
    }
    return clips.length - 1;
  }

  /**
   * Play a catalog key. opts: { clipIndex, forceSynth, ignoreCooldown, caption:false }
   * Returns { clip, source } or null when suppressed by cooldown.
   */
  play(key, opts = {}) {
    const e = this.catalog[key];
    if (!e || e.type === 'music') return null;
    const now = performance.now();
    if (!opts.ignoreCooldown && now - (this.lastPlay.get(key) ?? -1e9) < e.cooldownMs) return null;
    this.lastPlay.set(key, now);
    const idx = opts.clipIndex ?? this.pickClip(key, e);
    this.lastClip.set(key, idx);
    const clip = e.clips[idx] || {};
    let source = 'synth';
    if (this.ctx && !this.sfxMuted && (this.voices < A.maxVoices || e.priority >= 5)) {
      const buf = !opts.forceSynth && clip.file && this.buffers.get(clip.file);
      if (buf) { this.playBuffer(buf, e.volume * clip.volume); source = 'mp3'; }
      else {
        const dur = this.synth.play(clip.synth || e.synth || 'blip', idx);
        this.voices++; setTimeout(() => this.voices--, (dur || 0.3) * 1000);
      }
    } else if (this.ctx && this.buffers.has(clip.file)) source = 'mp3';
    const chance = opts.caption === false ? 0 : (opts.forceCaption ? 1 : (e.captionChance ?? 1));
    if (clip.caption && Math.random() < chance) bus.emit(Events.MEME_CAPTION, { text: clip.caption, eventKey: key, source, file: clip.file });
    return { clip, source };
  }

  playBuffer(buf, vol) {
    const src = this.ctx.createBufferSource(), g = this.ctx.createGain();
    g.gain.value = Math.max(0, Math.min(2, vol));
    src.buffer = buf; src.connect(g).connect(this.sfxGain);
    this.voices++;
    src.onended = () => this.voices--;
    src.start();
    return src;
  }

  // ── music ─────────────────────────────────────────────────────────────────
  playMusic(trackId, force = false) {
    if (!force && trackId === this.currentTrack && (this.bgmSource || (this.sequencer && this.sequencer.playing))) return;
    this.wantedTrack = trackId;
    if (!this.ctx || !this.musicOn) return;
    this.stopMusic(false);
    this.currentTrack = trackId;
    const entry = this.catalog.BGM_LOOP || { clips: [] };
    const clip = entry.clips.find((c) => c.track === trackId) || entry.clips.find((c) => c.file === TRACK_FILES[trackId]);
    const buf = clip && this.buffers.get(clip.file);
    let title, source;
    if (buf) {
      const src = this.ctx.createBufferSource(), g = this.ctx.createGain();
      g.gain.value = (entry.volume ?? 1) * (clip.volume ?? 1);
      src.buffer = buf; src.loop = true; src.connect(g).connect(this.musicGain); src.start();
      this.bgmSource = src; title = clip.caption || `Now Playing: ${clip.file}`; source = 'mp3';
    } else {
      title = `Now Playing: ${this.sequencer.start(trackId)}`; source = 'synth';
    }
    bus.emit(Events.BGM_CHANGE, { title, source, track: trackId });
  }

  stopMusic(clearWanted = true) {
    if (this.sequencer) this.sequencer.stop();
    if (this.bgmSource) { try { this.bgmSource.stop(); } catch { /* already stopped */ } this.bgmSource = null; }
    this.currentTrack = null;
    if (clearWanted) this.wantedTrack = null;
  }

  toggleMute() {
    this.sfxMuted = !this.sfxMuted;
    if (this.sfxGain) this.sfxGain.gain.value = this.sfxMuted ? 0 : A.sfxVolume;
    bus.emit(Events.TOAST, { text: this.sfxMuted ? 'SFX MUTED (M)' : 'SFX ON (M)', color: '#ffffff' });
  }

  toggleMusic() {
    this.musicOn = !this.musicOn;
    const wanted = this.wantedTrack;
    if (!this.musicOn) { this.stopMusic(false); this.wantedTrack = wanted; }
    else if (wanted) this.playMusic(wanted, true);
    bus.emit(Events.TOAST, { text: this.musicOn ? 'MUSIC ON (B)' : 'MUSIC OFF (B)', color: '#ffffff' });
  }

  async reloadManifest(silent = false) {
    await this.loadManifest(true);
    await this.discover();
    if (!silent) bus.emit(Events.TOAST, { text: 'AUDIO MANIFEST RELOADED', color: '#6fe8ff' });
  }

  /** Snapshot for the soundboard. */
  status() {
    return Object.entries(this.catalog).map(([key, e]) => ({
      key, category: e.category || 'Other', triggers: e.triggers || [], synth: e.synth, cooldownMs: e.cooldownMs, type: e.type,
      clips: e.clips.map((c) => ({ ...c, status: this.available.get(c.file) || 'unknown', decoded: this.buffers.has(c.file) })),
    }));
  }

  get musicTracks() { return MUSIC_TRACKS; }
}
