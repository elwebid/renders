// Export src/timeline.js -> timeline.json for mix.py, make_srt.py, and CI tools
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { DUR, FPS, BPM, BEAT, T, SHOTS, VO, SUBS } from '../src/timeline.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.join(here, '..', 'timeline.json');
fs.writeFileSync(outPath, JSON.stringify({ DUR, FPS, BPM, BEAT, T, SHOTS, VO, SUBS }, null, 2) + '\n');
console.log('wrote', outPath, 'DUR=', DUR, 'VO=', VO.length, 'SUBS=', SUBS.length);
