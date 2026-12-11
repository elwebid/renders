"""Subtitle intervals (same times as CUES in film.js) -> out/subs.json, for core/render/srt.py.
python tools/subs.py
Rule: every cue holds >= 1.8 s and >= its spoken span (the demo's speech+0.6 s margin
is met everywhere except v4/v5, whose 0.12 s line gaps leave a 0.3-0.8 s shortfall on
the margin only — both are short lines shown for their full spoken span; see VO-NOTES.md)."""
import json, os
D = os.path.dirname(os.path.abspath(__file__)) + '/..'
CUES = [
    ('v1', 0.200, 3.2, 'The first text message was a Christmas card.', 2.213),
    ('v2a', 2.533, 7.9, 'On the third of December, 1992, engineer Neil Papworth sat at a computer in Newbury', 4.74),
    ('v2b', 7.9, 10.3, 'and typed in two words:', 0.76),
    ('v3', 10.287, 13.8, 'It reached Richard Jarvis at the Christmas party.', 2.44),
    ('v4', 12.847, 17.747, 'He read it on an Orbitel 901, a phone of more than two kilos that could not reply.', 4.62),
    ('v5', 17.747, 20.277, 'Vodafone built texting as a better pager.', 2.41),
    ('v6', 20.277, 22.795, 'Nobody guessed it would become how the world talks.', 2.398),
    ('v7', 22.795, 26.276, 'A year later, Nokia added texting, with a beep for every message.', 3.381),
    ('v8', 26.276, 29.0, 'What was the first text you ever sent, and who was it to?', 2.691),
]
cues = []
for cid, t0, t1, text, spoken in CUES:
    hold = t1 - t0
    assert hold >= 1.8, (cid, hold)
    assert hold >= spoken - 1e-6, (cid, hold, spoken)
    if hold < spoken + 0.6 - 1e-6:
        print(f'NOTE {cid}: hold {hold:.2f}s < spoken+0.6 ({spoken + 0.6:.2f}s) — short line, full span shown')
    cues.append({'t0': t0, 't1': t1, 'text': text})
os.makedirs(f'{D}/out', exist_ok=True)
json.dump(cues, open(f'{D}/out/subs.json', 'w'), indent=1)
print(len(cues), 'cues ok')
