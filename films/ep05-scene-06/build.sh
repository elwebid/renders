#!/bin/sh
# One-command build: Three Links · Four Closed Reports (ep05-scene-06)
# Archive Light Table · 60.000 s · 1920x1080 · 24 fps · -14 LUFS
# Usage:
#   sh films/ep05-scene-06/build.sh              full local build
#   CI_VIDEO=1 sh films/ep05-scene-06/build.sh   reuse pre-rendered out/video.mp4 from GitHub Actions sharded render
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$(cd "$HERE/../.." && pwd)}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
PY="$LIB/.venv/bin/python"
PDF_PY=${PDF_PY:-"$LIB/films/ep04-scene-02/.venv/bin/python"}
export LEMO_ANGLE=${LEMO_ANGLE:-swiftshader}
NAME=ep05-scene-06
cd "$LIB"

mkdir -p "$HERE/out" "$HERE/stills" "$HERE/fonts" "$HERE/assets/tex" "$HERE/voice/out"

# 1. Self-hosted OFL fonts & installed CC0 sample packs check
if [ "${FETCH:-0}" = "1" ] || [ ! -f "$HERE/fonts/IBMPlexMono-700.woff2" ]; then
  "$PY" -I "$HERE/tools/fonts.py" "$HERE"
fi
"$PY" core/audio/sampler.py --need "$HERE/mix.py"

# 2. Archival textures & exact PyMuPDF boxes
if [ "${FETCH:-0}" = "1" ] || [ ! -f "$HERE/assets/tex/boxes.json" ]; then
  "$PDF_PY" "$HERE/tools/prep.py" "$HERE"
fi

# 3. Narration synthesis (en-US-BrianMultilingualNeural, -5%) + Whisper ASR check + timeline
node "$HERE/tools/export.mjs" "$HERE" > /dev/null || true
if [ "${VOICE:-0}" = "1" ] || [ ! -f "$HERE/voice/out/v07.wav" ]; then
  "$PY" core/tts/tts_zh.py "$HERE/voice/lines.json" "$HERE/voice/out"
fi
WHISPER_MODEL=small.en "$PY" core/tts/asr_check.py "$HERE/voice/lines.json" "$HERE/voice/out" --lang en
node "$HERE/tools/export.mjs" "$HERE"
node "$HERE/tools/cuecheck.mjs" "$HERE"
"$PY" core/render/srt.py "$HERE/out/cues_srt.json" "$HERE/subtitles_en.srt"

# 4. Events export, subtitle width check & reading-time check
node core/render/events.mjs "$HERE" --q 'nogl=1'
node "$HERE/tools/subcheck.mjs" "$HERE"
node core/render/readcheck.mjs "$HERE" --q 'nogl=1' --step 0.25 > "$HERE/out/readcheck.txt" && echo "readcheck ok" || { tail -25 "$HERE/out/readcheck.txt"; exit 1; }

# 5. Picture render (local or GitHub Actions sharded render via CI_VIDEO=1)
if [ "${CI_VIDEO:-0}" != "1" ] || [ ! -f "$HERE/out/video.mp4" ]; then
  node core/render/video.mjs "$HERE" --fps 24 --workers "${WORKERS:-4}" --out "$HERE/out/video.mp4"
fi

# 6. Original 80 BPM score/foley/beds/voice mix + two-pass -14 LUFS master mux (subtle grain=1)
"$PY" "$HERE/mix.py"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" 24 1

# 7. Clean poster (12/12 convergence at 43.5 s) & signature broken-link style frame (50.25 s)
node core/render/still.mjs "$HERE" 43.5 50.25 --q 'nosubs=1' --prefix pf_ --out "$HERE/out"
cp "$HERE/out/pf_43.5.jpg" "$HERE/poster.jpg"
cp "$HERE/out/pf_50.25.jpg" "$HERE/stills/styleframe.jpg"
echo "done: $HERE/$NAME.mp4"
