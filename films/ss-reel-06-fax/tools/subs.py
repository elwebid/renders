"""Subtitle intervals (same times as CUES in film.js) -> out/subs.json."""
import json, os
D = os.path.dirname(os.path.abspath(__file__)) + '/..'
CUES = [
    ('v1', 0.2, 2.6, 'The fax machine is older than the telephone.', 2.269),
    ('v2', 2.72, 7.85, 'In 1843, Alexander Bain patented a machine that copied a page line by line by wire.', 5.121),
    ('v3', 7.96, 13.35, "In 1865, Caselli's pantelegraph carried signatures between Paris and Lyon for bankers.", 5.368),
    ('v4', 13.45, 17.05, 'By the 1980s, fax machines sat in offices everywhere.', 3.568),
    ('v5', 17.14, 20.4, 'Email was supposed to finish them off. It never quite did.', 3.213),
    ('v6', 20.47, 25.0, 'In Japan, nearly four in ten workers still fax, and seven in ten public schools.', 4.487),
    ('v7', 25.08, 26.57, 'A stamped page is proof.', 1.365),
    ('v8', 26.57, 29.0, 'When did you last send a fax, and what was on it?', 2.149),
]
cues = []
for cid, t0, t1, text, spoken in CUES:
    hold = t1 - t0
    assert hold >= 1.8 or cid == 'v7', (cid, hold)
    assert hold >= spoken - 1e-6, (cid, hold, spoken)
    if hold < spoken + 0.6 - 1e-6:
        print(f'NOTE {cid}: hold {hold:.2f}s < spoken+0.6 ({spoken + 0.6:.2f}s)')
    cues.append({'t0': t0, 't1': t1, 'text': text})
os.makedirs(f'{D}/out', exist_ok=True)
json.dump(cues, open(f'{D}/out/subs.json', 'w'), indent=1)
print(len(cues), 'cues ok')
