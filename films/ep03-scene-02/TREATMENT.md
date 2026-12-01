# TREATMENT — Episode 3, Scene 2: "The Record" (Visual Investigation)

**Film:** 45.0 s, 1920×1080, 24 fps (episode master rate; the style demo is 30 fps,
the episode stitches at 24), Canvas 2D, deterministic `render(t)`.
**Voice:** en-US-BrianMultilingualNeural, +10% rate (episode voice, same as Scene 1),
mastered to −14 LUFS.
**Style:** `visual-investigation` — cold investigation desk, one clock in the picture,
one finding per layout, hard cuts with white flashes, greyscale sources, one red
`#FF4A2E` that only ever points.

## The question this scene answers

Scene 1 showed *what* happened. Scene 2 asks *how it could hide*: a two-month-old
jet, 510 hours, 154 flights — and nobody hurt badly. The scene ends by pointing at
the one thing that can explain it: the geometry of a plug door. Scene 3 will open
that door.

## Three candidate structures

1. **The ledger → the people → the question (CHOSEN).** Service record as counted
   evidence (154 flight-dots, 510 hours), then the people as dots (177 aboard, 8
   injured, 0 dead), then the contrast that frames the question (two silent months
   vs six minutes), then the plug-door schematic, then the closing headline. Follows
   the voiceover's order exactly; one finding per layout; the schematic is the
   handoff to Scene 3.
2. **Cold open on the question.** Headline first ("HOW DOES AN UNBOLTED PANEL
   SURVIVE 153 FLIGHTS?"), then rewind to the record and the injuries. Stronger
   hook, but the brief names the headline as the *closing* beat, and repeating it
   would spend it twice.
3. **One clock, three scales.** Days (two months in service) → the night (Flight
   1282) → six minutes (the failure), readouts changing scale at each cut. Elegant,
   but the voiceover is a ledger, not a countdown — the clock would be decoration
   rather than evidence.

## Sections (cuts on the 0.5 s grid; timings set after the voice is measured)

| # | Time | Layout | Finding |
|---|------|--------|---------|
| 1 | 0–15 | **The record.** Paper card (report figures, re-typeset, red highlight wipe) + 154 flight-dots in a row, the 154th red; big readouts 510 HOURS / 154 FLIGHTS / ≈ 2 MONTHS. | A nearly new jet with a full short service life behind it. |
| 2 | 15–22.5 | **The people.** Dot matrix: 171 passengers + 6 crew; 8 dots turn to red open rings (7 passengers + 1 flight attendant, minor injuries); big "0 FATALITIES". | Almost everyone walked away. |
| 3 | 22.5–30 | **The contrast.** Two columns: HID SILENTLY ≈ 2 MONTHS · 153 FLIGHTS vs FAILED · 6 MINUTES OUT OF PORTLAND. | The defect hid for two months and failed in six minutes. |
| 4 | 30–38 | **The geometry.** Plug-door schematic draws itself stroke by stroke: door larger than its opening, cabin-pressure arrows seating it against the stops, 4 bolt positions marked as red dashed MISSING. Labelled SCHEMATIC. | The door is held by pressure and geometry, not by the bolts. |
| 5 | 38–45 | **The headline.** "HOW DOES AN UNBOLTED PANEL SURVIVE 153 FLIGHTS?" held whole, small schematic below as evidence. | The question Scene 3 answers. |

## Style notes (adaptations, all inside the style's own rules)

- **No external footage.** STYLE.md §10 asks for the user's own material first; no
  footage or photos were supplied for this scene, and no archive search was run.
  Every source on screen is drawn from the report figures (counts, dots, schematic)
  or a re-typeset transcription — no invented photographs, no "no footage" boxes.
  NTSB docket photos can be swapped into the record panel later; the layout holds
  a panel slot for one.
- **English-only film.** The demo is bilingual (Chinese headings + English). This
  film is English: headings in IBM Plex Sans 700 (the demo's Noto Sans SC 700 is
  Chinese-only), tags/readouts in IBM Plex Mono, the one quote in Source Serif 4
  Italic. Subtitles are a single centred English line at the bottom (y ≈ 1000),
  measured against the style's 1500 px safe width — not Scene 1's bottom-left pill.
- **24 fps**, not the demo's 30 fps (episode master rate; the render workflow and
  the stitch are 24 fps).
- **Numbers on screen are counts, never invented series.** The 154 dots are a count
  (153 dim + 1 red for Flight 1282, the 154th). No per-flight hours chart — the
  report gives totals only. The schematic is labelled SCHEMATIC · NOT TO SCALE.
- **Uncertainty drawn, not apologised for:** "≈ 2 MONTHS" (the brief says ~2 months);
  the schematic is dashed where it is not measured; the bolt positions are marked
  MISSING in red, the style's colour for "points at".
- **Sound:** low D drone, pendulum tick every 0.5 s in the record section, quiet
  pizzicato ostinato (Dm–B♭–Gm–A) under the slow sections, paper foley on the card,
  pencil scratch while the schematic draws. Voice ducks music −9 dB. No thump, no
  impact sound — nothing catastrophic happens in this scene.
- **No LemoLab credit** (films outside `styles/` are the user's).

## Voiceover (verbatim, 3 lines)

1. "By the night of Flight 1282, registration N704AL had logged 510 flight hours
   across 154 flights since leaving Boeing's factory."
2. "Only seven passengers and one flight attendant suffered minor injuries."
3. "To understand why a missing-bolt defect hid silently for two months—and why it
   finally failed six minutes out of Portland—we have to look at the clever geometry
   of a plug door."

## Facts on screen (all from the brief / NTSB AIR-25-04)

- N704AL · BOEING 737-9 MAX · 510 FLIGHT HOURS · 154 FLIGHTS · ≈ 2 MONTHS
- 171 PASSENGERS + 6 CREW = 177 ABOARD · 0 FATALITIES · 8 MINOR INJURIES
  (7 passengers + 1 flight attendant)
- 153 FLIGHTS BEFORE THE ACCIDENT FLIGHT (Flight 1282 was the 154th)
- Closing headline: "HOW DOES AN UNBOLTED PANEL SURVIVE 153 FLIGHTS?"
