#!/bin/sh
# One-command build: ep05-scene-01 (Engineering Briefing Board · 45.0 s · 1920x1080 · 24 fps · -14 LUFS)
# Usage: sh films/ep05-scene-01/build.sh
#        VOICE=1 sh films/ep05-scene-01/build.sh
#        SKIP_VIDEO=1 sh films/ep05-scene-01/build.sh
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$(cd "$HERE/../.." && pwd)}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
PY=${PY:-"$LIB/.venv/bin/python"}
NAME=ep05-scene-01
WORKERS=${WORKERS:-3}

cd "$LIB"
mkdir -p "$HERE/out" "$HERE/stills" "$HERE/audio/vo" "$HERE/kit/fonts" "$HERE/kit/objects"

# 1. Sample libraries (FreePats, VSCO 2 CE, VCSL)
for l in freepats vsco2ce vcsl; do
  [ -d "core/audio/instruments/$l" ] || sh tools/fetch.sh instruments "$l"
done

# 2. Narration synthesis (en-US-BrianMultilingualNeural) & Whisper ASR check
if [ "${VOICE:-0}" = "1" ] || [ ! -f "$HERE/audio/vo/v05.wav" ]; then
  "$PY" core/tts/tts_zh.py "$HERE/audio/lines.json" "$HERE/audio/vo"
fi
WHISPER_MODEL=small.en "$PY" core/tts/asr_check.py "$HERE/audio/lines.json" "$HERE/audio/vo" --lang en

# 3. Generate scene JSON, font subset & single-line English subtitles
python3 "$HERE/scenes/_gen_film.py"
[ -f "$HERE/kit/fonts/LXGWMarkerGothic-sub.woff2" ] || python3 "$HERE/kit/tools/fetch_fonts.py" "$HERE/scenes/film.json"
"$PY" core/render/srt.py "$HERE/audio/cues.json" "$HERE/subtitles_en.srt"

# 4. Automated pre-render director & style checks
python3 "$HERE/tools/cuecheck.py" --grid 0.1171875
node "$HERE/tools/subcheck.mjs" "$HERE/subtitles_en.srt"
node "$HERE/tools/camcheck.mjs"
node "$HERE/tools/rescheck.mjs"
node core/render/readcheck.mjs "$HERE" --q 'nodraw=1' --step 0.08
node core/render/events.mjs "$HERE"

# 5. Original 128 BPM C-minor -> C5 cliffhanger score + foley + narration mix
"$PY" "$HERE/audio/mix.py"

# 6. Render 45.0 s 1920x1080 24 fps picture (1,080 frames)
if [ "${SKIP_VIDEO:-0}" != "1" ] || [ ! -f "$HERE/out/video.mp4" ]; then
  node core/render/video.mjs "$HERE" --fps 24 --workers "$WORKERS" --out "$HERE/out/video.mp4"
fi

# 7. Master to -14 LUFS with subtle enamel-wall film grain (grain=1 per Briefing Board STYLE.md)
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" 24 1

# 8. Clean whole-wall poster frame (44.2 s, no subtitles) & post-mix checks
node core/render/still.mjs "$HERE" 44.2 --q 'nosub=1' --prefix poster_ --out "$HERE/stills"
cp "$HERE/stills/poster_44.2.jpg" "$HERE/poster.jpg"
"$PY" "$HERE/tools/rhythm_report.py" "$HERE/$NAME.mp4"
"$PY" "$HERE/tools/final_asr.py" "$HERE/$NAME.mp4" --model small.en
"$PY" "$HERE/tools/camplot.py"
echo "done: $HERE/$NAME.mp4"
