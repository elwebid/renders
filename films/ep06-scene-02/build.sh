#!/bin/sh
# One-command reproducible build for films/ep06-scene-02/ ("Western Lake Erie: Empty Water Ahead", 75.0 s, 1920x1080, 24 fps, -14 LUFS)
#   sh films/ep06-scene-02/build.sh             full local build
#   FETCH=1 sh films/ep06-scene-02/build.sh     re-fetch map tiles & rebuild terrain
#   VOICE=1 sh films/ep06-scene-02/build.sh     regenerate edge-tts narration before ASR check
#   CI_VIDEO=1 sh films/ep06-scene-02/build.sh  reuse pre-rendered out/video.mp4 from GitHub Actions
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$(cd "$HERE/../.." && pwd)}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
PY=${PY:-"$LIB/.venv/bin/python"}
NAME=ep06-scene-02
WORKERS=${WORKERS:-3}

cd "$LIB"
mkdir -p "$HERE/out/raw" "$HERE/stills" "$HERE/voice/wav" "$HERE/fonts" "$HERE/assets"

# 1. Public map data (AWS Terrain Tiles + EOX Sentinel-2 cloudless 2016 CC BY 4.0) & baked WNW shadows
if [ "${FETCH:-0}" = "1" ] || [ ! -f "$HERE/assets/height.bin" ]; then
  "$PY" -I "$HERE/tools/fetch.py" "$HERE"
  "$PY" -I "$HERE/tools/prep.py" "$HERE"
fi
if [ "${FETCH:-0}" = "1" ] || [ ! -f "$HERE/assets/wide_height.bin" ]; then
  "$PY" -I "$HERE/tools/fetch_wide.py" "$HERE"
  "$PY" -I "$HERE/tools/prep_wide.py" "$HERE"
fi
if [ "${FETCH:-0}" = "1" ] || [ ! -f "$HERE/assets/wide_shadow.png" ]; then
  "$PY" -I "$HERE/tools/bake.py" "$HERE"
fi

# 2. Fonts (Barlow Condensed, SIL OFL 1.1)
if [ ! -f "$HERE/fonts/BarlowCondensed-SemiBold.ttf" ]; then
  "$PY" -I "$HERE/tools/fonts.py" "$HERE"
fi

# 3. Narration: uses user-provided voice/user_vo.mp3 (fallback to edge-tts only if missing)
if [ ! -f "$HERE/voice/user_vo.mp3" ]; then
  if [ "${VOICE:-0}" = "1" ] || [ ! -f "$HERE/voice/wav/v11.wav" ]; then
    "$PY" core/tts/tts_zh.py "$HERE/voice/lines.json" "$HERE/voice/wav"
  fi
  WHISPER_MODEL=small.en "$PY" core/tts/asr_check.py "$HERE/voice/lines.json" "$HERE/voice/wav" --lang en
fi

# 4. Export timeline.json, external SRT (NO burned-in bottom captions), ensure CC0 sample packs exist
node "$HERE/tools/export_timeline.mjs"
"$PY" "$HERE/tools/make_srt.py" "$HERE/$NAME.srt"
"$PY" core/audio/sampler.py --need "$HERE/mix.py"

# 5. Reading-time check & events export
node core/render/events.mjs "$HERE" --q 'nogl=1'
node core/render/readcheck.mjs "$HERE" --q 'nogl=1' > "$HERE/out/readcheck.txt" && echo "readcheck ok" || { tail -20 "$HERE/out/readcheck.txt"; exit 1; }

# 6. Picture render (local or pre-fetched from GitHub Actions sharded render)
if [ "${CI_VIDEO:-0}" != "1" ] || [ ! -f "$HERE/out/video.mp4" ]; then
  LEMO_ANGLE=${LEMO_ANGLE:-swiftshader} node core/render/video.mjs "$HERE" --fps 24 --workers "$WORKERS" --out "$HERE/out/video.mp4"
fi

# 7. Original 80 BPM F-minor score/foley/voice mix + standalone mastered audio/ep06-scene-02.wav (-14 LUFS)
"$PY" "$HERE/mix.py"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" 24 1

# 8. Hero poster frame (Beat 5 signature daytime 240° SW heading vector over Lake Erie)
ffmpeg -v error -y -ss 31.5 -i "$HERE/$NAME.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
echo "done: $HERE/$NAME.mp4"
