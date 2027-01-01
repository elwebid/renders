#!/bin/sh
# Silicon Sagas Reel 44 - Answering machine (30 s, vertical 9:16, pop-art).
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
node core/render/still.mjs "$HERE" 0 1.0 2.0 2.84 2.86 4.2 5.6 6.54 6.56 8.2 9.0 9.84 9.86 11.0 12.4 13.14 13.16 14.8 16.0 16.74 16.76 18.4 19.8 20.8 21.14 21.16 22.2 23.19 23.21 24.6 25.8 26.8 27.89 27.91 28.4 29.6 29.97 --size 1080x1920 --out "$HERE/stills" --prefix t_
echo "stills done"
