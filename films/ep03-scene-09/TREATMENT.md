# TREATMENT — Episode 3, Scene 9: "The 2026 Hardware Fix"

75 s, 16:9 (1920×1080), 24 fps, `styles/precise-mechanism`. Voice:
`en-US-BrianMultilingualNeural`, +10%, 5 lines, −14 LUFS.
Facts: NTSB AIR-25-04 only (see FACTS.md). The secondary retention
devices are ILLUSTRATIVE (no CAD is public) — two latch blocks with a
catch lip on the upper frame, engaging a tab on the plug.

## Three candidate structures

1. **The fault hunt.** The old plug misbehaves (creeps); remove systems
   one by one until the culprit shows — the missing bolts — then add the
   secondary devices as the fix. (Rejected: Scene 4 already did the fault
   hunt; repeating it wastes the scene.)
2. **A comparison of two mechanisms side by side.** Old plug vs redesigned
   plug, same colour roles, same pressure applied, one creeps and one does
   not. (Rejected: two full fuselage sections side by side halves the
   frame each; the contact point — the one interaction that matters —
   would be too small to read.)
3. **A single parameter swept from one extreme to the other.** The plug's
   upward position, driven by pressure, with the secondary devices as the
   control that changes the outcome: without them the plug creeps (the
   failure), with them it stops dead (the fix). **CHOSEN.**

## Chosen structure: the creep, the catch, the check

- (1) **The thesis (0–8 s).** The plug seated in the fuselage on the
  pale ground. Title: THE 2026 HARDWARE FIX. The voice states the thesis:
  good engineering assumes humans will make mistakes.
- (2) **The count (8–18 s).** 19 dots (8 violet for Boeing, 11 neutral
  for the FAA — the report's split, not the brief's 9/10) land one by one
  beside the plug; the voice: eight went directly to Boeing, including the
  urgent push to finish redesigning the plug.
- (3) **The creep (18–32 s).** Pressure (yellow arrows) pushes the plug
  outward; the plug ratchets upward in 6 small steps, the 4 bolt holes
  empty (ghost bolts). The old failure, restated in one shot: the plug
  climbs off its stop pads.
- (4) **The redesign (32–44 s).** The two secondary retention devices dye
  in accent, sliding into place on the upper frame. Labels: SECONDARY
  RETENTION DEVICE ×2, A-25-33. Camera: slow orbit.
- (5) **The test — the climax (44–58 s).** The plug, bolts still omitted,
  is pushed again — and this time the plug's upper tab meets the catch lip
  of the secondary devices. True slow motion of the one contact: the tab
  touches the lip, the plug stops dead, the pressure arrows strain and
  fade. "CANNOT CREEP UPWARD."
- (6) **The visible check (58–66 s).** The plug shown NOT fully seated:
  it sits proud of the skin with a visible gap, the secondary devices
  standing open in accent. "INCOMPLETE CLOSURE IS VISIBLY OBVIOUS."
  Then it seats fully with a click.
- (7) **The rollout + end card (66–75 s).** "FLEET-WIDE ROLLOUT · 2026."
  End card: GOOD ENGINEERING CATCHES HUMAN ERROR. / Source: NTSB
  AIR-25-04 (JUN 2025).

## Native moves spent

- *Dye by system*: the stop pads dye green, the bolts dye violet, the
  secondary devices dye accent — in the order the voice names them.
- *Explode by system, remove one layer*: the plug lifts off the pads in
  the creep (the old failure), then is caught.
- *Follow the force*: the camera tracks the pressure from the plug's face
  up to the catch lip during the test.
- *True slow motion of one contact*: the tab meeting the catch lip
  (44–58 s), the music gone, the click.
- *Whole object, still cut open*: the ending — the plug seated, the
  secondary devices engaged, the whole fuselage section on the pale
  ground.

## Engine

three.js, reusing Scene 4's plug/fuselage/stop/bolt geometry (the same
machine, the same units: 1 unit = 10 mm, fuselage radius 188) but
re-skinned to the precise-mechanism look: the demo's cel shader (flat
colours, own-colour outlines via the outline pass), the pale ground
#F3F0EA, no PBR, no post-processing, no shadows. The cel shader + outline
pass replace Scene 4's makePost (which was the render-cost problem).
Labels and subtitles live in the 2D overlay canvas (Scene 4's overlay.js,
adapted). Subtitles bottom-left, no plate, Plex Sans 500 30 px — the
English-only form used by Scenes 1–8 (the style's Chinese line is the
demo's language, not the film's).

## Sound

Precise-mechanism palette: plucked/struck percussion (marimba, vibraphone,
glockenspiel) over a light bass; metal ticks for the ratchet steps, a
brass clack when the secondary devices seat, a thin metallic swish for the
dye; silence before the contact, the click as the first sound after it.
Two near-silences (before the test, before the end card). Voice ~10 dB
above the bed, −14 LUFS.

## Staging (final, after 4 stills rounds)

- Round 1: the cel look works (pale ground, flat neutral fuselage, outline pass) but the camera was too close/low — the fuselage filled the frame and the plug was unreadable; the secondary devices were far too big (14×10×8 red bricks); the "SECONDARY RETENTION ×2" label ran off the right edge (lx 1500); the creep counter showed +63 mm (the strain oscillation leaked into the readout).
- Round 2 (after fixes: devices shrunk to 8×6×5 block / 8×1.5×4 lip / 6×4×3 tab; camera raised to el 35–48 and pulled to dist 800 wide / 280–320 close; labels lx 1350; pressure arrows end at the contact): the opening and the redesign read well, the contact close-up reads (tab meets lip, "CANNOT CREEP UPWARD." clear), the end card is clean. Two defects remained: the 19-dot count row at y 620 crossed the plug while the camera was close for the creep; the visible-check lift (8 units) was too subtle.
- Round 3 (dots moved to y 820, labels to y 880/920; lift 8→14 units; visible-check camera dist 350→280): the dots clear the plug; the visible gap now reads (the plug sits visibly proud, devices standing open). One defect remained: the "8 · TO BOEING" / "ONE DOT = ONE RECOMMENDATION" labels were clipped by the fuselage's left edge at x 120.
- Round 4 (dots + labels shifted right to x 200): all labels clear. Staging ACCEPTED.
- Counter: the creep ratchets 0→120 mm in 6 steps of 20 (12 units); the test creeps to 60 mm and is caught. The counter is rounded to the nearest 10 so the strain oscillation (±3 mm) does not jitter it.
- Still cost: 2.0–5.1 s per still locally (the cel shader + outline pass is cheap — no post/JIT reduction needed). Actions render uses the page default (no query string), so the film renders at full quality.
