"""Subtitle intervals (same times as SUB_END in film.js) -> out/subs.json + .srt in scene folder."""
import json, os
D = os.path.dirname(os.path.abspath(__file__)) + '/..'
CUES = [('v1', 0.20, 3.90, 'The web began as a memo its boss called vague, but exciting.', 3.486),
        ('v2', 3.90, 9.25, 'In March 1989, Tim Berners-Lee at CERN proposed linking documents across computers.', 5.140),
        ('v3', 9.25, 13.75, 'By the end of 1990, his NeXT machine ran the first web server and browser.', 4.294),
        ('v4', 13.75, 18.20, 'On 6 August 1991, he announced it to the world online.', 4.249),
        ('v5', 18.20, 24.10, 'Then, on 30 April 1993, CERN gave the web away royalty free, so anyone could build on it.', 5.683),
        ('v6', 24.10, 26.55, 'That gift is why you are watching this.', 1.947)]
cues = []
for cid, t0, t1, text, spoken in CUES:
    hold = t1 - t0
    assert hold >= 1.8 and hold >= spoken - 1e-6, (cid, hold, spoken)
    cues.append({'t0': t0, 't1': t1, 'text': text})
os.makedirs(f'{D}/out', exist_ok=True)
json.dump(cues, open(f'{D}/out/subs.json', 'w'), indent=1)
def ts(s):
    return f"{int(s//3600):02d}:{int(s//60)%60:02d}:{s%60:06.3f}".replace('.', ',')
with open(f'{D}/ss-reel-13-www.srt', 'w') as f:
    for i, c in enumerate(cues, 1):
        f.write(f"{i}\n{ts(c['t0'])} --> {ts(c['t1'])}\n{c['text']}\n\n")
print(len(cues), 'cues ok')
