// Export single-source-of-truth timeline.json & cues.json from src/timeline.js
// Usage: node films/ep03-scene-03/tools/export_timeline.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { FPS, BPM, BEAT, DUR, T, VO, SUBS, LBL, buildEvents } from '../src/timeline.js';

const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Verify real dur.json matches VO durations if present
const durPath = path.join(HERE, 'voice/wav/dur.json');
if (fs.existsSync(durPath)) {
  const realDur = JSON.parse(fs.readFileSync(durPath, 'utf8'));
  for (const v of VO) {
    if (realDur[v.id] && Math.abs(realDur[v.id] - v.dur) > 0.01) {
      console.warn(`note: ${v.id} dur.json=${realDur[v.id]} vs timeline=${v.dur}`);
    }
  }
}

// Verify every subtitle satisfies DIRECTOR.md §7: >= max(1.8 s, speech + 0.6 s) and zero overlap
let bad = 0;
for (let i = 0; i < SUBS.length; i++) {
  const s = SUBS[i], v = VO[i], next = SUBS[i + 1];
  const hold = s.t1 - s.t0;
  const need = Math.max(1.8, v.dur + 0.6);
  const okHold = hold >= need - 0.02;
  const okGap = !next || s.t1 <= next.t0 + 0.001;
  if (!okHold || !okGap) {
    bad++;
    console.error(`FAIL ${s.id}: hold=${hold.toFixed(3)} need=${need.toFixed(3)} next=${next ? next.t0 : '-'}`);
  }
}
// Verify exact 0.600 s ellipsis pauses
const p1 = +(VO[5].t - (VO[4].t + VO[4].dur)).toFixed(3);
const p2 = +(VO[13].t - (VO[12].t + VO[12].dur)).toFixed(3);
console.log(`Ellipsis pauses: #1 (v05->v06) = ${p1.toFixed(3)} s, #2 (v13->v14) = ${p2.toFixed(3)} s`);
if (Math.abs(p1 - 0.6) > 0.005 || Math.abs(p2 - 0.6) > 0.005) {
  console.error('FAIL: ellipsis pause must be exact 0.600 s');
  process.exit(1);
}
if (bad) process.exit(1);

const out = {
  dur: DUR,
  fps: FPS,
  bpm: BPM,
  beat: BEAT,
  T,
  vo: VO,
  subtitles: SUBS.map(s => ({ id: s.id, t0: s.t0, t1: s.t1, text: s.lines.join('\n') })),
  lbl: LBL,
  ev: buildEvents(),
};

fs.writeFileSync(path.join(HERE, 'timeline.json'), JSON.stringify(out, null, 2) + '\n', 'utf8');
fs.writeFileSync(path.join(HERE, 'cues.json'), JSON.stringify(SUBS, null, 2) + '\n', 'utf8');
console.log(`wrote timeline.json + cues.json (${DUR}s, ${VO.length} VO, ${SUBS.length} subs, ${out.ev.length} events)`);
