# BUILD NOTES — Silicon Sagas Reel 05: The first text message

Scene: `ss-reel-05-first-text` · Style: swiss-motion (Canvas 2D) · 1080x1920, 30 fps, 30 s (900 frames)
Project: `~/workspace/bayesian-ep01/lemo-opuscar/films/ss-reel-05-first-text/`
Release tag: `renders-ss-reel-05-20261211-0805-b7c2`

## Files

- `TREATMENT.md` — three candidate structures, choice A (the route).
- `index.html`, `main.js`, `film.js`, `ease.js` (copied from the swiss-motion demo),
  `score.json` (bpm/midi/beep/bar heights shared by picture and music).
- `fonts/Archivo-VF.ttf` (OFL, fetched from google/fonts pinned commit) + `fonts/fonts.css`.
- `lines.json` — 8 voice lines with `t` (locked timeline), `say`, `asr`.
- `voices/` — v1..v8.wav, `dur.json`, `words.json`, `words_rel.json`.
- `music/score.py` → `music/score.wav` + `music/stems/*.wav` + `music/score_meta.json`.
- `mix.py` → `mix.wav` (-14.00 LUFS, TP -1.0 dBTP) + `mix_raw.wav`.
- `tools/words.py`, `tools/subs.py` → `out/subs.json`, `out/subs.srt`.
- `events.json` (39 foley/voice events, via `core/render/events.mjs`).
- `build.sh` — local rebuild: score → events → mix → words → subs → stills.
- `VO-NOTES.md` — voice lines, timeline, pronunciation fixes, ASR record.

## Portrait adaptation (demo is 1920x1080 landscape)

- Frame grid: 12 columns, margin 55, gutter 14, column 68 (12×68 + 11×14 + 2×55 = 1080).
- All content inside y 288–1440 (top 15% / bottom 25% clear). Subtitle zone:
  small lead-in baseline 1300, bold statement baselines 1356 / 1408 (≤ 2 lines).
- The demo's "spread" (left page programme / right page artifact) becomes a vertical
  stack (cause above, effect below); shots change by bottom-up paper wipes (0.25 s),
  never dissolves.

## Stills review (round 1, 16 stills at full size + 7 at 360x640)

Checked: t 0, 1, 3.5, 5, 8.5, 9.5, 11.5, 12, 15, 17, 21, 22, 24.9, 26.5, 28, 29.97.
- Cover (t 0/1): title + red rule + sliding square; hook legible at 360x640.
- Date (t 5): giant "1992" + notes; subtitle mid-reveal as timed.
- Typing (t 9.5): terminal reads "MERRY CHRISTMAS" in red; cursor blinks.
- Route (t 12): red square mid-route; subtitle wraps to 2 lines inside the safe zone.
- Phone (t 15/17): flat Orbitel 901 reads — body, screen, keypad 1-9/*/0/# in order,
  LED, earpiece; labels "MORE THAN TWO KILOS" / "COULD NOT REPLY" legible.
- Pager (t 21/22): knife line crosses PAGER; SMS snaps in red.
- Nokia (t 24.9): "1993" + "NOKIA" + bars; red beep bar + expanding ring at 24.82.
- Question (t 26.5/28): word-revealed on voice times; complete by ~28.7.
- Loop (t 29.97 vs t 0): cover identical except the red square ~30 px right of its
  t=0 position (2 s triangle wave) — by design.

### Fix round 1 (2 issues, both fixed and re-verified)
1. Phone antenna clipped out by the body clip rect → clip extended to y 300–1240.
   First fix put the antenna at the top-right, where it struck through the caption
   text "RECEIVED · 3 DEC 1992" → moved to the phone's left top corner (x 616–632,
   y 320–384), crossing only the caption rule. Re-rendered stills r2_15/r2_17 confirm.
2. SMS reveal used a growing clip height + rising text, so it stayed invisible until
   ~21.14 (a dead beat after PAGER collapsed) → fixed-height clip, text rises into
   it (the demo's revealText pattern). Re-rendered stills r_21.1/r_21.3 confirm the
   letters appear from 21.0 and land by 21.3.

## Local proof render (out/proof.mp4 — CHECK ONLY, not the deliverable)

- `node core/render/video.mjs … --fps 30 --workers 3 --size 1080x1920` — 900 frames, 66 s.
  (First attempt omitted --size and rendered 1920x1080; re-ran with the size flag.)
- ffprobe: 900 frames, 30.000 s, 1080x1920, 30 fps, h264.
- Loop diff (proof frames 0 vs 899): mean **0.214/255**, max 253, 0.104% px >10,
  0.095% px >40 — within the ≤ ~1.5/255 target. (The >40 px are the red square's
  30 px shift; everything else is identical.)
- Mean luminance of sampled frames: 190–252/255 (190 is the typing shot with the
  black terminal; all others 229–252). Bright, never dark/moody/brownish.
- Transition frames checked from the proof: knife cut at 20.5 (line full width,
  PAGER 40% collapsed), question wipe at 26.2 (old shot fully visible at p=0),
  return wipe at 29.0 (question complete, wipe starts after).

## Mix (local, mix.wav)

- -14.00 LUFS integrated, true peak -1.0 dBTP (ffmpeg ebur128, verified after the
  gain stage; limiter ceiling 0.89/-1 dB).
- Voice 11–12 dB above music per line (voice ~-19 dBFS RMS, music ~-30 dBFS);
  music ducked ~10 dB under voice. Foley: clacks (14 typed letters), numeral
  thunks (4), wipes, phone thump, knife snick, SMS snap, Nokia beep (1240 Hz,
  0.18 s at 24.82), route sine glide 10.3–13.6 (drums dropped in that window),
  question thinned to bass pedal + ticks.
- Mix duration 30.5 s (0.5 s tail past the video; mux -shortest cuts it at 30.0).

## Known deviations / watch items

- Subtitle +0.6 s hold margin: v4, v5, v6, v7, v8 hold their full spoken span but
  fall 0.3–0.6 s short of speech+0.6 (lines run back-to-back with 0.12 s gaps;
  widening gaps would push speech past 29 s). See VO-NOTES.md.
- "Orbitel" is heard as "Orbital" by Whisper (Brian's model maps the word);
  five respellings probed, none fix it. On-screen text is correct. See VO-NOTES.md.
- The cover and question shots have large white space below the hero (Swiss
  whitespace; the subtitle zone fills part of it during speech). Deliberate.
- The knife line in the pager shot runs the full column width, past the word
  PAGER to the right edge — reads as a strike across the frame. Deliberate.
