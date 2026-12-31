#!/bin/sh
# Silicon Sagas Reel 41 - Furby (30 s, vertical 9:16, pop-art).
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
node core/render/still.mjs "$HERE" 0 1.0 2.0 2.64 2.66 5.0 6.8 7.04 7.06 9.8 11.0 11.24 11.26 13.2 14.54 14.56 16.2 17.54 17.56 19.8 20.9 21.14 21.16 22.2 23.19 23.21 24.6 26.8 27.3 27.89 27.91 28.4 29.6 29.97 --size 1080x1920 --out "$HERE/stills" --prefix t_
echo "stills done — review them at full size and phone size before dispatch"
