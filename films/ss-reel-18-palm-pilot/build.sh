#!/bin/sh
# Silicon Sagas Reel 18 — The Palm Pilot (30 s, vertical 9:16, instruction-manual).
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
node core/render/still.mjs "$HERE" 0 1.0 2.6 5.2 6.4 9.0 11.4 14.2 15.5 17.6 18.8 21.2 22.8 25.6 27.4 29.2 29.97 --size 1080x1920 --out "$HERE/stills" --prefix t_
echo "stills done"
