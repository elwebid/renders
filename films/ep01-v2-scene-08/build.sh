#!/bin/sh
# One-command build: The Missing Red Line (ep01-v2-scene-08 · Archive Light Table · 90.0 s · 1920x1080 · 24 fps)
# Usage: sh films/ep01-v2-scene-08/build.sh
#        FETCH=1 sh films/ep01-v2-scene-08/build.sh   (re-download fonts & NASA MODIS plate)
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$(cd "$HERE/../.." && pwd)}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
PY=${PY:-"$LIB/.venv/bin/python"}
NAME=ep01-v2-scene-08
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

# 3. Public-domain NASA MODIS plate + backlit forensic archival textures
if [ "${FETCH:-0}" = "1" ] || [ ! -f "$HERE/assets/tex/doc4_gzplate.jpg" ] || [ ! -f "$HERE/assets/tex/p1_sea.jpg" ]; then
  UA="LemoOpuscar/1.0 (https://github.com/lemomo-ai/lemo-opuscar)"
  [ -f "$HERE/assets/raw/tyrrhenian_modis.jpg" ] || curl -sfL -A "$UA" -o "$HERE/assets/raw/tyrrhenian_modis.jpg" "https://upload.wikimedia.org/wikipedia/commons/e/e7/Tyrrhenian_Sea_%28MODIS_2020-07-01%29.jpg"
  "$PY" -I "$HERE/tools/prep.py" "$HERE"
fi

# 4. Narration synthesis (en-US-BrianMultilingualNeural, -4%) + Whisper small.en check
if [ "${VOICE:-0}" = "1" ] || [ ! -f "$HERE/voice/out/v06.wav" ]; then
  "$PY" core/tts/tts_zh.py "$HERE/voice/lines.json" "$HERE/voice/out" --voice en-US-BrianMultilingualNeural --rate -4%
fi
WHISPER_MODEL=small.en "$PY" core/tts/asr_check.py "$HERE/voice/lines.json" "$HERE/voice/out" --lang en

# 5. Timeline export, .srt companion subtitles, cue grid, subtitle width, readcheck, sound events
node "$HERE/tools/export.mjs" "$HERE"
"$PY" core/render/srt.py "$HERE/out/cues_srt.json" "$HERE/subtitles_en.srt"
node "$HERE/tools/cuecheck.mjs" "$HERE"
node "$HERE/tools/subcheck.mjs" "$HERE"
node core/render/readcheck.mjs "$HERE" --q 'nogl=1' --step 0.25 > "$HERE/out/readcheck.txt" && echo "readcheck ok" || { grep BAD "$HERE/out/readcheck.txt"; exit 1; }
node core/render/events.mjs "$HERE" --q 'nogl=1'

# 6. Original score + procedural foley + ambience beds + narration mix
"$PY" "$HERE/mix.py" "$HERE/out/mix.wav"

# 7. Render 90.0 s 1920x1080 24 fps picture (2160 frames)
if [ "${SKIP_VIDEO:-0}" != "1" ] || [ ! -f "$HERE/out/video.mp4" ]; then
  node core/render/video.mjs "$HERE" --fps 24 --workers "$WORKERS" --out "$HERE/out/video.mp4"
fi

# 8. Master to -14 LUFS (subtle grain=1 polish matching Archive Light Table)
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" 24 1

# 9. Clean signature poster frame (GZ curve collapse + >63 kt breach, no subtitles)
node core/render/still.mjs "$HERE" 62.5 --q 'nosubs=1' --prefix poster_ --out "$HERE/out" > /dev/null
ffmpeg -v error -y -i "$HERE/out/poster_62.5.jpg" -q:v 2 "$HERE/poster.jpg"

echo "done: $HERE/$NAME.mp4"
