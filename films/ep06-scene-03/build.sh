#!/bin/sh
# One-command reproducible build for films/ep06-scene-03/ ("Hidden by Design: The SeaTrac SP-48", 60.000 s, 1920x1080, 24 fps, -14 LUFS)
#   sh films/ep06-scene-03/build.sh             full local build
#   CI_VIDEO=1 sh films/ep06-scene-03/build.sh  reuse pre-rendered out/video.mp4 pulled from GitHub Actions sharded render
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$(cd "$HERE/../.." && pwd)}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
PY=${PY:-"$LIB/.venv/bin/python"}
NAME=ep06-scene-03
WORKERS=${WORKERS:-3}

cd "$LIB"
mkdir -p "$HERE/out" "$HERE/stills" "$HERE/voice" "$HERE/fonts" "$HERE/assets"

# 1. Single-source timeline.json + external SRT (NO burned-in bottom captions) + sample packs check
node "$HERE/tools/export_timeline.mjs"
"$PY" "$HERE/tools/make_srt.py" "$HERE/$NAME.srt"
"$PY" core/audio/sampler.py --need "$HERE/mix.py"

# 2. Reading-time verification & foley events export
node core/render/readcheck.mjs "$HERE" --q 'nogl=1' --step 0.1 > "$HERE/out/readcheck.txt" && echo "readcheck ok" || { tail -25 "$HERE/out/readcheck.txt"; exit 1; }
node core/render/events.mjs "$HERE" --q 'nogl=1'

# 3. Picture render (local or pre-fetched from GitHub Actions sharded render)
if [ "${CI_VIDEO:-0}" != "1" ] || [ ! -f "$HERE/out/video.mp4" ]; then
  LEMO_ANGLE=${LEMO_ANGLE:-swiftshader} node core/render/video.mjs "$HERE" --fps 24 --workers "$WORKERS" --out "$HERE/out/video.mp4"
fi

# 4. Original 100 BPM D-minor score/foley/voice mix + standalone mastered audio/ep06-scene-03.wav (-14 LUFS)
"$PY" "$HERE/mix.py"
# grain = 0 per styles/hardcore-info/STYLE.md §5 (crisp line-art cutaway on warm paper)
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" 24 0

# 5. Hero poster frame (B6 3-ft wave cutaway + real Lake Erie chop photo OR B8 shadow/power cutaway -> t=31.5 s)
ffmpeg -v error -y -ss 31.5 -i "$HERE/$NAME.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
echo "done: $HERE/$NAME.mp4"
