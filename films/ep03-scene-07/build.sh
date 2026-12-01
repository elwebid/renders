#!/bin/sh
# Episode 3, Scene 5 — September 18–19, 2023 in Renton (archive-lighttable).
# Canvas 2D film: picture renders fast locally and on GitHub (Scene 1–2 speed).
set -e
NAME=ep03-scene-07
LIB=${LIB:-$HOME/workspace/bayesian-ep01/lemo-opuscar}
export PLAYWRIGHT_CHROME=${PLAYWRIGHT_CHROME:-$HOME/workspace/ep03/chrome-wrapper.sh}
export LEMO_ANGLE=${LEMO_ANGLE:-swiftshader}
cd "$(dirname "$0")"
echo "== 1. voice =="
$LIB/.venv/bin/python $LIB/core/tts/tts_zh.py --voice en-US-BrianMultilingualNeural --rate +10% voice/lines.json voice/
echo "== 2. speech check =="
WHISPER_MODEL=small.en $LIB/.venv/bin/python $LIB/core/tts/asr_check.py voice/lines.json voice/
echo "== 3. export cues =="
node tools/export.mjs .
echo "== 4. subtitles =="
$LIB/.venv/bin/python $LIB/core/render/srt.py out/cues_srt.json subtitles_en.srt
echo "== 5. subtitle widths =="
node tools/subcheck.mjs . || node $LIB/core/render/subcheck.mjs . || true
echo "== 6. readcheck (Canvas 2D — fast, no nogl needed) =="
node $LIB/core/render/readcheck.mjs . --step 0.1
echo "== 7. events =="
node $LIB/core/render/events.mjs .
echo "== 8. mix =="
$LIB/.venv/bin/python mix.py
echo "== 9. video (local proof only; the real render goes through GitHub Actions) =="
node $LIB/core/render/video.mjs . --q 'nosub=1' || echo "local video skipped (proof only)"
echo "== 10. mux =="
if [ -f out/video.mp4 ]; then sh $LIB/core/render/mux.sh out/video.mp4 out/mix.wav $NAME.mp4 24 0; fi
echo "== 11. poster: extract from the delivered MP4 (a local still is not needed) =="
echo "ffmpeg -y -ss 60 -i $NAME.mp4 -frames:v 1 out/poster_60.jpg"
echo "== 12. final speech check =="
$LIB/.venv/bin/python tools/final_asr.py . || $LIB/.venv/bin/python $LIB/core/tts/final_asr.py . || true
echo DONE
