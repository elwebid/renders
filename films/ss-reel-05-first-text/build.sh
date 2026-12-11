#!/bin/sh
# Silicon Sagas Reel 05 — The first text message (30 s, vertical 9:16).
# Local steps only: fonts -> score -> events -> mix -> stills -> proof span.
# The final video renders ONLY via GitHub Actions in elwebid/renders (see the
# Render route in AGENTS.md). No audio here beyond the local mix (mix.wav).
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-/home/hatch/workspace/bayesian-ep01/lemo-opuscar}
export PLAYWRIGHT_CHROME=${PLAYWRIGHT_CHROME:-/home/hatch/workspace/ep03/chrome-wrapper.sh}
cd "$LIB"
.venv/bin/python "$HERE/music/score.py"
node core/render/events.mjs "$HERE" --size 1080x1920
.venv/bin/python "$HERE/mix.py"
.venv/bin/python "$HERE/tools/words.py"
.venv/bin/python "$HERE/tools/subs.py"
mkdir -p "$HERE/stills" "$HERE/out"
node core/render/still.mjs "$HERE" 0 1 3.5 5 8.5 9.5 11.5 12 15 17 21 22 24.9 26.5 28 29.97 --size 1080x1920 --out "$HERE/stills" --prefix t_
echo "stills done — review them at full size and phone size before the proof render"
