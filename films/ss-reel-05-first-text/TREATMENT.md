# TREATMENT — Silicon Sagas Reel 05: "The first text message"

Scene: `ss-reel-05-first-text` · Style: swiss-motion (Swiss Motion Graphics, Canvas 2D)
Format: 1080x1920 vertical 9:16, 30 fps, 30 s (900 frames), voice en-US-BrianMultilingualNeural, -14 LUFS.
Safe zone: top 15% (y < 288) and bottom 25% (y > 1440) clear of all text and labels.
Source facts: `~/workspace/facebook-pages/draft-34-first-text.md` (verified 2026-12-06).
No fact, date or number in this film comes from anywhere else.

## Verified facts (only these may appear on screen or in voice)

- 3 December 1992. Neil Papworth, 22, test engineer at Sema Group, sent the world's
  first text message. He was developing an SMSC for Vodafone UK in Newbury, Berkshire.
- He sent it from a computer, because phones then could not send texts.
- The message read "Merry Christmas". It went to Richard Jarvis, a Vodafone director,
  at the company Christmas party. Jarvis read it on an Orbitel 901 handset, which
  could not reply. The Orbitel 901 weighed more than two kilos (over 4.5 lb).
- Vodafone built SMS as a better pager. Nobody guessed then how it would change
  communication.
- In 1993 Nokia added texting to its phones, with a beep for every incoming message.
- Closing question: "What was the first text you ever sent, and who was it to?"

## Three candidate structures

### A. The route (CHOSEN)
The message travels. A vertical route down the frame: COMPUTER (Newbury) →
VODAFONE NETWORK → CHRISTMAS PARTY → ORBITEL 901. The grid is the route; the
message is a red square that moves linearly, unsnapped, down the route line —
the one exception in a film that otherwise snaps. Each stop is a shot; the phone
is drawn flat at the bottom. The pager beat is a knife cut; Nokia 1993 is a beep
bar. Ends on the question, then a wipe back to the cover so the loop closes.

### B. The specimen sheet
The Orbitel 901 assembles rule by rule on a spec sheet: weight, no reply, beep.
Strong on the object, weak on the journey: the sending itself (the actual first)
would be a footnote, and the sheet reads as a product ad, not a story.

### C. Two words
Giant "MERRY CHRISTMAS" typed letter by letter, then dismantled into the facts.
Strong hook, but the middle sags: facts would hang off letters with no journey,
and the phone, the party and Nokia would all be captions, not scenes.

Choice: **A**. It is cause → effect in one reading direction, it gives a visual
beat every 3–5 s, the red message is a real character (the exception), and the
loop return is built into the structure (cover → journey → question → cover).

## Structure (shot boundaries lock to measured voice timings; times below are targets)

| Shot | Time | What happens | Voice |
|---|---|---|---|
| S0 Cover | 0.0–3.2 | Paper. Red rule strikes across; "MERRY CHRISTMAS" in huge black type; caption "The first text message · 3 December 1992". A small red square slides along the rule on a 2 s triangle wave (the loop element: same position at t=0 and t=30). Frame 1 already in motion: rule 30% drawn at t=0. | v1 |
| S1 Date | 3.2–7.2 | Giant "1992" climbs in 4 eased steps; "3 DECEMBER" beside it; notes: "Neil Papworth · 22", "test engineer · Sema Group", "Newbury, Berkshire · Vodafone UK". | v2 (first half) |
| S2 Typing | 7.2–11.5 | Black terminal card, paper border. "MERRY CHRISTMAS" typed letter by letter in red, one clack per letter, landing as the voice says the words. Cursor block. Note: "sent from a computer — phones could not send texts". | v2 (tail) |
| S3 Route + phone | 11.5–20.0 | The red square leaves the terminal and travels linearly down a vertical route line (computer → network → party), drums dropped, only a sine glide following it. Then the Orbitel 901 snaps in, drawn flat: brick body, antenna, keypad grid, screen reading "MERRY CHRISTMAS". Notes: "more than two kilos", "could not reply". | v3, v4 |
| S4 Pager cut | 20.0–23.6 | "PAGER" in big type; a knife line crosses it; it collapses to its midline; "SMS" snaps in. Note: "Vodafone built texting as a better pager". | v5, v6 |
| S5 Nokia | 23.6–26.4 | "1993" + "NOKIA" + a row of bars; one bar flashes red with a beep. Note: "texting on Nokia phones · a beep for every message". | v7 |
| S6 Question | 26.4–29.0 | The question in large bold type, red rule above it, "SILICON SAGAS" small below. | v8 |
| Return | 29.0–29.4 | Vertical wipe back to the cover composition. Cover holds to 30.0; frame 899 ≈ frame 0 (same cover, red square within ~0.03 of a 2 s cycle of its t=0 position). | — |

## Narration (draft v1, ~97 words — measure with TTS, then trim to fit 0.2–28.9 s)

- v1 "The first text message was a Christmas card."
- v2 "On the third of December, 1992, engineer Neil Papworth sat at a computer in Newbury and typed in two words: Merry Christmas."
- v3 "It reached Richard Jarvis at the Christmas party."
- v4 "He read it on an Orbitel 901, a phone of more than two kilos that could not reply."
- v5 "Vodafone built texting as a better pager."
- v6 "Nobody guessed it would become how the world talks."
- v7 "A year later, Nokia added texting, with a beep for every message."
- v8 "What was the first text you ever sent, and who was it to?"

Say-as notes for TTS: "1992" spoken as "nineteen ninety-two" is wrong; use say
"nineteen ninety two" per line? No — v2 says "the third of December, 1992": say
"the third of December, nineteen ninety-two". "901" say "nine oh one". "SMS" say
"S M S". "Nokia" as written. Keep `asr` fields in digit form where Whisper
writes digits (Reel 04 lesson).

## Style decisions (swiss-motion, portrait adaptation)

- Frame grid: 1080x1920, 12 columns, margin 55, gutter 14, column 68
  (12×68 + 11×14 + 2×55 = 1080). Baseline 24. All content inside y 288–1440.
- Palette: page #EAE9E5, paper #FFFFFF, ink #111111, signal red #E30613,
  grid lines #CFCEC9 / #E2E1DC on paper. One signal colour only: red is the
  message, the rule, the screen text, the beep bar. No second colour, no
  gradients, no shadows, no grain.
- Type: Archivo variable only (weights 400–800). Flush left, ragged right.
  Letter-spacing −2.2% at ≥ 90 px. Subtitles are part of the layout: a small
  grey lead-in + a large bold statement at column 1 of the current shot, each
  word clip-revealed on its whisper timestamp. Hold ≥ max(1.8 s, speech + 0.6 s).
- Motion: precise ease cubic-bezier(.7,0,.2,1) for snaps; linear for the route
  dot, the playhead, lines being drawn. Entrances are wipes or clip-reveals,
  never fades. Deletions are knife cuts. No bounce, no spring.
- Camera: a 2D matrix; in portrait the "spread" becomes a vertical stack
  (cause above, effect below). Moves only on beats: hard vertical wipe between
  shots, push into the phone module, pull back to the cover.
- Music: motorik 120 BPM, hats + kick/snare + bass pedal, one layer per shot;
  drums drop while the red square travels (only its sine glide); a near-silent
  bar before the question; one clean beep at the Nokia bar. Voice ≥ 6 dB above
  music, music ducked ~10 dB under voice, −14 LUFS.
- Foley (dry, close, print materials): letterpress clack per typed letter,
  numeral thunk per step of "1992", ruling-pen "tss" for rules, guillotine
  snick for the pager knife cut, paper slap/slide for wipes, felt thump for the
  phone landing, tick for the beep. The red square sings: sine glide following
  its position along the route.

## Beats (visual, every 3–5 s)

0.0 rule strike · 0.5 title snap · 3.2 "1992" steps · 7.2 typing starts ·
11.5 route dot leaves · 14.8 phone snaps in · 20.0 knife cut · 21.5 "SMS" ·
23.6 "1993" + beep bar · 26.4 question · 29.0 wipe home.

## Risks / watch items

- Portrait re-derivation: the demo is landscape; every y-coordinate and the
  subtitle zone must be re-checked at 1080x1920, at full size and at 360x640.
- The typing shot must land the letters on the spoken words ("Merry Christmas"
  at the tail of v2) — lock to measured word timings, not to the draft.
- Loop: frame 899 vs frame 0 must stay ≤ ~1.5/255. The cover at the end must be
  the same composition as at t=0, including the red square's phase.
- "901" and "1992" must be heard correctly by Whisper (asr fields in digit form).
- The Orbitel 901 drawing must read as a brick phone (body + antenna + keypad +
  screen), not a slab: check the still at full size before the render.
