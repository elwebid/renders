"""Export English subtitles (.srt) synchronized with burned-in captions in src/overlay.js.
Each cue spans [t0, t1] where t0 = clip_start - 0.12s and t1 = max(clip_start + dur + 0.50s, t0 + 1.85s),
clamped cleanly so consecutive cues never overlap (honoring exact 0.60s pauses at '...').
Run from library root:
  .venv/bin/python films/ep03-scene-02/tools/make_srt.py films/ep03-scene-02/subtitles_en.srt
"""
import json, os, sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
tl = json.load(open(os.path.join(HERE, 'timeline.json'), encoding='utf-8'))
cues = tl['subtitles']


def fmt(s):
    s = max(0.0, float(s))
    ms = int(round((s % 1.0) * 1000))
    sec = int(s)
    if ms >= 1000:
        ms -= 1000
        sec += 1
    return f"{sec // 3600:02d}:{(sec % 3600) // 60:02d}:{sec % 60:02d},{ms:03d}"


out_path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'subtitles_en.srt')
with open(out_path, 'w', encoding='utf-8') as f:
    for i, c in enumerate(cues, 1):
        f.write(f"{i}\n{fmt(c['t0'])} --> {fmt(c['t1'])}\n{c['text']}\n\n")

shortest = min(c['t1'] - c['t0'] for c in cues) if cues else 0.0
print(f"{out_path}: {len(cues)} cues · shortest {shortest:.2f} s")
