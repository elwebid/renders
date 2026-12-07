# Silicon Sagas Reel 03 — "The lithium-ion battery" — BUILD NOTES

30 s vertical Reel, 1080×1920, 30 fps, three.js Exploded Teardown style.
Project: `~/workspace/ss-reel-03-lithium-ion/`. Built 2026-12-07.

## What was copied / adapted

- Pipeline adapted from `styles/teardown/demo/` (three.js r170, `core/three/post.js`,
  `core/lib.js` monotone-cubic `track`, `core/render/still.mjs` / `events.mjs`).
  Demo story, shots and timings were NOT reused.
- Import/serving pattern from `~/workspace/ss-reel-01-msn-nudge/` (importmap
  `/node_modules/three/...`, `/core/three/post.js`, served over HTTP so ES modules resolve).
- Local stills/proof pattern from `~/workspace/ss-reel-02-coffee-pot/render.mjs`.
- Fonts: Inter + JetBrains Mono, fetched by `tools/fetch_fonts.py` from google/fonts
  GitHub raw, stored in `fonts/` inside the project (so the GitHub render serves them).
- No studio HDRI exists in `core/assets/polyhaven`; reflections come from a procedural
  `RoomEnvironment` instead.

## Film

- One generic modern 18650 cell (18 mm × 65 mm), built from primitives in `src/parts.js`:
  steel can → cathode (lithium cobalt oxide on aluminium, deep blue-grey) →
  separator (pale cream) → anode (graphite on copper). Jelly-roll shown as three
  unspooled concentric sheets, not a literal spiral, so each layer reads at phone size.
  No brand marks, no logos.
- 14 glowing teal ions shuttle between anode and cathode; they are the only emitters,
  so the high-threshold bloom catches only them. Ions pass through the separator by
  design (physically truthful).
- Bright ground: warm-white radial sweep #F7F5F0 → #EDEAE3, soft contact shadow,
  warm key + cool rim + front fill so steel edges separate from white.
- Camera: one continuous monotone-cubic move — slow orbit while the cell lifts apart
  (0–9 s), push-in on cathode (9–15 s), dive between layers (15–21 s), close
  bottom-first + pull back (21–26 s), closed cell turning, same framing as Frame 1
  (26–30 s). Final frame matches Frame 1 for a seamless loop (az −28° ≡ 332°,
  same dist/el/target/fov; cell rotation `TAU*t/30`; ion phases period 6 s / 15 s).
- Whittingham's lithium metal: bright ghost sleeve at the anode's place, in 2.6–3.2 s,
  flicker 5.5–7.5 s, dendrite spark at 7.2 s (voice says "short-circuit" ~0.8 s into v03),
  out 8.6–9.4 s. The spark dots sit on the anode's visible lower band (y 12–16.4),
  below the separator — an earlier placement at y 50–54 was hidden behind the
  separator shell and verified invisible in stills.
- Dive: separator/cathode fade to 0.3 opacity with depthWrite off (x-ray moment).

## Narration (exact VO, supersedes TREATMENT beats)

Total speech 26.83 s; last line ends 29.27 s. Starts/durations in `src/timeline.js`
(`VO` table) and `vo/timeline.json`; if the VO changes, swap only those two columns
and re-run `tools/export.mjs`.

| id | start | dur | spoken | shown |
|---|---|---|---|---|
| v01 | 0.200 | 2.060 | This battery took twenty years to invent. | same |
| v02 | 2.660 | 3.619 | Early seventies, Whittingham built the first rechargeable lithium battery. | same |
| v03 | 6.439 | 3.037 | Lithium metal could short-circuit. Exxon never sold it. | same |
| v04 | 9.876 | 3.370 | "Nineteen eighty, Goodnuff swapped in a cathode. Four volts." | In 1980, Goodenough swapped in a cathode. 4 V. |
| v05 | 13.646 | 3.872 | "Nineteen eighty-five, Yoshino swapped in carbon. Only ions shuttle." | In 1985, Yoshino swapped in carbon. Only ions shuttle. |
| v06 | 17.918 | 3.033 | "Sony sold the first in nineteen ninety-one, in a Handycam." | Sony sold the first in 1991, in a Handycam. |
| v07 | 21.111 | 2.357 | "Three shared the twenty nineteen Nobel Prize." | Three shared the 2019 Nobel Prize. |
| v08 | 23.628 | 2.332 | It powers phones, laptops, earbuds. | same |
| v09 | 26.120 | 3.150 | What was the first gadget you owned that never needed a battery swap? | same (end card, not subtitled) |

- First names dropped from voice (surnames only); "at Oxford" dropped from voice —
  Oxford and full names are carried as on-screen labels.
- Subtitle cues fall short of the style's max(1.8 s, speech + 0.6 s) rule by 0.20–0.44 s
  (v09 ok) — a property of the delivered voice density; a cue cannot outlive the next
  line's start. Reported by `tools/export.mjs` on every run.
- The v09 subtitle is suppressed: the end card already shows the same question.
- ASR file `tts/asr.json` mishears "Goodenough" as "good enough" and "Handycam" as
  "handicap" — ASR artifacts, not VO errors.

## Labels / dimensions

- Layer labels 01 STEEL CAN (18 × 65 MM), 02 CATHODE (GOODENOUGH · 1980 · 4 V),
  03 SEPARATOR, 04 ANODE (GRAPHITE ON COPPER), 05 IONS (SHUTTLE, NEVER METAL),
  right-hand column, de-collided, clamped to y ≤ 1250 so none enters the subtitle band.
- Macro labels: LITHIUM COBALT OXIDE (GOODENOUGH · OXFORD · 1980), CARBON
  (YOSHINO · 1985), IONS (SHUTTLE, NEVER METAL). Whittingham's metal is a centred
  stamp (LITHIUM METAL · WHITTINGHAM · 1972), matching the Sony / Nobel stamps.
- Dimensions use the screen-right vector (camera-right in world space), so the
  "2.4 V → 4 V", "65 MM" and "18 MM ⌀" lines sit outside the silhouette, never across
  the cell face. The dimV line measures the cathode in cathode-local coords (4–56).
- Subtitles: English only, soft white halo (`shadowBlur`, no hard stroke), baseline ≈1380.

## Stills verdicts (fast mode; see "Render performance")

All 14 stills reviewed at full size and the key frames at phone size (360×640).

| still | verdict |
|---|---|
| t_0 Frame 1 | PASS — closed cell, cap mid-grey, no white slit, clean base band |
| t_1 title | PASS — title clear of the cell, subtitle readable |
| t_5 exploded | PASS — layers read, labels legible, ions visible |
| t_7 ghost + stamp | PASS — metal stamp clean, label column de-collided |
| t_7.3 spark | PASS — dendrite spark visible on the anode's lower band |
| t_9 | PASS — labels clear of subtitle band |
| t_12 push-in | PASS (transition frame) — can top exits frame mid-push, expected |
| t_13.6 cathode macro | PASS — macro label + "2.4 V → 4 V" line fully visible, clear of the cell |
| t_14 | PASS — macro label + dimV persist into the dive |
| t_15 dive | PASS — dark-grey anode (not black), ions as teal orbs, CARBON label clear |
| t_18 dive-exit | PASS (transition frame) — ghostly separator, ions pale |
| t_21 close | PASS — whole closing stack in frame |
| t_24 dimensions | PASS — "18 MM ⌀" across the top, "65 MM" down the right side |
| t_27 end card | PASS — question clear of the cell, no duplicate subtitle |
| t_29.9 loop | PASS — matches Frame 1 (cell span/angle/light) |

Phone size (360×640): t_0, t_5, t_7, t_15, t_27 all read — labels legible, ions
visible, end card clear.

## Fix rounds

- Round 1: hero dist 250→220, push-in dist 320/165, dive eyes lowered to the ion
  band, pull-back widened, exposure 1.0→0.95, bloom threshold 1.9, steelCap
  darkened, ions deeper teal, label specs updated.
- Round 2: can/base rim toruses removed (they read as a chrome band); labels clamped
  to y ≤ 1250; dimensions moved to camera-right; subtitle halo replaced the 5 px
  stroke; v09 subtitle suppressed; base disc 2.5→4 mm (closed the white slit at the
  sleeve foot); cap material roughed/darkened (stopped the blown-white cap top);
  lighting restored (key 2.0, exposure 1.0); dive eyes pulled back to radius ~85;
  graphite lightened + front fill added (anode was a black void); metal label became
  a centred stamp; hero/loop target y 34→40 (end card cleared the cell top).
- Targeted pass 3: spark dots moved to the anode's visible band (were hidden behind
  the separator); cathode macro dist 165→190; macro label offset +60→+130 and spec
  shortened; dimV endpoints fixed from world to cathode-local coords (4–56) — the
  line had been 46 mm too high and its text cut off at the frame top; label windows
  extended to 14.4 so the macro label persists through the macro.
- Targeted pass 4: dimV drawn before the cathode macro label, so the line passes
  behind the label text instead of striking through "GOODENOUGH".

## Render performance (measured)

- Full-quality stills time out locally: page takes >20 s to reach READY and
  `page.screenshot` hits Playwright's 30 s timeout (SwiftShader software rendering).
  Full-quality verification is owed from the GitHub Actions render.
- Fast mode (`--q fast=1`): ~24 s page load + ~12–16 s/frame. All stills are fast-mode
  (staging/composition/labels/legibility valid; AO/ssaa differences are a caveat).
- Proof render: `tools/proof.mjs 0 10` (300 frames, fast mode, single worker) —
  see "Proof" below.

## Proof

- `out/proof_0-10.mp4` — 0–10 s, 300 frames, fast mode, single worker, rendered
  2026-12-07 01:08–02:12 SGT (3803.5 s, 12.7 s/frame, SwiftShader).
  ffprobe: 300 frames, 10.000 s, 1080×1920, 30 fps, h264, 1.9 MB,
  md5 `8728486607fea92715c9b89711bb76f6`. Sampled frames in `out/proof-frames/`:
  f_001 (t=0, closed cell), f_002 (t=5.0, exploded stack mid-orbit, all 5 labels,
  ions visible, v02 subtitle), f_003 (t=9.97, stack still lifted, labels faded out
  at 9.5 s, v04 subtitle) — all read correctly. Motion, camera orbit/lift, label
  fades and subtitle sync verified end to end.
- Note: `tools/proof.mjs` imports bare `playwright-core`, which does not resolve
  from the project folder (no node_modules there). For the proof run only, a
  symlink `node_modules/playwright-core` → the library's copy was created and
  removed again afterwards; it is NOT part of the deliverable and must not be
  committed. If the proof is re-run, recreate that symlink first.
- ffmpeg quirk: with the mjpeg image2pipe the output file only appears once the
  stream ends (or enough frames are buffered) — no mp4 on disk mid-run does not
  mean the render is stuck; watch the `frame N/300` lines in `out/proof_0-10.log`.

## Files

- `index.html`, `src/main.js`, `src/timeline.js`, `src/overlay.js`, `src/parts.js`
- `tools/fetch_fonts.py`, `tools/export.mjs`, `tools/proof.mjs`, `build.sh`
- `fonts/` (Inter + JetBrains Mono + OFL), `timeline.json`, `cues.json`,
  `out/events.json` (32 events for the mixer), `stills/` (+ `stills/phone/`),
  `vo/` + `tts/` (VO agent's delivery, untouched)

## Known deviations / things the coordinator must know

- Fast-mode stills only; full-quality pixels are unverified locally — the Actions
  render is the first full-quality look. Watch the cap top (was blown white before
  the material fix) and the dive (DOF + fade) at full quality.
- No HDRI: `RoomEnvironment` procedural env. `scene.environmentIntensity` 0.5.
- Cue shortfalls 0.20–0.44 s (see Narration) — voice density, not a code issue.
- `window.DUR = 30`, `window.render(t)`, `window.READY`, `window.EV` (32 events).
- `timeline.json` carries `{"DUR": 30}` in the project root.
- Nothing pushed to GitHub, no render dispatched, no audio mixing, nothing published.
