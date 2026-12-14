"""Subtitle intervals (same times as CUES in film.js) -> out/subs.json."""
import json, os
D = os.path.dirname(os.path.abspath(__file__)) + '/..'
CUES = [
 ('v1', 0.20, 4.05, 'The Nasdaq peaked at 5,048 on 10 March 2000.', 3.704),
 ('v2', 4.05, 7.98, 'Netscape listed at $28 in 1995, with no profit.', 3.778),
 ('v3', 7.98, 12.16, 'Pets.com raised $82.5 million in February 2000.', 4.033),
 ('v4', 12.16, 16.19, 'Nine months later it shut, down from $11 to 19 cents.', 3.877),
 ('v5', 16.19, 20.02, 'By October 2002 it was down 78% from its peak.', 3.683),
 ('v6', 20.02, 22.32, 'About $5 trillion had vanished.', 2.147),
 ('v7', 22.32, 24.47, 'Amazon and eBay came through the fall.', 1.999),
 ('v8', 24.47, 28.60, 'Which dot-com did you use, and when did you last think of it?', 2.655),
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
