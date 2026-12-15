"""Subtitle intervals (same times as CUES in film.js) -> out/subs.json."""
import json, os
D = os.path.dirname(os.path.abspath(__file__)) + '/..'
CUES = [('v1', 0.2, 3.55, 'The first email travelled between two computers side by side.', 3.084), ('v2', 3.55, 6.75, 'Before that, mail only reached people on the same machine.', 2.913), ('v3', 6.75, 11.15, 'In 1971, Ray Tomlinson at BBN linked mail to the ARPANET.', 4.174), ('v4', 11.15, 16.05, 'His test left one PDP-10, crossed the network, and reached its neighbour.', 4.605), ('v5', 16.05, 19.1, 'He put an at sign between the user and the host machine.', 2.809), ('v6', 19.1, 22.45, 'He forgot the message. It was probably just test letters.', 3.086), ('v7', 22.45, 25.6, 'That at sign still sits in every email address today.', 2.879), ('v8', 25.6, 27.9, 'What was your first email address?', 1.477)]
cues = []
for cid, t0, t1, text, spoken in CUES:
    hold = t1 - t0
    assert hold >= 1.8 and hold >= spoken - 1e-6, (cid, hold, spoken)
    if hold < spoken + 0.6 - 1e-6:
        print(f'NOTE {cid}: hold {hold:.2f}s < spoken+0.6 ({spoken + 0.6:.2f}s) — full span shown')
    cues.append({'t0': t0, 't1': t1, 'text': text})
os.makedirs(f'{D}/out', exist_ok=True)
json.dump(cues, open(f'{D}/out/subs.json', 'w'), indent=1)
print(len(cues), 'cues ok')
