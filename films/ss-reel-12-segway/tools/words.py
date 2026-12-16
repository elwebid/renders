"""whisper word timings -> subtitle word reveal times (relative to cue start).
Maps: whisper splits iBOT/Kamen/Segway/$5,000/100,000/E-scooters; v5 spoken order differs."""
import json, os
D = os.path.dirname(os.path.abspath(__file__)) + '/..'
lines = json.load(open(f'{D}/lines.json')); words = json.load(open(f'{D}/voices/words.json'))
MAP = {'v2':[0,1,2,3,4,5,6,7,8,10],'v3':[0,1,2,3,4,6,8],'v5':[1,0,2,3,4,5,6],'v6':[0,1,2,4,5,6,7,8],'v7':[0,1,3,4,5,6],'v8':[0,1,2,3,4,6,7,8,9]}
out = {}
for L in lines:
    sub = L['text'].split(); ws = words[L['id']]
    idx = MAP.get(L['id'], list(range(len(sub))))
    assert len(idx) == len(sub), (L['id'], len(idx), len(sub), ws)
    out[L['id']] = [round(max(0.0, ws[j][1]), 3) for j in idx]
json.dump(out, open(f'{D}/voices/words_rel.json', 'w'), indent=0)
print(json.dumps(out, indent=0))
