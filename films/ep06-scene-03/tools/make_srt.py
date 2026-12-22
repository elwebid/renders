"""Generate external English SRT subtitles from timeline.json (NO burned-in bottom captions on video)."""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, '..', 'timeline.json'), encoding='utf-8'))
out_path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', 'ep06-scene-03.srt')

def fmt(sec):
    ms = int(round(max(0.0, sec) * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"

lines = []
for idx, sub in enumerate(TL['SUBS'], 1):
    lines.append(f"{idx}\n{fmt(sub['t0'])} --> {fmt(sub['t1'])}\n{sub['text']}\n")

with open(out_path, 'w', encoding='utf-8') as f:
    f.write('\n'.join(lines))
print(f"wrote {out_path} ({len(TL['SUBS'])} cues)")
