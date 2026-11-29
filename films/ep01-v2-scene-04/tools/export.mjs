// Export timeline.json (for mix.py), cues.json (burned-in subtitles), and out/cues_srt.json (for .srt)
// Usage: node films/ep01-v2-scene-04/tools/export.mjs films/ep01-v2-scene-04
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';

const D = path.resolve(process.argv[2] || '.');
const { VO, T, BPM, DUR } = await import(pathToFileURL(path.join(D, 'src/timeline.js')).href);

fs.mkdirSync(path.join(D, 'out'), { recursive: true });
const dur = JSON.parse(fs.readFileSync(path.join(D, 'voice/dur.json'), 'utf8'));

// Write timeline.json for mix.py and final_asr.py
const voMeta = VO.map(v => ({ id: v.id, t: v.t, t0: v.t, dur: dur[v.id] }));
fs.writeFileSync(path.join(D, 'timeline.json'), JSON.stringify({ BPM, DUR, T, VO: voMeta, vo: voMeta }, null, 2));

// Build single-line subtitle cues respecting DIRECTOR.md §7 (>= max(1.8s, speech + 0.6s), zero overlap)
const cues = [];
for (let i = 0; i < VO.length; i++) {
  const v = VO[i];
  const d = dur[v.id];
  const nextT = VO[i + 1] ? VO[i + 1].t - 0.12 : T.card - 0.10;
  const splits = v.subSplits;
  if (splits.length === 1) {
    const t0 = +(v.t - 0.04).toFixed(3);
    const need = Math.max(1.8, d + 0.6);
    const t1 = +Math.min(t0 + need + 0.2, nextT).toFixed(3);
    cues.push({ id: v.id, t0, t1, en: splits[0].text });
  } else {
    for (let j = 0; j < splits.length; j++) {
      const s = splits[j];
      const segStart = v.t + (s.tRel ?? 0);
      const segEnd = j + 1 < splits.length ? v.t + splits[j + 1].tRel : v.t + d;
      const t0 = +(segStart - (j === 0 ? 0.04 : 0.02)).toFixed(3);
      const t1 = j + 1 < splits.length
        ? +(segEnd - 0.06).toFixed(3)
        : +Math.min(segEnd + 0.72, nextT).toFixed(3);
      cues.push({ id: `${v.id}_${j + 1}`, t0, t1, en: s.text });
    }
  }
}

let bad = 0;
for (let i = 0; i < cues.length; i++) {
  const c = cues[i];
  const span = c.t1 - c.t0;
  const nextOverlap = i + 1 < cues.length && c.t1 > cues[i + 1].t0;
  const ok = span >= 1.8 && !nextOverlap;
  if (!ok) bad++;
  console.log(`${ok ? 'OK ' : 'BAD'} ${c.id.padEnd(6)} ${c.t0.toFixed(2)}–${c.t1.toFixed(2)} (${span.toFixed(2)}s)  ${c.en}`);
}

fs.writeFileSync(path.join(D, 'cues.json'), JSON.stringify(cues, null, 2));
fs.writeFileSync(path.join(D, 'out/cues_srt.json'), JSON.stringify(cues.map(c => ({ t0: c.t0, t1: c.t1, text: c.en })), null, 2));
if (bad) {
  console.error(`${bad} cue(s) failed timing checks`);
  process.exit(1);
}
console.log(`exported ${cues.length} subtitle cues + timeline.json`);
