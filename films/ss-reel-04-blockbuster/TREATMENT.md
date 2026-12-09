# TREATMENT — Silicon Sagas Reel 04: Blockbuster (30 s, vertical 9:16)

**Style:** `brick-toy` (Brick Toy), adapted to native vertical.
**Project folder:** `~/workspace/ss-reel-04-blockbuster/` (scene folder `films/ss-reel-04-blockbuster/` in `elwebid/renders` when the render is dispatched).
**Format:** 1080x1920, 30 fps, 30 s (900 frames). Voice `en-US-BrianMultilingualNeural` (Edge TTS), mix mastered to −14 LUFS.
**Topic:** Blockbuster — the video store that said no to Netflix. Companion to Silicon Sagas Post 33 (published 2026-12-05). All facts from `~/workspace/facebook-pages/draft-33-blockbuster.md` Research section (verified 2026-12-05); no claim outside it.

## Candidate structures (3)

**A. Build the store, then break it, then one store left (CHOSEN).** A brick-built video-rental store assembles itself on a bright desk: shelves snap in, rows of colourful tape-bricks fill them, a brick-built customer browses. At the peak the camera pulls back to a row of identical stores multiplying. Then the stores collapse brick by brick (the style's "break without harm") and the scattered pieces rebuild into a single red mail envelope (DVD-by-mail). The envelope slides away; one small store is left standing alone on the desk, its window glowing warm. The final frame is the same single store, same camera, same light as Frame 1, so the loop closes. Fits the style's native moves — snap-together building, break without harm, rebuild into something else, the scale reveal (pull back to the desk) — and the story's arc (rise, fall, one survivor) is literally built and unbuilt in front of the camera.

**B. Two builders on opposite sides of the table.** A Blockbuster builder and a Netflix builder race: one builds a big blue-and-yellow store, the other a small red envelope; the envelope's build overtakes the store's. Clear rivalry, but the "two builders" variation splits 9:16 into two halves and the race metaphor invents a contest the facts do not support (the offer was a sale, not a race).

**C. A catalogue of builds.** One build per beat — store, late-fee coin stack, bankruptcy sign, red envelope, lone store — lined up on the desk at the end. Simple and legible, but five separate builds in 30 s is a slideshow, and it abandons the style's best move (one thing built, broken, rebuilt).

**Choice: A.** It keeps every invariant of `STYLE.md` (glossy ABS bricks with studs, daylight studio light, white bricks reading white, characters built from bricks, steps on twos, camera on ones, brick clicks as foley, silence at the failure) and serves the brief's beats in order. The history arrives as labels on the builds, not as a timeline graphic.

## Vertical adaptations (binding)

- Compose natively for 1080x1920. No 16:9 layout cropped down: the store stands upright on the desk, its facade facing camera, the hero subject in the centre of the frame, labels in the free space above/below the build (shift the projection with a view offset rather than moving the object).
- All kinetic type, dates and subtitles inside the centre-vertical safe zone: nothing in the top 15% (y < 288) or the bottom 25% (y > 1440). Subtitles sit in the safe zone, baseline ≈ 1380.
- Frame 1 in immediate motion: the store is already assembling, bricks snapping in on arcs, voiceover at 0.2 s.
- A distinct visual beat every 3–5 s synced to spoken phrases; 0.4–0.6 s pauses before key reveals.
- English on screen only. Numbers are spelled out in the TTS text and written as digits on screen.
- No LemoLab credit, no watermark (films outside `styles/` are the user's).
- No brand names or logos anywhere: no LEGO name, no minifigure silhouette, no Blockbuster logo, no Netflix logo. The store sign is a blank blue-and-yellow hanging sign (as in the Post 33 hero image); the envelope is plain red. Characters are built from bricks (1×1 columns for legs, 2×2 brick torso, round bricks for arms, round 2×2 helmet head).

## Palette (Silicon Sagas bright sunlit, mapped onto the style)

The style's native look is already bright (neutral daylight studio HDRI, white bricks reading white, cool grade) — it matches the house look with no ground inversion needed:

- Desk: light natural wood, matte, real texture (the style's real surface); baseplate matte white so softboxes do not wash it.
- Store: white walls, blue `#0055bf` roof/sign trim, yellow `#f2cd37` sign band (the rental-store blue-and-yellow, without any logo), red `#c91a09` door and envelope.
- Tape bricks: the toy primaries — red, blue, yellow, green `#237841` — one dominant colour per shelf row.
- Customer character: yellow head, blue torso, dark legs (generic brick-built figure, no trademark silhouette).
- Light: neutral daylight studio HDRI (never tungsten — white bricks must stay white), directional warm-white key from one upper side, RectAreaLight softboxes (key front, cool rim behind), environment ~0.45, GTAO mandatory on seams, 2× supersampling.
- Subtitles: dark rounded pill low in the safe zone with a small brick icon, white on dark, ≤ 2 lines (style §4).

## The build (facts only — see FACTS-verified.md)

- Hero object: a brick-built video-rental store on a white baseplate — facade with blue-and-yellow sign band (blank), red door, two front windows, interior shelves of colourful tape-bricks visible through the windows and in a cutaway top view. No real-world dimensions are claimed for the store; it is a toy.
- Labels (one fact each, style §4): `$50M OFFER · 2000` (on the red envelope held out at the hook), `9,094 STORES · PEAK 2004`, `$800M LATE FEES · 2000` (a stack of gold/yellow coin-bricks growing beside the store), `BANKRUPT · 23 SEPTEMBER 2010`, `SOLD · $320M · 2011`, `ONE STORE LEFT · BEND, OREGON`.
- What is NOT shown: no "laughed out of the room" (disputed framing — the offer is attributed to the founders in the voice); no invented store counts, dates or prices; the exact peak figure 9,094 lives on screen as a label while the voice rounds it to "nine thousand stores".

## Type

- Titles: Fredoka (rounded, friendly OFL face, in `core/fonts`), bold, white on the blue sign band or dark pill.
- Labels/numbers: Fredoka for words; digits large and plain so they read at phone size.
- Subtitles: white on dark rounded pill with a small brick icon, baseline ≈ 1380, inside the safe zone.

## Beats (30 s)

| Time | Beat | Picture |
|---|---|---|
| 0:00–0:03 | Hook | The store is already assembling on the desk, bricks flying in on arcs and snapping home; a plain red envelope is held out toward the store; bold centred title "THE STORE THAT SAID NO TO NETFLIX" |
| 0:03–0:09 | Peak | Shelves fill with colourful tape-bricks; a brick-built customer browses; camera orbits slowly; label `9,094 STORES · PEAK 2004` appears as the store row multiplies behind; a stack of yellow coin-bricks grows: `$800M LATE FEES · 2000` |
| 0:09–0:15 | Fall | Music cuts dead at the failure (style §7 silence tool); the stores topple one by one, rigid-body, bricks scattering with clacks; label `BANKRUPT · 23 SEPTEMBER 2010`; the customer stands small and alone in a corner of the frame |
| 0:15–0:21 | Rebuild | The scattered bricks reassemble into a single plain red envelope (DVD-by-mail); label `SOLD · $320M · 2011`; the envelope slides away across the desk |
| 0:21–0:26 | One store left | Camera pulls back to the scale reveal: one small store standing alone on the desk, its window glowing warm in the daylight room; label `ONE STORE LEFT · BEND, OREGON` |
| 0:26–0:30 | Loop & comment prompt | Same framing as Frame 1: the single store on the desk, bricks settled, customer at the door; centred question "What was your Friday night ritual?" (voice carries the full question); final frame matches Frame 1 (same store, same angle, same light) so the cut back is seamless |

## Narration (draft, ~94 words — VO agent finalises to ~30 s at Brian's pace, trimming to fit measured duration)

"In 2000, Netflix's founders say they offered to sell Netflix to Blockbuster for fifty million dollars. Blockbuster said no. It looked obvious then. Blockbuster was the giant of home video, heading for nine thousand stores, with late fees alone bringing in about eight hundred million a year. Ten years later, Blockbuster filed for bankruptcy. What was left sold for about three hundred and twenty million, less than a single year of late fees. Today one store is still open in Bend, Oregon. What was your Friday night ritual, and what did you rent first?"

Arc: hook (the $50m offer refused, founders' attribution kept) → peak (nine thousand stores, $800m late fees) → fall (bankruptcy 2010, sold for $320m) → one store left (Bend, Oregon) → comment prompt (Friday-night ritual question, sharpened for specific nostalgia).

## Sound

- Music: small, acoustic, playful — glockenspiel / toy piano / pizzicato per the style's sound palette, bar-aligned, ducked ~40% under voice; cut dead at the collapse (0:09), returning softly for the lone store.
- Foley (synthesised, from the scene's matter): brick clicks (short transient + resonances near 2.9 kHz and 4.6 kHz) on every snap, clacks on wood, a crash of many clacks for the collapse, a rattle as the pile is stirred, a bell "ding" for the Bend reveal, plastic footsteps for the customer.
- Mix: voice forward, music ducked under voice, peaks under −1.5 dBFS, true peak ≤ −1 dBTP, final −14 LUFS.

## Build order (per the brick-toy demo's own pipeline, adapted)

Project folder holds the copied demo (`src/` from `bricks.js`, `actors.js`, `set.js`, `main.js`, `mix.py`, `music/edit.py`, `index.html`, `timeline.json`, `cues.json`, `events.json`). Rewrite `src/main.js` (store build, collapse, rebuild, camera keys for portrait) and the subtitle/label overlay for 1080x1920 @ 30 fps, 30 s. Voice via `core/tts/tts_zh.py --voice en-US-BrianMultilingualNeural`, ASR-checked line by line. Fonts via the demo's `tools/fetch_fonts.py` (Fredoka; no CJK needed). Stills first (reviewed at full size and phone size against STYLE.md §9 pitfalls: orange whites, washed baseplate, flat first renders, too much aperture, props on camera axis) → local proof → GitHub Actions render (`elwebid/renders`, workflow `Render Lemo-Opuscar`, size `1080x1920`, fps `30`, workers default 2 with fallback to 1, unique release tag, pre-flight check, atomic local lock) → local audio mix/master + mux → independent verification.

## Deviations from the parent brief (recorded)

- The brief's file list is the desktop-flythrough/teardown layout from earlier Reels. The brick-toy demo is a three.js layout (`src/bricks.js`, `src/actors.js`, `src/set.js`, `src/main.js`, `mix.py`, `music/edit.py`). The build follows the brick-toy demo's real pipeline instead; the deliverables are the same (film code, voice + timings, score, foley, mix, stills, render prep).
- Rule 8 of the zero-margin ruleset (24 fps) is overridden by the parent brief's binding spec: 30 fps, 1080x1920, 30 s. The style's motion grammar (characters on twos = 15 fps steps at 30 fps delivery, camera on ones) is kept.
- The on-screen question is shortened to "What was your Friday night ritual?" — the full two-part question is carried by the voice and the caption, where it fits.
