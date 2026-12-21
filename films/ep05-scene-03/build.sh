#!/bin/sh
# One-command build for Episode 5, Scene 3: "Flaw #2: The Unlogged Micro-Defect" (90.000 s, 1920x1080, 24 fps, -14 LUFS)
#   sh build.sh              full local build (fonts -> voice -> ASR -> timeline -> SRT -> readcheck -> events -> video -> mix -> -14 LUFS mux -> poster)
#   VOICE=1 sh build.sh      regenerate TTS clips before ASR verification
#   CI_VIDEO=1 sh build.sh   reuse pre-rendered out/video.mp4 downloaded from GitHub Actions sharded render
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$(cd "$HERE/../.." && pwd)}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
PY=${PY:-"$LIB/.venv/bin/python"}
NAME=ep05-scene-03
WORKERS=${WORKERS:-4}

cd "$LIB"
mkdir -p "$HERE/out" "$HERE/stills" "$HERE/voice/wav" "$HERE/fonts"

# 1. Self-hosted OFL fonts (Inter + JetBrains Mono)
if [ ! -f "$HERE/fonts/Inter.ttf" ] || [ ! -f "$HERE/fonts/JetBrainsMono.ttf" ]; then
  B="https://raw.githubusercontent.com/google/fonts/main/ofl"
  curl -sfL -o "$HERE/fonts/Inter.ttf"             "$B/inter/Inter%5Bopsz,wght%5D.ttf"
  curl -sfL -o "$HERE/fonts/OFL-inter.txt"         "$B/inter/OFL.txt"
  curl -sfL -o "$HERE/fonts/JetBrainsMono.ttf"     "$B/jetbrainsmono/JetBrainsMono%5Bwght%5D.ttf"
  curl -sfL -o "$HERE/fonts/OFL-jetbrainsmono.txt" "$B/jetbrainsmono/OFL.txt"
fi

# 2. Voice synthesis (en-US-BrianMultilingualNeural, -5%) & Whisper ASR verification
if [ "${VOICE:-0}" = "1" ] || [ ! -f "$HERE/voice/wav/v13.wav" ]; then
  "$PY" core/tts/tts_zh.py "$HERE/voice/lines.json" "$HERE/voice/wav"
fi
WHISPER_MODEL=small.en "$PY" core/tts/asr_check.py "$HERE/voice/lines.json" "$HERE/voice/wav" --lang en

# 3. Export single-source-of-truth timeline.json + cues.json + subtitles_en.srt & ensure CC0 sample packs exist
node "$HERE/tools/export_timeline.mjs"
"$PY" "$HERE/tools/make_srt.py" "$HERE/subtitles_en.srt"
"$PY" core/audio/sampler.py --need "$HERE/mix.py"

# 4. Subtitle width check, reading-time check & events export
node "$HERE/tools/subcheck.mjs" "$HERE"
node core/render/readcheck.mjs "$HERE" --q 'nogl=1' > "$HERE/out/readcheck.txt" && echo "readcheck ok" || { tail -20 "$HERE/out/readcheck.txt"; exit 1; }
node core/render/events.mjs "$HERE" --q 'nogl=1'

# 5. Picture render (local or pre-fetched from GitHub Actions sharded render)
if [ "${CI_VIDEO:-0}" != "1" ] || [ ! -f "$HERE/out/video.mp4" ]; then
  LEMO_ANGLE=${LEMO_ANGLE:-swiftshader} node core/render/video.mjs "$HERE" --fps 24 --workers "$WORKERS" --out "$HERE/out/video.mp4"
fi

# 6. Original F-minor score/foley/voice mix & two-pass -14 LUFS master mux (subtle studio grain=1)
"$PY" "$HERE/mix.py"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" 24 1

# 7. Poster frame (signature 3-specimen synthesis at 75.5 s without subtitles)
LEMO_ANGLE=${LEMO_ANGLE:-swiftshader} node core/render/still.mjs "$HERE" 75.5 --q 'nosub=1' --prefix poster_ --out "$HERE/out"
ffmpeg -v error -y -i "$HERE/out/poster_75.5.jpg" -q:v 2 "$HERE/poster.jpg"
mkdir -p "$HERE/stills" && cp "$HERE/poster.jpg" "$HERE/stills/styleframe.jpg"
echo "done: $HERE/$NAME.mp4"
