#!/bin/sh
# One-command build: ep05-scene-02 — Flaw 1: Paper Model vs. Real World (Line-Art Cutaway · 90.0 s · 1920x1080 · 24 fps)
#   sh films/ep05-scene-02/build.sh              full local build
#   VOICE=1 sh films/ep05-scene-02/build.sh      regenerate edge-tts voice clips before ASR check
#   CI_VIDEO=1 sh films/ep05-scene-02/build.sh   reuse pre-rendered out/video.mp4 pulled from GitHub Actions sharded render
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$(cd "$HERE/../.." && pwd)}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
PY=${PY:-"$LIB/.venv/bin/python"}
NAME=ep05-scene-02
WORKERS=${WORKERS:-3}
LEMO_ANGLE=${LEMO_ANGLE:-swiftshader}
export LEMO_ANGLE

cd "$LIB"
mkdir -p "$HERE/out" "$HERE/stills" "$HERE/voice" "$HERE/fonts"

# 1. Self-hosted OFL 1.1 fonts (IBM Plex Sans & IBM Plex Mono)
if [ ! -f "$HERE/fonts/IBMPlexSans-VF.ttf" ] || [ ! -f "$HERE/fonts/IBMPlexMono-Medium.ttf" ]; then
  R=https://raw.githubusercontent.com/google/fonts/main/ofl
  curl -sfL -o "$HERE/fonts/IBMPlexSans-VF.ttf"      "$R/ibmplexsans/IBMPlexSans%5Bwdth,wght%5D.ttf"
  curl -sfL -o "$HERE/fonts/IBMPlexMono-Regular.ttf" "$R/ibmplexmono/IBMPlexMono-Regular.ttf"
  curl -sfL -o "$HERE/fonts/IBMPlexMono-Medium.ttf"  "$R/ibmplexmono/IBMPlexMono-Medium.ttf"
  curl -sfL -o "$HERE/fonts/OFL-IBMPlexSans.txt"     "$R/ibmplexsans/OFL.txt"
  curl -sfL -o "$HERE/fonts/OFL-IBMPlexMono.txt"     "$R/ibmplexmono/OFL.txt"
fi

# 2. CC0 sample libraries check (Karoryfer, VSCO 2 CE, VCSL)
"$PY" core/audio/sampler.py --need "$HERE/mix.py"

# 3. Voice synthesis (en-US-BrianMultilingualNeural, -4%) + Whisper small.en verification
if [ "${VOICE:-0}" = "1" ] || [ ! -f "$HERE/voice/v09b.wav" ]; then
  "$PY" core/tts/tts_zh.py "$HERE/voice/lines.json" "$HERE/voice" --voice en-US-BrianMultilingualNeural --rate -4%
fi
WHISPER_MODEL=small.en "$PY" core/tts/asr_check.py "$HERE/voice/lines.json" "$HERE/voice" --lang en

# 4. Single-source timeline (exact 0.600 s pause at "..."), English SRT, readcheck, and foley events
python3 "$HERE/tools/timeline.py"
node core/render/readcheck.mjs "$HERE" --q 'nogl=1' --step 0.1 > "$HERE/out/readcheck.txt" && echo "readcheck ok" || { tail -20 "$HERE/out/readcheck.txt"; exit 1; }
node core/render/events.mjs "$HERE" --q 'nogl=1'

# 5. Picture render (local or pre-fetched from GitHub Actions sharded render)
if [ "${CI_VIDEO:-0}" != "1" ] || [ ! -f "$HERE/out/video.mp4" ]; then
  node core/render/video.mjs "$HERE" --fps 24 --workers "$WORKERS" --out "$HERE/out/video.mp4"
fi

# 6. Original 90 bpm F-minor score + procedural foley + narration mix & two-pass -14 LUFS master (grain=0 per STYLE.md)
"$PY" "$HERE/mix.py" "$HERE/out/mix.wav"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" 24 0

# 7. Clean hero poster frame (Key Bridge 984 ft vs 200 ft comparison at 63.0 s, without subtitles)
node core/render/still.mjs "$HERE" 63.0 --q 'subs=0' --prefix poster_ --out "$HERE/out"
cp "$HERE/out/poster_63.0.jpg" "$HERE/poster.jpg"

# 8. Final-mix speech intelligibility verification
"$PY" "$HERE/tools/final_asr.py" "$HERE/$NAME.mp4"
echo "done: $HERE/$NAME.mp4"
