"""whisper word timings -> subtitle word reveal times (relative to cue start).
Manual index maps: whisper splits 5,048 / Pets.com / $82.5 / 78% and hears
19 cents as $0.19, dot-com as .com, 10 as 10th."""
import json, os
D = os.path.dirname(os.path.abspath(__file__)) + '/..'
lines = json.load(open(f'{D}/lines.json')); words = json.load(open(f'{D}/voices/words.json'))
MAP = {
 'v1': [0,1,2,3,4,6,8,10,11],
 'v3': [0,2,3,5,6,7,8],
 'v4': [0,1,2,3,4,5,6,7,8,9,9],
 'v5': [0,1,2,3,4,5,6,8,9,10],
 'v8': [0,0,2,3,4,5,6,7,8,9,10,11,12],
}
out = {}
for L in lines:
    sub = L['text'].split(); ws = words[L['id']]
    idx = MAP.get(L['id'], list(range(len(sub))))
    assert len(idx) == len(sub), (L['id'], len(idx), len(sub))
    res = []
    for k, j in enumerate(idx):
        t0 = max(0.0, ws[j][1])
        if L['id'] == 'v4' and k == 10: t0 += 0.16
        if L['id'] == 'v8' and k == 1: t0 += 0.08
        res.append(round(t0, 3))
    out[L['id']] = res
json.dump(out, open(f'{D}/voices/words_rel.json', 'w'), indent=0)
print(json.dumps(out, indent=0))
