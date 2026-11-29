#!/bin/sh
# One-command build: Bare-Pole Stability · S/Y Bayesian (ep01-v2-scene-04 · Exploded Teardown · 75.0 s · 1920x1080 · 24 fps)
# Usage: sh films/ep01-v2-scene-04/build.sh
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$(cd "$HERE/../.." && pwd)}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
PY=${PY:-"$LIB/.venv/bin/python"}
NAME=ep01-v2-scene-04
WORKERS=${WORKERS:-4}
LEMO_ANGLE=${LEMO_ANGLE:-swiftshader}
export LEMO_ANGLE

cd "$LIB"
mkdir -p "$HERE/out" "$HERE/stills" "$HERE/voice" "$HERE/fonts"

# 1. Self-hosted OFL fonts (Inter & JetBrains Mono)
if [ ! -f "$HERE/fonts/Inter.ttf" ] || [ ! -f "$HERE/fonts/JetBrainsMono.ttf" ]; then
  GF="https://github.com/google/fonts/raw/main/ofl"
  curl -sfL -o "$HERE/fonts/Inter.ttf" "$GF/inter/Inter%5Bopsz,wght%5D.ttf"
  curl -sfL -o "$HERE/fonts/OFL-inter.txt" "$GF/inter/OFL.txt"
  curl -sfL -o "$HERE/fonts/JetBrainsMono.ttf" "$GF/jetbrainsmono/JetBrainsMono%5Bwght%5D.ttf"
  curl -sfL -o "$HERE/fonts/OFL-jetbrainsmono.txt" "$GF/jetbrainsmono/OFL.txt"
fi

# 2. Sample libraries check (VCSL, FreePats, VSCO 2 CE)
for l in vcsl freepats vsco2ce; do
  [ -d "core/audio/instruments/$l" ] || sh tools/fetch.sh instruments "$l"
done

# 3. Voice synthesis (en-US-BrianMultilingualNeural, -4%) + Whisper small.en verification
if [ "${VOICE:-0}" = "1" ] || [ ! -f "$HERE/voice/v06.wav" ]; then
  "$PY" core/tts/tts_zh.py "$HERE/voice/lines.json" "$HERE/voice" --voice en-US-BrianMultilingualNeural --rate -4%
fi
WHISPER_MODEL=small.en "$PY" core/tts/asr_check.py "$HERE/voice/lines.json" "$HERE/voice" --lang en

# 4. Timeline, subtitles (.srt), width check, readcheck, and foley event export
node "$HERE/tools/export.mjs" "$HERE"
"$PY" core/render/srt.py "$HERE/out/cues_srt.json" "$HERE/subtitles_en.srt"
node "$HERE/tools/subcheck.mjs" "$HERE"
node core/render/readcheck.mjs "$HERE" --q 'nogl=1' --step 0.1 > "$HERE/out/readcheck.txt" && echo "readcheck ok" || { tail -20 "$HERE/out/readcheck.txt"; exit 1; }
node core/render/events.mjs "$HERE" --q 'nogl=1'

# 5. Score + procedural foley + narration mix
"$PY" "$HERE/mix.py" "$HERE/out/mix.wav"

# 6. Render 75.0 s 1920x1080 24 fps picture (skipped if SKIP_VIDEO=1 and out/video.mp4 already exists)
if [ "${SKIP_VIDEO:-0}" != "1" ] || [ ! -f "$HERE/out/video.mp4" ]; then
  node core/render/video.mjs "$HERE" --fps 24 --workers "$WORKERS" --out "$HERE/out/video.mp4"
fi

# 7. Master to -14 LUFS (grain=1 subtle filmic polish matching teardown demo)
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" 24 1

# 8. Clean signature poster frame (exploded 6-assembly vertical stack at 22.50 s, without subtitles)
node core/render/still.mjs "$HERE" 22.5 --q 'nosub=1' --prefix poster_ --out "$HERE/out"
ffmpeg -v error -y -i "$HERE/out/poster_22.5.jpg" -q:v 2 "$HERE/poster.jpg"

# 9. Final mastered MP4 verification (picture motion/NaN check + final mix speech check)
"$PY" -I "$LIB/styles/teardown/demo/tools/motioncheck.py" "$HERE/$NAME.mp4"
"$PY" "$HERE/tools/final_asr.py" "$HERE/$NAME.mp4"
echo "done: $HERE/$NAME.mp4"
