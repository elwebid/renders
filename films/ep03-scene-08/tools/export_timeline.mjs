import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { BPM, BEAT, FPS, FILM_DUR, VO, SUBS, T, SHOTS, WIPES, SOURCE_CREDIT } from '../src/timeline.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const out = { bpm: BPM, beat: BEAT, fps: FPS, dur: FILM_DUR, sourceCredit: SOURCE_CREDIT, vo: VO, subs: SUBS, t: T, shots: SHOTS, wipes: WIPES };
fs.writeFileSync(path.join(root, 'timeline.json'), JSON.stringify(out, null, 2) + '\n');
console.log('wrote timeline.json:', FILM_DUR, 's,', Math.round(FILM_DUR * FPS), 'frames,', SUBS.length, 'subtitle cues');
