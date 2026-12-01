# Scene 8 — Systemic Failure: Boeing & FAA · TREATMENT

80 s, 16:9, `styles/visual-investigation`, Brian −14 LUFS.
Project: `~/workspace/ep03/ep03-scene-08/`.

## The brief (episode file, Scene 08)

Present the NTSB's formal probable cause and industry fallout clearly.
Facts (NTSB AIR-25-04): Probable Cause — Boeing's inadequate training,
guidance, and oversight of manufacturing personnel, plus systemic
nonconformance in parts-removal documentation. Contributing Factor — FAA's
ineffective compliance enforcement surveillance and audit planning.
19 new NTSB safety recommendations (9 to Boeing, 10 to FAA). Fallout: global
MAX 9 grounding, $443M airline compensation, Boeing $4.7B buyback of Spirit
AeroSystems.

## Objects — the report's own pages (public domain)

The style demands real sources. The evidence frames are pages of NTSB
AIR-25-04 itself (US federal government work, public domain), rendered at
200 dpi from the official PDF:

| Page | Printed p. | What it carries |
|---|---|---|
| `assets/p-136.png` | 122 (§3.2) | The probable cause in full: Boeing's failure to provide adequate training, guidance, and oversight; the FAA's ineffective surveillance and audit planning |
| `assets/p-137.png` | 123 (§4.1) | The new recommendations (A-25-28 … A-25-33, Boeing) |

No external footage, no photographs — none supplied, none fetched. The
fallout figures ($443M, $4.7B, the grounding) are drawn as data cards from the
brief's verified facts, labelled with their source (NTSB AIR-25-04 for the
cause; the brief's industry figures are post-report events, stated as such).

## Structure (chosen): the verdict, the two columns, the count, the fallout

1. **The verdict** (0–10): the probable-cause page as a flat evidence frame;
   Chair Homendy's line on a paper card — "not the story of one forgetful
   mechanic — it was an institutional collapse" — with the red highlight
   wiped over the cause. Title: SYSTEMIC FAILURE.
2. **Probable cause — Boeing** (10–30): the cause paragraph, red highlight
   wiping over "failure to provide adequate training, guidance, and
   oversight" and "parts removal process"; a BOEING column: TRAINING /
   GUIDANCE / OVERSIGHT + "PARTS-REMOVAL DOCUMENTATION — SYSTEMIC
   NONCONFORMANCE".
3. **Contributing factor — FAA** (30–46): the same page, highlight over
   "ineffective compliance enforcement surveillance and audit planning"; an
   FAA column: SURVEILLANCE / AUDIT PLANNING + "FAILED TO FORCE BOEING TO
   CLOSE KNOWN GAPS".
4. **The count** (46–58): 19 dots — 9 red (Boeing) + 10 white (FAA) — "19 NEW
   SAFETY RECOMMENDATIONS". Visual-led, no voice.
5. **The fallout** (58–76): three data cards — MAX 9 FLEET GROUNDED (global),
   $443M AIRLINE COMPENSATION, $4.7B SPIRIT AEROSYSTEMS BUYBACK.
6. End card (76–80).

Rejected: (2) a strict clock (the scene is about a verdict, not a timeline —
there is no event clock to run); (3) a three-column sync grid (only one source
kind — the report — carries the facts; the fallout is data, not a second
camera).

## Native moves spent

- *Freeze, circle, magnify* — adapted: the cause paragraph is framed and the
  decisive lines are highlighted (red, multiply, wiped left to right).
- *Known / unresolved* — adapted as two columns: the board's findings
  (Boeing probable cause / FAA contributing factor), each ticked against the
  report page.
- *Dots for people* — adapted as dots for recommendations: 19 dots, 9 red +
  10 white.
- *Then vs. record* — the Homendy quote card against the report's own words.
- Hard cuts on a 0.5 s grid with 3–4-frame white flashes; layouts change on
  cuts; the camera never moves.

## Engine

Canvas 2D (Scene 2 precedent — the same style, also Canvas 2D, approved).
The report pages are drawn as flat evidence frames (greyscale, paper grade);
the highlights are red multiply wipes; the dots, columns and data cards are
drawn. No three.js, no loupe (the loupe belongs to archive-lighttable, not
to this style). Subtitles centred, single English line, y≈1000, Plex Sans
500 30 px, 1500 px safe width.

## Sound

Visual-investigation palette (Scene 2): low D drone (contrabass + cellos),
pendulum tick every 0.5 s in the slow sections, pizzicato ostinato (Dm – B♭ –
Gm – A), paper/shutter foley for the evidence frames, a deep thump for the
verdict, near-silences before the count and before the fallout. Voice ~10 dB
above the bed, −14 LUFS.

## Staging (final, after 2 stills rounds)

- Round 1 (r1_*, 7 stills): four defects. (1) The cause paragraph's last
  word of each line was cut by the panel's right edge (the crop ended
  exactly at the text's right margin, tex 1478) — crop sw 1278→1300.
  (2) "GROUNDED" at 96 px ran past its card's right edge — 96→80 px.
  (3) The fallout card notes sat below the cards (note y 630, card ended
  620) — card h 380→400. (4) The count dots (step 88) ran under the p.137
  frame (x 1240) — step 88→60, row now x 120–1200.
- Round 1 also caught a readcheck failure before stills: the end card's
  long lines need up to 5.1 s but the card was only 4 s (76–80) — card moved
  to 74.0 and the fade-to-black now starts only at 79.5, giving 5.5 s at
  full visibility.
- Round 2 (r2_5.0, r2_52.0, r2_66.0): all four defects fixed. Paragraph
  complete to the margin; GROUNDED inside its card; notes inside the cards;
  dots clear of the frame. Staging accepted ~23:50 SGT.
- Final checks: export 13 cues OK; subcheck 13/13 OK (widest v02_2 1233 px);
  readcheck 48 OK, 0 BAD; events 13, dur 80; mix 81.00 s, peak 0.758.
- Fact correction (vs the brief): the report's §4.1 addresses A-25-15…25
  (11) to the FAA and A-25-26…33 (8) to Boeing — not the brief's 10/9.
  The film uses the report's split (8 red + 11 white dots). The voiceover
  does not state the split, so no narration change was needed.

