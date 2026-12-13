"""The fax machine — manual-ensemble score (96 BPM, F major), 30.5 s.
Marimba eighths count the steps, pizzicato cello walks the bass, glockenspiel
marks each part landing. Thins under the stamp and question.
Run: .venv/bin/python films/ss-reel-06-fax/music/score.py -> score.wav + stems + score_meta.json"""
import sys, os, json
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '../../..'))
sys.path.insert(0, ROOT)
from core.audio import sampler as S
from core.audio.sfx import SR, add, limit, lp

S.seed(1843)
DUR = 30.5; N = int(DUR * SR)
BEAT = 60 / 96; E8 = BEAT / 2
st = {k: np.zeros((N, 2), np.float32) for k in ['marimba', 'pizz', 'glock']}
# F major: F G A Bb C D E
SCALE = [53, 55, 57, 58, 60, 62, 64, 65]
CHORDS = [[53, 57, 60], [50, 53, 57], [46, 50, 53], [48, 52, 55]]  # F Dm Bb C (midi roots low)

def mar(t, m, vel=.6, g=.8, pan=0.0):
    add(st['marimba'], S.note('marimba', m, .5, vel), t, g, pan)
def pizz(t, m, vel=.7, g=.9):
    add(st['pizz'], S.note('cellos_pizz', m, .6, vel), t, g, -.1)
def glk(t, m, vel=.65, g=.8):
    add(st['glock'], S.note('glockenspiel', m + 24, .8, vel), t, g, .15)

# bars of 4 beats from 0.5 s; pattern per bar, chord changes every bar
bar = 0
t = 0.5
while t < 25.0:
    chord = CHORDS[bar % 4]
    for i in range(8):
        tt = t + i * E8
        if tt >= 25.0: break
        m = chord[i % 3] + 12 + (12 if i in (3, 6) else 0)
        mar(tt, m, vel=.5 if i % 2 else .62, g=.55, pan=-.15 + .05 * i)
    pizz(t, chord[0] - 12, .75, .8)
    pizz(t + 2 * BEAT, chord[0] - 5, .6, .65)
    bar += 1; t += 4 * BEAT
# glockenspiel: one bright note per step landing
for tt, m in [(0.5, 65), (2.9, 64), (8.25, 62), (13.55, 65), (17.35, 60), (20.8, 62), (22.6, 64), (25.55, 65)]:
    glk(tt, m, .7, .75)
# question: soft marimba pedal, then a closing F
for tt, m in [(26.6, 53), (27.85, 57), (29.0, 53)]:
    mar(tt, m + 12, vel=.45, g=.5)
pizz(29.0, 41, .6, .7)
glk(29.0, 65, .55, .6)

mix = sum(st.values())
peak = np.abs(mix).max(); g = .89 / peak
for k in st: st[k] *= g
mix = limit(mix * g, .9)
os.makedirs(os.path.join(HERE, 'stems'), exist_ok=True)
sf.write(os.path.join(HERE, 'score.wav'), mix, SR, subtype='PCM_24')
for k, v in st.items(): sf.write(os.path.join(HERE, 'stems', k + '.wav'), v, SR, subtype='PCM_24')
rms = lambda a, b: round(float(20 * np.log10(np.sqrt(np.mean(mix[int(a * SR):int(b * SR)] ** 2)) + 1e-9)), 1)
meta = dict(bpm=96, dur=DUR, section_rms_dbfs={f'{a}-{b}': rms(a, b) for a, b in [(0, 3), (3, 8), (8, 13), (13, 17), (17, 20), (20, 25), (25, 29), (29, 30)]},
            peak_dbfs=round(float(20 * np.log10(np.abs(mix).max())), 2))
json.dump(meta, open(os.path.join(HERE, 'score_meta.json'), 'w'), indent=1)
print(json.dumps(meta, indent=1))
