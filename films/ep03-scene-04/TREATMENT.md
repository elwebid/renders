# TREATMENT — Episode 3, Scene 4: "The Stop-Pad Paradox & 4 Missing Bolts"

90 s, 16:9 (1920×1080), 24 fps, `styles/teardown`. Hero scene.
Voice: `en-US-BrianMultilingualNeural`, +10%, 7 lines, −14 LUFS.
Facts: NTSB AIR-25-04 only (see FACTS.md). Plug geometry ILLUSTRATIVE
(footnote on screen); fuselage Ø 3.76 m is the only dimensioned figure.

## Three candidate structures

1. **Orbit + explode (CHOSEN).** The closed plug assembly turns on the
   studio seamless; it explodes apart on one axis (plug lifts straight UP
   off the pads, bolts float out); the camera dives into the gap to show
   the stop pads; the ratchet plays as a repeated small upward step with
   a cycle counter; it closes, then blows off on Flight 154.
2. **"How it works" path.** Follow the force: pressure arrow → plug →
   pads → bolts, one continuous camera path through the layers. Strong
   for the paradox, weak for the ratchet (the creep needs repetition,
   not a single pass).
3. **Before/after.** The same assembly twice — with bolts (locked, panel
   cannot rise) vs without bolts (ratchets up, blows off). Clear contrast
   but doubles the model work and the film's second half repeats the first.

## Chosen structure (1) — sections

| t | Beat | Picture | Voice |
|---|---|---|---|
| 0–9 | Closed assembly | Plug + frame + pads assembled, slow orbit on the seamless, title; model shifted left (view offset +170) so the label column sits over dark ground | v01 — physics that kept it in place |
| 9–26 | Pressure clamps it | Pressure arrows push the plug OUTWARD onto the 12 pads; pads light one by one (they sit just outside the plug's footprint so they stay visible while it is seated) | v02 — wider than the hole, pressure clamps tighter |
| 26–36 | Impossible out | Plug strains straight out against the pads, does not move; red X over the outward push | v03 — impossible for pressure alone to push it out |
| 36–50 | The only escape | Bolts lift out first (36), then the plug slides UP (38) and lifts off the pads (39); camera dives into the gap (40, FOV 36, interior point light so the cutout does not read as a black void) | v04 — only way out is sliding straight up |
| 50–60 | Four bolts | Bolts float in and seat (50–55): 2 upper guide-track, 2 lower arrestor, each labelled; model shifted left again for the label column | v05 — the sole job of four small bolts |
| 60–72 | Ratchet | Bolts ghost OUT (missing, opacity 0.18); panel creeps up in 6 steps, cycle counter 1 → 153 top-left | v06 — ratcheted up mm by mm across 153 flights |
| 72–90 | Blow-off | Fittings clear the pads; panel blows off fast and tumbles; end card "14,830 FT · FLIGHT 154" (model shifted right, card left) | v07 — on Flight 154 the panel blew clean off |

## Style notes (teardown, adapted to this subject)

- Native 3D studio packshot: dark graphite seamless, warm key + cool rim,
  soft contact shadow, PBR metal plug + frame. No 2D slides.
- Explode on ONE axis (vertical, the plug's escape direction) — the
  mechanism is the axis.
- Labels: two-digit index in the accent + name + one spec line, leader
  from a dot on the part. Dimension lines in perspective, never a table.
- Accent: one warm accent (`#ff6b3d`) — the plug itself is the one accent
  detail on the product (orange PBR, like the demo's orange key); the pads
  get the accent only when lit (emissive); label indices, pressure arrows
  and the counter use it too. No other colour.
- No perspective dimension lines: no sourced dimension fits the model
  (the Ø cannot be drawn across a section), so sourced numbers ride in
  the label specs instead.
- Subtitles: centred strip, bottom, no box; hold ≥ max(1.8 s, speech + 0.6 s).
  A soft dark gradient scrim + a black outline on the text — the skin is
  near-white in places and the soft shadow alone did not hold (t_53 still).
- Sound: tuned mallets + round bass + dry percussion; foley is the
  material (metal clacks, bolt clicks, ratchet ticks, blow-off whoosh);
  ≥2 near-silences before the explode and before the blow-off.
- Camera: continuous moves, no cuts to black; orbit → dive → macro →
  pull back. Monotone interpolation, no overshoot.
- Model is ILLUSTRATIVE (no CAD files exist for this part): built from
  published dimensions only (fuselage Ø 3.76 m, plug 63 lb, 12 pads,
  4 bolts). Footnote on screen. No invented numbers.
- Stills-review fixes (2026-12-01): camera pulled back (hero dist 600) and
  the model shifted left/right by view offset so labels sit over dark
  ground; pads moved outside the plug's footprint; plug fittings and bolts
  do NOT cast shadows — when the plug flies off, their 16 small shadows
  landed on the skin as a distracting grid (t_74/t_87 stills, fixed);
  bolts shortened; skin roughness up / exposure down (was blowing out).
- Render cost: the teardown post (ssaa + GTAO + DoF gather) is far heavier
  than hardcore-info's edge shader — a full-quality frame exceeds the
  30 s evaluate timeout locally. `?post=fast` (ssaa 1, no AO, no DoF)
  renders at ~7 s/frame locally; mid measured 21 s/frame (only slightly
  softer — AO contact shading, mild DoF — not worth 3x). All reviewed
  stills are post=fast, and the Actions render uses fast as the main.js
  default (at workers=1 a 216-frame shard lands at ~54 min, inside the
  90-min job limit; mid would exceed it).
