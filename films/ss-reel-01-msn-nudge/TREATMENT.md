# TREATMENT — Silicon Sagas Reel 01: MSN Nudge (30 s, vertical 9:16)

**Style:** `desktop-flythrough` (Tabletop App Flythrough), adapted to native vertical.
**Project folder:** `~/workspace/ss-reel-01-msn-nudge/` (scene folder `films/ss-reel-01-msn-nudge/` in `elwebid/renders`).
**Format:** 1080x1920, 30 fps, 30 s (900 frames). Voice `en-US-BrianMultilingualNeural`, mix mastered to −14 LUFS.
**Topic:** MSN Messenger's Nudge — the click that shook a generation's screen. Companion to Silicon Sagas Post 30 (MSN Messenger, published 2026-12-02).

## Candidate structures (3)

**A. One-take vertical desk flythrough (CHOSEN).** The style-native single take, re-laid for a vertical frame: the route runs top-to-bottom down the desk instead of left-to-right. Camera glides from the hook chat window down past the messenger cards, closes in on the nudge, pulls up for the counter and the Skype card, then settles back on the lone chat window framed to match Frame 1 so the loop is seamless. Whips stand in for cuts (the style has no cuts). Matches every beat in the brief.

**B. Chat-window POV.** Stay inside one Messenger window for all 30 s; history arrives as messages and cards sliding in. Cheaper to build, but it abandons the tabletop grammar (no desk, no route, no props) and the vertical frame would be mostly one window.

**C. Split-desk then/now.** 1999 desk on one side, 2013 on the other, camera crossing between them. Side-by-side is cramped in 9:16 and the crossing eats the beat budget.

**Choice: A.** It keeps every invariant of `STYLE.md` (desk as world, paper cards, voxel cast, one take, beat-locked motion, warm score) and serves the brief's five beats in order.

## Vertical adaptations (user's rules, binding)

- Compose natively for 1080x1920. No 16:9 layout cropped down: the desk layout itself is vertical (cards stacked north–south, route running down the mat).
- All kinetic type, dates and subtitles inside the centre-vertical safe zone: nothing in the top 15% or the bottom 25% (Facebook Reels UI). The demo's subtitle bar (bottom centre, ~64 px above the edge) moves up into the safe zone.
- Frame 1 in immediate motion: cursor already clicking the Nudge icon, window already shaking, voice at 0.2 s.
- A distinct visual beat every 3–5 s synced to spoken phrases; 0.4–0.6 s pauses at the ellipses before key reveals.

## Palette (Silicon Sagas warm sunlit, mapped onto the style's `COL`)

- Paper mat warm cream `#FAF7F2`, dots slightly darker warm grey; light-oak desk; warm afternoon window-light patches.
- Cards near-white of the same temperature; ink `#1d1a2e`-warm.
- Accent: classic Messenger teal `#0D6E6E` (route, badges, Nudge button, lit window).
- Support: sky-blue `#38BDF8` (online dots, status accents), warm amber for the Hotmail envelope glow.
- Green only for online/success, red only for trouble (not used here).

## Beats (user's shot list, 30 s)

| Time | Beat | Picture |
|---|---|---|
| 0:00–0:03 | Sensory hook | Retro chat window over a sunlit desk; Frame 1 cursor clicks Nudge; crisp synthesized buzz/rattle SFX; whole window shakes with motion lines; bold centred title "THE NUDGE THAT SHOOK A GENERATION" |
| 0:03–0:12 | The human spark | Glide past stacked messenger cards (ICQ 1996, AIM 1997) into the MSN card stamped "22 JULY 1999" linked to a glowing Hotmail envelope; contact-list dots pop green one by one, subtle chimes |
| 0:12–0:18 | The nudge era | Close on a chat thread; "2004 — NUDGE ADDED" badge snaps in; playful double-buzz screen shake; green/teal status bar flips "Online" → "Appear Offline" |
| 0:18–0:25 | Scale twist & goodbye | Camera pulls up; counter ticks to "330M+ / MONTH (2009)"; "2011: SKYPE — $8.5B" acquisition card; soft "2013 — SIGNED OUT" fade with a gentle retro log-off tone |
| 0:25–0:30 | Loop & comment prompt | Desk clears back to the lone chat window, blinking cursor, centred question "What was your MSN display name?"; final frame loops cleanly into Frame 1 |

## Narration (word-for-word, en-US-BrianMultilingualNeural, ~80 words)

"One click... and your friend's entire screen shook.

On July 22, 1999, Microsoft launched MSN Messenger — late behind ICQ and AIM, but backed by Hotmail. After school, it became the place where a generation lived.

In 2004, Microsoft added the Nudge: a loud buzz that rattled your whole chat window. By 2009, over 330 million people logged in every month... until Microsoft bought Skype for 8.5 billion dollars and signed Messenger out in 2013.

Be honest — what was your MSN display name?"

## Verified on-screen data

- Launch: 22 July 1999 (Microsoft) — verified in Post 30 research (2026-12-02).
- Nudge: Dec 2004 beta; MSN Messenger 7.0 on 7 April 2005 — verified in Post 30 research.
- Peak: 330M+ monthly users (2009).
- Skype acquisition: $8.5 billion (May 2011).
- Retirement: 2013 in most of the world (China held on until 31 Oct 2014 — nuance flagged to Firman; narration keeps his word-for-word "signed Messenger out in 2013").

## Build order (per demo build.sh, adapted)

Copy `styles/desktop-flythrough/demo/` into the project folder as the base; write own `src/film.js`, `src/shots.js`, `audio/vo_timeline.py`, `audio/compose.py`; adapt `audio/foley.py`, `index.html`. Voice via `core/tts/tts_zh.py --voice en-US-BrianMultilingualNeural`, ASR-checked. Stills first (reviewed, 1–4 rounds) → local proof render → GitHub Actions render (`elwebid/renders`, workflow `Render Lemo-Opuscar`, size `1080x1920`, fps `30`, workers default 2 with fallback to 1, unique release tag, pre-flight check, atomic local lock) → download MP4, verify frames/duration → mix/master audio locally to −14 LUFS → mux → readcheck → deliver MP4 to Firman in chat.

No LemoLab credit, no watermark (films outside `styles/` are the user's).

## v4 — loop settle (2026-12-04, Firman: keep chasing the loop)

v3 loop diff was 2.40/255 (target ≤ ~1.5). Measured decomposition: the residual was the style engine's camera breathing — drift + roll noise are functions of absolute time, so t=0 and t=33.433 never shared a pose; the axial drift component also read as a ~0.3% scale change, and the 3D parallax left the AIM card hot after any 2D alignment. Fix (src/camera.js, scene code only): over the final second the drift eases (smoothstep) back to its exact Frame-1 value, so the camera pose at the cut is bit-identical to t=0 — position, roll, distance. The settle moves the camera no more than the natural breath already does. Stills round 10: loop pair 0 vs 33.4 = 0.132/255, 0 vs 33.433 = 0.068/255; proof render 960–1002 smooth, no jump. Status flip (Online → Appear Offline) stays — it is the ending.
