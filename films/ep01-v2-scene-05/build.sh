#!/bin/sh
# One-command build: The Unforecast Downburst (ep01-v2-scene-05 · Archive Light Table · 70.0 s · 1920x1080 · 24 fps)
# Usage: sh films/ep01-v2-scene-05/build.sh
#        FETCH=1 sh films/ep01-v2-scene-05/build.sh   (re-download fonts & NASA/NOAA plates)
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$(cd "$HERE/../.." && pwd)}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
PY=${PY:-"$LIB/.venv/bin/python"}
NAME=ep01-v2-scene-05
WORKERS=${WORKERS:-4}
LEMO_ANGLE=${LEMO_ANGLE:-swiftshader}
export LEMO_ANGLE

cd "$LIB"
mkdir -p "$HERE/out" "$HERE/stills" "$HERE/voice/out" "$HERE/fonts" "$HERE/assets/raw" "$HERE/assets/tex"

# 1. Self-hosted OFL fonts (IBM Plex Mono, IBM Plex Sans, Source Serif 4)
if [ "${FETCH:-0}" = "1" ] || [ ! -f "$HERE/fonts/IBMPlexMono-400.woff2" ] || [ ! -f "$HERE/fonts/SourceSerif4-600.woff2" ]; then
  "$PY" -I "$HERE/tools/fonts.py" "$HERE"
fi

# 2. Sample libraries check (all CC0 1.0: VSCO 2 CE, VCSL, FreePats)
for l in vsco2ce vcsl freepats; do
  [ -d "core/audio/instruments/$l" ] || sh tools/fetch.sh instruments "$l"
done

# 3. Public-domain NASA MODIS & NOAA Photo Library plates + archival textures
if [ "${FETCH:-0}" = "1" ] || [ ! -f "$HERE/assets/tex/p4_downburst.jpg" ] || [ ! -f "$HERE/assets/tex/doc1_bulletin.jpg" ]; then
  UA="LemoOpuscar/1.0 (https://github.com/lemomo-ai/lemo-opuscar)"
  [ -f "$HERE/assets/raw/tyrrhenian_modis.jpg" ] || curl -sfL -A "$UA" -o "$HERE/assets/raw/tyrrhenian_modis.jpg" "https://upload.wikimedia.org/wikipedia/commons/e/e7/Tyrrhenian_Sea_%28MODIS_2020-07-01%29.jpg"
  [ -f "$HERE/assets/raw/hurricane_modis.jpg" ]  || curl -sfL -A "$UA" -o "$HERE/assets/raw/hurricane_modis.jpg"  "https://upload.wikimedia.org/wikipedia/commons/c/c1/Hurricane_Beryl_Savages_the_Grenadines_%28MODIS_2024-07-02%29.jpg"
  [ -f "$HERE/assets/raw/wea02191_noaa.jpg" ]    || curl -sfL -A "$UA" -o "$HERE/assets/raw/wea02191_noaa.jpg"    "https://upload.wikimedia.org/wikipedia/commons/d/d5/Wea02191_-_Flickr_-_NOAA_Photo_Library.jpg"
  "$PY" -I "$HERE/tools/prep.py" "$HERE"
fi

# 4. Narration synthesis (en-US-BrianMultilingualNeural, -4%) + Whisper small.en verification
if [ "${VOICE:-0}" = "1" ] || [ ! -f "$HERE/voice/out/v05.wav" ]; then
  "$PY" core/tts/tts_zh.py "$HERE/voice/lines.json" "$HERE/voice/out" --voice en-US-BrianMultilingualNeural --rate -4%
fi
WHISPER_MODEL=small.en "$PY" core/tts/asr_check.py "$HERE/voice/lines.json" "$HERE/voice/out" --lang en

# 5. Export timeline, subtitles (.srt), cue grid, subtitle widths, readcheck, and sound events
node "$HERE/tools/export.mjs" "$HERE"
"$PY" core/render/srt.py "$HERE/out/cues_srt.json" "$HERE/subtitles_en.srt"
node "$HERE/tools/cuecheck.mjs" "$HERE"
node "$HERE/tools/subcheck.mjs" "$HERE"
node core/render/readcheck.mjs "$HERE" --q 'nogl=1' --step 0.2 > "$HERE/out/readcheck.txt" && echo "readcheck ok" || { grep BAD "$HERE/out/readcheck.txt"; exit 1; }
node core/render/events.mjs "$HERE" --q 'nogl=1'

# 6. Original score + procedural foley + ambience beds + narration mix
"$PY" "$HERE/mix.py" "$HERE/out/mix.wav"

# 7. Render 70.0 s 1920x1080 24 fps picture (1680 frames)
if [ "${SKIP_VIDEO:-0}" != "1" ] || [ ! -f "$HERE/out/video.mp4" ]; then
  node core/render/video.mjs "$HERE" --fps 24 --workers "$WORKERS" --out "$HERE/out/video.mp4"
fi

# 8. Master to -14 LUFS (grain=1 subtle filmic polish matching Archive Light Table demo)
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" 24 1

# 9. Clean signature poster frame (marine downburst photograph space with 3-stage outflow vectors, no subtitles)
node core/render/still.mjs "$HERE" 48.2 --q 'nosubs=1' --prefix poster_ --out "$HERE/out" > /dev/null
ffmpeg -v error -y -i "$HERE/out/poster_48.2.jpg" -q:v 2 "$HERE/poster.jpg"

echo "done: $HERE/$NAME.mp4"
