# TREATMENT — Silicon Sagas Reel 02: The First Webcam (30 s, vertical 9:16)

**Style:** `watercolor` (Watercolor Brush), adapted to native vertical.
**Project folder:** `~/workspace/ss-reel-02-coffee-pot/` (scene folder `films/ss-reel-02-coffee-pot/` in `elwebid/renders` when the render is dispatched).
**Format:** 1080x1920, 30 fps, 30 s (900 frames). Voice `en-US-BrianMultilingualNeural` (Edge TTS), mix mastered to −14 LUFS.
**Topic:** The first webcam — a coffee pot at Cambridge, 1991. Companion to Silicon Sagas Post 31 (published 2026-12-03).

## Candidate structures (3)

**A. One locked sheet: specimen + note (CHOSEN).** The coffee pot is a specimen plate on a single tall sheet of warm paper. It paints itself in stroke by stroke, structure before detail, while hand-written notes with pen leader lines arrive as the story unfolds. A slow vertical tilt down the sheet carries the story from the pot, to the camera, to the world, to the switch-off, to the auction stamp. No cuts anywhere: mist washes and brush-edge wipes are the only transitions. Fits the style's "locked sheet, things painted in", "specimen + note", and "vertical tilt along one object" (scale / measurement) — and a tall sheet suits 9:16 natively.

**B. A lateral walk down the Trojan Room corridor.** The demo's walk, re-laid as a dolly past the pot, the tripod camera, the lab, the web. Beautiful, but the demo already owns the walk, and a corridor walk in 9:16 is cramped.

**C. A journal kept over ten years.** One page per chapter (1991, 1993, 2001, auction) with page turns between. Clear, but four page turns in 30 s eat the beat budget and break the single-sheet calm.

**Choice: A.** It keeps every invariant of `STYLE.md` (paper under everything, strokes not vectors, painting-in as reveal, hand notes with leader lines, one accent, no hard cuts) and serves the brief's beats in order.

## Vertical adaptations (binding)

- Compose natively for 1080x1920. No 16:9 layout cropped down: the sheet itself is tall, the pot is the hero subject in the centre of the frame, notes sit beside it.
- All kinetic type, dates and subtitles inside the centre-vertical safe zone: nothing in the top 15% (y < 288) or the bottom 25% (y > 1440). The demo's bottom-centre subtitles move up into the safe zone (baseline ≈ 1380).
- Frame 1 in immediate motion: the pot is already painting itself in, voiceover at 0.2 s.
- A distinct visual beat every 3–5 s synced to spoken phrases; 0.4–0.6 s pauses at the ellipses before key reveals.
- English on screen only (no second-language line — the demo's Chinese line is the demo's two languages, not ours). Numbers are spelled out in the TTS text and written as digits on screen.
- No LemoLab credit, no watermark (films outside `styles/` are the user's).

## Palette (Silicon Sagas warm sunlit, mapped onto the style)

- Paper warm cream `#FAF7F2` (paper.py base changed from the demo's `#f1e9da`).
- Ink `#2b2520`, ink2 `#3d3129` for lines, text, edges.
- Coffee browns for the pot: glass `#6b4a2f`, coffee `#3d2b1f`, warm amber `#B45309` for the coffee and steam.
- Phosphor teal `#0D6E6E` for the camera and the web notes (Silicon Sagas accent).
- Vermilion `#c8442a` reserved for one element only: the `£3,350` eBay stamp.
- Window light: warm afternoon washes `#f3e2c8`.

## Type

- Cormorant Garamond (titles, subtitles, serif italic ~36 px at 1080 width scaled for vertical).
- Caveat (hand notes, drawn twice over a paper-coloured halo, revealed left to right).
- IBM Plex Mono (measured labels: `128 × 128 px`, `09:54 UTC`, `£3,350`).

## Beats (30 s)

| Time | Beat | Picture |
|---|---|---|
| 0:00–0:02 | Sensory hook | Blank warm paper; the greyscale pot snaps in as a small 128×128 pixel block, then watercolour washes bloom over it; coffee drip click + camera-shutter click; bold centred title "THE FIRST WEBCAM WATCHED COFFEE" |
| 0:02–0:12 | The human spark | Pot paints itself in stroke by stroke; hand note "Cambridge, 1991" with leader line; small researcher figure pauses beside the empty pot; tripod camera paints in beside it; stamp "CAMBRIDGE · 1991"; note "tired of the empty-pot walk" |
| 0:12–0:18 | The scale twist | Split vertical wash — live pot below, small beige desktop monitor above showing "128 × 128 PX · 3× / MIN" refreshing with a soft mechanical tick; expands into a "NOV 1993 · WORLD WIDE WEB" globe wash |
| 0:18–0:24 | Goodbye | Mist wash; the pot fades toward paper; three fingers pressing the power switch paint in; stamp "22 AUG 2001 · 09:54 UTC"; toggle-switch click |
| 0:24–0:30 | Loop & comment prompt | Glowing price-tag wash "SOLD ON EBAY · £3,350" (the last, longest-serving Krups pot); return to a fresh steaming coffee pot; centred question "What would you point a live camera at?"; final frame matches Frame 1 (paper + faint pot) so the cut back to Frame 1 is seamless |

## Narration (merged draft, 85 words — candidate hook + closing ported, verified facts kept; narration agent finalises)

"The world's first webcam... was built out of pure laziness.
In 1991, Cambridge researchers kept walking to the Trojan Room to find the pot empty. So Quentin Stafford-Fraser and Paul Jardetzky pointed a camera at it.
It sent a grainy 128-by-128 picture three times a minute. In November 1993, it hit the web.
Almost ten years later it switched off — 09:54 UTC, 22 August 2001 — and the last, longest-serving Krups pot sold on eBay for 3,350 pounds.
What would you point a live camera at?"

Arc: hook ("The world's first webcam... was built out of pure laziness.") → human spark (researchers trekking to the Trojan Room to find the pot empty; Stafford-Fraser and Jardetzky point a camera at it) → scale (grainy 128-by-128 picture, three times a minute; November 1993 it hit the web) → goodbye (switched off 09:54 UTC, 22 August 2001; last picture three fingers pressing the power switch (visual only, painted hand and note)) → loop (the last, longest-serving Krups pot sold on eBay for £3,350, then the comment prompt "What would you point a live camera at?").

Candidate comparison (Firman's pasted prompt, ~/workspace/facebook-pages/reels/other-agent-reel-prompts-2026-12-04.md): ported the hook, the Trojan Room/corridor wording, "grainy 128-by-128", the present-tense closing question, the monitor split beat, the "CAMBRIDGE · 1991" and "NOV 1993 · WORLD WIDE WEB" stamps, the "22 AUG 2001 · 09:54 UTC" stamp, the "SOLD ON EBAY · £3,350" price-tag wash, the shutter click, and the fresh steaming pot return. NOT ported: "By 1993" (fixed to November 1993), "that Krups coffee pot" (fixed to the last, longest-serving Krups pot), the corridor pan (rejected structure B — sheet stays locked). NOT used anywhere: the companion-post claims "fifteen academics", "Krups refurbishment", "Nudge rate-limit". NOTE on "three fingers": Firman reversed the earlier ruling on 2026-12-04 at 15:22 SGT ("Use three fingers, then render"), and the film now uses three fingers pressing the power switch, per Cambridge's own switch-off page (fingers of Gordon, Johnson and Stafford-Fraser pressing the power-off switch) and Wikipedia's caption ("three fingers about to switch the server off").

## Verified on-screen data (verified 2026-12-04, see FACTS-verified.md — three wording fixes applied)

- 1991, Cambridge University Computer Laboratory; Quentin Stafford-Fraser and Paul Jardetzky; researchers tired of trekking across the building to find the pot empty (NOT "walking downstairs").
- 128×128 pixel greyscale image, refreshed about three times a minute.
- November 1993, Dan Gordon and Martyn Johnson put the feed on the web — the world's first webcam. The 1991 setup was an internal lab-network camera, not a webcam on the web.
- Ran almost ten years; switched off 09:54 UTC on 22 August 2001; last picture three fingers pressing the power switch (per Cambridge's own switch-off page, the fingers of Daniel Gordon, Martyn Johnson and Quentin Stafford-Fraser; Firman approved this wording and visual on 2026-12-04 at 15:22 SGT).
- The last, longest-serving Krups pot (ProAroma, Oct 1997–Mar 2001) later sold on eBay for £3,350 to Der Spiegel (Spiegel Online).

## Sound

- Music: gentle acoustic bed — a 30 s slice of Scott Buckley "Wildflowers" (CC BY 4.0), faded in/out, ducked under voice.
- Foley (synthesised, from the scene's matter): coffee drip click at the hook, paper brush rustle for each painting-in, pencil scratch for notes, soft thump for the £3,350 stamp, quiet switch click at the switch-off.
- Mix: voice forward, music 15–18 dB under voice, peaks under −1.5 dBFS, true peak ≤ −1 dBTP, final −14 LUFS.

## Build order (per the watercolor demo's own pipeline, adapted)

Project folder already holds the copied demo (engine.js, plants.js, scene.js, main.js, render.mjs, mix.py, tts/, music/, paper.py, fetch_fonts.mjs). Rewrite `scene.js` (VO table, world build, camera) and `main.js` (portrait layout, subtitles in the safe zone, title/end card) for 1080x1920 @ 30 fps, 30 s. Voice via `core/tts/tts_zh.py --voice en-US-BrianMultilingualNeural`, ASR-checked line by line (faster-whisper `base.en`, `asr.py`). Fonts via `fetch_fonts.mjs` (Cormorant Garamond, Caveat, IBM Plex Mono; no CJK needed). Paper via `paper.py` (base `#FAF7F2`, portrait 1080x1920). Stills first (reviewed at full size and phone size against STYLE.md §9 pitfalls) → local proof → STOP. The GitHub Actions render (`elwebid/renders`, workflow `Render Lemo-Opuscar`, size `1080x1920`, fps `30`, workers default 2 with fallback to 1, unique release tag, pre-flight check, atomic local lock) is dispatched ONLY on the parent's word, after Reel 01's render lands.

## Deviations from the parent brief (recorded)

- The brief's file list (`src/film.js`, `src/shots.js`, `audio/vo_timeline.py`, `audio/compose.py`, `tools/subset.py`, `tools/camspeed.mjs`, `core/render/events.mjs`) is the desktop-flythrough layout from Reel 01. The watercolor demo is a flat classic-script layout (`scene.js`, `main.js`, `engine.js`, `plants.js`, `render.mjs`, `mix.py`, `tts/gen.py`, `asr.py`). The build follows the watercolor demo's real pipeline instead; the deliverables are the same (film code, voice + timings, score, foley, mix, stills, render prep).
- The VO table keeps its 5-element rows `['vNN', start, dur, en, '']` (empty 5th element instead of the demo's Chinese line) so `mix.py`'s VO regex and the subtitle step keep working; `main.js` draws the English line only.
