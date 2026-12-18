"""Nokia — iso-infographic score (100 BPM, C major), 30.5 s.
Marimba ostinato, kalimba per chapter, glockenspiel on the share drain,
harp closing chord on the loop return. Material ticks live in mix.py."""
import sys, os, json
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '../../..'))
sys.path.insert(0, ROOT)
from core.audio import sampler as S
from core.audio.sfx import SR, add, limit
S.seed(3310)
DUR = 30.5; N = int(DUR * SR)
BEAT = 60 / 100
st = {k: np.zeros((N, 2), np.float32) for k in ['marimba', 'kalimba', 'pizz', 'glock', 'harp']}
def mar(t, m, vel=.4, g=.5, pan=.12): add(st['marimba'], S.note('marimba', m, .5, vel), t, g, pan)
def kal(t, m, vel=.55, g=.6, pan=-.18): add(st['kalimba'], S.note('kalimba', m, .7, vel), t, g, pan)
def pizz(t, m, vel=.65, g=.75): add(st['pizz'], S.note('cellos_pizz', m, .6, vel), t, g, .06)
def glock(t, m, vel=.45, g=.45): add(st['glock'], S.note('glockenspiel', m, .9, vel), t, g, .28)
# chapters: hook C, 1994 Am, finders F, damage G, free C, menus F->C
CH = [(0.9, 3.64, [48, 55, 60, 64, 67]), (3.64, 6.70, [45, 52, 57, 60, 64]),
      (6.70, 10.11, [41, 53, 57, 60, 65]), (10.11, 14.68, [48, 55, 60, 64, 67]),
      (14.68, 18.56, [43, 55, 59, 62, 67]), (18.56, 22.49, [45, 52, 57, 60, 64]),
      (22.49, 26.30, [41, 53, 57, 60, 65])]
for ci, (a, b, ns) in enumerate(CH):
    kal(a, ns[4] + 12, .58, .62)
    pizz(a, ns[0] - 12 if ns[0] >= 48 else ns[0], .7, .8)
    t = a + BEAT; k = 0
    while t < b - 0.05:
        mar(t, ns[1 + (k * 2) % 4], .34 + .06 * (k % 2 == 0), .48)
        if k % 4 == 3:
            pizz(t, ns[0] + 7 if ns[0] + 7 < 55 else ns[0], .5, .55)
        t += BEAT; k += 1
for j, m in enumerate([79, 76, 72]):  # share drain, falling
    glock(19.6 + j * 0.55, m, .42, .42)
for j, m in enumerate([72, 76, 79, 84]):  # tower rings / return climb
    glock(26.4 + j * 0.5, m, .36 + .04 * j, .42)
    mar(26.4 + j * 0.5, m - 24, .34, .45)
for i, m in enumerate([48, 55, 60, 64, 67, 72]):  # closing chord on loop return
    add(st['harp'], S.note('harp', m, 2.2, .6), 28.7 + i * 0.035, .85, -.3 + i * .12)
kal(28.7, 84, .5, .55, .2)
pizz(28.7, 36, .65, .8)
mix = sum(st.values())
peak = np.abs(mix).max(); g = .89 / peak
for k in st: st[k] *= g
mix = limit(mix * g, .9)
os.makedirs(os.path.join(HERE, 'stems'), exist_ok=True)
sf.write(os.path.join(HERE, 'score.wav'), mix, SR, subtype='PCM_24')
for k, v in st.items(): sf.write(os.path.join(HERE, 'stems', k + '.wav'), v, SR, subtype='PCM_24')
rms = lambda a, b: round(float(20 * np.log10(np.sqrt(np.mean(mix[int(a*SR):int(b*SR)]**2)) + 1e-9)), 1)
meta = dict(bpm=100, key='C major', dur=DUR,
            section_rms_dbfs={f'{a}-{b}': rms(a, b) for a, b in [(0, 4), (4, 8), (8, 12), (12, 16), (16, 20), (20, 24), (24, 28), (28, 30)]},
            peak_dbfs=round(float(20 * np.log10(np.abs(mix).max())), 2))
json.dump(meta, open(os.path.join(HERE, 'score_meta.json'), 'w'), indent=1)
print(json.dumps(meta, indent=1))
