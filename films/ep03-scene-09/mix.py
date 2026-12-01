"""The 2026 Hardware Fix: Episode 3, Scene 9 — Score, Foley, Voice & Mix (75.00 s).
96 BPM (4/4), D major, 30 bars = 75.00 s.
Follows styles/precise-mechanism/STYLE.md strictly: plucked and struck pitched
percussion (harp, marimba, glockenspiel, vibraphone) over a light bass; foley
is the mechanism (metal ticks for the ratchet, a brass clack when the secondary
devices seat, a thin metallic swish for the dye); silence before the key
mechanical event (the contact), the click as the first sound after it; two
near-silences (43.4-44.0 s, before the contact; 67.4-68.0 s, before the end
card), voice about 10 dB above the bed, bed ducked under the voice.
Mastering to -14 LUFS happens in mux.sh.
"""
import os, sys, json
import numpy as np
import soundfile as sf
import soxr
from scipy.ndimage import uniform_filter1d

HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(HERE, '../..'))
sys.path.insert(0, LIB)

from core.audio.sfx import SR, add, noise, lp, hp, bp, env_exp, t_, norm, compress, limit, brown, quindar

EVJ = json.load(open(os.path.join(HERE, 'events.json'), encoding='utf-8'))
DUR = float(EVJ['dur'])
EV = EVJ['ev']
TL = json.load(open(os.path.join(HERE, 'timeline.json'), encoding='utf-8'))
T, VO, BPM = TL['T'], TL['VO'], TL['BPM']

BEAT = 60.0 / BPM   # 0.625 s
BAR = 4.0 * BEAT    # 2.50 s
N = int((DUR + 1.0) * SR)
rng = np.random.default_rng(1282)

def buf(): return np.zeros((N, 2), np.float32)
def sine(f, d, phase=0.0):
    tt = t_(d)
    return np.sin(2 * np.pi * f * tt + phase).astype(np.float32)
def tone(f, d, tau, gain=1.0):
    return sine(f, d) * env_exp(d, tau) * gain
def gliss(f0, f1, d, gain=1.0):
    tt = t_(d)
    phase = 2 * np.pi * (f0 * tt + (f1 - f0) * tt ** 2 / (2 * d))
    return np.sin(phase).astype(np.float32) * env_exp(d, d * 0.6) * gain

SILENCES = [(43.4, 44.0), (67.4, 68.0)]   # before the contact; before the end card
def bed_gain(t):
    g = 1.0
    for a, bnd in SILENCES:
        if a <= t < bnd:
            g = min(g, 0.06)
    if t >= T['card']:
        g *= max(0.0, 1.0 - (t - T['card']) / 4.0)
    return g

# ---------------- Bed: harp + marimba + glockenspiel + light bass ----------------
bed = buf()
# Harp: D-major broken chords in eighths (D | Bm | G | A, two bars each)
CHORDS = [[587.33, 739.99, 880.0], [493.88, 587.33, 739.99], [392.0, 493.88, 587.33], [440.0, 554.37, 659.25]]
for bar in range(30):
    t0 = bar * BAR
    if t0 >= T['card']:
        break
    ch = CHORDS[(bar // 2) % 4]
    for i in range(8):
        f = ch[i % 3] * (2 if i >= 6 else 1)
        add(bed, tone(f, 0.4, 0.18, 0.12) * bed_gain(t0 + i * BEAT / 2), t0 + i * BEAT / 2, 1.0, 0.0)
# Marimba: one pluck per beat on the D-major scale
PHRASE = [587.33, 739.99, 880.0, 987.77, 1108.7, 1174.7, 1318.5, 1174.7,
          1108.7, 987.77, 880.0, 739.99, 587.33, 659.25, 739.99, 587.33]
for i, f in enumerate(PHRASE):
    t0 = 2.0 + i * BEAT
    if t0 >= T['card']:
        break
    add(bed, tone(f, 0.5, 0.22, 0.14) * bed_gain(t0), t0, 1.0, 0.0)
# Light bass: roots per bar (D A Bm G, repeating)
ROOTS = [73.42, 110.0, 98.0, 98.0, 73.42, 110.0, 98.0, 82.41]
for i, f in enumerate(ROOTS):
    t0 = i * BAR * 2
    if t0 >= T['card']:
        break
    add(bed, tone(f, 1.8, 0.5, 0.20) * bed_gain(t0), t0, 1.0, 0.0)
# End card: D-major chord + glockenspiel sparkle
for f, g in [(587.33, 0.20), (739.99, 0.18), (880.0, 0.16)]:
    add(bed, tone(f, 4.0, 1.5, g), T['card'], 1.0, 0.0)
for i, f in enumerate([1174.7, 1318.5, 1568.0]):
    add(bed, tone(f, 0.8, 0.4, 0.12), T['card'] + 0.4 + i * 0.3, 1.0, 0.0)

# ---------------- Foley from events.json ----------------
foley = buf()
for e in EV:
    typ, t0 = e['type'], float(e['t'])
    d = float(e.get('d', 0.0))
    pan = float(e.get('pan', 0.0))
    if typ == 'title':
        for i in range(6):
            add(foley, tone(1800.0, 0.03, 0.012, 0.10), t0 + i * 0.07, 1.0, pan)
    elif typ == 'dot':
        # one recommendation dot lands: a short mallet tick, panned across the row
        p = -0.8 + (e.get('n', 0) / 18.0) * 1.6
        add(foley, tone(1568.0, 0.15, 0.08, 0.16), t0, 1.0, p)
    elif typ == 'pressure':
        # cabin air pressing the plug outward: a low airy swell
        sw = bp(noise(2.0), 200, 1200) * env_exp(2.0, 0.8) * 0.22
        add(foley, sw, t0, 1.0, pan)
    elif typ == 'ratchet':
        # one ratchet step: a short dry metallic click (three micro-clicks)
        add(foley, tone(1800.0, 0.04, 0.015, 0.28), t0, 1.0, pan)
        add(foley, tone(2400.0, 0.03, 0.012, 0.18), t0 + 0.02, 1.0, pan)
        add(foley, tone(900.0, 0.06, 0.025, 0.15), t0 + 0.04, 1.0, pan)
    elif typ == 'dye':
        # a part takes its colour: one note, panned to it (vibraphone for the
        # secondary devices — the accent)
        add(foley, tone(1046.5, 0.6, 0.3, 0.22), t0, 1.0, pan)
        add(foley, tone(1568.0, 0.5, 0.25, 0.12), t0 + 0.05, 1.0, pan)
    elif typ == 'reset':
        # the plug sliding back down and seating: a soft thud
        add(foley, tone(55.0, 0.5, 0.18, 0.5), t0, 1.0, pan)
        add(foley, tone(1200.0, 0.1, 0.04, 0.15), t0, 1.0, pan)
    elif typ == 'contact':
        # THE contact: the tab meets the catch lip — the click, then a low thud.
        # The bed is silent just before it; this is the first sound after.
        add(foley, tone(2500.0, 0.05, 0.02, 0.45), t0, 1.0, pan)
        add(foley, tone(180.0, 0.3, 0.12, 0.35), t0 + 0.03, 1.0, pan)
        add(foley, tone(1244.0, 0.4, 0.18, 0.20), t0 + 0.05, 1.0, pan)
    elif typ == 'stop':
        # the plug stops dead: a short metallic ring, cut short
        add(foley, tone(622.0, 0.5, 0.2, 0.18), t0, 1.0, pan)
    elif typ == 'gap':
        # the visible gap: a thin metallic swish
        sw = bp(noise(0.8), 800, 4000) * env_exp(0.8, 0.35) * 0.25
        add(foley, sw, t0, 1.0, pan)
    elif typ == 'seat':
        # the plug seats fully with a click: a brass clack + a low knock
        add(foley, tone(2500.0, 0.04, 0.015, 0.4), t0, 1.0, pan)
        add(foley, tone(55.0, 0.5, 0.18, 0.6), t0, 1.0, pan)
        for f, g in [(523.25, 0.25), (791.0, 0.15)]:
            add(foley, tone(f, 0.9, 0.35, g), t0, 1.0, pan)
    elif typ == 'rollout':
        # fleet-wide rollout: a bright glockenspiel arpeggio
        for i, f in enumerate([1174.7, 1318.5, 1568.0, 1760.0]):
            add(foley, tone(f, 0.6, 0.3, 0.14), t0 + i * 0.15, 1.0, pan)
    elif typ == 'card':
        pass

# ---------------- Voice ----------------
voice = buf()
for v in VO:
    path = os.path.join(HERE, 'voice', v['id'] + '.wav')
    data, sr = sf.read(path, dtype='float32')
    if sr != SR:
        data = soxr.resample(data, sr, SR)
    if data.ndim == 2:
        data = data.mean(axis=1)
    add(voice, data, v['t'], 1.0)

# Duck the bed under the voice (attack 40 ms, release 250 ms).
vmono = np.abs(voice[:, 0])
k = int(0.04 * SR)
env_v = uniform_filter1d(vmono, size=2 * k + 1)
duck = np.where(env_v > 0.01, 0.40, 1.0).astype(np.float32)
duck = uniform_filter1d(duck, size=int(0.25 * SR))
bed *= duck[:, None]

# ---------------- Mix + write ----------------
mix = bed * 0.9 + foley + voice
mix = np.stack([compress(mix[:, 0], thr=0.30, ratio=3.0),
                compress(mix[:, 1], thr=0.30, ratio=3.0)], axis=1)
mix = np.stack([limit(mix[:, 0], ceil=0.90), limit(mix[:, 1], ceil=0.90)], axis=1)
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'out', 'mix.wav')
os.makedirs(os.path.dirname(out), exist_ok=True)
sf.write(out, mix, SR, subtype='PCM_16')
print(f'wrote {out} ({len(mix) / SR:.2f} s, peak {np.abs(mix).max():.3f})')
