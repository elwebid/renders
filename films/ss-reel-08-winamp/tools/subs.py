"""Subtitle intervals (same times as CUES in film.js) -> out/subs.json."""
import json, os
D = os.path.dirname(os.path.abspath(__file__)) + '/..'
CUES = [
 ('v1', 0.20, 2.36, "Winamp, it really whips the llama's ass.", 1.975),
 ('v2', 2.36, 6.30, 'It came from Justin Frankel and Dmitry Boldyrev in 1997.', 3.759),
 ('v3', 6.30, 9.19, 'Their small player turned a computer into a stereo.', 2.705),
 ('v4', 9.19, 13.14, 'By 2000, nearly 3,000 skins made every desktop look different.', 3.764),
 ('v5', 13.14, 15.66, 'AOL bought the company in 1999.', 2.332),
 ('v6', 15.66, 18.77, 'By 2001, Winamp had 60 million users.', 2.928),
 ('v7', 18.77, 23.96, 'AOL announced a 2013 shutdown, but Radionomy bought it in 2014.', 5.001),
 ('v8', 23.96, 28.40, 'What skin did you run, and what song played first?', 2.408),
]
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
