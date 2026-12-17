"""Subtitle intervals (same times as SUB_END in film.js) -> out/subs.json + .srt"""
import json, os
D = os.path.dirname(os.path.abspath(__file__)) + '/..'
CUES = [('v1', 0.20, 3.90, 'This square was built for car parts, not restaurant menus.', 3.067),
        ('v2', 3.90, 11.00, 'In 1994, Masahiro Hara and his team at Denso needed a label that held more than a barcode, kanji included.', 6.641),
        ('v3', 11.00, 15.50, 'Three corner squares tell a scanner where the code is, and which way up it sits.', 4.030),
        ('v4', 15.50, 19.30, 'Built-in error correction lets a dirty or damaged code still read.', 3.326),
        ('v5', 19.30, 24.10, 'Denso kept its patent, but said it would not enforce it, so anyone could use the code free.', 4.318),
        ('v6', 24.10, 27.20, 'Then phones learned to scan, and menus and payments followed.', 2.954)]
cues = []
for cid, t0, t1, text, spoken in CUES:
    hold = t1 - t0
    assert hold >= 1.8 and hold >= spoken - 1e-6, (cid, hold, spoken)
    cues.append({'t0': t0, 't1': t1, 'text': text})
os.makedirs(f'{D}/out', exist_ok=True)
json.dump(cues, open(f'{D}/out/subs.json', 'w'), indent=1)
def ts(s):
    return f"{int(s//3600):02d}:{int(s//60)%60:02d}:{s%60:06.3f}".replace('.', ',')
with open(f'{D}/ss-reel-14-qr.srt', 'w') as f:
    for i, c in enumerate(cues, 1):
        f.write(f"{i}\n{ts(c['t0'])} --> {ts(c['t1'])}\n{c['text']}\n\n")
print(len(cues), 'cues ok')
