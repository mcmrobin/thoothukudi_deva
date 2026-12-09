// Regenerates assets/audio/manifest.json from src/audio/memeCatalog.js.
// Run after adding catalog entries:  node tools/generate-manifest.mjs
// (Your manual edits to manifest.json are overwritten, so prefer editing one or the other.)
import { writeFileSync } from 'node:fs';
import { MEME_CATALOG } from '../src/audio/memeCatalog.js';

const events = {};
for (const [key, e] of Object.entries(MEME_CATALOG)) {
  events[key] = {
    cooldownMs: e.cooldownMs ?? 220,
    volume: e.volume ?? 1,
    ...(e.type ? { type: e.type } : {}),
    clips: e.clips.map((c) => ({ file: c.file, weight: 1, volume: 1.0, caption: c.caption, ...(c.track ? { track: c.track } : {}) })),
  };
}
const manifest = {
  version: 1,
  _readme: 'Drop .mp3/.wav files named below into assets/audio/. Missing files fall back to the built-in synth automatically. Edit volume/weight/cooldownMs/caption freely, add clips to a pool, or add NEW event keys with a "triggers" array (bus event names) and a "synth" preset. Press T in-game -> Reload manifest to hot-reload.',
  basePath: 'assets/audio/',
  defaults: { volume: 1.0, cooldownMs: 220 },
  events,
};
writeFileSync(new URL('../assets/audio/manifest.json', import.meta.url), JSON.stringify(manifest, null, 2) + '\n');
console.log(`manifest.json written with ${Object.keys(events).length} events, ${Object.values(events).reduce((n, e) => n + e.clips.length, 0)} clips`);
