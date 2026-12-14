#!/bin/sh
# Silicon Sagas Reel 07 — The dot-com bubble (30 s, vertical 9:16).
# Local steps only: score -> events -> mix -> words/subs -> stills.
# The final video renders ONLY via GitHub Actions in elwebid/renders.
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-/home/hatch/workspace/bayesian-ep01/lemo-opuscar}
export PLAYWRIGHT_CHROME=${PLAYWRIGHT_CHROME:-/home/hatch/workspace/ep03/chrome-wrapper.sh}
cd "$LIB"
.venv/bin/python "$HERE/music/score.py"
.venv/bin/python "$HERE/tools/words.py"
node core/render/events.mjs "$HERE" --size 1080x1920
.venv/bin/python "$HERE/mix.py"
.venv/bin/python "$HERE/tools/subs.py"
mkdir -p "$HERE/stills" "$HERE/out"
node core/render/still.mjs "$HERE" 0 1 2.5 5.5 7 9.5 11 13.5 15.5 17.5 19.5 21 23.5 26 28 29.5 29.97 --size 1080x1920 --out "$HERE/stills" --prefix t_
echo "stills done — review them at full size and phone size before the proof render"
