// Export single-source-of-truth timeline.json from src/timeline.js
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { DUR, BPM, BEAT, VO_OFFSET, VO, SUBS, T, SHOTS, WIPES } from '../src/timeline.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(here, '..', 'timeline.json');
fs.writeFileSync(out, JSON.stringify({ DUR, BPM, BEAT, VO_OFFSET, VO, SUBS, T, SHOTS, WIPES }, null, 2));
console.log('exported', out);
