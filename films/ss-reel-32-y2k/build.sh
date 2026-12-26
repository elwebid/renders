#!/bin/sh
# Silicon Sagas Reel 32 — Y2K (30 s, vertical 9:16, instruction-manual).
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
node core/render/still.mjs "$HERE" 0 1.0 2.0 4.2 5.6 6.6 8.2 9.6 10.4 11.8 13.0 13.7 15.2 16.6 17.3 18.8 20.4 20.8 22.0 23.6 24.2 25.6 27.0 27.5 28.4 29.6 29.97 --size 1080x1920 --out "$HERE/stills" --prefix t_
echo "stills done"
