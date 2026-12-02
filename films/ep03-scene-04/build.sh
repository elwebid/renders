#!/bin/sh
# One-command build: The Missing Record · Boeing Renton Assembly Line (NTSB AIR-25-04)
# Archive Light Table · 85.0 s · 1920x1080 · 24 fps · -14 LUFS
# Usage:
#   sh films/ep03-scene-04/build.sh              full local build
#   CI_VIDEO=1 sh films/ep03-scene-04/build.sh   reuse pre-rendered out/video.mp4 from GitHub Actions sharded render
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$(cd "$HERE/../.." && pwd)}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
PY="$LIB/.venv/bin/python"
PDF_PY=${PDF_PY:-"$LIB/films/ep02-scene-02/.venv/bin/python"}
export LEMO_ANGLE=${LEMO_ANGLE:-swiftshader}
NAME=ep03-scene-04
cd "$LIB"

mkdir -p "$HERE/out" "$HERE/stills" "$HERE/fonts" "$HERE/assets/raw" "$HERE/assets/tex"

# 1. Self-hosted OFL fonts & required CC0 sample libraries
if [ "${FETCH:-0}" = "1" ] || [ ! -f "$HERE/fonts/IBMPlexMono-700.woff2" ]; then
  "$PY" -I "$HERE/tools/fonts.py" "$HERE"
fi
"$PY" core/audio/sampler.py --need "$HERE/mix.py"

# 2. Official NTSB AIR-25-04 PDF & archival textures / masks / 2.5D Row 26 cabin layers / boxes.json
if [ "${FETCH:-0}" = "1" ] || [ ! -f "$HERE/assets/raw/AIR2504.pdf" ]; then
  curl -sSL -A "Mozilla/5.0" -o "$HERE/assets/raw/AIR2504.pdf" "https://www.ntsb.gov/investigations/AccidentReports/Reports/AIR2504.pdf"
fi
if [ "${FETCH:-0}" = "1" ] || [ ! -f "$HERE/assets/tex/boxes.json" ]; then
  "$PDF_PY" "$HERE/tools/prep.py" "$HERE"
fi

# 3. Voiceover (en-US-BrianMultilingualNeural, -4%/-5%, exact 0.600 s pause at "...") + Whisper ASR check + timeline
node "$HERE/tools/export.mjs" "$HERE" > /dev/null || true
if [ "${VOICE:-0}" = "1" ] || [ ! -f "$HERE/voice/out/v13.wav" ]; then
  "$PY" core/tts/tts_zh.py "$HERE/voice/lines.json" "$HERE/voice/out"
fi
WHISPER_MODEL=small.en "$PY" core/tts/asr_check.py "$HERE/voice/lines.json" "$HERE/voice/out" --lang en
node "$HERE/tools/export.mjs" "$HERE"
node "$HERE/tools/cuecheck.mjs" "$HERE"

# 4. Events export, subtitle width check & reading-time check
node core/render/events.mjs "$HERE"
node "$HERE/tools/subcheck.mjs" "$HERE"
node core/render/readcheck.mjs "$HERE" > "$HERE/out/readcheck.txt" && echo "readcheck ok" || { tail -25 "$HERE/out/readcheck.txt"; exit 1; }

# 5. Picture render (local or GitHub Actions sharded render via CI_VIDEO=1)
if [ "${CI_VIDEO:-0}" != "1" ] || [ ! -f "$HERE/out/video.mp4" ]; then
  node core/render/video.mjs "$HERE" --fps 24 --workers "${WORKERS:-4}" --out "$HERE/out/video.mp4"
fi

# 6. Original score/foley/beds/voice mix + two-pass -14 LUFS master mux (subtle studio grain=1) + .srt
"$PY" "$HERE/mix.py"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" 24 1
"$PY" core/render/srt.py "$HERE/out/cues_srt.json" "$HERE/subtitles_en.srt"

# 7. Poster frame (RED STAMP NO REMOVAL RECORD without subtitles) & style frame (2.5D Row 26 sidewall reveal)
node core/render/still.mjs "$HERE" 42.5 67.4 --q nosubs=1 --prefix pf_ --out "$HERE/out"
cp "$HERE/out/pf_42.5.jpg" "$HERE/poster.jpg"
cp "$HERE/out/pf_67.4.jpg" "$HERE/stills/styleframe.jpg"
echo "done: $HERE/$NAME.mp4"
