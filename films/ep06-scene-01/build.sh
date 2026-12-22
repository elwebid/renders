#!/bin/sh
# One-command reproducible build for films/ep06-scene-01/ ("Vanished in Plain Sight", 47.50 s, 1920x1080, 24 fps, -14 LUFS)
#   sh films/ep06-scene-01/build.sh             full local build
#   CI_VIDEO=1 sh films/ep06-scene-01/build.sh  reuse pre-rendered out/video.mp4 from GitHub Actions
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$(cd "$HERE/../.." && pwd)}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
PY=${PY:-"$LIB/.venv/bin/python"}
NAME=ep06-scene-01
WORKERS=${WORKERS:-3}

cd "$LIB"
mkdir -p "$HERE/out" "$HERE/stills" "$HERE/voice/wav" "$HERE/fonts" "$HERE/assets"

# 1. Decode user-provided voiceover (audio/ep06-scene-01-vo.mp3) if present, else fallback to edge-tts
if [ -f "$LIB/audio/ep06-scene-01-vo.mp3" ]; then
  ffmpeg -v error -y -i "$LIB/audio/ep06-scene-01-vo.mp3" -ar 48000 -ac 1 -c:a pcm_f32le "$HERE/out/user_vo.wav"
elif [ "${VOICE:-0}" = "1" ] || [ ! -f "$HERE/voice/wav/v08.wav" ]; then
  "$PY" core/tts/tts_zh.py "$HERE/voice/lines.json" "$HERE/voice/wav"
  WHISPER_MODEL=small.en "$PY" core/tts/asr_check.py "$HERE/voice/lines.json" "$HERE/voice/wav" --lang en
fi

# 2. Export timeline.json, external SRT (NO burned-in captions), ensure CC0 sample packs exist
node "$HERE/tools/export_timeline.mjs"
"$PY" "$HERE/tools/make_srt.py" "$HERE/$NAME.srt"
"$PY" core/audio/sampler.py --need "$HERE/mix.py"

# 3. Reading-time check & events export
node core/render/readcheck.mjs "$HERE" --q 'nogl=1' > "$HERE/out/readcheck.txt" && echo "readcheck ok" || { tail -20 "$HERE/out/readcheck.txt"; exit 1; }
node core/render/events.mjs "$HERE" --q 'nogl=1'

# 4. Picture render (local or pre-fetched from GitHub Actions sharded render)
if [ "${CI_VIDEO:-0}" != "1" ] || [ ! -f "$HERE/out/video.mp4" ]; then
  LEMO_ANGLE=${LEMO_ANGLE:-swiftshader} node core/render/video.mjs "$HERE" --fps 24 --workers "$WORKERS" --out "$HERE/out/video.mp4"
fi

# 5. Original 108 BPM E-minor score/foley/voice mix + standalone mastered audio/ep06-scene-01.wav (-14 LUFS)
"$PY" "$HERE/mix.py"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" 24 0

# 6. Hero poster frame matching Frame 1 thumbnail cleanly (t=0.04 s)
ffmpeg -v error -y -ss 0.04 -i "$HERE/$NAME.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
echo "done: $HERE/$NAME.mp4"
