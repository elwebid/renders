"""whisper word timings -> subtitle word reveal times (Reel 10 maps: 143 heard as 1 for 3, Pageboy as Page Boy, 130,000 split)."""

import json, os
D = os.path.dirname(os.path.abspath(__file__)) + '/..'
lines = json.load(open(f'{D}/lines.json')); words = json.load(open(f'{D}/voices/words.json'))
MAP = {'v1':[0,1,2,3,4,5,6,7,8],'v4':[0,1,3,4,5],'v5':[0,1,2,3,4,5,6,7,10,11],'v6':[0,3,4,5,6,7,8,9,10,11,12],'v7':[0,1,2,3,4,5,6,7,8,10,11,12,13,14]}
out = {}
for L in lines:
    sub = L['text'].split(); ws = words[L['id']]
    idx = MAP.get(L['id'], list(range(len(sub))))
    assert len(idx) == len(sub), (L['id'], len(idx), len(sub))
    res = []
    for k, j in enumerate(idx):
        t0 = max(0.0, ws[j][1])
        res.append(round(t0, 3))
    out[L['id']] = res
json.dump(out, open(f'{D}/voices/words_rel.json', 'w'), indent=0)
print(json.dumps(out, indent=0))
