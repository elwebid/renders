# TREATMENT — Episode 3, Scene 2 (REDO): "Twenty Minutes in the Sky"

Style: dark-documentary (three.js, Rule 2 — no downgrade). 75 s, 1920×1080, 24 fps.
Voice: en-US-BrianMultilingualNeural, +10%, mastered to −14 LUFS.

## Brief (Firman, 2026-12-02)

Drop straight into the live flight track and altitude profile — no dry dossier
preamble. A visual beat every 5–8 s synced to each timestamp; 0.6 s pauses at
"...". This is the flight itself: takeoff, blowout, peak, descent, turn,
landing, then the panel in the backyard and the question that opens Scene 3.

## Structure (three candidate structures considered; the choice is #1)

1. **One continuous flight, then the ground (CHOSEN).** The whole 75 s is one
   flight: a glowing 3D track in dark space, the aircraft a blip travelling
   along it, the altitude profile drawing itself in the overlay as the flight
   progresses. At 45 s a scan wipe takes us to the ground — the panel lying in
   a Portland backyard — and the film ends on the question. The flight and the
   evidence are one story, not two scenes.
2. Radar scope + trace chart (v1 Scene 6). Rejected: it is the v1 treatment,
   and a flat scope is a Canvas 2D instrument, not a three.js world.
3. Split-screen track / profile. Rejected: the style has no split-screen
   grammar; one instrument at a time, the scan deciding what is lit.

## The flight path (3D world, 0–45 s)

- A glowing 3D curve in dark space: the real trajectory (ground track + altitude).
  Waypoints (x = east km, y = altitude / 200 ft, z = south km, south = −z):
  P0 (0, 0, 0) 17:07 takeoff PDX → P1 (0, 74, −30) ~17:13, 14,830 ft, plug blows
  out → P2 (0, 82, −35) 17:13:41 peak 16,320 ft → P3 (0, 50, −50) 17:13:56+
  autopilot down to 10,000 ft → P4 (15, 45, −55) 17:16:56 turn north → P5 (5, 45,
  −20) 17:18:05 warning clears 9,050 ft → P6 (0, 0, 0) 17:26:46 landing 28L.
  The path is a CatmullRom curve through these points; the aircraft is a small
  warm blip (plus a wireframe ghost trail) travelling along it in film time.
- The ground is a dark survey grid far below (y = −20); stars above. The scan
  sweeps along the path from the start, revealing it segment by segment — the
  path ahead of the blip is dim (not yet flown), the flown part settles into
  echoes (contour lines, range rings around the blip).
- The altitude profile is a 2D overlay chart (bottom, full width): altitude on
  the Y axis (0–18,000 ft), time on the X axis (17:07–17:27). The trace draws
  itself in real time, synced to the blip. Threshold lines: 14,830 ft (the
  blowout, red) and 10,000 ft (breathable air, warm). Each timestamp is a
  marker on the trace + a reading beside it.
- Camera: a slow dolly/orbit following the blip — wide at the open (the whole
  path in frame), pushing in as the flight progresses, so the blowout and the
  turn read close. The subject (the path + blip) fills at least a third of the
  frame height at key moments.

## The backyard (3D world, 45–68 s)

- Scan wipe at 45 s into a second space: a dark ground plane (a backyard at
  night), the door-plug panel lying flat on the grass, a range ring around it.
  The panel is the same plug mesh as Scene 1 (warm, lit), lying face-up.
- The paint marks: four small warm marks on the panel's frame (the paint
  transfer that proved the bolts were never installed). They light one by one
  as the voice names them. Reading: "PAINT MARKS ON THE FRAME · THE BOLTS
  WERE NEVER INSTALLED".
- Camera: low, near the ground, slow push toward the panel (the style's "low
  camera near the ground, slow push" for a hero object).

## End card (68–75 s)

- The question, on a plate: "SO HOW DID THE DOOR STAY SHUT FOR 153 FLIGHTS?"
  The flight path echoes fade back to black behind it.

## Beats (visual beat every 5–8 s, synced to the timestamps)

- 0.0 scan ignites, path reveals; 2.0 title; 6.2 takeoff reading; 13.0 blowout
  flash (the plug blows out — a ring + the blip jolts); 17.6 peak reading;
  21.0 autopilot reading; 28.0 turn reading; 33.0 warning-clears reading;
  38.0 landing reading; 45.0 scan wipe to the backyard; 52.0 panel found
  reading; 58.0 paint-marks reading; 64.0 "never installed" reading; 68.0 end
  card question.

## Sound

- Bed: low strings + bowed vibraphone (D minor), wind; a sonar ping per scan
  surge; a struck metallic ring at the blowout; a deep hit at the landing; the
  brightest chord at the end-card question. Near-silences: before the blowout
  (12.4–13.0) and before the end card (67.4–68.0). Voice ~10 dB above the bed.

## STILLS ROUNDS 2026-12-02 (r1–r18 → final_)

The flight path needed 18 still rounds. The fixes, in order:
- r1: path was a 1 px line, invisible; camera on the +Z side foreshortened the
  path into a spike. → tube (r 1.2) + camera to the east side (+X), profile view.
- r2–r3: tube too dark (scan swept S −700→60, never reached the path until 38 s)
  and framing too tight (peak cut off). → scanS −5→60; camera pulled back.
- r4–r5: blip overlapped the altitude chart. → camera lookAt lowered; then a
  120 px setViewOffset shifts the 3D view up, clear of the chart (overlay is
  fixed 2D, unaffected).
- r6–r8: path bottom still in the chart; camera pulled to 250 / fov 44.
- r9: chart labels collided ('17:13 · PLUG OUT' over the ticking altitude).
  → 'ch-blow' label moved 160 px left of its marker dot.
- r10: scan plane lit the return leg early (the path is a loop; one z cuts both
  legs). → scan now tracks the blip (S = −blip.z + 5); tube lit by path
  parameter u (flown/head/ahead), not by the scan plane.
- r11: flown tube white-hot. → head narrowed (×25), flown echo 0.9→0.5.
- r12: blip lagged the narration by a whole leg (PATH_U_KEYS guessed).
  → u values measured from the CatmullRom arc length (total 230.2): blowout
  0.347, peak 0.388, autopilot 0.543, turn 0.619, warning clears 0.781.
- r13–r14: backyard panel invisible (FrontSide culled its concave face; the
  CylinderGeometry rotations floated it 2–3 units up). → panelM DoubleSide;
  camera raised to look down at the panel (~27°).
- r15–r16: panel still floating (rotations put the arc up in the air).
  → panel rebuilt as an explicit parametric grid (R 3.76, 1.6 long, 0.38 rad),
  centred at (0, 0.4, 0); marks set on its edge (y 0.5).
- r17: panel blew out under the scan front (gain 1.2→0.6→0.4) and overlapped
  the end card; source tag duplicated on the end card. → gain 0.4; end-card
  camera lookAt lowered to y −0.5 (panel rides above the plate); persistent
  source tag hidden from T.q1 (the end card carries its own).
- r18: panel reads (grey curved grid + warm marks) once the scan passes;
  the t=56 flash is the scan front crossing it — the style's reveal, brief.
- Final check chain green: export 16 cues, subcheck OK (widest 958 px),
  readcheck 0 BAD, events 15/dur 75, mix 76.00 s peak 0.900.
