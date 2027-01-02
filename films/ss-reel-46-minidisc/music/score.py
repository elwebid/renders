"""MiniDisc - precise-mechanism score (112 BPM, C major), 30.5 s.
Marimba ostinato, kalimba per card, glockenspiel on the counter climb and midnight,
harp closing chord on the loop return. Material ticks live in mix.py."""
import sys, os, json
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '../../..'))
if not os.path.isdir(os.path.join(ROOT, 'core')):
    ROOT = os.path.expanduser('~/workspace/bayesian-ep01/lemo-opuscar')
sys.path.insert(0, ROOT)
from core.audio import sampler as S
from core.audio.sfx import SR, add, limit
S.seed(4607)
DUR = 30.5; N = int(DUR * SR)
BEAT = 60 / 112
st = {k: np.zeros((N, 2), np.float32) for k in ['marimba', 'kalimba', 'pizz', 'glock', 'harp']}
def mar(t, m, vel=.4, g=.5, pan=.12): add(st['marimba'], S.note('marimba', m, .5, vel), t, g, pan)
def kal(t, m, vel=.55, g=.6, pan=-.18): add(st['kalimba'], S.note('kalimba', m, .7, vel), t, g, pan)
def pizz(t, m, vel=.65, g=.75): add(st['pizz'], S.note('cellos_pizz', m, .6, vel), t, g, .06)
def glock(t, m, vel=.45, g=.45): add(st['glock'], S.note('glockenspiel', m, .9, vel), t, g, .28)
# chapters per card
CH = [(0.9, 2.85, [48, 55, 60, 64, 67]), (2.85, 6.60, [41, 53, 57, 60, 65]),
      (6.60, 10.60, [43, 55, 59, 62, 67]), (10.60, 15.05, [48, 55, 60, 64, 67]),
      (15.05, 17.80, [45, 52, 57, 60, 64]), (17.80, 21.15, [41, 53, 57, 60, 65]),
      (21.15, 23.20, [43, 55, 59, 62, 67]), (23.20, 27.90, [48, 55, 60, 64, 67])]
for ci, (a, b, ns) in enumerate(CH):
    kal(a, ns[4] + 12, .58, .62)
    pizz(a, ns[0] - 12 if ns[0] >= 48 else ns[0], .7, .8)
    t = a + BEAT; k = 0
    while t < b - 0.05:
        mar(t, ns[1 + (k * 2) % 4], .34 + .06 * (k % 2 == 0), .48)
        if k % 4 == 3:
            pizz(t, ns[0] + 7 if ns[0] + 7 < 55 else ns[0], .5, .55)
        t += BEAT; k += 1
for j, m in enumerate([72, 76, 79, 84]):  # blanks fan out
    glock(24.0 + j * 0.45, m, .40 + .04 * j, .42)
for j, m in enumerate([76, 79, 84, 79]):  # flash charge lift
    glock(11.4 + j * 0.3, m, .38, .40)
    mar(11.4 + j * 0.3, m - 24, .34, .45)
for j, m in enumerate([79, 84, 88]):  # payoff lift
    glock(26.2 + j * 0.35, m, .40, .42)
for i, m in enumerate([48, 55, 60, 64, 67, 72]):  # closing chord on loop return
    add(st['harp'], S.note('harp', m, 2.2, .6), 27.95 + i * 0.035, .85, -.3 + i * .12)
kal(27.95, 84, .5, .55, .2)
pizz(27.95, 36, .65, .8)
mix = sum(st.values())
peak = np.abs(mix).max(); g = .89 / peak
for k in st: st[k] *= g
mix = limit(mix * g, .9)
os.makedirs(os.path.join(HERE, 'stems'), exist_ok=True)
sf.write(os.path.join(HERE, 'score.wav'), mix, SR, subtype='PCM_24')
for k, v in st.items(): sf.write(os.path.join(HERE, 'stems', k + '.wav'), v, SR, subtype='PCM_24')
rms = lambda a, b: round(float(20 * np.log10(np.sqrt(np.mean(mix[int(a*SR):int(b*SR)]**2)) + 1e-9)), 1)
meta = dict(bpm=112, key='C major', dur=DUR,
            section_rms_dbfs={f'{a}-{b}': rms(a, b) for a, b in [(0, 4), (4, 8), (8, 12), (12, 16), (16, 20), (20, 24), (24, 28), (28, 30)]},
            peak_dbfs=round(float(20 * np.log10(np.abs(mix).max())), 2))
json.dump(meta, open(os.path.join(HERE, 'score_meta.json'), 'w'), indent=1)
print(json.dumps(meta, indent=1))
