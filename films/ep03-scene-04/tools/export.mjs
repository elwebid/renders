// timeline.js -> voice/lines.json, out/timeline.json; after TTS -> out/cues.json + out/cues_srt.json
// Verifies zero voice overlaps, exact 0.600 s pause at "On September 18...", and >= 1.8 s subtitle holds.
// Usage: node films/ep03-scene-04/tools/export.mjs films/ep03-scene-04
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';

const D = path.resolve(process.argv[2] || '.');
const { VO, HIT, BPM, BEAT, DUR } = await import(pathToFileURL(path.join(D, 'timeline.js')).href);
const VOICE = 'en-US-BrianMultilingualNeural';

fs.mkdirSync(path.join(D, 'voice'), { recursive: true });
fs.mkdirSync(path.join(D, 'out'), { recursive: true });

fs.writeFileSync(
  path.join(D, 'voice/lines.json'),
  JSON.stringify(
    VO.map(v => ({
      id: v.id,
      voice: VOICE,
      rate: v.rate || '-4%',
      text: v.text,
      say: v.say,
      ...(v.asr ? { asr: v.asr } : {}),
    })),
    null,
    2
  )
);

let dur = null;
try {
  dur = JSON.parse(fs.readFileSync(path.join(D, 'voice/out/dur.json'), 'utf8'));
} catch {
  fs.writeFileSync(
    path.join(D, 'out/timeline.json'),
    JSON.stringify({ dur: DUR, bpm: BPM, beat: BEAT, hit: HIT, voice: VO.map(({ id, t }) => ({ id, t })) }, null, 2)
  );
  console.log('wrote voice/lines.json (no durations yet)');
  process.exit(0);
}

let bad = 0;
const voiceOut = [];
for (let i = 0; i < VO.length; i++) {
  const v = VO[i];
  const d = dur[v.id];
  const t1 = +(v.t + d).toFixed(3);
  if (i > 0 && v.t < voiceOut[i - 1].t1 + 0.15) {
    console.error(`voice overlap: ${voiceOut[i - 1].id} ends ${voiceOut[i - 1].t1}, ${v.id} starts ${v.t}`);
    bad++;
  }
  voiceOut.push({ id: v.id, t: v.t, dur: d, t1 });
}

// Verify exact 0.600 s pause at "On September 18..." (v06 -> v07)
const v6 = voiceOut.find(v => v.id === 'v06');
const v7 = voiceOut.find(v => v.id === 'v07');
if (v6 && v7) {
  const gap = +(v7.t - v6.t1).toFixed(3);
  console.log(`ellipsis pause (v06 -> v07): ${gap.toFixed(3)} s (target 0.600 s)`);
  if (Math.abs(gap - 0.6) > 0.02) {
    console.error(`ellipsis pause mismatch: ${gap} s`);
    bad++;
  }
}

fs.writeFileSync(
  path.join(D, 'out/timeline.json'),
  JSON.stringify({ dur: DUR, bpm: BPM, beat: BEAT, hit: HIT, voice: voiceOut }, null, 2)
);

const cues = [];
for (let i = 0; i < VO.length; i++) {
  const v = VO[i];
  const d = dur[v.id];
  const nextT = VO[i + 1] ? VO[i + 1].t - 0.06 : DUR - 0.4;
  const lineEnd = Math.min(v.t + d + 0.65, nextT);
  const subs = v.subs;

  for (let j = 0; j < subs.length; j++) {
    const t0 = +(v.t + subs[j].frac * d - (j === 0 ? 0.04 : 0.0)).toFixed(3);
    const rawEnd = j + 1 < subs.length ? v.t + subs[j + 1].frac * d - 0.04 : lineEnd;
    const minHold = j + 1 < subs.length ? 1.85 : Math.max(1.85, (1 - subs[j].frac) * d + 0.6);
    const cap = j + 1 < subs.length ? v.t + subs[j + 1].frac * d - 0.03 : nextT;
    const t1 = +Math.min(Math.max(rawEnd, t0 + minHold), cap).toFixed(3);
    const durCue = +(t1 - t0).toFixed(2);
    const ok = durCue >= 1.8;
    if (!ok) bad++;
    const cid = subs.length > 1 ? `${v.id}_${j + 1}` : v.id;
    console.log(`${cid.padEnd(6)} ${t0.toFixed(2)}–${t1.toFixed(2)} (${durCue.toFixed(2)}s) ${ok ? 'OK  ' : 'SHORT'}  ${subs[j].text}`);
    cues.push({ id: cid, t0, t1, en: subs[j].text });
  }
}

fs.writeFileSync(path.join(D, 'out/cues.json'), JSON.stringify(cues, null, 2));
fs.writeFileSync(path.join(D, 'cues.json'), JSON.stringify(cues, null, 2));
fs.writeFileSync(
  path.join(D, 'out/cues_srt.json'),
  JSON.stringify(cues.map(c => ({ t0: c.t0, t1: c.t1, text: c.en })), null, 2)
);

if (bad) {
  console.error(`${bad} timing issue(s)`);
  process.exit(1);
}
