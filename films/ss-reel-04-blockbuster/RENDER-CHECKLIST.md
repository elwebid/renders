# Silicon Sagas Reel 04 — Blockbuster: Render Checklist (GitHub Actions)

**Film:** Blockbuster vs Netflix · brick-toy style (three.js) · native vertical
**1080×1920, 30 fps, 30 s (DUR=30, 900 frames)**
**Project:** `~/workspace/ss-reel-04-blockbuster/`
**Render route:** GitHub Actions, public repo `elwebid/renders`, workflow
**"Render Lemo-Opuscar"** (`workflow_dispatch`, `.github/workflows/render.yml`
on `main`)
**Scene folder in repo:** `films/ss-reel-04-blockbuster/`

## Pre-flight (to be filled in by the render agent at dispatch time)

- Same-scene check: `gh run list` for `Render Lemo-Opuscar` — if the same
  scene is already rendering, WAIT, do not dispatch another.
- Main SHA recorded before push: _(record it)_.
- Release tag: `renders-ss-reel-04-<YYYYMMDD-HHMM>-<short-id>` (unique; never
  the default `renders-latest` when another render could run).
- Local output dir: `~/workspace/renders/ss-reel-04-<YYYYMMDD-HHMM>-<short-id>/`.
- Lock: `~/workspace/renders/locks/ss-reel-04-blockbuster.lock` — created
  before dispatch (atomic `mkdir`); remove ONLY after download + verify.

## Workflow inputs

| Input | Value | Notes |
|---|---|---|
| `scenes` | `ss-reel-04-blockbuster` | Validated name; requires `films/<scene>/index.html` — present |
| `size` | `1080x1920` | Portrait explicitly supported |
| `fps` | `30` | TOTAL frames = 30 × 30 = **900** |
| `workers` | `2` | Zero-Margin ruleset default; **fallback to 1 on failure** (Episode 3 precedent: a scene failed twice at 2, succeeded at 1) |
| `shards` | `auto` | → 10 shards for 1 scene |
| `crf` | `14` | Default |
| `release_tag` | `renders-ss-reel-04-<YYYYMMDD-HHMM>-<short-id>` | Unique per render |

## File set to push to `films/ss-reel-04-blockbuster/`

| File | Status |
|---|---|
| `index.html` | ✅ — importmap `/node_modules/three/...`, canvas 1080×1920, Fredoka |
| `src/main.js` | ✅ — three.js r170, RoomEnvironment (no HDRI), `window.DUR = 30`, `window.render`, `window.READY`, `window.EV` |
| `src/timeline.js` | ✅ — DUR 30, MEASURED VO starts from `vo/timeline.json`, CAM keys |
| `src/bricks.js` | ✅ — brick geometry/materials |
| `src/actors.js` | ✅ — makeCustomer |
| `src/set.js` | ✅ — desk, baseplate, lights, background |
| `fonts/Fredoka.ttf` | ✅ — in-project, served by the render |
| `timeline.json` | ✅ — `{"DUR": 30, ...}` (render-shard prefers it over probing) |
| `cues.json` | ✅ — subtitle cues |
| `TREATMENT.md`, `FACTS-verified.md`, `BUILD-NOTES.md` | ✅ docs, not consumed by the render |

NOT pushed: `out/` (events.json, proof mp4), `stills/`, `vo/` (wavs),
`tts/`, `tools/`, `build.sh`, `build_timeline.py`, `VO-NOTES.md`.
Audio is local: the mix agent mixes VO + score + SFX (from `out/events.json`)
and muxes afterwards — the Actions render is video-only.

## Dispatch

```sh
python3 ~/workspace/custom-connectors/custom.github-renders/bin/gh_dispatch.py \
  ss-reel-04-blockbuster \
  renders-ss-reel-04-<YYYYMMDD-HHMM>-<short-id> \
  auto 30 1080x1920 14 2
```

Expected: `workflow_dispatch` answers **204 No Content**; helper prints
`dispatched: {...}`.

## Post-download verification (before removing the lock)

1. Download `ss-reel-04-blockbuster-video.mp4` from the release into the
   output dir.
2. `ffprobe`: expect **900 frames**, duration **30.00 s ± 0.15 s**,
   1080×1920, 30 fps.
3. Record `sha256sum`.
4. Sample frames at full size + phone size 360×640: frame 0, hook ~1.0 s,
   peak (t=9), collapse (t=12/15), envelope (t=18), reveal (t=24), question
   (t=28), and the loop pair frame 899 vs frame 0 (local loop diff was
   0.001/255 — the render should match closely; re-measure).
5. Check the warm window glow at t=24–26 and the white-brick definition in
   the collapse (GTAO on) — the two things fast-mode stills could not show.

## Known watch items (from BUILD-NOTES.md)

- White-on-white wash in the collapse/reveal (scattered white bricks);
  judge on the full-quality frames.
- Warm window glow (23–26 s) not clearly visible in fast mode.
- Coin stack reads as a yellow pole in fast mode; check the coin seams at
  full quality.
- Hairline seam between the two roof plates (visible in wide shots).
- ~300 meshes may be heavy for SwiftShader shards — workers 2, fallback 1.
- Full-quality stills were never verified locally (fast mode only); the
  Actions render is the first full-quality look.
