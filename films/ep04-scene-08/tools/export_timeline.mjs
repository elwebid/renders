// Export src/timeline.js -> timeline.json (single source of truth for mix.py, SRT, and CI render-shard.mjs)
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { DUR, BPM, BEAT, T, SHOTS, WIPES, VO, SUBS, SOURCE_CREDIT } from '../src/timeline.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.join(here, '..', 'timeline.json');
const payload = { DUR, BPM, BEAT, T, SHOTS, WIPES, VO, SUBS, SOURCE_CREDIT };
fs.writeFileSync(outPath, JSON.stringify(payload, null, 2) + '\n');
console.log('wrote', outPath, 'DUR=', DUR, 'VO=', VO.length, 'SUBS=', SUBS.length);
