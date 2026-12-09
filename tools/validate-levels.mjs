// Validates every campaign level (and optional ASCII files) without a browser:
//   node tools/validate-levels.mjs [--map] [extra-level.txt ...]
import { readFileSync } from 'node:fs';
import { CAMPAIGN } from '../src/levels/campaign.js';
import { parseLevel, parseAscii, validateLevel, reachabilityMap } from '../src/levels/levelParser.js';

const showMap = process.argv.includes('--map');
const files = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const levels = [...CAMPAIGN.map((l) => parseLevel(l)), ...files.map((f) => parseAscii(readFileSync(f, 'utf8')))];
let failed = 0;
levels.forEach((p, i) => {
  const r = validateLevel(p);
  console.log(`${r.ok ? 'OK  ' : 'FAIL'} ${i + 1}. ${p.name} (${p.width}x${p.height}, ${r.stats ? r.stats.enemies : '?'} enemies)`);
  for (const e of r.errors) console.log('     error:', e);
  for (const w of r.warnings) console.log('     warn: ', w);
  if (showMap || !r.ok) console.log(reachabilityMap(p, r));
  if (!r.ok) failed++;
});
process.exit(failed ? 1 : 0);
