#!/bin/sh
# One-command build: Silicon Sagas — Yahoo Messenger: The Buzz That Ruled the 2000s
# 30.0 s · Native Vertical 9:16 (1080x1920) · 30 fps · en-US-BrianMultilingualNeural · -14 LUFS
# Usage:
#   sh films/ss-reel-yahoo-messenger/build.sh
#   SKIP_RENDER=1 sh films/ss-reel-yahoo-messenger/build.sh   (reuse CI-rendered out/video.mp4)
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$(cd "$HERE/../.." && pwd)}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
PY=${PY:-"$LIB/.venv/bin/python"}
NAME=ss-reel-yahoo-messenger
FPS=30
SIZE=1080x1920
WORKERS=${WORKERS:-2}
LEMO_ANGLE=${LEMO_ANGLE:-swiftshader}
export LEMO_ANGLE

cd "$LIB"
mkdir -p "$HERE/out" "$HERE/stills" "$HERE/vo" "$HERE/fonts" "$HERE/music"

# 1. Self-hosted OFL fonts (Instrument Sans & IBM Plex Mono)
if [ ! -f "$HERE/fonts/InstrumentSans.ttf" ] || [ ! -f "$HERE/fonts/IBMPlexMono-Medium.ttf" ]; then
  GF=https://github.com/google/fonts/raw/main/ofl
  curl -sfL -o "$HERE/fonts/InstrumentSans.ttf" "$GF/instrumentsans/InstrumentSans%5Bwdth,wght%5D.ttf"
  curl -sfL -o "$HERE/fonts/OFL-InstrumentSans.txt" "$GF/instrumentsans/OFL.txt"
  curl -sfL -o "$HERE/fonts/IBMPlexMono-Medium.ttf" "$GF/ibmplexmono/IBMPlexMono-Medium.ttf"
  curl -sfL -o "$HERE/fonts/IBMPlexMono-SemiBold.ttf" "$GF/ibmplexmono/IBMPlexMono-SemiBold.ttf"
  curl -sfL -o "$HERE/fonts/OFL-IBMPlexMono.txt" "$GF/ibmplexmono/OFL.txt"
fi

# 2. Required CC0 instrument packs
for pack in vcsl vsco2ce; do
  [ -d "core/audio/instruments/$pack" ] || sh tools/fetch.sh instruments "$pack"
done

# 3. Voice synthesis (en-US-BrianMultilingualNeural) + Whisper small.en verification + timeline
if [ "${VOICE:-0}" = "1" ] || [ ! -f "$HERE/vo/s07.wav" ]; then
  "$PY" core/tts/tts_zh.py "$HERE/vo/lines.json" "$HERE/vo" --voice en-US-BrianMultilingualNeural --rate +24%
fi
WHISPER_MODEL=small.en "$PY" core/tts/asr_check.py "$HERE/vo/lines.json" "$HERE/vo" --lang en
"$PY" "$HERE/audio/vo_timeline.py"
"$PY" core/render/srt.py "$HERE/out/cues_srt.json" "$HERE/subtitles_en.srt"

# 4. Geometry, events, camera speed, reading-time, and Facebook Reels safe-zone checks
node core/render/events.mjs "$HERE" --size "$SIZE" --q 'nogl=1' --out "$HERE/out/events.json"
node "$HERE/tools/camspeed.mjs" "$HERE/out/camspeed.json"
node core/render/readcheck.mjs "$HERE" --size "$SIZE" --q 'nogl=1' --step 0.05 > "$HERE/out/readcheck.txt" && echo "readcheck ok" || { tail -20 "$HERE/out/readcheck.txt"; exit 1; }
node "$HERE/tools/subcheck.mjs" "$HERE"

# 5. Original 120 BPM F-major score + procedural sensory foley + -16 LUFS pre-mix
"$PY" -I "$HERE/audio/compose.py"
"$PY" -I "$HERE/audio/foley.py"
"$PY" -I "$HERE/audio/mix.py"

# 6. Render 900 frames @ 1080x1920 30 fps (skip if SKIP_RENDER=1 and out/video.mp4 exists)
if [ "${SKIP_RENDER:-0}" != "1" ] || [ ! -f "$HERE/out/video.mp4" ]; then
  node core/render/video.mjs "$HERE" --size "$SIZE" --fps "$FPS" --workers "$WORKERS" --out "$HERE/out/video.mp4"
fi

# 7. Master mux to -14 LUFS (grain=0 for clean matte/vector tabletop cards)
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" "$FPS" 0

# 8. Streaming motion/NaN-tile/loop check & clean hero poster
"$PY" -I "$HERE/tools/motioncheck.py" "$HERE/$NAME.mp4"
node core/render/still.mjs "$HERE" 15.80 --size "$SIZE" --q 'nosub=1' --prefix poster_ --out "$HERE/out"
ffmpeg -v error -y -i "$HERE/out/poster_15.80.jpg" -q:v 2 "$HERE/poster.jpg"
echo "done: $HERE/$NAME.mp4"
