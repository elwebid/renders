# Silicon Sagas Reel 03 — Render Checklist (GitHub Actions)

**Film:** The lithium-ion battery · teardown style (three.js) · native vertical **1080×1920, 30 fps, 30 s (DUR=30, 900 frames)**
**Project:** `~/workspace/ss-reel-03-lithium-ion/`
**Render route:** GitHub Actions, public repo `elwebid/renders`, workflow **"Render Lemo-Opuscar"** (`workflow_dispatch`, `.github/workflows/render.yml` on `main`)
**Scene folder in repo:** `films/ss-reel-03-lithium-ion/`

## Pre-flight (2026-12-07 ~10:18 SGT)

- Same-scene check: **0 in_progress, 0 queued** runs for `Render Lemo-Opuscar` (checked via `gh_api.py` actions/runs?status=). Latest run 47711098406 completed success 2026-12-06.
- Main SHA recorded before push: `aafd1584eddeb6539153b72ebb431739dd5a745a`.
- Release tag: `renders-ss-reel-03-20261207-1018-a914` (unique; short-id `a914`).
- Local output dir: `~/workspace/renders/ss-reel-03-20261207-1018-a914/`.
- Lock: `~/workspace/renders/locks/ss-reel-03-lithium-ion.lock` — created before dispatch; remove ONLY after download + verify.

## Workflow inputs

| Input | Value | Notes |
|---|---|---|
| `scenes` | `ss-reel-03-lithium-ion` | Validated name; requires `films/<scene>/index.html` — present |
| `size` | `1080x1920` | Portrait explicitly supported |
| `fps` | `30` | TOTAL frames = 30 × 30 = **900** |
| `workers` | `2` | Zero-Margin ruleset default; fallback to 1 on failure |
| `shards` | `auto` | → 10 shards for 1 scene |
| `crf` | `14` | Default |
| `release_tag` | `renders-ss-reel-03-20261207-1018-a914` | Unique per render |

## File set pushed to `films/ss-reel-03-lithium-ion/`

| File | Status |
|---|---|
| `index.html` | ✅ — importmap `/node_modules/three/...`, canvas 1080×1920, fonts Inter + JetBrains Mono |
| `src/main.js` | ✅ — three.js r170, RoomEnvironment (no HDRI), `window.DUR = 30`, `window.render`, `window.READY`, `window.EV` |
| `src/timeline.js` | ✅ — DUR 30, exact VO starts from `vo/timeline.json` |
| `src/overlay.js` | ✅ — labels, dimensions, subtitles in safe zone; fetches `cues.json` |
| `src/parts.js` | ✅ — 18650 cell primitives |
| `fonts/Inter.ttf`, `fonts/JetBrainsMono.ttf` | ✅ — in-project, served by the render |
| `timeline.json` | ✅ — `{"DUR": 30, ...}` (render-shard prefers it over probing) |
| `cues.json` | ✅ — subtitle cues |
| `TREATMENT.md`, `FACTS-verified.md`, `BUILD-NOTES.md` | ✅ docs, not consumed by the render |

NOT pushed: `out/`, `stills/`, `vo/` (wavs), `tts/`, `tools/`, `mix.py`/`mix.wav` (pending — mix agent), helper scripts (`asr.py`, `trim.py`, `build_timeline.py`, `build.sh`, `package.json`).

## Dispatch

```sh
python3 ~/workspace/custom-connectors/custom.github-renders/bin/gh_dispatch.py \
  ss-reel-03-lithium-ion \
  renders-ss-reel-03-20261207-1018-a914 \
  auto 30 1080x1920 14 2
```

Expected: `workflow_dispatch` answers **204 No Content**; helper prints `dispatched: {...}`.

## Post-download verification (before removing the lock)

1. Download `ss-reel-03-lithium-ion-video.mp4` from the release into the output dir.
2. `ffprobe`: expect **900 frames**, duration **30.00 s ± 0.15 s**, 1080×1920, 30 fps.
3. Record `sha256sum`.
4. Sample frames at full size (frame 0, hook ~1.0 s, loop point frame 899 vs frame 0, dive, end card) + phone size 360×640.
5. **Audio (local master):** mix.wav from the mix agent → mux with Reel 02's parameters (x264 slow, CRF 16, keyint 120, loudnorm `I=-14:TP=-1:LRA=11`, AAC 256k, 48 kHz, `+faststart`) → `ss-reel-03-lithium-ion-master.mp4`. Check audio tail + loop point.
6. Independent verification → `VERIFICATION.md` in the output dir. Do not publish the master without the parent's go-ahead (parent publishes; this task only builds + verifies).

## Known watch items (from the film agent)

- Full-quality stills were never verified locally (fast-mode stills only; full-quality times out on this VM). First full-quality look is the Actions render — watch the cap top and the dive (DOF + fade) at full quality.
- No HDRI — procedural RoomEnvironment, environmentIntensity 0.5.
- Subtitle cues fall 0.20–0.44 s short of the style's max(1.8 s, speech + 0.6 s) rule (v01–v08) — voice density, not a code issue.
