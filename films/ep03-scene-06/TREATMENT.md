# TREATMENT — Episode 3, Scene 6: "Twenty Minutes in the Sky"

80 s, 16:9 (1920×1080), 24 fps, `styles/dark-documentary`.
Voice: `en-US-BrianMultilingualNeural`, +10%, 5 lines, −14 LUFS.
Facts: NTSB AIR-25-04 only (see FACTS.md). Every time, altitude and
place on screen is a report figure. The radar scope and the altitude
trace are instruments, not a map — the flight path is drawn from the
report's own timeline, and no position is invented beyond the
takeoff / turn / landing points the report states.

## Three candidate structures

1. **Radar + trace, side by side, synchronized (CHOSEN).** The left
   two-thirds is a dark radar scope centred on Portland: range rings,
   a rotating sweep, the flight track drawing itself out from PDX and
   turning back. The right third is the altitude-profile trace with
   the same clock: takeoff, climb, the plug separation at 14,830 ft,
   the peak at 16,320 ft, the steep descent, the 10,000 ft threshold,
   the landing. One clock drives both; the plug separation flashes
   warm on both instruments at the same instant. The story is the
   twenty minutes, told by two instruments agreeing with each other.
2. **The trace alone, full frame.** The altitude profile is the whole
   picture, with the radar reduced to a small inset. Rejected: the
   brief pairs the two, and the turn back to Portland — the spatial
   fact that the jet came home — only reads on the radar.
3. **A 3D terrain fly-through.** Rebuild the demo's three.js scan
   engine over a Portland terrain with the jet as a model. Rejected:
   the content is two instrument displays (a scope and a chart), and
   a terrain fly-through would invent geography the report does not
   give. Canvas 2D keeps the render at Scene 1–2 speed (~4 min on
   GitHub) with fast stills iteration, and a radar scope is natively
   a 2D instrument.

## Chosen structure (1) — sections (times set from real voice durations)

| t | Beat | Picture | Voice |
|---|---|---|---|
| 0–8 | The instruments wake | Black; the radar sweep ignites, range rings and the PDX mark appear; the altitude trace's axes and the 10,000 ft threshold draw in; title | v01 — departed Portland at 5:07 p.m. |
| 8–20 | Climb | The track draws out from PDX to the south-west; the trace climbs; the clock runs 17:07 → 17:13 | v01–v02 — six minutes later, climbing through 14,830 feet |
| 20–32 | The plug departs | At 14,830 ft the separation point flashes warm on both instruments; the track's blip and the trace both mark it; the backyard recovery note | v02 — the door plug departed; found in a schoolteacher's backyard |
| 32–46 | Peak and descent | The trace peaks at 16,320 ft (17:13:41), then drops steeply; the autopilot target line steps down 23,000 → 10,000 ft (17:13:56) | v03 — peaked at 16,320 feet; emergency descent |
| 46–58 | Back below 10,000 | The trace crosses the 10,000 ft threshold (17:17:00); the radar track turns north; the cabin-altitude warning clears at 9,050 ft (17:18:05) | v04–v05 — dialed down to 10,000 feet, breathable air; passed below 10,000 feet |
| 58–72 | Home | The track closes on PDX from the south; the trace falls to the runway; the landing mark on Runway 28L (17:26:46) | v05 — touched down safely on Runway 28 Left |
| 72–80 | End card | The whole twenty minutes held still on both instruments; the summary reading and source | — |

## Style notes (dark-documentary, adapted to this subject)

- Black is the ground. Nothing is lit by ambient light: the scope and
  the trace appear only as the sweep / the drawing hand passes.
  Echo colour cold blue-white (#B3DBFF); the scan front white; text
  cold grey-white (#EEF2F6 / #C4CED8 / #96A2B0).
- One warm accent (#F2C48D) for the flight path and the separation
  point; at most one warm element per frame. Warning red (#FF8C78)
  only for a value over a limit, and only on the readout — used once,
  for the cabin-altitude warning while it is active (17:13–17:18:05).
- Type: thin Plex Sans for the title (50–70 px, sentence case, never
  centred); Plex Mono for readings (14–17 px, all caps, tracked);
  big numbers (times, altitudes) in the thin sans at 50–150 px.
  Every text is written by a scan bar (a clip growing left to right
  with a 1 px bright edge). Labels sit next to their object with a
  thin leader line. Never a header strip, never a centred stack.
- Subtitles: English only, bottom left, one line (~23 px), with a
  soft dark patch behind them on night frames; hold ≥ max(1.8 s,
  speech + 0.6 s). (The demo's Chinese line is its own bilingual
  film; this film is English-only, like Scenes 1–5.)
- Motion: the sweep rotates steadily (one revolution per ~8 s); the
  track and the trace draw in closed-form from the flight clock, so
  every frame depends on `t` only. The aircraft blip leaves a fading
  wireframe trail (motion echo). Nothing blinks; echoes decay.
- Camera: locked (the instruments are the shot). The only camera
  moves are the sweep itself and the drawing hand — no dolly, no
  orbit. Transitions are scan wipes between the two instruments'
  states, never cross-dissolves.
- Sound: low wind/room tone, a sonar ping per sweep revolution, a
  struck metallic ring at the separation, a quindar-like beep at each
  threshold crossing; low strings held long; ≥2 near-silences (before
  the separation, before the landing); voice ~10 dB above the bed,
  −14 LUFS.
- Engine: Canvas 2D (Scenes 1–2 pattern), not the demo's WebGL2
  shader. The radar scope and the altitude trace are 2D instruments;
  the scan grammar (sweep, echoes, range rings, readings written by
  the scan) is carried in 2D. No invented geography: the radar shows
  range rings and the flight's own track only — no coastline, no
  city map, no terrain.

## Staging (final, after 2 stills rounds)

Round 1 defects (found 2026-12-01 ~22:52 SGT, all fixed):
1. **Reading card covered the clock.** The cards (plate x 1000–1780, top y≈68) sat over the flight clock (top-right, y 96–140); the land card double-printed "17:26:46" over the clock. Fix: the clock moved to the top-right ABOVE the trace chart — label (1840, 415), clock (1840, 455) — and the live altitude readout moved with it to the chart header (1840, 486, "ALT N,NNN FT").
2. **The live altitude readout at the trace tip collided with marker labels** (peak pile-up at t=35: readout + MAX + PLUG SEPARATES all within ~30 px). Fix: the tip readout is gone; the live altitude is the fixed header readout (above), which can never collide.
3. **The AP card's lines collided.** The READS loop used a fixed 34 px line spacing, but the AP card's line 2 is 64 px ("23,000 → 10,000 FT"), so it printed over its label "AUTOPILOT TARGET". Fix: the READS loop now stacks lines top-down from their font sizes (baseline = previous + px·0.75 + 12 px gap) and sizes the plate from the stacked content. Ids are now `rd-<card>-<line index>`.
4. **Marker labels piled up.** Sep (above) vs max (above) overlapped; below-10k vs warning-clears overlapped; the landing label (below) hit the x-axis labels. Fix: per-marker dy — sep +22 (below), max −10 (above), below-10k +22, warning-clears +40, landed −10 (above, right-aligned at the edge).
5. **The cabin warning was dimmed by the subtitle plate.** The warning plate (x 1020–1480) sat under the 1500 px-wide subtitle plate. Fix: the subtitle plate is now as wide as its cue's measured text + 56 (widest cue → ends x≈1404), and the warning plate + cleared text moved to x=1440.

Round 2 stills (r2_16, r2_35, r2_45, r2_56, r2_64) confirm all five fixes. **Staging accepted 2026-12-01 ~23:00 SGT.**

Checks (2026-12-01): export 14 cues OK; srt 14 cues; subcheck 14/14 OK (widest v02_4 1238 px); readcheck 51 OK, 0 BAD (after the layout fixes; the subtitle bar, the ticking clock and the live altitude are not reported to TEXTS — the readcheck doc and the Scene 4 ratchet-counter precedent); events 19 / dur 80; mix 81.00 s peak 0.900.
