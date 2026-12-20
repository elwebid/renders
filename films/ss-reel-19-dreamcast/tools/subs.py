"""Subtitle intervals (same times as CUES in film.js) -> out/subs.json + .srt"""
import json, os
D = os.path.dirname(os.path.abspath(__file__)) + '/..'
lines = {l['id']: l for l in json.load(open(f'{D}/lines.json'))}
dur = json.load(open(f'{D}/voices/dur.json'))
ENDS = {'v1': 3.07, 'v2': 8.56, 'v3': 12.39, 'v4': 15.01, 'v5': 18.40, 'v6': 22.39, 'v7': 24.75, 'v8': 28.90}
cues = []
for cid, t1 in ENDS.items():
    t0 = lines[cid]['t']; hold = t1 - t0
    assert hold >= 1.8 and hold >= dur[cid] - 1e-6, (cid, hold, dur[cid])
    cues.append({'t0': t0, 't1': t1, 'text': lines[cid]['text']})
os.makedirs(f'{D}/out', exist_ok=True)
json.dump(cues, open(f'{D}/out/subs.json', 'w'), indent=1)
def ts(s):
    return f"{int(s//3600):02d}:{int(s//60)%60:02d}:{s%60:06.3f}".replace('.', ',')
with open(f'{D}/ss-reel-19-dreamcast.srt', 'w') as f:
    for i, c in enumerate(cues, 1):
        f.write(f"{i}\n{ts(c['t0'])} --> {ts(c['t1'])}\n{c['text']}\n\n")
print(len(cues), 'cues ok')
