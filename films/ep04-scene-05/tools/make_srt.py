"""Generate subtitles_en.srt from timeline.json (matches burned-in subtitles identically).
Run from $LIB: .venv/bin/python films/ep04-scene-05/tools/make_srt.py films/ep04-scene-05/subtitles_en.srt
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
tl = json.load(open(os.path.join(HERE, 'timeline.json'), encoding='utf-8'))
subs = tl['SUBS']


def fmt(s):
    ms = int(round(max(0.0, s) * 1000))
    h = ms // 3600000
    ms %= 3600000
    m = ms // 60000
    ms %= 60000
    sec = ms // 1000
    ms %= 1000
    return f'{h:02d}:{m:02d}:{sec:02d},{ms:03d}'


out_path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'subtitles_en.srt')
with open(out_path, 'w', encoding='utf-8') as f:
    for i, c in enumerate(subs, 1):
        f.write(f"{i}\n{fmt(c['t0'])} --> {fmt(c['t1'])}\n{c['text']}\n\n")

shortest = min(c['t1'] - c['t0'] for c in subs)
overlaps = sum(1 for a, b in zip(subs, subs[1:]) if a['t1'] > b['t0'] + 1e-4)
print(f"{out_path}: {len(subs)} cues · shortest {shortest:.2f}s · overlaps {overlaps}")
if shortest < 1.8:
    sys.exit(f"ERROR: shortest subtitle cue {shortest:.2f}s < 1.8s")
if overlaps:
    sys.exit(f"ERROR: {overlaps} overlapping subtitle cues")
