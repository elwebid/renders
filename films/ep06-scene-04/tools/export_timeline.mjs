// Export single-source-of-truth timeline.json from src/timeline.js
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { DUR, BPM, BEAT, BAR, TAKES, VO_DUR, SUBS, T, SHOTS } from '../src/timeline.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(here, '..', 'timeline.json');
fs.writeFileSync(out, JSON.stringify({ DUR, BPM, BAR, BEAT, TAKES, VO_DUR, SUBS, T, SHOTS }, null, 2));
console.log('exported', out);
