#!/bin/sh
# Silicon Sagas Reel 46 - The MiniDisc (30 s, vertical 9:16, precise-mechanism).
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
node core/render/still.mjs "$HERE" 0 1.0 2.0 2.84 2.86 4.2 5.6 6.4 6.59 6.61 8.2 9.6 10.59 10.61 12.2 13.6 14.6 15.04 15.06 16.2 16.9 17.79 17.81 19.2 20.4 21.14 21.16 22.2 23.19 23.21 25.0 26.4 27.3 27.6 28.4 29.6 29.97 --size 1080x1920 --out "$HERE/stills" --prefix t_
echo "stills done"
