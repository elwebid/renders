#!/bin/sh
# One-command build for Episode 3, Scene 2: "Flight 1282: Nineteen Minutes" (75.0 s, 1920x1080, 24 fps)
#   sh build.sh              full local build (fonts -> voice -> ASR -> timeline -> SRT -> readcheck -> events -> video -> mix -> -14 LUFS mux -> poster)
#   VOICE=1 sh build.sh      regenerate TTS clips before ASR check
#   CI_VIDEO=1 sh build.sh   reuse pre-rendered out/video.mp4 from GitHub Actions sharded render
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$(cd "$HERE/../.." && pwd)}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
PY=${PY:-"$LIB/.venv/bin/python"}
NAME=ep03-scene-02
WORKERS=${WORKERS:-3}

cd "$LIB"
mkdir -p "$HERE/out" "$HERE/stills" "$HERE/voice/wav" "$HERE/fonts"

# 1. Self-hosted OFL fonts (IBM Plex Sans + JetBrains Mono)
if [ ! -f "$HERE/fonts/IBMPlexSans.ttf" ] || [ ! -f "$HERE/fonts/JetBrainsMono.ttf" ]; then
  B="https://raw.githubusercontent.com/google/fonts/main/ofl"
  curl -sfL -o "$HERE/fonts/IBMPlexSans.ttf"       "$B/ibmplexsans/IBMPlexSans%5Bwdth,wght%5D.ttf"
  curl -sfL -o "$HERE/fonts/OFL-ibmplexsans.txt"   "$B/ibmplexsans/OFL.txt"
  curl -sfL -o "$HERE/fonts/JetBrainsMono.ttf"     "$B/jetbrainsmono/JetBrainsMono%5Bwght%5D.ttf"
  curl -sfL -o "$HERE/fonts/OFL-jetbrainsmono.txt" "$B/jetbrainsmono/OFL.txt"
fi

# 2. Voice synthesis (en-US-BrianMultilingualNeural) & Whisper ASR verification
if [ "${VOICE:-0}" = "1" ] || [ ! -f "$HERE/voice/wav/v10.wav" ]; then
  "$PY" core/tts/tts_zh.py "$HERE/voice/lines.json" "$HERE/voice/wav"
fi
"$PY" core/tts/asr_check.py "$HERE/voice/lines.json" "$HERE/voice/wav" --lang en

# 3. Export single-source-of-truth timeline.json, English .srt, and ensure CC0 instrument packs exist
node "$HERE/tools/export_timeline.mjs"
"$PY" "$HERE/tools/make_srt.py" "$HERE/subtitles_en.srt"
"$PY" core/audio/sampler.py --need "$HERE/mix.py"

# 4. Reading-time verification & event export
node core/render/readcheck.mjs "$HERE" --q 'nogl=1' > "$HERE/out/readcheck.txt" && echo "readcheck ok" || { tail -20 "$HERE/out/readcheck.txt"; exit 1; }
node core/render/events.mjs "$HERE" --q 'nogl=1'

# 5. Picture render (local or pre-fetched from GitHub Actions sharded render)
if [ "${CI_VIDEO:-0}" != "1" ] || [ ! -f "$HERE/out/video.mp4" ]; then
  node core/render/video.mjs "$HERE" --fps 24 --workers "$WORKERS" --out "$HERE/out/video.mp4"
fi

# 6. Audio score/foley/voice mix & two-pass -14 LUFS master mux (grain=0: Radar Sweep uses static sub-LSB dither)
"$PY" "$HERE/mix.py"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" 24 0

# 7. Poster frame (live Portland radar flight track & altitude profile at 4.2 s)
ffmpeg -v error -y -ss 4.2 -i "$HERE/$NAME.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
echo "done: $HERE/$NAME.mp4"
