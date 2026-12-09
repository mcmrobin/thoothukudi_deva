// ─────────────────────────────────────────────────────────────────────────────
//  devTools.js — built-in modding tools.
//    T  Meme Soundboard: preview every event/clip, synth vs mp3 status,
//       missing filenames at a glance, hot-reload the manifest.
//    L  Level Select + custom ASCII level loader with live validation.
//    H  Debug hitboxes (+ FPS).
// ─────────────────────────────────────────────────────────────────────────────
import { CONFIG } from '../config.js';
import { CAMPAIGN, CUSTOM_TEMPLATE, saveCustomLevel, loadCustomLevel } from '../levels/campaign.js';
import { parseAscii, validateLevel, LEGEND } from '../levels/levelParser.js';
import { BIOMES } from '../graphics/tilesets.js';
import { bus, Events } from '../eventBus.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export class DevTools {
  constructor(game, root) {
    this.game = game;
    this.root = root;
    this.open = null; // 'sound' | 'levels' | null
    this.lastPlayed = '';
    bus.on(Events.MEME_CAPTION, (p) => {
      this.lastPlayed = `${p.eventKey}: "${p.text}" via ${p.source === 'mp3' ? p.file : 'synth fallback'}`;
      const el = this.root.querySelector('#sb-last');
      if (el) el.textContent = this.lastPlayed;
    });
  }

  get isOpen() { return !!this.open; }

  close() {
    this.open = null;
    this.root.innerHTML = '';
    this.root.classList.remove('show');
    this.game.canvas.focus();
  }

  toggleHitboxes() {
    CONFIG.DEBUG.hitboxes = !CONFIG.DEBUG.hitboxes;
    CONFIG.DEBUG.showFps = CONFIG.DEBUG.hitboxes;
    bus.emit(Events.TOAST, { text: CONFIG.DEBUG.hitboxes ? 'DEBUG HITBOXES ON (H)' : 'DEBUG HITBOXES OFF (H)', color: '#ff8fb0' });
  }

  _shell(title, body) {
    this.root.innerHTML = `<div class="modal" role="dialog" aria-label="${esc(title)}">
      <div class="modal-head"><span>${esc(title)}</span><button class="btn close" data-act="close" title="Close (Esc)">X</button></div>
      <div class="modal-body">${body}</div></div>`;
    this.root.classList.add('show');
    this.root.querySelector('[data-act="close"]').onclick = () => this.close();
  }

  // ── Soundboard ────────────────────────────────────────────────────────────
  toggleSoundboard() {
    if (this.open === 'sound') return this.close();
    this.open = 'sound';
    this.game.audio.unlock();
    this.renderSoundboard();
  }

  renderSoundboard() {
    const audio = this.game.audio;
    const st = audio.status();
    const all = st.flatMap((e) => e.clips);
    const found = all.filter((c) => c.status === 'found').length;
    const missing = all.filter((c) => c.status !== 'found').map((c) => c.file);
    const cats = {};
    for (const e of st) (cats[e.category] = cats[e.category] || []).push(e);

    let html = `<div class="sb-info">
      <div><b>Audio discovery:</b> ${esc(audio.discovery)} &nbsp;|&nbsp; ${esc(audio.manifestInfo)}</div>
      <div><span class="pill ok">${found} MP3 found</span> <span class="pill miss">${all.length - found} using synth fallback</span>
      SFX: <b>${audio.sfxMuted ? 'muted' : 'on'}</b> &nbsp; Music: <b>${audio.musicOn ? 'on' : 'off'}</b></div>
      <div class="row">
        <button class="btn" data-act="reload">Reload manifest + rescan (R)</button>
        <button class="btn" data-act="copy">Copy missing filenames</button>
        <button class="btn" data-act="mute">Toggle SFX (M)</button>
        <button class="btn" data-act="music">Toggle music (B)</button>
      </div>
      <div class="last">Last played: <span id="sb-last">${esc(this.lastPlayed || '(nothing yet)')}</span></div>
    </div>`;

    html += '<h3>BGM tracks (synth chiptune)</h3><div class="row">';
    for (const [id, tr] of Object.entries(audio.musicTracks)) html += `<button class="btn small" data-track="${id}">♪ ${esc(tr.title)}</button>`;
    html += '<button class="btn small" data-act="stopmusic">■ stop</button></div>';

    for (const [cat, entries] of Object.entries(cats)) {
      html += `<h3>${esc(cat)}</h3><table class="sb"><tbody>`;
      for (const e of entries) {
        html += `<tr><td class="key"><b>${esc(e.key)}</b><div class="dim">${esc((e.triggers || []).join(', ') || (e.type === 'music' ? 'music loop' : 'item/enemy sound'))}</div>
          <div class="dim">synth: ${esc(e.synth || '-')} · cd ${e.cooldownMs}ms</div></td><td>`;
        e.clips.forEach((c, i) => {
          const cls = c.status === 'found' ? (c.decoded ? 'ok' : 'warn') : 'miss';
          const label = c.status === 'found' ? (c.decoded ? 'MP3' : 'MP3 (click to unlock)') : (c.status === 'error' ? 'BAD FILE' : 'MISSING → synth');
          html += `<div class="clip"><button class="btn small" data-key="${esc(e.key)}" data-clip="${i}" ${e.type === 'music' ? `data-trackfile="${esc(c.track || '')}"` : ''}>▶ ${esc(c.file)}</button>
            <span class="pill ${cls}">${label}</span> <span class="cap">${esc(c.caption || '')}</span>
            ${c.ref ? `<div class="dim ref">${esc(c.ref)}</div>` : ''}</div>`;
        });
        if (e.type !== 'music') html += `<button class="btn small synth" data-key="${esc(e.key)}" data-synth="1">♪ synth fallback</button>`;
        html += '</td></tr>';
      }
      html += '</tbody></table>';
    }
    html += `<h3>Missing files (drop into assets/audio/)</h3><textarea class="missing" readonly rows="4">${esc(missing.join('\n'))}</textarea>`;
    this._shell('MEME SOUNDBOARD (T)', html);

    const r = this.root;
    r.querySelector('[data-act="reload"]').onclick = async () => { await audio.reloadManifest(); this.renderSoundboard(); };
    r.querySelector('[data-act="copy"]').onclick = () => { navigator.clipboard?.writeText(missing.join('\n')).catch(() => {}); bus.emit(Events.TOAST, { text: 'MISSING LIST COPIED' }); };
    r.querySelector('[data-act="mute"]').onclick = () => { audio.toggleMute(); this.renderSoundboard(); };
    r.querySelector('[data-act="music"]').onclick = () => { audio.toggleMusic(); this.renderSoundboard(); };
    r.querySelector('[data-act="stopmusic"]').onclick = () => audio.stopMusic();
    r.querySelectorAll('[data-track]').forEach((b) => { b.onclick = () => { audio.unlock(); audio.musicOn = true; audio.playMusic(b.dataset.track, true); }; });
    r.querySelectorAll('[data-key]').forEach((b) => {
      b.onclick = () => {
        audio.unlock();
        const key = b.dataset.key;
        if (b.dataset.trackfile !== undefined && b.hasAttribute('data-trackfile')) { audio.musicOn = true; audio.playMusic(b.dataset.trackfile || 'gaana_salt', true); return; }
        audio.play(key, { clipIndex: b.dataset.clip !== undefined ? +b.dataset.clip : undefined, forceSynth: !!b.dataset.synth, ignoreCooldown: true, forceCaption: true });
      };
    });
  }

  // ── Level select + custom loader ──────────────────────────────────────────
  toggleLevels() {
    if (this.open === 'levels') return this.close();
    this.open = 'levels';
    const custom = loadCustomLevel() || CUSTOM_TEMPLATE;
    let html = '<div class="levels">';
    CAMPAIGN.forEach((l, i) => {
      html += `<button class="btn lvl" data-level="${i}"><b>${i + 1}. ${esc(l.name)}</b><span class="dim">${esc(l.subtitle || '')} · ${esc(l.trophyName)}</span></button>`;
    });
    html += '</div><h3>Custom ASCII level</h3>';
    html += `<div class="row"><label>Biome <select id="lv-biome">${Object.entries(BIOMES).map(([id, b]) => `<option value="${id}">${esc(b.name)}</option>`).join('')}</select></label>
      <button class="btn" data-act="validate">Validate</button><button class="btn" data-act="play">▶ Play custom</button><button class="btn" data-act="template">Reset template</button></div>
      <textarea id="lv-text" spellcheck="false" rows="14">${esc(custom)}</textarea>
      <pre id="lv-report" class="report">Paste a grid and press Validate. Optional first line: JSON header {"name":"..","biome":".."}.</pre>
      <details><summary>Legend</summary><pre class="legend">${Object.entries(LEGEND).map(([k, v]) => `${k}  ${esc(v)}`).join('\n')}</pre></details>`;
    this._shell('LEVEL SELECT & CUSTOM LOADER (L)', html);
    const r = this.root;
    const text = r.querySelector('#lv-text'), report = r.querySelector('#lv-report'), biome = r.querySelector('#lv-biome');
    const headerBiome = (() => { try { return JSON.parse(text.value.split('\n')[0]).biome; } catch { return null; } })();
    if (headerBiome && BIOMES[headerBiome]) biome.value = headerBiome;
    const check = () => {
      const parsed = parseAscii(text.value, { biome: biome.value });
      const res = validateLevel(parsed);
      report.textContent = `${res.ok ? '✔ VALID' : '✘ INVALID'}  ${parsed.width}x${parsed.height}` +
        (res.stats ? ` · ${res.stats.enemies} enemies · ${res.stats.items} items` : '') +
        (res.errors.length ? `\nErrors:\n - ${res.errors.join('\n - ')}` : '') +
        (res.warnings.length ? `\nWarnings:\n - ${res.warnings.join('\n - ')}` : '');
      report.className = `report ${res.ok ? 'good' : 'bad'}`;
      return { parsed, res };
    };
    r.querySelectorAll('[data-level]').forEach((b) => { b.onclick = () => { this.close(); this.game.audio.unlock(); this.game.startLevel(+b.dataset.level); }; });
    r.querySelector('[data-act="validate"]').onclick = () => check();
    r.querySelector('[data-act="template"]').onclick = () => { text.value = CUSTOM_TEMPLATE; check(); };
    r.querySelector('[data-act="play"]').onclick = () => {
      const { parsed, res } = check();
      if (parsed.errors.length) return;
      saveCustomLevel(text.value);
      if (!res.ok) bus.emit(Events.TOAST, { text: 'WARNING: VALIDATOR SAYS UNREACHABLE', color: '#ff8a1e' });
      this.close(); this.game.audio.unlock(); this.game.startLevel(-1, parsed);
    };
  }
}
