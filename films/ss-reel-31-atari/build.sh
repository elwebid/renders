#!/bin/sh
# Silicon Sagas Reel 31 - Atari (30 s, vertical 9:16, pop-art).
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
node core/render/still.mjs "$HERE" 0 1.0 2.0 4.4 5.8 7.6 8.6 10.6 11.7 13.8 14.8 17.4 18.8 19.4 20.5 22.6 24.2 26.2 27.4 28.6 29.6 29.97 --size 1080x1920 --out "$HERE/stills" --prefix t_
echo "stills done — review them at full size and phone size before dispatch"
