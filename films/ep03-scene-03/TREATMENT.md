# Treatment — Episode 3, Scene 3: What a Door Plug Actually Is (75 s)

Style: `styles/hardcore-info` (Line-Art Cutaway) — read fresh for this scene only.
Film: 75 s, 1920×1080, 24 fps, 1800 frames, 96 BPM (30 bars, 2.5 s/bar).
Voice: `en-US-BrianMultilingualNeural` at +10%, mastered −14 LUFS.
Project: `~/workspace/ep03/ep03-scene-03/` → `films/ep03-scene-03/`.

## The question

Scene 2 ended on: "HOW DOES AN UNBOLTED PANEL SURVIVE 153 FLIGHTS?"
This scene answers the first half of that question — *what the panel is* —
before Scene 4 answers the second half (*why it stayed put*).

## Three candidate structures

1. **Before / after (CHOSEN).** The same fuselage cutout, shown twice: first
   fitted as an active exit door (high-density layout), then sealed with the
   plug (Alaska layout). The cutout is the constant; the fill changes. This
   follows the voiceover order exactly (exit → activate → seal → looks solid
   → locked against 12 pads), and the style's variation space explicitly
   offers "a before / after where the same object is cut twice to compare".
2. **Journey along the path.** Outside → inside, following the plug from the
   exterior skin to the interior wall. Rejected: the voiceover is a
   comparison of two layouts, not a journey; the outside→inside move is
   better spent as one shot inside structure 1 (section 4).
3. **Mystery backwards.** Open on ordinary-looking fuselage, cut it open to
   reveal the hidden plug. Rejected as the whole structure: it hides the
   active-door comparison, which is the scene's actual information. Its
   opening beat is kept as section 4 ("looks like solid fuselage").

## Sections (picture follows the voice)

| # | Time | Picture | Voice |
|---|---|---|---|
| 1 | 0–12 | Section sweep across a 737-9 fuselage barrel; the cutout behind the wing is revealed; title "THE MID-CABIN EXIT" | v01: the optional emergency exit just behind the wings |
| 2 | 12–24 | The cutout fitted as an active exit door; label "ACTIVE EXIT DOOR"; note "≈ 220 SEATS · HIGH-DENSITY" | v02: high-density airlines activate it |
| 3 | 24–46 | The door lifts out; the plug panel slides in and seats (accent floods it); **cut at 33.4 to inside the barrel** — the interior wall + window slide in from the side and close over the plug, seen from the cabin side (3/4 view, 34° lens); labels "MID EXIT DOOR PLUG" (ends at the cut), "INTERIOR WALL", "WINDOW" | v03: Alaska seals it with a plug, hidden behind wall and window |
| 4 | 46–54 | Cut back to the exterior; the plug's accent fades out 44–46 so the barrel looks whole; "SOLID FUSELAGE" | v04: from the outside, it looks like solid fuselage |
| 5 | 54–68 | Section cut through the plug; the plug re-lights at 54; the 12 stop pads light one by one — drawn as a schematic layer of squares on the plug's rim (the 3D pads sit behind the seated plug and are invisible front-on); pressure arrows seat the plug; dim line Ø 3.76 m | v05: hinged plug panel locked against twelve stop pads |
| 6 | 68–75 | Pull back; title block (title / style / source) ruled cell by cell; hold | — |

## Model (built in millimetres, line-art cutaway grammar)

- Fuselage barrel: 3.76 m diameter (Boeing published), 6 m section, ring
  frames + stringers, skin as an open cylinder. The barrel is the one
  object; every view is the same model cut or seen differently.
- Cutout: a rectangular frame on the barrel side, behind the wing station.
  Plug panel: a curved plate slightly larger than the cutout (wider than the
  hole — the Scene 4 payoff is set up here, not explained here).
- 12 stop pads: 3 per side of the cutout frame, small blocks the plug's rim
  bears on.
- Interior wall + window: a curved shell just inside the skin (R−60) with a
  flipped inner shell, so it reads in tone from the cabin side (the shader
  hatches back faces — a single-sided shell seen from inside is all hatch);
  the window is a glass patch + frame on the shell's cabin face. The wall is
  hidden while parked (it would poke out of an open barrel end) and slides
  in from the side only in the inside view. The plug carries the same flipped
  inner shell, 5 mm inside its outer face, for the same reason.
- Plug geometry (panel size, pad positions) is ILLUSTRATIVE — stated in the
  footnote, as the demo does for its internal layout. Only the fuselage
  diameter (3.76 m), the 12-pad count, and the 63 lb plug weight (Scene 1)
  are published figures.

## Style adaptations (hardcore-info, English-only)

- Paper #F6F5F0, 40 px grid; ink #141414; graphite #5A5955; **one accent
  #FF4D1A, reserved for the plug + its stop pads** (the one mechanism the
  film explains) and one word in the title. Nothing else is coloured.
- Type: IBM Plex Sans SemiBold (titles, uppercase, +1.4 px tracking) and
  IBM Plex Mono (specs, units, footnotes). No Chinese — the demo's zh/en
  subtitle pair becomes one English line.
- Subtitles: bottom-left, one English line on a paper plate with a thin ink
  rule on the left (the style's plate, single line); subject composed above
  y < 900.
- Labels: anchor dot on the part → straight leader → name + at most one mono
  spec line; traced on left to right, wiped off left to right. A label
  leaves before the camera does.
- Motion: long takes (section sweep, slow push, tip-over, tracking the plug),
  cuts only through a shape (dive into the cutout) and between sentences.
  No fades, no dissolves. 24 fps on ones, deterministic.
- Sound: tuned mallets/plucks (vibraphone, glockenspiel, pizzicato bass),
  quiet plotter tick in sixteenths; foley from picture events (section
  sweep noise, clicks when the plug seats, ratchet when the dimension line
  extends). Two near-silences: before the plug seats and before the stop
  pads light. Voice ~10 dB above bed by RMS. −14 LUFS.

## Engine

Three.js line-art cutaway engine from the style demo (edge shader, 2×
supersample × 8 sub-pixel jitters, renderView, tag/dimLine/titleBlock
helpers) — copied into this project folder, model/cameras/labels rewritten
for the fuselage. Three camera tracks with two hard cuts (A outside 0–33.4,
B inside 33.4–46 on a 34° lens, C exterior + section 46–75). No hand (the
style's diagrammatic hand is for a held object, not a fuselage section).
Rendered on GitHub Actions (SwiftShader), 10 shards, as Scenes 1–2.
Local checks: `?nogl=1` fast path in frameAt (readcheck skips the 3D trace —
a full readcheck is 750 renders and is infeasible on SwiftShader otherwise);
review stills at `?jit=1` (a jit=8 still exceeds Playwright's 30 s evaluate
timeout on this VM).

## Facts

See FACTS.md. Every claim → NTSB AIR-25-04 or Boeing published data.
No external footage: all evidence is drawn from the report figures.
