// Cue grid check: every key action in timeline.js (HIT) must sit on a beat or half-beat of the 96 BPM grid,
// except the two deliberate acoustic breaths (hush1, hush2), which sit just before their downbeats by design.
// Usage: node films/ep03-scene-05/tools/cuecheck.mjs films/ep03-scene-05
import path from 'path';
import { pathToFileURL } from 'url';

const D = path.resolve(process.argv[2] || '.');
const { HIT, BEAT } = await import(pathToFileURL(path.join(D, 'timeline.js')).href);
const OFF = new Set(['hush1', 'hush2']);
let bad = 0;

for (const [k, t] of Object.entries(HIT)) {
  const beats = t / BEAT;
  const half = Math.round(beats * 2) / 2;
  const err = Math.abs(beats - half) * BEAT * 1000;
  const ok = OFF.has(k) || err < 1.0;
  if (!ok) bad++;
  console.log(
    `${ok ? 'OK ' : 'OFF'} ${k.padEnd(14)} ${t.toFixed(3).padStart(6)} s  beat ${beats.toFixed(2).padStart(6)}${
      OFF.has(k) ? '  (breath, off-grid by design)' : `  error ${err.toFixed(1)} ms`
    }`
  );
}
console.log(bad ? `${bad} cues off the grid` : 'all cues on the 96 BPM beat grid');
process.exit(bad ? 1 : 0);
