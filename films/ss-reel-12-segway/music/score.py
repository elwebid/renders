"""The Segway — iso-infographic score (112 BPM, G major), 30.5 s.
Kalimba eighths, nylon guitar chords, pizzicato bass, two-note chime motif
on reveal beats. Different key/palette from Reels 09-11."""
import sys, os, json
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '../../..'))
sys.path.insert(0, ROOT)
from core.audio import sampler as S
from core.audio.sfx import SR, add, limit
S.seed(2001)
DUR = 30.5; N = int(DUR * SR)
BEAT = 60 / 112; E8 = BEAT / 2
st = {k: np.zeros((N, 2), np.float32) for k in ['kalimba', 'guitar', 'pizz']}
# G major: G Em C D, then Em C Am D
UP = [[67, 71, 74], [64, 67, 71], [60, 64, 67], [62, 66, 69]]
DOWN = [[64, 67, 71], [60, 64, 67], [57, 60, 64], [62, 66, 69]]
def kal(t, m, vel=.55, g=.6, pan=0.0): add(st['kalimba'], S.note('kalimba', m, .6, vel), t, g, pan)
def gui(t, m, vel=.5, g=.45): add(st['guitar'], S.note('guitar_nylon', m, 1.2, vel), t, g, -.12)
def pizz(t, m, vel=.7, g=.8): add(st['pizz'], S.note('cellos_pizz', m, .6, vel), t, g, .08)
bar = 0; t = 0.5
while t < 26.2:
    chords = UP if t < 18.6 else DOWN
    chord = chords[bar % 4]
    for i in range(8):
        tt = t + i * E8
        if tt >= 26.2: break
        step = (i * 2) % 3 if t < 18.6 else (7 - i) % 3
        kal(tt, chord[step], vel=.45 if i % 2 else .58, g=.55, pan=-.15 + .05 * i)
    for j, m in enumerate(chord): gui(t + j * 0.03, m - 12, .42, .4)
    pizz(t, chord[0] - 24, .75, .8)
    pizz(t + 2 * BEAT, chord[0] - 17, .6, .6)
    bar += 1; t += 4 * BEAT
# two-note station chime motif (D5 -> B4) on reveal beats
for tt in [0.95, 12.07, 23.85]:
    kal(tt, 74, .65, .7, .15); kal(tt + 0.22, 71, .6, .65, .15)
for tt, m in [(16.35, 79), (20.35, 67), (27.18, 74)]:
    kal(tt, m, .6, .6)
for tt, m in [(26.6, 71), (27.6, 74), (28.6, 79), (29.4, 67)]:
    kal(tt, m, vel=.45, g=.5)
pizz(28.6, 43, .6, .7)
mix = sum(st.values())
peak = np.abs(mix).max(); g = .89 / peak
for k in st: st[k] *= g
mix = limit(mix * g, .9)
os.makedirs(os.path.join(HERE, 'stems'), exist_ok=True)
sf.write(os.path.join(HERE, 'score.wav'), mix, SR, subtype='PCM_24')
for k, v in st.items(): sf.write(os.path.join(HERE, 'stems', k + '.wav'), v, SR, subtype='PCM_24')
rms = lambda a, b: round(float(20 * np.log10(np.sqrt(np.mean(mix[int(a*SR):int(b*SR)]**2)) + 1e-9)), 1)
meta = dict(bpm=112, dur=DUR, section_rms_dbfs={f'{a}-{b}': rms(a, b) for a, b in [(0,4),(4,8),(8,12),(12,16),(16,20),(20,24),(24,28),(28,30)]},
            peak_dbfs=round(float(20*np.log10(np.abs(mix).max())), 2))
json.dump(meta, open(os.path.join(HERE, 'score_meta.json'), 'w'), indent=1)
print(json.dumps(meta, indent=1))
