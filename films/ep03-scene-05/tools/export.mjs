// timeline.js -> voice/lines.json, out/timeline.json; after TTS -> out/cues.json + cues.json + out/cues_srt.json
// Verifies zero voice overlaps and >= 1.80 s subtitle holds (and >= speech + 0.60 s on line-ending cues).
// Usage: node films/ep03-scene-05/tools/export.mjs films/ep03-scene-05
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
    VO.map((v) => ({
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

let words = {};
try {
  words = JSON.parse(fs.readFileSync(path.join(D, 'voice/out/words.json'), 'utf8'));
} catch {}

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
  if (t1 > DUR - 0.5) {
    console.error(`voice ${v.id} ends too late (${t1}s vs DUR ${DUR}s)`);
    bad++;
  }
  voiceOut.push({ id: v.id, t: v.t, dur: d, t1 });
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
    let t0;
    if (subs[j].from && words[v.id]) {
      const target = subs[j].from.toLowerCase().replace(/[^a-z0-9]/g, '');
      const w = words[v.id].find((x) => x[0].toLowerCase().replace(/[^a-z0-9]/g, '') === target);
      if (w) t0 = +(v.t + w[1] - 0.04).toFixed(3);
      else t0 = +(v.t + subs[j].frac * d).toFixed(3);
    } else {
      t0 = +(v.t + subs[j].frac * d - (j === 0 ? 0.04 : 0.0)).toFixed(3);
    }

    let nextStart = lineEnd;
    if (j + 1 < subs.length) {
      if (subs[j + 1].from && words[v.id]) {
        const target = subs[j + 1].from.toLowerCase().replace(/[^a-z0-9]/g, '');
        const w = words[v.id].find((x) => x[0].toLowerCase().replace(/[^a-z0-9]/g, '') === target);
        nextStart = w ? v.t + w[1] - 0.06 : v.t + subs[j + 1].frac * d - 0.04;
      } else {
        nextStart = v.t + subs[j + 1].frac * d - 0.04;
      }
    }

    const rawEnd = j + 1 < subs.length ? nextStart : lineEnd;
    const minHold = j + 1 < subs.length ? 1.85 : Math.max(1.85, v.t + d - t0 + 0.6);
    const cap = j + 1 < subs.length ? nextStart : nextT;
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
  JSON.stringify(cues.map((c) => ({ t0: c.t0, t1: c.t1, text: c.en })), null, 2)
);

if (bad) {
  console.error(`${bad} timing issue(s)`);
  process.exit(1);
}
