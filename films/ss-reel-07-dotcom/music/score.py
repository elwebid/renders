"""The dot-com bubble — office-pop score (120 BPM, C major), 30.5 s.
Marimba eighths climb with the bubble, turn down after the Pets.com stamp,
thin out for the survivors and question, home chord on the loop return.
Run: .venv/bin/python films/ss-reel-07-dotcom/music/score.py -> score.wav + stems"""
import sys, os, json
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '../../..'))
sys.path.insert(0, ROOT)
from core.audio import sampler as S
from core.audio.sfx import SR, add, limit

S.seed(2000)
DUR = 30.5; N = int(DUR * SR)
BEAT = 0.5; E8 = 0.25
st = {k: np.zeros((N, 2), np.float32) for k in ['marimba', 'pizz', 'glock']}
# C major chords: C Am F G, then Am F Dm G for the fall
UP = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]]
DOWN = [[57, 60, 64], [53, 57, 60], [50, 53, 57], [48, 52, 55]]

def mar(t, m, vel=.55, g=.55, pan=0.0):
    add(st['marimba'], S.note('marimba', m, .5, vel), t, g, pan)
def pizz(t, m, vel=.7, g=.8):
    add(st['pizz'], S.note('cellos_pizz', m, .6, vel), t, g, -.1)
def glk(t, m, vel=.65, g=.7):
    add(st['glock'], S.note('glockenspiel', m + 12, .8, vel), t, g, .15)

bar = 0; t = 0.5
while t < 24.5:
    chords = UP if t < 14.5 else DOWN
    chord = chords[bar % 4]
    for i in range(8):
        tt = t + i * E8
        if tt >= 24.5: break
        step = i if t < 14.5 else 7 - i          # pattern turns downhill with the market
        m = chord[step % 3] + (12 if step in (3, 6, 7) else 0)
        mar(tt, m, vel=.48 if i % 2 else .6, g=.5, pan=-.15 + .05 * i)
    pizz(t, chord[0] - 24, .75, .8)
    pizz(t + 2 * BEAT, chord[0] - 17, .6, .6)
    bar += 1; t += 4 * BEAT
# glockenspiel: one note per Enter landing, pitch falls with the story
for tt, m in [(5.0, 72), (8.93, 76), (13.11, 67), (17.14, 64), (20.97, 60), (23.27, 64)]:
    glk(tt, m, .65, .65)
# question + home: soft pedal, closing C at the loop return
for tt, m in [(24.7, 60), (25.7, 64), (26.7, 67), (29.0, 60)]:
    mar(tt, m, vel=.45, g=.5)
pizz(29.0, 36, .6, .7); glk(29.0, 72, .55, .55)

mix = sum(st.values())
peak = np.abs(mix).max(); g = .89 / peak
for k in st: st[k] *= g
mix = limit(mix * g, .9)
os.makedirs(os.path.join(HERE, 'stems'), exist_ok=True)
sf.write(os.path.join(HERE, 'score.wav'), mix, SR, subtype='PCM_24')
for k, v in st.items(): sf.write(os.path.join(HERE, 'stems', k + '.wav'), v, SR, subtype='PCM_24')
rms = lambda a, b: round(float(20 * np.log10(np.sqrt(np.mean(mix[int(a * SR):int(b * SR)] ** 2)) + 1e-9)), 1)
meta = dict(bpm=120, dur=DUR, section_rms_dbfs={f'{a}-{b}': rms(a, b) for a, b in [(0, 4), (4, 8), (8, 12), (12, 16), (16, 20), (20, 24), (24, 28), (28, 30)]},
            peak_dbfs=round(float(20 * np.log10(np.abs(mix).max())), 2))
json.dump(meta, open(os.path.join(HERE, 'score_meta.json'), 'w'), indent=1)
print(json.dumps(meta, indent=1))
