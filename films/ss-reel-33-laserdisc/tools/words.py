"""whisper word timings -> subtitle word reveal times (relative to cue start).
Extra splits cluster on numbers; index map keeps first and last."""
import json, os
D = os.path.dirname(os.path.abspath(__file__)) + '/..'
lines = json.load(open(f'{D}/lines.json')); words = json.load(open(f'{D}/voices/words.json'))
MAP = {'v1': [0, 1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
       'v4': [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
       'v8': [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12]}
out = {}
for L in lines:
    sub = L['text'].split(); ws = words[L['id']]
    print(L['id'], len(sub), [w[0] for w in ws])
    if L['id'] in MAP:
        idx = MAP[L['id']]
    elif len(ws) >= len(sub):
        idx = list(range(len(sub)))
        if len(ws) > len(sub):  # extra splits cluster on numbers: keep first, skip extras at end of number
            idx = list(range(len(sub) - 1)) + [len(ws) - 1]
    else:
        idx = [min(i, len(ws) - 1) for i in range(len(sub))]
    out[L['id']] = [round(max(0.0, ws[j][1]), 3) for j in idx]
json.dump(out, open(f'{D}/voices/words_rel.json', 'w'), indent=0)
print(json.dumps(out, indent=0))
