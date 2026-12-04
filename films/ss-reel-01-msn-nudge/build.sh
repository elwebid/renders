#!/bin/sh
# Silicon Sagas Reel 01 — MSN Nudge (33.4 s, vertical 9:16). Local steps only: events → score, foley, mix → stills.
# The final video renders ONLY via GitHub Actions in elwebid/renders (see the Render route in the task brief).
# Voice is already done (vo/v01..v06.wav, en-US-BrianMultilingualNeural, +15%, ASR-checked); fonts are in fonts/.
# DUR comes from vo/timeline.json (computed from the measured voice durations) — never hardcode it.
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-/home/hatch/workspace/bayesian-ep01/lemo-opuscar}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
PY="$LIB/.venv/bin/python"
FPS=30
DUR=$(python3 -c "import json,sys; print(json.load(open(sys.argv[1]))['dur'])" "$HERE/vo/timeline.json")
echo "DUR=$DUR"
cd "$LIB"
mkdir -p "$HERE/out" "$HERE/stills"

# events and camera speed from the page, then the score, the foley and the mix (about -16 LUFS; mux.sh brings it to -14)
node core/render/events.mjs "$HERE" --out "$HERE/out/events.json"
LIB="$LIB" node "$HERE/tools/camspeed.mjs" "$HERE/out/camspeed.json"
DUR="$DUR" LIB="$LIB" "$PY" -I "$HERE/audio/compose.py"
DUR="$DUR" LIB="$LIB" "$PY" -I "$HERE/audio/foley.py" "$HERE/out/events.json" "$HERE/out/camspeed.json" "$HERE/music/harmony.json" "$HERE/out/sfx.wav"
DUR="$DUR" VO_DIR=vo LIB="$LIB" "$PY" -I "$HERE/audio/mix.py" "$HERE/music/score.wav" "$HERE/out/sfx.wav" "$HERE/out/mix.wav" -4

echo "audio done: $HERE/out/mix.wav"
echo "next: stills, then dispatch the Actions render"
