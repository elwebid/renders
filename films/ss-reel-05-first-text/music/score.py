"""The first text message — original motorik score (120 BPM, A dorian), 30 s.
Layers build per shot; the drums drop while the red square travels (10.3-13.8),
leaving only its sine glide; the band thins to a bass pedal for the question.
Run: .venv/bin/python films/ss-reel-05-first-text/music/score.py -> score.wav + stems/*.wav + score_meta.json"""
import sys, os, json
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '../../..'))
sys.path.insert(0, ROOT)
from core.audio import sampler as S
from core.audio.sfx import SR, add, limit, lp

S.seed(1992); rng = np.random.default_rng(1992)
SC = json.load(open(os.path.join(HERE, '..', 'score.json')))
MIDI = SC['midi']
E8, E16, BAR = .25, .125, 2.0
DUR = 30.5; N = int(DUR * SR)
st = {k: np.zeros((N, 2), np.float32) for k in ['drums', 'bass', 'lead', 'fx']}
glk = np.zeros((N, 2), np.float32); cym = np.zeros((N, 2), np.float32)

# ---------------- drums (MuldjordKit) ----------------
def kit(v, t, vel, gain=1.0, pan=0.0): add(st['drums'], S.hit('drum_kit', v, vel), t, gain, pan)
def kick(t, vel=.85, g=1.0): kit('kick_drum_left', t, vel, g)
def snare(t, vel=.7, g=.8): kit('snare_1', t, vel, g, .05)
def hat(t, vel=.45, g=.42): add(cym, S.hit('drum_kit', 'hi_hat_closed', vel), t, g, .25)
def crash(t, vel=.8, g=.55, pan=-.2): add(cym, S.hit('drum_kit', 'crash_left', vel), t, g, pan)

def motorik_bar(t0, hats=True, full=True):
    for b in (0, 1.0, 1.25): kick(t0 + b, .9 if b != 1.25 else .7)
    if full:
        snare(t0 + .5); snare(t0 + 1.5)
    if hats:
        for i in range(8): hat(t0 + i * E8, .55 if i % 2 else .38, .40 if i % 2 else .30)

for i in range(12): hat(.5 + i * E16, .22, .16)                    # 0-2 grid ticks
for i in range(8): hat(2.0 + i * E8, .5 if i % 2 else .35, .34)    # 2-4
kick(2.0, .8)
for t0 in np.arange(4.0, 10.0, BAR): motorik_bar(t0)               # date + typing
for t0 in np.arange(14.0, 24.0, BAR): motorik_bar(t0)              # phone + pager
for t0 in np.arange(24.0, 26.0, BAR): motorik_bar(t0)              # nokia
crash(4.0, .8, .5); crash(14.0, .9, .6); crash(24.0, .8, .5, .2)
for i in range(4): hat(26.0 + i * .5, .3, .22)                     # 26-28 metronome ticks (question)

# ---------------- bass (FreePats finger bass) ----------------
def bnote(t, m, d=.22, vel=.75, g=1.0): add(st['bass'], S.note('electric_bass', m, d, vel, release=.05), t, g, -.05)
A1 = MIDI[0] - 24
for t0 in np.arange(4.0, 10.0, BAR):                               # A pedal, octave jump on the last eighth
    for i in range(8): bnote(t0 + i * E8, A1 + (12 if i == 7 else 0), vel=.8 if i % 2 == 0 else .68)
for t0 in np.arange(14.0, 24.0, BAR):
    for i in range(8): bnote(t0 + i * E8, A1 + (12 if i == 7 else 0), vel=.8 if i % 2 == 0 else .68)
for i in range(4): bnote(24.0 + i * .5, A1, .45, .35, .45)          # 24-26 soft pulse
for i in range(4): bnote(26.0 + i * .5, A1, .45, .35, .45)          # 26-28 bass pedal under the question
bnote(28.0, A1, 1.9, .6, .9)

# ---------------- lead: glockenspiel on the Nokia bars ----------------
def lnote(t, m, d, gvel=.72):
    add(glk, S.note('glockenspiel', m + 24, max(d, .6), gvel), t, 1.0, .1)
for i, h in enumerate(SC['bars']):
    lnote(23.5 + i * E8, MIDI[i % len(MIDI)], E8, .6 if i != 3 else .95)

# ---------------- fx: the red square's sine glide (the exception sings) ----------------
def glide():
    t = np.arange(int(3.3 * SR)) / SR + 10.3
    m = np.interp(t, [10.3, 13.6], [57, 69])
    hz = lambda mm: 440 * 2 ** ((mm - 69) / 12)
    ph = 2 * np.pi * np.cumsum(hz(m)) / SR
    y = np.sin(ph) + .15 * np.sin(2 * ph)
    env = np.minimum(1, (t - 10.3) / .03) * np.minimum(1, (13.6 - t) / .02)
    return (y * env * .12).astype(np.float32)
add(st['fx'], glide(), 10.3, 1.0, .15)

# ---------------- tame the bright parts ----------------
st['lead'] += np.stack([lp(glk[:, i], 5200, 2) for i in range(2)], 1).astype(np.float32)
st['drums'] += np.stack([lp(cym[:, i], 7500, 1) for i in range(2)], 1).astype(np.float32)

mix = sum(st.values())
peak = np.abs(mix).max(); g = .89 / peak
for k in st: st[k] *= g
mix = limit(mix * g, .9)
os.makedirs(os.path.join(HERE, 'stems'), exist_ok=True)
sf.write(os.path.join(HERE, 'score.wav'), mix, SR, subtype='PCM_24')
for k, v in st.items(): sf.write(os.path.join(HERE, 'stems', k + '.wav'), v, SR, subtype='PCM_24')

rms = lambda a, b: round(float(20 * np.log10(np.sqrt(np.mean(mix[int(a * SR):int(b * SR)] ** 2)) + 1e-9)), 1)
meta = dict(bpm=120, dur=DUR,
            section_rms_dbfs={f'{a}-{b}': rms(a, b) for a, b in
                              [(0, 3), (3, 8), (8, 10), (10, 14), (14, 20), (20, 24), (24, 26), (26, 29), (29, 30)]},
            peak_dbfs=round(float(20 * np.log10(np.abs(mix).max())), 2))
json.dump(meta, open(os.path.join(HERE, 'score_meta.json'), 'w'), indent=1)
print(json.dumps(meta, indent=1))
