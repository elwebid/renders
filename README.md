# Lemo-Opuscar Sharded Renders

Public GitHub Actions render worker repository for sharded headless Chromium rendering of Lemo-Opuscar scenes.

- `scripts/render-shard.mjs` — Renders a frame shard (`--shard i/n`) against upstream `lemomo-ai/lemo-opuscar`.
- `.github/workflows/render.yml` — Dynamically shards single scenes (up to 10 runners) or multi-scene batches (up to 20 parallel runners), verifies exact frame counts via `ffprobe`, publishes stitched MP4s to GitHub Releases, and cleans up intermediate shard artifacts.
- `films/<scene>/` — Minimal render assets (HTML/JS/fonts; audio mixing and mastering run locally).
