# Scene 7 — The Overwritten Black Box · TREATMENT

65 s, 16:9, `styles/archive-lighttable`, Brian −14 LUFS.
Project: `~/workspace/ep03/ep03-scene-07/`.

## The brief (episode file, Scene 07)

Compare the 2-hour Cockpit Voice Recorder overwrite loop against the NTSB's
25-hour CVR requirement. Facts (NTSB AIR-25-04): US regulations required only
a 2-hour CVR recording loop; the breaker was not pulled in time after landing,
overwriting the entire emergency audio. NTSB reiterated urgent safety
recommendations A-18-30 & A-24-9 to the FAA: mandate 25-hour CVRs on all newly
manufactured AND retrofitted commercial airliners.

## Objects — real pages of NTSB AIR-25-04 (public domain)

The style demands real objects. As in Scene 5, the objects are the report's
own pages, rendered at 200 dpi from the official PDF (AIR2504.pdf, 158 pp.):

| Page | Printed p. | What it carries |
|---|---|---|
| `assets/p-037.png` | 23 (§1.8.1) | L3Harris FA2100 CVR, "minimum of 120 minutes of digital audio"; footnote 28: the 2-hour requirement |
| `assets/p-038.png` | 24 | "the audio for the accident flight had been overwritten"; §1.8.2 FDR "minimum of 25 hours of flight data" (the contrast) |
| `assets/p-124.png` | 110 (§2.6.3.1) | "the NTSB was unable to fully evaluate some flight deck environment events associated with the rapid depressurization" |
| `assets/p-127.png` | 113 (§2.6.3.2) | The two recommendations in full: A-18-30 (new) and A-24-9 (retrofit); the FAA Reauthorization Act of 2024 |

No CVR transcript is shown or reproduced — none is public (the audio was
overwritten). The loss is shown by the report's own words about the loss.

## Structure (chosen): the loop, the loss, the demand

1. **The loop** (p37): the claim — a CVR that only holds 2 hours.
2. **The overwrite** (p38): the breaker was not pulled; the emergency audio was overwritten. The FDR's 25 hours sit on the same page as the contrast.
3. **What was lost** (p124): the NTSB could not fully evaluate the flight-deck events.
4. **The demand** (p127): two recommendations — 25 hours on new airliners (A-18-30) and retrofitted across the fleet (A-24-9).
5. **Compare** — two records, held side by side: **2 HOURS — AS FLOWN** vs **25 HOURS — THE DEMAND**. Verdict: "THE LOOP WAS TOO SHORT".
6. Index, then end card.

Rejected: (2) opening on the blank/erased tape (there is no tape object — the CVR audio is gone, and the style forbids standing a generated image in for an archive object); (3) one page, three dives (the comparison needs the two distant pages, p37 and p127).

## Native moves spent

- *The line lights up* — p37 ("120 minutes"), p38 ("overwritten"), p124 ("unable to fully evaluate"), p127 (both recommendations).
- *Two records, held side by side* — the compare (2 vs 25 hours).
- *The table becomes the index* — the ending.

No photograph space (no photograph to enter), no negative (no glass negative), no measuring.

## Engine

Canvas 2D, adapted from Scene 5's engine (same light table, loupe, lit lines,
reading cards, compare, index, end card — new pages, dives, camera and beats).
The Scene 5 lessons are carried over: the lens-interior translate
(`ls − [960,540]`), the camera HOLDS on each page through its dive, the
reading-card plate/wipe top from the first line's font size, two-line index
rows, the footnote on a paper plate bottom-right. Subtitles are NOT reported
to TEXTS (readcheck doc; Scene 5/6 precedent); the ticking loop counter, if
any, uses id null.

## The loop counter

A small screen-space counter shows the CVR loop filling and overwriting:
"CVR LOOP · 02:00:00" counts down as the film passes the overwrite beat,
then resets — a schematic, labelled as such. It is drawn with id null (a
ticking value cannot be readchecked; Scene 4 ratchet-counter precedent).

## Sound

Archive-lighttable palette (Scene 5): felt piano + strings, ballast hum,
starter clicks, loupe clack, paper sweeps, ticks. Two near-silences: before
the "overwritten" reveal and before the verdict. Voice ~10 dB above the bed,
−14 LUFS.

## Staging (final, after 3 stills rounds)

- Round 1 (r1_*, 10 stills): (1) lens half off the bottom at t=5.0 — p37's lit
  line sits near the page bottom, 800+ world units below its tag, so zoom 1.10
  could not fit both; (2) lens at the top of the frame at t=16.0 — the CAM was
  gliding p38→p124 during d2, violating the Scene 5 lesson (camera must HOLD
  on each page through its dive).
- CAM rewrite: each page held through its dive. p37 centre [-1100,-400] zoom
  0.75 held; p38 [1100,-750] 0.75→1.10 held to its lift; p124 centre
  [-1150,720] zoom 0.75 held; p127 centre [1100,450] 0.75→0.85 held; pull-back
  [0,0] 0.60→0.38.
- Round 2 (r2_*, 10 stills): camera bug fixed, lens on frame on every page.
  Three defects remained: (1) opening title's left part ("THE", "BLACK BOX")
  fell on the dark desk at the p37 hold zoom (table's left edge at x≈285) —
  fixed with a paper plate behind the title; (2) p127's tag sat under the lens
  (its lit lines are near the page top) — fixed with a per-page `tagAt`
  offset, p127's tag at the mid-left edge; (3) end card's "SOURCE:" line fell
  outside the plate (272 tall ends at y+186, the line is at y+192) and was
  muddied by p124 behind it — plate 272→300, wipe 296→320.
- Round 3 (r3_5.0, r3_41.0, r3_63.0): all three defects fixed. Title readable
  on its plate; tag clear of the lens; SOURCE line inside the end-card plate.
  Staging accepted ~23:30 SGT.
- Final checks: export 8 cues OK; subcheck 8/8 OK (widest v03 1448 px);
  readcheck 62 OK, 0 BAD (after the CAM rewrite); events 24, dur 65; mix
  66.00 s, peak 0.804.

