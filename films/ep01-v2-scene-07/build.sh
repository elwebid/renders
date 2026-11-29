#!/bin/sh
# One-command build: S/Y Bayesian · Knockdown, Flooding & Liferaft Mechanics (ep01-v2-scene-07 · Color-Coded Mechanism · 65.0 s · 1920x1080 · 24 fps)
# Usage: sh films/ep01-v2-scene-07/build.sh
#        SKIP_VIDEO=1 sh films/ep01-v2-scene-07/build.sh   (reuse out/video.mp4, e.g. from gh-actions-render)
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$(cd "$HERE/../.." && pwd)}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
PY=${PY:-"$LIB/.venv/bin/python"}
NAME=ep01-v2-scene-07
WORKERS=${WORKERS:-2}
LEMO_ANGLE=${LEMO_ANGLE:-swiftshader}
export LEMO_ANGLE

cd "$LIB"
mkdir -p "$HERE/out" "$HERE/stills" "$HERE/voice" "$HERE/fonts"

# 1. Self-hosted OFL fonts (Inter & IBM Plex Mono)
F="$HERE/fonts"; G=https://github.com/google/fonts/raw/main/ofl
[ -f "$F/Inter-VF.ttf" ] || curl -sfL -o "$F/Inter-VF.ttf" "$G/inter/Inter%5Bopsz,wght%5D.ttf"
[ -f "$F/IBMPlexMono-Medium.ttf" ] || curl -sfL -o "$F/IBMPlexMono-Medium.ttf" "$G/ibmplexmono/IBMPlexMono-Medium.ttf"
[ -f "$F/IBMPlexMono-Regular.ttf" ] || curl -sfL -o "$F/IBMPlexMono-Regular.ttf" "$G/ibmplexmono/IBMPlexMono-Regular.ttf"

# 2. Sample libraries (all CC0 1.0: VSCO 2 CE, VCSL, FreePats)
for l in vsco2ce vcsl freepats; do
  [ -d "core/audio/instruments/$l" ] || sh tools/fetch.sh instruments "$l"
done

# 3. Narration synthesis (en-US-BrianMultilingualNeural, -4%) + Whisper verification
if [ "${VOICE:-0}" = "1" ] || [ ! -f "$HERE/voice/v06.wav" ]; then
  "$PY" core/tts/tts_zh.py "$HERE/voice/lines.json" "$HERE/voice" --voice en-US-BrianMultilingualNeural --rate -4%
fi
WHISPER_MODEL=small.en "$PY" core/tts/asr_check.py "$HERE/voice/lines.json" "$HERE/voice" --lang en

# 4. Export timeline sound events + readcheck
node core/render/events.mjs "$HERE" --q 'nogl=1'
node core/render/readcheck.mjs "$HERE" --q 'nogl=1' --step 0.25 > "$HERE/out/readcheck.txt" && echo "readcheck ok"

# 5. Original score + mechanical foley + narration mix + English subtitles (.srt)
"$PY" "$HERE/mix.py" "$HERE/out/mix.wav"
"$PY" core/render/srt.py "$HERE/out/cues.json" "$HERE/subtitles_en.srt"

# 6. Render 65.0 s 1920x1080 24 fps picture (1560 frames; skipped if SKIP_VIDEO=1 and out/video.mp4 exists)
if [ "${SKIP_VIDEO:-0}" != "1" ] || [ ! -f "$HERE/out/video.mp4" ]; then
  node core/render/video.mjs "$HERE" --fps 24 --workers "$WORKERS" --out "$HERE/out/video.mp4"
fi

# 7. Master to -14 LUFS (grain = 0 strictly per Color-Coded Mechanism STYLE.md §5)
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" 24 0

# 8. Clean signature poster frame (73° vanishing-stability comparison elevation at 26.0 s, without subtitles)
node core/render/still.mjs "$HERE" 26.0 --q 'nosubs=1' --prefix poster_ --out "$HERE/out"
cp "$HERE/out/poster_26.0.jpg" "$HERE/poster.jpg"

echo "done: $HERE/$NAME.mp4"
