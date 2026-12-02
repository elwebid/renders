// Export single-source-of-truth timeline.json from src/timeline.js for Python audio & SRT scripts.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { DUR, FPS, BPM, BEAT, T, SHOTS, WIPES, VO, SUBTITLES, buildEvents } from '../src/timeline.js';

const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = {
  dur: DUR,
  fps: FPS,
  bpm: BPM,
  beat: BEAT,
  T,
  shots: SHOTS,
  wipes: WIPES,
  vo: VO,
  subtitles: SUBTITLES.map(s => ({ id: s.id, t0: s.t0, t1: s.t1, text: s.lines.join('\n') })),
  ev: buildEvents(),
};

const dest = path.join(HERE, 'timeline.json');
fs.writeFileSync(dest, JSON.stringify(out, null, 2) + '\n', 'utf-8');
console.log(`wrote ${dest} (${DUR}s, ${out.vo.length} VO, ${out.subtitles.length} subtitles, ${out.ev.length} events)`);
