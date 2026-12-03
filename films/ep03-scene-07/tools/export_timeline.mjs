// Export single-source-of-truth timeline.json & cues.json from src/timeline.js
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { FULL, FPS, BPM, BEAT, BAR, SHOTS, VO, SPEED, CUE, DYE, RECS_19 } from '../src/timeline.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DEMO = path.resolve(HERE, '..');

const timeline = { full: FULL, fps: FPS, bpm: BPM, beat: BEAT, bar: BAR, shots: SHOTS, vo: VO, speed: SPEED, cue: CUE, dye: DYE, recs19: RECS_19 };
fs.writeFileSync(path.join(DEMO, 'timeline.json'), JSON.stringify(timeline, null, 2) + '\n');

const cues = VO.map(v => ({ t0: v.t, t1: v.subEnd, text: v.en }));
fs.writeFileSync(path.join(DEMO, 'cues.json'), JSON.stringify(cues, null, 2) + '\n');

console.log(`exported timeline.json (${SHOTS.length} beats, ${VO.length} VO lines, ${FULL}s) + cues.json`);
