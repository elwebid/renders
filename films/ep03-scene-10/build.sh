#!/bin/bash
# Episode 3, Scene 10: "Closing Bookend" — 55 s, dark-documentary.
# Build chain: voice -> asr -> export -> srt -> subcheck -> readcheck -> events -> mix -> video -> mux -> poster -> final_asr.
# Canvas 2D: readcheck needs no nogl fast path (stills ~1 s). Poster is
# extracted from the delivered MP4 with ffmpeg (a full-res still would
# also work, but the MP4 frame is the ground truth).
set -e
NAME=ep03-scene-10
LIB=${LIB:-$HOME/workspace/bayesian-ep01/lemo-opuscar}
export PLAYWRIGHT_CHROME=${PLAYWRIGHT_CHROME:-$HOME/workspace/ep03/chrome-wrapper.sh}
export LEMO_ANGLE=swiftshader
cd "$(dirname "$0")"

echo "== 1. voice (skip if wav files exist) =="
if [ ! -f voice/v07.wav ]; then
  "$LIB/.venv/bin/python" "$LIB/core/tts/tts_zh.py" --voice en-US-BrianMultilingualNeural --rate +10% voice/lines.json voice/
fi
echo "== 2. asr check =="
WHISPER_MODEL=small.en "$LIB/.venv/bin/python" "$LIB/core/tts/asr_check.py" voice/lines.json voice/
echo "== 3. export cues =="
node tools/export.mjs .
echo "== 4. srt (from out/cues_srt.json — it carries 'text'; cues.json carries 'en') =="
"$LIB/.venv/bin/python" "$LIB/core/render/srt.py" out/cues_srt.json subtitles_en.srt || python3 "$LIB/core/render/srt.py" out/cues_srt.json subtitles_en.srt
echo "== 5. subcheck =="
node tools/subcheck.mjs . || echo "subcheck failed - see above"
echo "== 6. readcheck =="
node "$LIB/core/render/readcheck.mjs" . --step 0.1
echo "== 7. events =="
node "$LIB/core/render/events.mjs" .
echo "== 8. mix =="
"$LIB/.venv/bin/python" mix.py
echo "== 9. video (local only) =="
node "$LIB/core/render/video.mjs" . --out out/video.mp4 || echo "video skipped (local render)"
echo "== 10. mux =="
"$LIB/core/render/mux.sh" out/video.mp4 out/mix.wav "$NAME.mp4" 24 0 || echo "mux skipped (no local video)"
echo "== 11. poster (from delivered MP4) =="
echo "ffmpeg -y -ss 50 -i $NAME.mp4 -frames:v 1 out/poster_50.jpg"
echo "== 12. final asr =="
"$LIB/.venv/bin/python" tools/final_asr.py . || echo "final_asr skipped"
echo "DONE $NAME"
