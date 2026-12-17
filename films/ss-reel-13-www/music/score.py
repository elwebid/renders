"""The World Wide Web — sketchnote score (104 BPM, D major), 30.5 s.
Soft marimba on the beat, pizzicato cello, kalimba note per chapter,
glockenspiel climb on the pull-back, harp/vibraphone closing chord at the loop.
Pen-only for the first ~0.9 s (style: silence is pen-only)."""
import sys, os, json
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '../../..'))
sys.path.insert(0, ROOT)
from core.audio import sampler as S
from core.audio.sfx import SR, add, limit
S.seed(1989)
DUR = 30.5; N = int(DUR * SR)
BEAT = 60 / 104
st = {k: np.zeros((N, 2), np.float32) for k in ['marimba', 'kalimba', 'pizz', 'glock', 'harp']}
def mar(t, m, vel=.4, g=.5, pan=.12): add(st['marimba'], S.note('marimba', m, .5, vel), t, g, pan)
def kal(t, m, vel=.55, g=.6, pan=-.18): add(st['kalimba'], S.note('kalimba', m, .7, vel), t, g, pan)
def pizz(t, m, vel=.65, g=.75): add(st['pizz'], S.note('cellos_pizz', m, .6, vel), t, g, .06)
def glock(t, m, vel=.45, g=.45): add(st['glock'], S.note('glockenspiel', m, .9, vel), t, g, .28)
# chapters follow the blocks: hook D, 1989 Bm, 1990 G, 1991 A, 1993 D, pull-back G->D
CH = [(0.9, 3.9, [50, 57, 62, 66, 69]), (3.9, 9.25, [47, 54, 59, 62, 66]),
      (9.25, 13.75, [43, 55, 59, 62, 67]), (13.75, 18.2, [45, 57, 61, 64, 69]),
      (18.2, 23.9, [50, 57, 62, 66, 69]), (23.9, 26.65, [43, 55, 59, 62, 67])]
for ci, (a, b, ns) in enumerate(CH):
    kal(a, ns[4] + 12, .58, .62)
    pizz(a, ns[0] - 12 if ns[0] >= 50 else ns[0], .7, .8)
    t = a + BEAT; k = 0
    while t < b - 0.05:
        mar(t, ns[1 + (k * 2) % 4], .34 + .06 * (k % 2 == 0), .48)
        if k % 4 == 3:
            pizz(t, ns[0] + 7 if ns[0] + 7 < 58 else ns[0], .5, .55)
        t += BEAT; k += 1
# royalty-free sparkle + pull-back climb + closing chord on the loop retrace
for j, m in enumerate([86, 90, 93]):
    glock(21.15 + j * 0.13, m, .5, .5)
for j, m in enumerate([79, 83, 86, 88, 91]):
    glock(24.3 + j * 0.42, m, .36 + .04 * j, .42)
    mar(24.3 + j * 0.42, m - 24, .34, .45)
for i, m in enumerate([50, 57, 62, 66, 69, 74]):
    add(st['harp'], S.note('harp', m, 2.2, .6), 28.7 + i * 0.035, .85, -.3 + i * .12)
kal(28.7, 86, .5, .55, .2)
pizz(28.7, 38, .65, .8)
mix = sum(st.values())
peak = np.abs(mix).max(); g = .89 / peak
for k in st: st[k] *= g
mix = limit(mix * g, .9)
os.makedirs(os.path.join(HERE, 'stems'), exist_ok=True)
sf.write(os.path.join(HERE, 'score.wav'), mix, SR, subtype='PCM_24')
for k, v in st.items(): sf.write(os.path.join(HERE, 'stems', k + '.wav'), v, SR, subtype='PCM_24')
rms = lambda a, b: round(float(20 * np.log10(np.sqrt(np.mean(mix[int(a*SR):int(b*SR)]**2)) + 1e-9)), 1)
meta = dict(bpm=104, key='D major', dur=DUR,
            section_rms_dbfs={f'{a}-{b}': rms(a, b) for a, b in [(0, 4), (4, 8), (8, 12), (12, 16), (16, 20), (20, 24), (24, 28), (28, 30)]},
            peak_dbfs=round(float(20 * np.log10(np.abs(mix).max())), 2))
json.dump(meta, open(os.path.join(HERE, 'score_meta.json'), 'w'), indent=1)
print(json.dumps(meta, indent=1))
