# BUILD NOTES — Silicon Sagas Reel 06: The fax machine

Scene: `ss-reel-06-fax` · Style: instruction-manual (Canvas 2D iso engine, copied
`iso.js` + `page.js` from the style demo) · 1080x1920, 30 fps, 30 s (900 frames)
Project: `~/workspace/bayesian-ep01/lemo-opuscar/films/ss-reel-06-fax/`
Release tag: `renders-ss-reel-06-20261213-0806-a643`

## Files
- `TREATMENT.md`, `index.html`, `main.js`, `film.js`, `iso.js`, `page.js`
- `fonts/Archivo-VF.ttf` (OFL, copied from Reel 05) for step numbers/subtitles
- `lines.json`, `voices/` (v1..v8.wav, dur/words/words_rel.json)
- `music/score.py` (96 BPM F major: marimba, cellos_pizz, glockenspiel) -> score.wav + stems
- `mix.py` -> `mix.wav` (-14.00 LUFS, TP -1.1 dBTP; limiter ceiling 0.87)
- `tools/words.py`, `tools/subs.py`, `events.json` (36 events), `build.sh`, `VO-NOTES.md`

## Portrait adaptation
One sheet, seven steps; camera tilts down the page between steps (0.45 s pan).
Settled content inside y 320-1440 (top 15% / bottom 25% clear); subtitle slip
y 1280-1430 with yellow bar, word reveal on Whisper times. Yellow = the new part
in each step (printed page, scan bar, signature page, office page, pictogram
counts, stamp). Numbers only on the page, per the style.

## Stills review (round 1: 17 stills full size; fix round 1; re-verified + 360px)
Issues found and fixed: flat-page text lines hidden by depth sort (layer fix);
scan pages enlarged; signature moved onto the input page along its slope;
magnifier spot moved to the output page; email-step fax lifted clear of the
subtitle slip; stamp tool now exits upward instead of parking on the header;
seal mark changed from stroke glyphs (read as a character) to ring + dot.
Cover at phone size (360x640): 1843, fax, telephone, 1876 all legible.

## Local proof (out/proof.mp4 — CHECK ONLY)
900 frames, 30.000 s, 1080x1920, 30 fps. Loop diff frame 0 vs 899:
0.787/255 mean (target <= ~1.5) — the yellow page is mid-feed at both ends of
the seam, motion continuous across the loop. Mean luminance of sampled frames
231-235/255. Bright, never dark/moody/brownish.

## Mix
-14.00 LUFS integrated, true peak -1.1 dBTP. Voice 12-15 dB above music.
Foley: paper slides, scanner sweep, synthesised fax handshake (1100 Hz calling
beeps, 2100 Hz answer tone, chirp) at 14.3 s, confirmation beep, stamp thump
at 25.55 s, pictogram ticks. No sampled audio.
