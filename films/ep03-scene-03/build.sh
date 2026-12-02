#!/bin/sh
# One-command build: The Stop-Pad Paradox & 4 Missing Bolts · Episode 3, Scene 3 (REDO) (90.0 s · 1920x1080 · 24 fps)
# Usage: sh films/ep03-scene-03/build.sh   (or: sh build.sh from this folder)
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$(cd "$HERE/../.." && pwd)}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
PY=${PY:-"$LIB/.venv/bin/python"}
NAME=ep03-scene-03
WORKERS=${WORKERS:-4}
LEMO_ANGLE=${LEMO_ANGLE:-swiftshader}
export LEMO_ANGLE
# Chrome refuses to run as root without --no-sandbox; use the local wrapper when present.
[ -f "$HOME/workspace/ep03/chrome-wrapper.sh" ] && export PLAYWRIGHT_CHROME=${PLAYWRIGHT_CHROME:-"$HOME/workspace/ep03/chrome-wrapper.sh"}

cd "$LIB"
mkdir -p "$HERE/out" "$HERE/stills" "$HERE/voice" "$HERE/fonts"

# 1. Self-hosted OFL fonts (IBM Plex Sans & IBM Plex Mono)
if [ ! -f "$HERE/fonts/IBMPlexSans.ttf" ] || [ ! -f "$HERE/fonts/IBMPlexMono.ttf" ] || [ ! -f "$HERE/fonts/IBMPlexMono-SemiBold.ttf" ]; then
  GF="https://github.com/google/fonts/raw/main/ofl"
  curl -sfL -o "$HERE/fonts/IBMPlexSans.ttf" "$GF/ibmplexsans/IBMPlexSans%5Bwdth,wght%5D.ttf"
  curl -sfL -o "$HERE/fonts/OFL-ibmplexsans.txt" "$GF/ibmplexsans/OFL.txt"
  curl -sfL -o "$HERE/fonts/IBMPlexMono.ttf" "$GF/ibmplexmono/IBMPlexMono-Regular.ttf"
  curl -sfL -o "$HERE/fonts/IBMPlexMono-SemiBold.ttf" "$GF/ibmplexmono/IBMPlexMono-SemiBold.ttf"
  curl -sfL -o "$HERE/fonts/OFL-ibmplexmono.txt" "$GF/ibmplexmono/OFL.txt"
fi

# 2. Voice synthesis (en-US-BrianMultilingualNeural, +10%) + Whisper small.en verification
if [ "${VOICE:-0}" = "1" ] || [ ! -f "$HERE/voice/v09.wav" ]; then
  "$PY" core/tts/tts_zh.py "$HERE/voice/lines.json" "$HERE/voice" --voice en-US-BrianMultilingualNeural --rate +10%
fi
WHISPER_MODEL=small.en "$PY" core/tts/asr_check.py "$HERE/voice/lines.json" "$HERE/voice" --lang en

# 3. Timeline, subtitles (.srt), width check, readcheck, and foley event export
node "$HERE/tools/export.mjs" "$HERE"
"$PY" core/render/srt.py "$HERE/out/cues_srt.json" "$HERE/subtitles_en.srt"
node "$HERE/tools/subcheck.mjs" "$HERE"
node core/render/readcheck.mjs "$HERE" --step 0.1 --q 'nogl=1' > "$HERE/out/readcheck.txt" && echo "readcheck ok" || { tail -20 "$HERE/out/readcheck.txt"; exit 1; }
node core/render/events.mjs "$HERE"

# 4. Score + procedural foley + narration mix
"$PY" "$HERE/mix.py" "$HERE/out/mix.wav"

# 5. Render 90.0 s 1920x1080 24 fps picture (skipped if SKIP_VIDEO=1 and out/video.mp4 already exists)
# NOTE: picture renders go through GitHub Actions (elwebid/renders) — see AGENTS.md.
# Local video.mjs is for proof checks only.
if [ "${SKIP_VIDEO:-0}" != "1" ] || [ ! -f "$HERE/out/video.mp4" ]; then
  node core/render/video.mjs "$HERE" --fps 24 --workers "$WORKERS" --out "$HERE/out/video.mp4"
fi

# 6. Master to -14 LUFS (grain=0: studio packshot, no film grain)
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" 24 0

# 7. Poster: extract from the delivered MP4 (a local still.mjs poster exceeds
# Playwright's 30 s screenshot timeout on this VM's SwiftShader — see Scene 3).
# ffmpeg -ss 60 -i "$HERE/$NAME.mp4" -vframes 1 "$HERE/out/poster_60.jpg"

# 8. Final mastered MP4 verification (final mix speech check)
"$PY" "$HERE/tools/final_asr.py" "$HERE/$NAME.mp4"
echo "done: $HERE/$NAME.mp4"
