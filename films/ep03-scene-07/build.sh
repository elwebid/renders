#!/bin/sh
# One-command build for Episode 3, Scene 7: "Metal That Catches the Mistake" (70.0 s, 1920x1080, 24 fps, -14 LUFS)
#   sh build.sh              full local build (fonts -> voice -> ASR -> timeline -> SRT -> checks -> events -> video -> mix -> -14 LUFS mux -> poster)
#   VOICE=1 sh build.sh      regenerate edge-tts voice clips before ASR verification
#   CI_VIDEO=1 sh build.sh   reuse pre-rendered out/video.mp4 pulled from GitHub Actions sharded render
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$(cd "$HERE/../.." && pwd)}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
PY=${PY:-"$LIB/.venv/bin/python"}
NAME=ep03-scene-07
WORKERS=${WORKERS:-4}

cd "$LIB"
mkdir -p "$HERE/out" "$HERE/stills" "$HERE/voice/wav" "$HERE/fonts"

# 1. Self-hosted SIL OFL 1.1 fonts (Inter + IBM Plex Mono)
if [ ! -f "$HERE/fonts/Inter-VF.ttf" ] || [ ! -f "$HERE/fonts/IBMPlexMono-Medium.ttf" ]; then
  B="https://raw.githubusercontent.com/google/fonts/main/ofl"
  curl -sfL -o "$HERE/fonts/Inter-VF.ttf"             "$B/inter/Inter%5Bopsz,wght%5D.ttf"
  curl -sfL -o "$HERE/fonts/OFL-inter.txt"            "$B/inter/OFL.txt"
  curl -sfL -o "$HERE/fonts/IBMPlexMono-Medium.ttf"   "$B/ibmplexmono/IBMPlexMono-Medium.ttf"
  curl -sfL -o "$HERE/fonts/IBMPlexMono-SemiBold.ttf" "$B/ibmplexmono/IBMPlexMono-SemiBold.ttf"
  curl -sfL -o "$HERE/fonts/OFL-ibmplexmono.txt"      "$B/ibmplexmono/OFL.txt"
fi

# 2. Voice synthesis (en-US-BrianMultilingualNeural) & Whisper ASR verification
if [ "${VOICE:-0}" = "1" ] || [ ! -f "$HERE/voice/wav/v09.wav" ]; then
  "$PY" core/tts/tts_zh.py "$HERE/voice/lines.json" "$HERE/voice/wav"
fi
WHISPER_MODEL=small.en "$PY" core/tts/asr_check.py "$HERE/voice/lines.json" "$HERE/voice/wav" --lang en

# 3. Export single-source-of-truth timeline.json, cues.json, subtitles_en.srt & fetch needed CC0 sample packs
node "$HERE/tools/export_timeline.mjs"
"$PY" "$HERE/tools/make_srt.py" "$HERE/subtitles_en.srt"
"$PY" core/audio/sampler.py --need "$HERE/mix.py"

# 4. Subtitle width check, reading-time check & sound/cue events export
node "$HERE/tools/subcheck.mjs" "$HERE/subtitles_en.srt"
node core/render/readcheck.mjs "$HERE" --q 'nogl=1' > "$HERE/out/readcheck.txt" && echo "readcheck ok" || { tail -20 "$HERE/out/readcheck.txt"; exit 1; }
node core/render/events.mjs "$HERE" --q 'nogl=1'

# 5. Picture render (local or pre-fetched from GitHub Actions sharded render)
if [ "${CI_VIDEO:-0}" != "1" ] || [ ! -f "$HERE/out/video.mp4" ]; then
  node core/render/video.mjs "$HERE" --fps 24 --workers "$WORKERS" --out "$HERE/out/video.mp4"
fi

# 6. Original score/foley/voice mix & two-pass -14 LUFS master mux (grain=0 per STYLE.md §5)
"$PY" "$HERE/mix.py"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" 24 0

# 7. Poster frame (signature cut-open 2026 redesigned bay without subtitles)
LEMO_ANGLE=${LEMO_ANGLE:-swiftshader} node core/render/still.mjs "$HERE" 66.8 --q 'nosub=1' --prefix poster_ --out "$HERE/out"
ffmpeg -v error -y -i "$HERE/out/poster_66.8.jpg" -q:v 2 "$HERE/poster.jpg"
cp "$HERE/poster.jpg" "$HERE/stills/styleframe.jpg"
echo "done: $HERE/$NAME.mp4"
