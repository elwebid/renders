#!/bin/sh
# One-command build for Episode 3, Scene 1 ("Four Missing Bolts")
#   sh build.sh              local full build (fonts -> voice -> ASR -> timeline -> readcheck -> events -> video -> mix -> mux -> srt -> poster)
#   VOICE=1 sh build.sh      regenerate TTS clips
#   CI_VIDEO=1 sh build.sh   skip local video.mjs when out/video.mp4 was rendered on GitHub Actions
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$(cd "$HERE/../.." && pwd)}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
PY=${PY:-"$LIB/.venv/bin/python"}
NAME=ep03-scene-01
WORKERS=${WORKERS:-3}

cd "$LIB"
mkdir -p "$HERE/out" "$HERE/stills" "$HERE/voice/wav" "$HERE/fonts"

# 1. Self-hosted OFL fonts
if [ ! -f "$HERE/fonts/IBMPlexSans.ttf" ] || [ ! -f "$HERE/fonts/JetBrainsMono.ttf" ]; then
  B="https://raw.githubusercontent.com/google/fonts/main/ofl"
  curl -sfL -o "$HERE/fonts/IBMPlexSans.ttf"       "$B/ibmplexsans/IBMPlexSans%5Bwdth,wght%5D.ttf"
  curl -sfL -o "$HERE/fonts/OFL-ibmplexsans.txt"   "$B/ibmplexsans/OFL.txt"
  curl -sfL -o "$HERE/fonts/JetBrainsMono.ttf"     "$B/jetbrainsmono/JetBrainsMono%5Bwght%5D.ttf"
  curl -sfL -o "$HERE/fonts/OFL-jetbrainsmono.txt" "$B/jetbrainsmono/OFL.txt"
fi

# 2. Voice synthesis (en-US-BrianMultilingualNeural) & Whisper ASR check
if [ "${VOICE:-0}" = "1" ] || [ ! -f "$HERE/voice/wav/v08.wav" ]; then
  "$PY" core/tts/tts_zh.py "$HERE/voice/lines.json" "$HERE/voice/wav"
fi
"$PY" core/tts/asr_check.py "$HERE/voice/lines.json" "$HERE/voice/wav" --lang en

# 3. Export timeline.json + subtitles_en.srt + ensure CC0 sample libraries exist
node "$HERE/tools/export_timeline.mjs"
"$PY" "$HERE/tools/make_srt.py" "$HERE/subtitles_en.srt"
"$PY" core/audio/sampler.py --need "$HERE/mix.py"

# 4. Readcheck & events export
node core/render/readcheck.mjs "$HERE" --q 'nogl=1' > "$HERE/out/readcheck.txt" && echo "readcheck ok" || { tail -20 "$HERE/out/readcheck.txt"; exit 1; }
node core/render/events.mjs "$HERE"

# 5. Picture render (local or pre-fetched from GitHub Actions)
if [ "${CI_VIDEO:-0}" != "1" ] || [ ! -f "$HERE/out/video.mp4" ]; then
  node core/render/video.mjs "$HERE" --fps 24 --workers "$WORKERS" --out "$HERE/out/video.mp4"
fi

# 6. Audio mix & -14 LUFS master mux (grain=0 for clean radar-sweep post dither)
"$PY" "$HERE/mix.py"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" 24 0

# 7. Poster frame (Frame 1 thumbnail match at 0.04s)
ffmpeg -v error -y -ss 0.04 -i "$HERE/$NAME.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
echo "done: $HERE/$NAME.mp4"
