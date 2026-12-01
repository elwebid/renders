#!/bin/sh
# One-command build: Short 01 — Bayesian's Bare Mast (Line-Art Cutaway · 38.0 s · 1080×1920 9:16 · 24 fps)
# Usage: sh films/short-01-bayesian-mast/build.sh
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$(cd "$HERE/../.." && pwd)}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
PY=${PY:-"$LIB/.venv/bin/python"}
NAME=short-01-bayesian-mast
WORKERS=${WORKERS:-3}
LEMO_ANGLE=${LEMO_ANGLE:-swiftshader}
export LEMO_ANGLE

cd "$LIB"
mkdir -p "$HERE/out" "$HERE/stills" "$HERE/voice" "$HERE/fonts"

# 1. Self-hosted OFL fonts (IBM Plex Sans & IBM Plex Mono)
if [ ! -f "$HERE/fonts/IBMPlexSans-VF.ttf" ] || [ ! -f "$HERE/fonts/IBMPlexMono-Medium.ttf" ]; then
  R=https://raw.githubusercontent.com/google/fonts/main/ofl
  curl -sfL -o "$HERE/fonts/IBMPlexSans-VF.ttf" "$R/ibmplexsans/IBMPlexSans%5Bwdth,wght%5D.ttf"
  curl -sfL -o "$HERE/fonts/IBMPlexMono-Regular.ttf" "$R/ibmplexmono/IBMPlexMono-Regular.ttf"
  curl -sfL -o "$HERE/fonts/IBMPlexMono-Medium.ttf" "$R/ibmplexmono/IBMPlexMono-Medium.ttf"
fi

# 2. Sample libraries check (VCSL, VSCO 2 CE, Karoryfer)
for l in vcsl vsco2ce karoryfer; do
  [ -d "core/audio/instruments/$l" ] || sh tools/fetch.sh instruments "$l"
done

# 3. Voice synthesis (en-US-BrianMultilingualNeural, +10%) + Whisper small.en verification
if [ "${VOICE:-0}" = "1" ] || [ ! -f "$HERE/voice/v06.wav" ]; then
  "$PY" core/tts/tts_zh.py "$HERE/voice/lines.json" "$HERE/voice" --voice en-US-BrianMultilingualNeural --rate +10%
fi
WHISPER_MODEL=small.en "$PY" core/tts/asr_check.py "$HERE/voice/lines.json" "$HERE/voice" --lang en

# 4. Timeline, subtitles (.srt), readcheck, and foley event export
python3 "$HERE/tools/timeline.py"
node core/render/readcheck.mjs "$HERE" --size 1080x1920 --q 'nogl=1' --step 0.1 > "$HERE/out/readcheck.txt" && echo "readcheck ok" || { tail -20 "$HERE/out/readcheck.txt"; exit 1; }
node core/render/events.mjs "$HERE" --size 1080x1920 --q 'nogl=1'

# 5. Score + procedural foley + Brian narration mix
"$PY" "$HERE/mix.py" "$HERE/out/mix.wav"

# 6. Render 38.0 s 1080×1920 24fps vertical video + master to -14 LUFS (grain=0 per STYLE.md)
node core/render/video.mjs "$HERE" --size 1080x1920 --fps 24 --workers "$WORKERS" --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" 24 0

# 7. Clean hero poster frame (Beat 2A 237-ft mast vs 20-story building without subtitles)
node core/render/still.mjs "$HERE" 12.0 --size 1080x1920 --q 'subs=0' --prefix poster_ --out "$HERE/out"
cp "$HERE/out/poster_12.0.jpg" "$HERE/poster.jpg"

echo "done: $HERE/$NAME.mp4"
