# TREATMENT — Silicon Sagas Reel 03: The Lithium-Ion Battery (30 s, vertical 9:16)

**Style:** `teardown` (Exploded Teardown), adapted to native vertical.
**Project folder:** `~/workspace/ss-reel-03-lithium-ion/` (scene folder `films/ss-reel-03-lithium-ion/` in `elwebid/renders` when the render is dispatched).
**Format:** 1080x1920, 30 fps, 30 s (900 frames). Voice `en-US-BrianMultilingualNeural` (Edge TTS), mix mastered to −14 LUFS.
**Topic:** The lithium-ion battery — twenty years, three men, one design that still powers your pocket. Companion to Silicon Sagas Post 32 (published 2026-12-04).

## Candidate structures (3)

**A. One cell, taken apart in front of the camera (CHOSEN).** A single cylindrical cell stands upright on a bright seamless sweep. It lifts apart on one vertical axis — steel can, then the jelly-roll unspooling into its three layers (anode, separator, cathode) — while lithium ions shuttle between the layers as the story moves through Whittingham (1970s, lithium metal), Goodenough (1980, 4 V cathode), Yoshino (1985, carbon anode, metal gone), and Sony (1991, Handycam). The camera orbits slowly, dives once between the layers to watch the ions, and the cell closes again into one object for the loop return. Fits the style's "layers lift on one axis", "camera travels between them", "numbers live on the object", "one real motion" (the ions shuttling is the cell's true motion) — and a tall upright cylinder suits 9:16 natively.

**B. Three cells, three inventors, side by side.** Whittingham's, Goodenough's and Yoshino's cells taken apart in a row, each held still before the difference is named (the style's "two revisions side by side" variation). Clear, but three cells in 9:16 are cramped, and the three historical cells are not three distinct products with published dimensions — they would be invented geometry, which the style forbids.

**C. A timeline walk through a lab.** A lateral dolly past Exxon, Oxford, Asahi Kasei, Sony benches with the cell evolving at each stop. Beautiful, but it is a corridor walk in 9:16, and it abandons the teardown's core move (one object taken apart) for set dressing the style does not do.

**Choice: A.** It keeps every invariant of `STYLE.md` (object real and exact, shown apart on one axis, photographed not drawn, numbers on the object via leader lines, camera never stops travelling) and serves the brief's beats in order. The history arrives as labels on the parts, not as a timeline graphic.

## Vertical adaptations (binding)

- Compose natively for 1080x1920. No 16:9 layout cropped down: the cell stands upright, its axis vertical, the hero subject in the centre of the frame, labels in a column on the free side (shift the projection with a view offset rather than moving the object).
- All kinetic type, dates and subtitles inside the centre-vertical safe zone: nothing in the top 15% (y < 288) or the bottom 25% (y > 1440). Subtitles sit in the safe zone, baseline ≈ 1380.
- Frame 1 in immediate motion: the cell is already turning slowly and the first layer is already lifting, voiceover at 0.2 s.
- A distinct visual beat every 3–5 s synced to spoken phrases; 0.4–0.6 s pauses before key reveals.
- English on screen only. Numbers are spelled out in the TTS text and written as digits on screen.
- No LemoLab credit, no watermark (films outside `styles/` are the user's).

## Palette (Silicon Sagas bright sunlit, mapped onto the style)

The style's native ground is dark graphite; the house look is binding (bright, fresh, light/white background, daylight — never dark, moody or brownish). The adaptation keeps the style's invariants (product brightest and most saturated, one accent, values ordered) and inverts the ground:

- Ground: bright seamless sweep, warm white `#F7F5F0` → `#EDEAE3` (screen-space radial gradient), floor visible only as a soft contact shadow.
- Ink: near-black `#1F1C19` for names at full strength, `#1F1C19` at ~60% for specs.
- Accent: electric teal-blue `#0E7C86` for dimension lines, label indices, and the glowing ions (one accent only, as the style demands).
- Cell materials: steel can brushed silver (`metalness 0.9, roughness 0.35`), copper anode foil `#B87333`, graphite anode dark grey `#3A3A3A`, separator pale cream `#F2EDE3`, cathode lithium cobalt oxide deep blue-grey `#2E4A6B`, electrolyte glow soft teal.
- Ions: small glowing teal spheres (`#2EC4B6` emissive), the only emitters, so the high-threshold bloom catches only them.
- Light: warm key from above front, cool rectangular rim behind following the camera so edges separate from the bright ground, soft top light, low HDRI for reflections. Rim light matters more on a bright ground: steel edges must separate from white, so the rim stays cool and the contact shadow stays present.

## The object (published dimensions only — see FACTS-verified.md)

- Hero object: a generic modern cylindrical lithium-ion cell, 18650 form factor — **18 mm diameter × 65 mm height** (published dimension, Wikipedia "18650 battery"). It is presented as "a modern cell" — the film never claims Sony's 1991 cell was an 18650.
- Layers, top to bottom on the vertical axis: steel can (outer shell) → cathode (lithium cobalt oxide, coated aluminium foil) → separator → anode (graphite, coated copper foil). The jelly-roll is shown as three concentric unspooled sheets rather than a literal spiral, so each layer reads at phone size.
- Labels (one fact each, style §4): `01 STEEL CAN — 18 × 65 MM`, `02 CATHODE — LITHIUM COBALT OXIDE`, `03 SEPARATOR`, `04 ANODE — GRAPHITE ON COPPER`, `05 IONS — SHUTTLE, NEVER METAL`. Dimension line drawn on the closed cell: `18 MM ⌀ × 65 MM`.
- What is NOT shown: no brand marks on the cell (style §9 — plain tops, no logos); no invented internal numbers; the 2.4 V / 4 V figures live in the voice and as label specs only where sourced.

## Type

- Names: Inter (clean sans, medium weight, 28–32 px at 1080 width).
- Specs and numbers: JetBrains Mono (15–22 px) so digits line up and read as measurement.
- Subtitles: centred strip at the bottom of the safe zone with a soft shadow and no box.

## Beats (30 s)

| Time | Beat | Picture |
|---|---|---|
| 0:00–0:03 | Hook | Closed cell turning slowly on the bright sweep, already lifting its top cap; ions glowing inside; bold centred title "THE BATTERY IN YOUR POCKET TOOK TWENTY YEARS" |
| 0:03–0:09 | Whittingham | Cell lifts apart on its axis; lithium-metal anode label `LITHIUM METAL — 1972` with a warning flicker on the metal layer; a dendrite spark (small, brief) as the voice says "could short-circuit"; near-silence, then the metal layer dims |
| 0:09–0:15 | Goodenough | Camera pushes in on the cathode layer; cathode label swaps to `LITHIUM COBALT OXIDE — 1980 · 4 V`; dimension line `2.4 V → 4 V` draws on the layer; ions begin to move |
| 0:15–0:21 | Yoshino | Dive between the layers; carbon anode label `CARBON — 1985 · METAL GONE`; ions shuttle visibly back and forth between anode and cathode, never bare metal; the metal layer is gone from the stack |
| 0:21–0:26 | Sony + Nobel | Cell closes again into one object (bottom first, ~1 s per layer); a small Handycam silhouette label `SONY · 1991 · HANDYCAM` and a `NOBEL PRIZE · 2019` stamp; fast pull back |
| 0:26–0:30 | Loop & comment prompt | Closed cell turning, ions glowing, same framing as Frame 1; centred question "What was the first gadget you owned that never needed a battery swap?"; final frame matches Frame 1 (closed cell, same angle, same light) so the cut back is seamless |

## Narration (draft, ~100 words — narration agent finalises to ~30 s at Brian's pace)

"The battery in your pocket took twenty years to invent. In the early seventies, Stanley Whittingham at Exxon built the first rechargeable lithium battery, but the lithium metal inside could short-circuit, so Exxon never sold it. In 1980, John Goodenough at Oxford swapped in a new cathode, pushing the voltage to four volts. In 1985, Akira Yoshino replaced the metal with carbon, so only ions shuttled back and forth. Sony put the three ideas together and sold the first one in 1991, inside a Handycam camcorder. The three men shared the 2019 Nobel Prize. That same design still powers your phone, your laptop, and your earbuds. What was the first gadget you owned that never needed a battery swap?"

Arc: hook (twenty years) → Whittingham (first rechargeable, lithium metal, short-circuit, never sold) → Goodenough (new cathode, 4 V) → Yoshino (carbon, only ions shuttle) → Sony (1991, Handycam) + Nobel 2019 → loop (same design powers phone/laptop/earbuds) → comment prompt (first gadget that never needed a battery swap).

## Sound

- Music: gentle bed — tuned mallets (marimba/vibraphone) per the style's sound palette, dry and precise, ducked under voice.
- Foley (synthesised, from the scene's matter): soft metallic clicks as layers lift and land, airy swooshes for layer lifts and the camera dive, a tiny tick per label, a fine pen hiss when a dimension line draws, a brief inharmonic ring for the dendrite spark, a soft thud when the cell closes.
- Mix: voice forward, music ~10 dB under voice while speaking (style §7) and 15–18 dB under in active regions, peaks under −1.5 dBFS, true peak ≤ −1 dBTP, final −14 LUFS.

## Build order (per the teardown demo's own pipeline, adapted)

Project folder holds the copied demo (`src/`, `index.html`, `mix.py`, `timeline.json`, `cues.json`, `events.json`, `data/`, `tools/`, `voice/`). Rewrite `src/main.js` (layers, explode, camera keys for portrait) and `src/overlay.js` (labels, subtitles in the safe zone, title/end card) and `src/timeline.js` (VO table) for 1080x1920 @ 30 fps, 30 s. Voice via `core/tts/tts_zh.py --voice en-US-BrianMultilingualNeural`, ASR-checked line by line. Fonts via the demo's `tools/fetch_fonts.py` (Inter, JetBrains Mono; no CJK needed). Stills first (reviewed at full size and phone size against STYLE.md §9 pitfalls) → local proof → GitHub Actions render (`elwebid/renders`, workflow `Render Lemo-Opuscar`, size `1080x1920`, fps `30`, workers default 2 with fallback to 1, unique release tag, pre-flight check, atomic local lock) → local audio mix/master + mux → independent verification.

## Deviations from the parent brief (recorded)

- The brief's file list (`src/film.js`, `src/shots.js`, `audio/vo_timeline.py`, `audio/compose.py`, `tools/subset.py`, `tools/camspeed.mjs`, `core/render/events.mjs`) is the desktop-flythrough layout from Reel 01. The teardown demo is a three.js layout (`src/main.js`, `src/overlay.js`, `src/parts.js`, `src/pcbtex.js`, `src/comps.js`, `src/timeline.js`, `mix.py`, `tools/export.mjs`). The build follows the teardown demo's real pipeline instead; the deliverables are the same (film code, voice + timings, score, foley, mix, stills, render prep).
- The style's native dark graphite ground is inverted to the binding Silicon Sagas bright ground (see Palette). The style's invariants (product brightest/most saturated, one accent, values ordered, rim separation) are kept; only the ground value flips.
- The jelly-roll is shown as three unspooled concentric sheets, not a literal spiral, so each layer reads at phone size in 9:16. The layer order and materials are the real ones.
