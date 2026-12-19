"""whisper word timings -> subtitle word reveal times (relative to cue start).
Maps: v3 '$299' split, v6 '128' / 'HotSync' splits handled by index map."""
import json, os
D = os.path.dirname(os.path.abspath(__file__)) + '/..'
lines = json.load(open(f'{D}/lines.json')); words = json.load(open(f'{D}/voices/words.json'))
out = {}
for L in lines:
    sub = L['text'].split(); ws = words[L['id']]
    print(L['id'], len(sub), [w[0] for w in ws])
    if len(ws) >= len(sub):
        idx = list(range(len(sub)))
        if len(ws) > len(sub):  # extra splits cluster on numbers: keep first, skip extras at end of number
            idx = list(range(len(sub) - 1)) + [len(ws) - 1]
    else:
        idx = [min(i, len(ws) - 1) for i in range(len(sub))]
    out[L['id']] = [round(max(0.0, ws[j][1]), 3) for j in idx]
json.dump(out, open(f'{D}/voices/words_rel.json', 'w'), indent=0)
print(json.dumps(out, indent=0))
