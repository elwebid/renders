#!/bin/sh
# Silicon Sagas Reel 10 — The pager (30 s, vertical 9:16).
# Local steps only: score -> words -> events -> mix -> subs -> stills.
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
node core/render/still.mjs "$HERE" 0 1 2.5 4.5 5.8 7 9 11.5 12.4 14.5 15.8 17.5 18.8 19.8 21.5 24 25.3 26.8 27.9 29 29.97 --size 1080x1920 --out "$HERE/stills" --prefix t_
echo "stills done — review them at full size and phone size before the proof render"
