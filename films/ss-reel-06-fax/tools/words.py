"""whisper word timings -> relative word start times per cue (voices/words_rel.json)."""
import json, os, re
D = os.path.dirname(os.path.abspath(__file__)) + '/..'
lines = json.load(open(f'{D}/lines.json')); words = json.load(open(f'{D}/voices/words.json'))
norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
ALIAS = {'pantelegraph': 'pantellograph'}
out = {}
for L in lines:
    sub = L['text'].split(); ws = words[L['id']]; res = []; j = 0
    for w in sub:
        target = norm(w); targets = {target, ALIAS.get(target, target)}
        acc = ''; t0 = None
        while j < len(ws) and acc not in targets:
            if t0 is None: t0 = max(0.0, ws[j][1])
            acc += norm(ws[j][0]); j += 1
        assert acc in targets, (L['id'], w, acc)
        res.append(round(t0, 3))
    out[L['id']] = res
json.dump(out, open(f'{D}/voices/words_rel.json', 'w'), indent=0)
print(json.dumps(out))
