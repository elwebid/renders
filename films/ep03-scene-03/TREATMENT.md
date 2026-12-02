# TREATMENT — Episode 3, Scene 3 (REDO): "The Stop-Pad Paradox & 4 Missing Bolts"

90 s, 16:9 (1920×1080), 24 fps, `styles/teardown`. Hero scene.
Voice: `en-US-BrianMultilingualNeural`, +10%, 9 lines, −14 LUFS.
Facts: NTSB AIR-25-04 only (see FACTS.md). Plug geometry ILLUSTRATIVE
(footnote on screen); fuselage Ø 3.76 m is the only dimensioned figure.

REDO vs v1 Scene 4: same subject and style, new voiceover (9 lines, opens
on plug-vs-active-door and ends on the factory open loop), and the plug
moved from the CROWN to the SIDE at window-line height — the correction
Firman made in redo Scene 1 (side-view diagram reference). CUT centre
THC = −0.75 (window line −0.55, plug top edge just below it); SLIDE =
(0, −sin THC, −cos THC) (up the skin toward the crown); LIFT =
(0, cos THC, −sin THC) (radially out). Guide-track bolts are the UPPER
pair (CUT.th1 = −0.56); arrestor bolts the LOWER pair (CUT.th0 = −0.94)
— the reverse of v1's th mapping, because th now decreases away from
the crown. Template: v1 Scene 4 project (copied whole; v1 Scene 3
preserved at `ep03-scene-03-v1/`).

## Three candidate structures

1. **Orbit + explode (CHOSEN, as v1).** Two-shot opening (plug vs active
   door), the door exits, the closed assembly orbits; it explodes apart
   on one axis (plug slides UP off the pads, bolts float out); the camera
   dives into the gap to show the stop pads; the bolts seat, ghost out,
   and the ratchet plays as a repeated small upward step with a cycle
   counter; it blows off on Flight 154; end card asks the factory
   question.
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
| 0–12 | Plug vs active door | Two-shot: plug assembly left, active exit door right (muted steel, handle + window, no accent); title; door slides out at 12 | v01 — what the plug is, Row 26 |
| 12–16 | Why not Flight One | Hero hold on the closed assembly, slow push | v02 — bridge line |
| 16–21 | Wider than the hole | Plug edges overlap the frame; "WIDER THAN THE HOLE" callout; camera push | v03 — slightly wider than the hole |
| 21–29.5 | Pressure clamps it | Pressure arrows push the plug OUTWARD onto the 12 pads; pads light one by one (they sit just outside the plug's footprint so they stay visible while it is seated) | v04 — slams outward, tighter the higher it climbs |
| 29.5–34 | Impossible out | Plug strains straight out against the pads, does not move; red X over the outward push | v05 — pressure alone can never push it out |
| 34–46 | The only escape | Bolts lift out first (36), then the plug slides UP (37.6) and lifts off the pads (38.6); camera dives into the gap (40.5, FOV 36, interior point light so the cutout does not read as a black void); plug returns (46) | v06 — only way out is sliding straight up |
| 48–57 | Four bolts | Bolts float in and seat (48–53): 2 upper guide-track, 2 lower arrestor, each labelled; model shifted left again for the label column | v07 — the sole job of four small bolts |
| 57–69 | Ratchet | Bolts ghost OUT (missing, opacity 0.18); 4 empty CRIMSON bolt holes show; panel creeps up in 6 steps, cycle counter 1 → 153 top-left | v08 — ratcheted up mm by mm across 153 flights |
| 69–72 | Blow-off | Fittings clear the pads; panel blows off fast and tumbles | (end of v08) |
| 72–80 | Blow-off aftermath | Plug flies clear (up + away from the camera); v09 asks the question over the open hole | v09 — the factory open loop (Scene 5) |
| 80–90 | End card | Question card: "HOW DO FOUR BOLTS VANISH INSIDE A BOEING FACTORY?" + "14,830 FT · FLIGHT 154" (gated on T.card, not T.q1 — at 72 the plug still overlaps the card text) | — |

## Style notes (teardown, adapted to this subject)

- Native 3D studio packshot: dark graphite seamless, warm key + cool rim,
  soft contact shadow, PBR metal plug + frame. No 2D slides.
- Explode on ONE axis (vertical, the plug's escape direction) — the
  mechanism is the axis.
- Labels: two-digit index in the accent + name + one spec line, leader
  from a dot on the part. Dimension lines in perspective, never a table.
- Accent: one warm accent (`#ff6b3d`) — the plug itself is the one accent
  detail on the product (orange PBR, like the demo's orange key); the pads
  get the accent only when lit (emissive); label indices, pressure arrows,
  the counter and the EMPTY BOLT HOLES (crimson) use it too. No other
  colour. The active door is muted steel grey, no accent.
- No perspective dimension lines: no sourced dimension fits the model
  (the Ø cannot be drawn across a section), so sourced numbers ride in
  the label specs instead. "Wider than the hole" is a callout, not a
  dimension — no invented width figure.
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
- Stills-review fixes carried from v1 (2026-12-01): camera pulled back
  (hero dist 600) and the model shifted left/right by view offset so
  labels sit over dark ground; pads moved outside the plug's footprint;
  plug fittings and bolts do NOT cast shadows — when the plug flies off,
  their 16 small shadows landed on the skin as a distracting grid
  (t_74/t_87 stills, fixed); bolts shortened; skin roughness up /
  exposure down (was blowing out).
- Render cost: the teardown post (ssaa + GTAO + DoF gather) is far heavier
  than hardcore-info's edge shader — a full-quality frame exceeds the
  30 s evaluate timeout locally. `?post=fast` (ssaa 1, no AO, no DoF)
  renders at ~7 s/frame locally; mid measured 21 s/frame (only slightly
  softer — AO contact shading, mild DoF — not worth 3x). All reviewed
  stills are post=fast, and the Actions render uses fast as the main.js
  default (at workers=1 a 216-frame shard lands at ~54 min, inside the
  90-min job limit; mid would exceed it).

## STILLS ROUNDS 2026-12-02 (r1–r5 → final_)

- r1 (12 times): base build. Found: (1) active door renders near-black — its
  steel (metalness .8) catches no light from the rig; (2) dive camera at
  [60,200,20] is head-on into the plug face — plug fills the frame, cutout
  reads as a black void; (3) label leaders cross (02/04) — the de-collision
  keeps label order, not anchor order; (4) end card at T.q1 (72) overlaps the
  blown-off plug, which still looms over the card text at 75; (5) crimson bolt
  holes invisible at 62.0.
- r2: door material lightened (metalness .25), dive eye moved to [170,200,40],
  end card gated on T.card (80.0), label de-collision sorted by anchor height,
  holes enlarged (r 4.5) + emissive 1.5. Door still dark; dive angle now
  oblique (barrel diagonal); holes still invisible.
- r3: door gets a dedicated RectAreaLight (doorLight, 3.0, fades with the
  door) + matte material (#d5d9de, metalness .1) — door now reads as light
  steel. Dive eye changed to head-on along LIFT [0,298,150] at 250 — plug
  centred, gap below — but inner light at 8000 blows the interior white.
- r4: inner light 8000 → 2000 (warm grey interior with visible stringers, no
  whiteout); dive target follows the lifted plug ([0,116,12]). Dive + end
  card now read. Holes STILL invisible at 62.0 — byte-identical stills across
  r1/r2/r4 proved they contribute zero pixels.
- Holes diagnosis (probes): opaque material renders the rings fine (4 crimson
  rings, exactly at the bolt seats); transparent:true hides them regardless of
  opacity or emissive. Cause: the rings sit 1 unit proud of the plug/skin and
  lose the depth test to the surface behind them in the transparent pass (the
  opaque probe renders first and wins; the ghosted bolts work because they
  float 30 units clear). Fix: holeM depthTest:false + renderOrder 10 — the
  rings draw like decals. Verified by probe4 (8149 px differ from r4_62.0).
- r5: holes visible at 38.5/41.0/62.0/70.0/82.0 (4 crimson rings at the bolt
  seats; at 62.0 two on the plug face, two on the dark band at the bottom
  edge). final_ (12 times, current code): door lit, leaders parallel, dive
  centred with warm interior, blow-off frame shows the open hole + 4 crimson
  rings, end card clear of the plug at 82.0.
- Known minor: at 80–90 the blown-off plug's top corner crosses the top-right
  footnote for a few seconds; the footnote is a minor element — left as is.

- Fix round (Firman, 2026-12-02 15:04 — "Fix them, then render"): (1) footnote
  now fades out before the end card (t < T.card, fade 79.5–80) — the blown-off
  plug's top corner no longer crosses it; the card carries its own source line.
  (2) bolts re-oriented radially: the shank was Y-vertical (a v1 crown-plug
  leftover — on the side plug Y is tangential), so the heads read as dark
  hexagons ON the plug face in the dive. Each bolt group now rotates
  rotation.x = −th so local Y aligns with the radial direction, seats 2 units
  out along its own radius, and lifts straight out along that radius
  (per-bolt userData.seat/rad in render()); explode lift raised 30 → 60 so the
  bolts float clear in front of the plug face (plug sits 25 out) instead of
  poking 5 proud of it; ratchet lift stays 30. Verified fix_41.0 (bolts read as
  hex-head bolts floating clear of the plug), fix_51.0 (bolts mid-seating),
  fix_62.0 (ghosted bolts rise radially), fix_82.0 (footnote gone, card clean).
  Check chain re-run after the fixes: export 20 cues, subcheck 20 OK,
  readcheck 17 OK 0 BAD, events 36 dur 90, mix 91.00 s peak 0.900.
