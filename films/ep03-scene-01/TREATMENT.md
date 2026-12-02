# TREATMENT — Episode 3, Scene 1 (REDO): "Four Missing Bolts"

45 s, 16:9 (1920x1080), 24 fps, `styles/dark-documentary`, Brian −14 LUFS.
This is a REDO of the delivered v1 Scene 1 (Canvas 2D, preserved at
`~/workspace/ep03/ep03-scene-01-v1/`). The redo follows the Zero-Margin
ruleset installed 2026-12-02: Rule 2 — the style's §10 engine is three.js
WebGL2, never downgraded; Rule 8 — narration at 0.2 s, a visual beat every
5–8 s, 0.6 s pauses at ellipses; Rule 6 — 3 keyframe stills inspected
before export. The v1 script is replaced by the crisis-first script in the
brief (narration at 0.2 s, Frame 1 in motion matching the thumbnail).

## Structure (chosen): the scan finds the plug, the plug lets go

Three candidates considered:
1. **The scan finds the plug, the plug lets go (CHOSEN)** — one continuous
   shot: the scan reveals the climbing fuselage, the plug tears out on the
   narration, the bolt holes flash, the paradox lands on the end card.
2. Radar scope + altitude trace (rejected: that was Scene 6's instrument
   pair; this scene needs the aircraft itself, Frame 1 matching the
   thumbnail).
3. Paper trail of the factory (rejected: that is Scene 5's archive table;
   the cold open needs motion, not documents).

Beats (film t, narration):
- 0.0–0.2: black. The scan ignites at 0.2 with the first word. Frame 1 is
  already in motion: the scan plane is mid-sweep across the fuselage.
- 0.2–8: the scan reveals the climbing fuselage (nose → mid-cabin), cold
  rim, range rings around the plug station, survey grid on the cloud deck
  below. Title "Four Missing Bolts" written by the scan bar. Big reading
  "14,830 FT" counts in. (v01: the four bolts were missing from the day
  it left the factory... 153 flights without a warning.)
- 8–14: the scan reaches the mid-cabin plug. On "tore straight off" the
  plug lifts radially outward with wireframe motion-echoes, a struck
  metallic ring and a radial ping. The cutout goes black. Reading:
  "63 LB · MID-CABIN DOOR PLUG" + "ROW 26". (v02)
- 14–22: the camera pulls back a touch; the 4 bolt-hole markers flash
  crimson (#FF8C78), one per beat, at the empty bolt positions. Readings:
  "177 ABOARD" / "0 FATALITIES" / "SEAT 26A · EMPTY". (v03)
- 22–32: the 153 counter: "153" counts up beside "FLIGHTS · WITHOUT FOUR
  ESSENTIAL BOLTS". The fuselage holds, scanned, echoes fading. (v04
  first half: the report, the paradox.)
- 32–45: the scan rewrites — the fuselage dims to echoes; the end card:
  "WHAT HELD AN UNBOLTED DOOR SHUT FOR TWO MONTHS?" / "AND WHY DID IT
  SUDDENLY LET GO ON FLIGHT 154?" Source tag lower-left: "FORENSIC
  RECONSTRUCTION · NTSB AIR-25-04". Echoes fade to black from 44.5.
  (v04 second half.)

Visual beats (Rule 8, every 5–8 s): scan ignite 0.2; fuselage met ~2.0;
title ~4.0; plug tear ~10; radial ping ~13; bolt markers 16/19/22;
153 counter ~27; end card ~36; fade to black 44.5.

## Engine

three.js WebGL2 per §10 — NOT the v1 Canvas 2D build. Adapted from the
demo's scan shader (shared uniforms S/SP/D/BI/RL/AMB, `scanD()` two-scan
function, `surfMat` with rim `(1 − n·v)³`, `lineMat` additive edges,
`ghostMat` motion echoes) and its overlay (`scanWrite` text written by a
scan bar). Fuselage + plug geometry reuses the Scene 4 model (same units:
1 unit = 10 mm, barrel radius 188, cutout th −0.07…0.31), re-skinned with
the scan shader; the studio packshot lighting, PBR materials and post
are replaced by the scan + cold rim + echoes. EffectComposer bloom per
§10, kept cheap (PR=1, no MSAA — see Staging). One WebGL canvas (no scan
wipes in a single-shot scene) + 2D overlay canvas for type and subtitles.
NOGL fast path for readcheck (three.js rule from Episode 3).

Palette: ground black; echo #B3DBFF; scan front white; one warm accent
#F2C48D for the plug (the target); warning red #FF8C78 only for the
bolt-hole markers and the over-limit readouts; text #EEF2F6 / #C4CED8 /
#96A2B0. Dusk sky (Jan 5, 17:07 PST — sunset ~16:40 in Portland): deep
night blue-black above, cloud deck below, stars that never flicker
(camera translates only, never rotates).

Type: title Plex Sans 200, 50–70 px, sentence case, never centred;
readings Plex Mono 300, 14–17 px, all caps, tracked; big numbers thin
sans 50–150 px. Every text written by a scan bar (clip grows left to
right, 1 px bright edge). Subtitles bottom-left, English-only, 30 px
(the Episode 3 form), dark plate, warm left edge. Source tag lower-left
mono 15 px, as briefed.

Sound: dark-documentary palette (Scene 6's mix adapted): low strings +
bowed vibraphone, wind, sonar ping per scan surge, struck metallic ring
at the plug tear, quindar beeps for readings, two near-silences (before
the plug tear, before the end card), voice ~10 dB above bed, −14 LUFS.

## Staging (final, after stills rounds)

Accepted 2026-12-02 after 6 stills rounds (r1–r6). Keyframes inspected: 0.5 (Frame 1 in motion),
5.0 (scan + title), 13.5 (altitude reading), 18.5 (the tear), 23.0/25.5 (bolt markers),
28.0 (leader line), 31.0 (AIR-25-04), 44.0 (end card).

- Camera: CAM0 (800, 910, 1600), LOOK0 (0, 0, 0), fov 34 → 30, translation-only dolly.
  Whole aircraft fits with sky around it; fuselage ~31% of frame height at key moments.
- Scan: ignites at S = −350 (already past the nose, so Frame 1 is in motion), sweeps to +700
  by ~17 s in beat surges (0.625 s). Nose cone reads as a proper rounded nose with panel grid.
- Windows on the near side (th −0.55); wing at z +120; lathe profiles with rotateZ(−π/2).
- Skin base 0.03, AMB 0.22 — the unscanned body stays dark per the style but readable as a
  silhouette with a cold rim; §9 "too dark to read" avoided by the rim + readings.
- The tear (17.64, on the word "tore"): plug lifts 150 + 40 drift, warm (GLINT), with two
  wireframe motion-echo ghosts; it stays in frame through 31 s. Cutout reads dark with the
  frame beams (gain 1.2) around it and the 12 stop pads visible.
- Bolt markers: 4 crimson rings (r 10, tube 1.8) + centre dots at the empty bolt holes,
  flashing one per 1.5 s from 21.0, holding dim after. Leader line "4 BOLTS · MISSING"
  points at the cutout station (fixed: proj() of the world point — the first build
  destructured world coords directly, pointing at the frame edge).
- Readings: 153 (6.2–12.0, ticking count-up, id null), 14,830 FT (13.0–17.0),
  63 LB (17.64–21.0), 177 ABOARD · 0 FATALITIES / SEAT 26A · EMPTY (21.0–27.0),
  AIR-25-04 (27.5–36.0). End card plate widened to 1420 so Q1 fits inside it.
- Stills cost ~1.3–1.8 s each locally (scan shader, PR=1, no MSAA) — cheap; workers=2 is safe.

## RE-STAGE 2026-12-02 (Firman watched the delivered v1-redo MP4: "animation flow seems
## stuttering" + "can't comprehend what you're trying to show")

Diagnosis (contact sheet every 2 s + 10 fps bursts): the fuselage fell to near-black once
the scan passed (skin base 0.03, AMB 0.22, trail L₂ 400) — a dark tube on black, no
windows/wing/tail readable; and the scan advanced in per-beat surges (0.625 s ease-out
pulses) that read as judder at 24 fps, with a 2-unit dolly too slow to cover it, and the
picture static for 27 s after the tear. Voice note (same message): the periods-form
"A. I. R." spaced the letters ~2.0 s apart — too long vs v1's comma form (~0.8 s).

Fixes (r2 stills, accepted by eye before any re-render — Firman previews stills first):
- Light: skin base 0.03 → 0.06, liner 0.008 → 0.03, beamM 0.03 → 0.06, AMB 0.15–0.20 →
  0.35–0.45, trail L₂ 400 → 1500 with coefficient 0.07 → 0.15, rim 0.55 → 0.9. The
  fuselage now holds a dim gridded silhouette after the scan; the scan front is still
  the brightest element. §9 "too dark to read" is now genuinely avoided.
- Windows: warm lit material (base 0.15, warm 1), 20×12 — a clear warm dashed window
  band along the fuselage; the aircraft now reads as an airliner at a glance.
- Wing enlarged 300×4×110 → 360×6×140; tail fin reads with the lifted ambient.
- Cutout: frame beams now use cutM (warm, gain 1.4) so the rim glints warm at the tear;
  plug lift 150 → 180, plug base 0.05.
- Scan: ONE steady smoothstep sweep 0.2–17 s (−350 → +700), then a slow drift — no
  per-beat jumps. Burst strips at 10 fps confirm an even glide.
- Camera: slow orbit (az 0.46 → 0.28) + push-in (horizontal radius 1788 → 1500, height
  910 → 680, fov 34 → 30) across the film, with an extra ×0.84 push toward the plug
  station at the tear (15.5–18.1 s, released by 34 s, fov → ~27). The picture never
  stops moving; the tear is big in frame; nose/tail stay inside at the closest push
  (verified r2_18.5 / r2_31.0).
- Voice: v04 say back to the v1 comma form "A, I, R, 25-04" — measured three distinct
  bursts (A 2.40–2.65, I 2.75–2.90, R 3.00–3.20, ~0.10 s dips, 0.80 s span, matching
  v1) with a full-sentence asr override for Whisper's "our 25-04" hearing; v04 12.325 s
  (was 14.821). Timeline re-timed: v04 splits 0.0/4.72/8.06/10.52, T.q1 35.56, T.q2
  38.02; mix.py end-card chord 37.9 → 35.56. Check chain green (export 10 cues,
  subcheck, readcheck 16 OK, events 14, mix 46.00 s peak 0.900).

## CAMERA RE-STAGE 2026-12-02 (Firman: "go from the whole body shot then zoom in
## or identify to the current part, and shift the camera a bit")

Firman asked which part of the aircraft the stills show (answered with a labelled
737 side-view diagram + an annotated still). His direction: open on the whole body,
then zoom in to the part, and shift the camera so viewers understand. Implemented
as a keyframed camera path (main.js camAt, CAM_KEYS), replacing the orbit/push-in:
- 0 s: az 0.42, rad 2800, h 650, fov 36 — WHOLE aircraft in frame, nose to tail,
  wing, fin, engine visible, sky around it. The scan sweeps the nose on Frame 1.
- 6 s: az 0.38, rad 2400, h 580, fov 34 — establishing shot holds through the title.
- 17.64 s (tear): az 0.32, rad 1600, h 520, fov 30, lookY 80 — close on the plug.
- 30 s: az 0.30, rad 1500, h 500, fov 30, lookY 100 — closest, markers + AIR-25-04.
- 45 s: az 0.28, rad 1650, h 550, fov 30 — eased back for the end card.
The camera is also LOWER than before (h 650→500 vs 910→680) — less top-down, more
side-on, so the aircraft reads as an aircraft. The plug itself stays at the crown
(Scene 4 geometry, unchanged); the establishing shot + zoom-in is what identifies
its location (just aft of the wing) instead of moving the part. r3 stills verified:
0.5 whole body, 6.0 title, 10.0 "153", 18.5 tear, 28.0 markers, 44.0 end card;
readcheck re-run green after the camera change (16 OK, end-q1 35.60, end-q2 38.04).

## ESTABLISHING LIGHT 2026-12-02 (Firman: "I don't see the whole aircraft body?
## Did you send wrongly?")

The file was the right one (r3_0.5) — but he was right: at rad 2800 the aircraft was
~36% of frame width and, worse, only the nose was lit at t=0.5 because the scan
starts there and the style leaves the unscanned world black. On a phone it read as
a small dark tube. Root cause: the style's "world is black until a scan passes"
works for a bright Moon (the demo) but not for a dark aircraft — the establishing
shot needs the aircraft readable before the scan reaches it. Fix (r5):
- New uniform EST in surfMat: a cool dim ambient (warm for lit windows) that makes
  the whole aircraft a readable silhouette from Frame 1, fading 1→0 over 4–10 s as
  the scan takes over. The scan stays the brightest element; the rest of the film
  is the normal style.
- AMB 0.35–0.45 → 0.50–0.60, skin base 0.06 → 0.09, winM base 0.15 → 0.22,
  beamM base 0.06 → 0.09.
- Camera closer: opening rad 2800 → 2000 (aircraft ~50% of frame), 6 s rad 2400 →
  1800; tear rad 1600 → 1500 (r5_18.5 first rendered at 1400 clipped the tail at
  the corner — eased to 1500, tail now inside), 30 s rad 1500 → 1450.
- Verified at phone scale too (r5_0.5 downscaled to 800 px): the aircraft reads as
  a plane — nose, tail taper, fin, wing, window line — from Frame 1.

## SIDE PROFILE + PLUG ON THE SIDE 2026-12-02 (Firman, pointing at the 737
## side-view diagram: "I was thinking more like this one")

The opening is now a TRUE SIDE PROFILE like the diagram — the whole aircraft
horizontal, nose left, tail right, wing + engine below, fin above — and the plug
itself moved from the crown to the SIDE at window-line height, so it reads as a
door leaving the side of the plane instead of a hatch on top. Geometry (main.js):
- CUT th -0.07..0.31 (crown) → -0.94..-0.56 (side, centred THC -0.75, window line
  -0.55); the cutout skin/liner, frame beams and BOLT_POS key off CUT, so they
  followed automatically. PAD_POS re-keyed to CUT/THC (top/bottom pads at
  CUT.th1+0.07 / CUT.th0-0.07, side pads at THC ± 0.12); plug mesh
  cylSeg(R+2, -42, 42, CUT.th0-0.04, CUT.th1+0.04); plug stop fittings at
  THC ± 0.12. SLIDE (up the skin toward the crown) = (0, -sin(THC), -cos(THC)),
  LIFT (radially out) = (0, cos(THC), -sin(THC)); plugWorld/cutoutWorld use THC.
- The window line is interrupted at the door (3 windows in x -42..42 skipped) —
  the real plug has no window.
- Engine nacelle added (cylinder r30 × 90 at (-60, -185, 100), skin + edges) —
  a 737 side profile without one reads wrong.
- Camera (CAM_KEYS): opens DIRECTLY ABEAM (az 0.0, rad 2000, h 80, fov 36), then
  pushes in and orbits slightly toward the front (az 0.05 at 6 s, 0.15 at the tear,
  0.20 at 30 s; rad 1800 → 1500 → 1450; h 120 → 300 → 350) so the close work is a
  3/4 view of the plug station.
- Range rings rotated from the YZ plane to the XY plane (facing the side camera):
  from the side they collapsed to a vertical line through the frame; now they are
  concentric circles around the plug station — a target that identifies the part.
- r6 stills verified: 0.5 side profile (plug visible as a tan panel on the side,
  rings circling it), 6.0 title + scan, 18.5 tear (plug a large warm panel clear
  of the fuselage, cutout a dark rectangle in the side, window line interrupted
  at the door), 28.0 markers + leader, 44.0 end card (cutout + 4 red markers).
  Readcheck re-run green after the move (16 OK, end-q1 35.60, end-q2 38.04).

## CAMERA SHIFT 2026-12-02 (Firman: "Maybe shift the camera for better view")

The pure abeam profile (az 0.0, level) was flat — a technical diagram, not a film
shot. Shifted to a gentle 3/4 front-side view: opening az 0.0 → 0.18, h 80 → 220
(and the later keys followed: 6 s az 0.20/h 250, tear az 0.25/h 350, 30 s az 0.28/
h 380, 45 s az 0.26/h 400; radii unchanged). The nose cone and the top of the
fuselage now read in 3D, the wing + engine jut toward the camera, and the plug
still sits clearly on the visible side. r7 stills verified: 0.5 (nose 3D, engine
a clear gridded cylinder under the wing), 6.0 (title + scan, plug on the side),
18.5 (tear — the plug comes OUT toward the viewer, cutout a dark rectangle in
the side), 28.0 (markers + leader, cutout reads as a hole with depth).
