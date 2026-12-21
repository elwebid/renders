#!/bin/sh
# One-command build for Episode 5, Scene 7: "The Presence of Margin" (34.50 s, 1920x1080, 24 fps, -14 LUFS)
#   sh build.sh              full local build (fonts -> voice -> ASR -> timeline -> SRT -> readcheck -> events -> video -> mix -> mux -> poster)
#   VOICE=1 sh build.sh      regenerate edge-tts voice clips before ASR verification
#   CI_VIDEO=1 sh build.sh   reuse pre-rendered out/video.mp4 pulled from GitHub Actions sharded render
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$(cd "$HERE/../.." && pwd)}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
PY=${PY:-"$LIB/.venv/bin/python"}
NAME=ep05-scene-07
WORKERS=${WORKERS:-3}

cd "$LIB"
mkdir -p "$HERE/out" "$HERE/stills" "$HERE/voice/wav" "$HERE/fonts"

# 1. Self-hosted SIL OFL 1.1 fonts (IBM Plex Sans + JetBrains Mono)
if [ ! -f "$HERE/fonts/IBMPlexSans.ttf" ] || [ ! -f "$HERE/fonts/JetBrainsMono.ttf" ]; then
  B="https://raw.githubusercontent.com/google/fonts/main/ofl"
  curl -sfL -o "$HERE/fonts/IBMPlexSans.ttf"       "$B/ibmplexsans/IBMPlexSans%5Bwdth,wght%5D.ttf"
  curl -sfL -o "$HERE/fonts/OFL-ibmplexsans.txt"   "$B/ibmplexsans/OFL.txt"
  curl -sfL -o "$HERE/fonts/JetBrainsMono.ttf"     "$B/jetbrainsmono/JetBrainsMono%5Bwght%5D.ttf"
  curl -sfL -o "$HERE/fonts/OFL-jetbrainsmono.txt" "$B/jetbrainsmono/OFL.txt"
fi

# 2. Voice synthesis (en-US-BrianMultilingualNeural) & Whisper ASR check
if [ "${VOICE:-0}" = "1" ] || [ ! -f "$HERE/voice/wav/v05.wav" ]; then
  "$PY" core/tts/tts_zh.py "$HERE/voice/lines.json" "$HERE/voice/wav"
fi
WHISPER_MODEL=small.en "$PY" core/tts/asr_check.py "$HERE/voice/lines.json" "$HERE/voice/wav" --lang en

# 3. Export single-source-of-truth timeline.json, subtitles_en.srt & verify CC0 sample libraries
node "$HERE/tools/export_timeline.mjs"
"$PY" "$HERE/tools/make_srt.py" "$HERE/subtitles_en.srt"
"$PY" core/audio/sampler.py --need "$HERE/mix.py"

# 4. Reading-time verification & events export
node core/render/readcheck.mjs "$HERE" --q 'nogl=1' > "$HERE/out/readcheck.txt" && echo "readcheck ok" || { tail -25 "$HERE/out/readcheck.txt"; exit 1; }
node core/render/events.mjs "$HERE" --q 'nogl=1'

# 5. Picture render (local or pre-fetched from GitHub Actions sharded render)
if [ "${CI_VIDEO:-0}" != "1" ] || [ ! -f "$HERE/out/video.mp4" ]; then
  LEMO_ANGLE=${LEMO_ANGLE:-swiftshader} node core/render/video.mjs "$HERE" --fps 24 --workers "$WORKERS" --out "$HERE/out/video.mp4"
fi

# 6. Original E-minor -> E-add9 score/foley/voice mix & two-pass -14 LUFS master mux (grain=0 per STYLE.md §2)
"$PY" "$HERE/mix.py"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" 24 0

# 7. Hero poster frame (clean high-horizon Season 1 fleet + Season 2 docket without subtitles at 31.80 s)
LEMO_ANGLE=${LEMO_ANGLE:-swiftshader} node core/render/still.mjs "$HERE" 31.80 --q 'nosub=1' --prefix poster_ --out "$HERE/out"
ffmpeg -v error -y -i "$HERE/out/poster_31.80.jpg" -q:v 2 "$HERE/poster.jpg"
cp "$HERE/poster.jpg" "$HERE/stills/styleframe.jpg"
echo "done: $HERE/$NAME.mp4"
