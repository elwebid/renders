# TREATMENT.md — Episode 3, Scene 10 (Closing Bookend)

## Brief

55 s, 16:9, `styles/dark-documentary`, Brian −14 LUFS. "Return to the dark
Portland radar sweep as a clean series bookend." Closing thesis line:
"153 FLIGHTS OF LUCK. ONE FLIGHT OF PHYSICS." Source credit: "Source: NTSB
Aviation Investigation Report AIR-25-04 (DCA24MA063)". Leave clean negative
space in the final 12 seconds for YouTube end-screen cards teasing Episode 4
(OceanGate Titan).

## Structure (chosen): the radar returns, the two lucks, the physics, the thesis, the empty frame

1. **The radar returns (0–10).** The same Portland scope as Scene 6 — range
   rings, the sweep, the track already flown (dimmed, a ghost of the flight),
   the separation marker still warm. One sweep passes over it. The bookend:
   the viewer is back where the flight ended.
2. **Two strokes of luck (10–22).** Two reading cards on the right, one per
   luck, each lit as its voice line lands:
   - SEAT 26A — EMPTY (the seat next to the plug had no one in it).
   - 14,830 FT — NOT 35,000 FT (the plug failed low, not at cruise).
3. **The physics (22–32).** The number 153, large, and the creep — the plug
   ratcheting up mm by mm until the margin is gone. The counter runs 0→153
   as the voice counts the flights.
4. **The thesis + the teaser (32–43).** The closing line, large, two lines:
   "153 FLIGHTS OF LUCK." / "ONE FLIGHT OF PHYSICS." Then the next-episode
   card: "NEXT ON ZERO MARGIN — OCEANGATE TITAN" with "DIVE 80 · THE HULL
   WAS ALREADY COMING APART".
5. **Clean negative space (43–55).** The radar fades to near-black. The
   thesis fades out. Only the source credit (bottom-left, small mono) and a
   small "SUBSCRIBE" remain. The rest of the frame is empty dark — room for
   YouTube's end-screen cards. No sweep, no cards, no motion except a faint
   sweep ghost.

## Engine

Canvas 2D, reusing Scene 6's radar engine (the scope, the sweep, the track,
the reading-card grammar, the palette, the subtitle style). No trace chart —
the right side belongs to the cards and the thesis. The radar is the bookend;
it is the only 3D-ish element, and it dims to near-black for the final 12 s.

## Native moves spent

- The scan reveal (the scope wakes, the sweep passes).
- The radial ping (the separation marker, once, at the open).
- Readings written by the scan (the luck cards, the 153 counter).
- The pull-back (the radar dims and the frame empties for the end cards).

## Sound

Dark-documentary palette (Scene 6's mix adapted): low strings + bowed
vibraphone, wind, a sonar ping per sweep surge, a struck ring when the sweep
meets the separation marker, quindar beeps for the cards, two near-silences
(one before the thesis, one before the final empty frame). Voice ~10 dB above
the bed, −14 LUFS.

## Staging (final, after 1 stills round)

- Round 1 (7 stills at t = 5.0, 12.0, 17.0, 24.0, 31.0, 36.0, 50.0): no
  defects. The radar bookend reads (the dimmed track ghost, the warm
  separation marker, the sweep passing over it); the luck cards are clean
  (26A, 14,830); the physics number 153 is clean; the thesis and the teaser
  card coexist without overlap (thesis at y 260, teaser at y 560); the clean
  end frame is exactly as briefed — SUBSCRIBE top-left, the radar a faint
  ghost at 0.15, the source credit bottom-left, the centre and right empty
  dark for YouTube's end-screen cards. Staging ACCEPTED.
- One accepted nit (same as Scene 6): the subtitle plate covers the
  "RANGE 60 NM" label at the bottom of the radar while a subtitle is up.
  The subtitle is the primary content; the label is minor.
- Timing fix found by the export, not the stills: the subscribe line (v07)
  started at 44.0, after T.card (43.0), so export.mjs capped its cue to a
  negative span (BAD v07, -1.06 s). Fix: the voice was re-timed tighter
  (v02 10.5, v03 18.5, v04 24.5, v05 28.5, v06 35.5, v07 41.0) so v07 ends
  at 42.59, before T.card; the clean frame (43–55) is silent. The thesis
  moved to 28.0–35.0 and the teaser to 28.5–43.0 to match.
- Still cost: ~200–500 ms each locally (Canvas 2D). Actions render should
  be ~4 min at workers=1.
