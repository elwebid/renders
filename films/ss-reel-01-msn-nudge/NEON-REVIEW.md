# Reel 01 (MSN Nudge) — Gemini Neon version: review note

Source file (Firman's upload, 2026-12-04): `~/workspace/user/media_library/video/bd/bd00e606349729b6abe98b61c7405ed3d5c62cbe943d0630e3621a06d13a7f8b.mp4`
Purpose: Firman asked Muse to compare this against the Muse/Lemo build later, once the Muse build lands. This note holds the Neon review so the side-by-side is grounded.

## Measured specs (ffprobe / ffmpeg, 2026-12-04)

- Video: H.264, **1080x1920, 30 fps** — matches the brief's native vertical spec.
- Duration: **exactly 30.00 s**.
- Audio: AAC, 48 kHz, stereo. **Integrated -14.11 LUFS, true peak -1.58 dBTP, max volume -1.6 dB** (volumedetect mean -16.4 dB). Essentially on the brief's -14 LUFS target; peaks inside the -1.5 dBFS / -1 dBTP limits.
- File size: 14,091,904 bytes (~13.4 MB).

## Content check (frames viewed at full 1080x1920 + the frame transcript Firman sent)

- **Narration matches Firman's word-for-word text** — the on-screen captions track the voiceover phrase by phrase ("One click... and your friend's entire screen shook.", "On July 22, 1999...", "In 2004, Microsoft added the Nudge...", "By 2009, over 330 million people logged in every month...", "Be honest — what was your MSN display name?").
- **All brief beats present, in order:** hook title "THE NUDGE THAT SHOOK A GENERATION" with cursor clicking NUDGE; ICQ 1996 / AIM 1997 cards; MSN card stamped "22 JULY 1999" + Hotmail; "2004 — NUDGE ADDED" badge with double-buzz; status flip Online → Appear Offline; counter to "330M+ / MONTH (2009)"; "2011: SKYPE — $8.5B" card; "2013 — SIGNED OUT" fade; closing chat window with blinking cursor and "What was your MSN display name?", final frame loops to Frame 1 (chat window with "Display name:" field).
- **Palette matches the brief:** warm cream desk, teal window chrome (#0D6E6E family), sky-blue accents. Clean, bright, not slop. The dotted teal path linking scenes is a nice flythrough device, and the camera glides rather than cutting.
- **Frame 1 is in motion** (cursor mid-click, "You just sent a Nudge!" already showing).
- **Chart is honest:** bars for '99 '01 '04 '07 '09 rise with no invented y-axis values.

## Issues found

1. **FACTUAL ERROR — "NUDGE COOLDOWN: 5s" on screen (frame ~15.2s, verified at full size).** The sources checked 2026-12-04 say Microsoft limited nudges to **once every 15 seconds** to stop nudge bombing (CMSN's MSN history; obscureinternet.com timeline; aMSN/NudgeMania material confirming a nudge limit). The video's 5s contradicts that. If this cut is used, the line should read 15s (or be dropped).
2. **Caption pills dip into the bottom 25%.** The brief keeps typography inside the centre-vertical safe zone (avoid top 15% and bottom 25%, where Reels UI overlays sit). Title badge and "2004 — NUDGE ADDED" badge sit inside the zone (title ~17-25%, badge ~22-25%), but the dark caption pills run to ~80% height (e.g. the "In 2004, Microsoft added the Nudge:" pill spans ~73-80%). On Facebook, the lower part risks sitting under the UI.
3. **Invented flavour (not factual claims, but not in the brief):** chat lines "brb grabbin snacks" and "hey u still awake??", contact names Alex_M / Chloe_b / Sarah_99 etc., ICQ card UIN #4091822 (a specific-looking number that is made up), and a small blue pixel-block mascot character that perches on windows throughout. Charming and period-plausible, but the mascot is an addition Firman didn't ask for.
4. **Known nuance, already flagged to Firman:** "signed Messenger out in 2013" is true for most of the world; China kept Messenger until 31 Oct 2014. Neon's cut keeps Firman's wording, same as the Muse build.

## Comparison status

- Muse/Lemo build: coordinator still running as of 2026-12-04 ~15:00 (started ~14:02). Side-by-side happens when it lands.
- Neon strengths to beat or match: exact 30.00s, -14.1 LUFS mix, clean flythrough continuity, honest chart, strong hook frame.
- Neon weaknesses the Muse build should avoid: the 5s cooldown error, captions low in frame.
