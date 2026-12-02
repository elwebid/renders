// Cue grid check: every key action in timeline.js (HIT) must sit on a beat or half-beat of the 96 BPM grid,
// except the two deliberate acoustic breaths (hush1 for the exact 0.600 s ellipsis pause, suck2 before the 2.5D push).
// Usage: node films/ep03-scene-04/tools/cuecheck.mjs films/ep03-scene-04
import path from 'path';
import { pathToFileURL } from 'url';

const D = path.resolve(process.argv[2] || '.');
const { HIT, BEAT, BPM } = await import(pathToFileURL(path.join(D, 'timeline.js')).href);
const OFF = new Set(['hush1', 'suck2']);
let bad = 0;

for (const [k, t] of Object.entries(HIT)) {
  const beats = t / BEAT;
  const half = Math.round(beats * 2) / 2;
  const err = Math.abs(beats - half) * BEAT * 1000;
  const ok = OFF.has(k) || err < 1.0;
  if (!ok) bad++;
  console.log(`${ok ? 'OK ' : 'OFF'} ${k.padEnd(13)} ${t.toFixed(3)} s  beat ${beats.toFixed(2)}${OFF.has(k) ? '  (breath, off-grid by design)' : `  error ${err.toFixed(1)} ms`}`);
}
console.log(bad ? `${bad} cues off the grid` : `all cues on the ${BPM} BPM beat grid`);
process.exit(bad ? 1 : 0);
