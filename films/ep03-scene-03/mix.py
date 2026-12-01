"""What a Door Plug Actually Is: Episode 3, Scene 3 — Score, Foley, Voice & Mix (75.00 s).
96 BPM (4/4), D minor, 30 bars = 75.00 s.
Follows styles/hardcore-info/STYLE.md strictly: tuned mallets and plucks
(vibraphone, glockenspiel, pizzicato bass) plus a quiet plotter tick in 16ths,
foley from picture events, two near-silences (27.5-28.7 s, before the plug seats;
57.5-58.5 s, before the stop pads light), voice about 10 dB above the bed, bed
ducked under the voice. Mastering to -14 LUFS happens in mux.sh.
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
SIXTEENTH = BEAT / 4.0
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

SILENCES = [(27.5, 28.7), (57.5, 58.5)]   # before the plug seats; before the pads light
def bed_gain(t):
    g = 1.0
    for a, bnd in SILENCES:
        if a <= t < bnd:
            g = min(g, 0.06)
    if t >= T['card']:
        g *= max(0.0, 1.0 - (t - T['card']) / 4.0)
    return g

# ---------------- Bed: vibraphone plucks + pizzicato bass + plotter tick ----------------
bed = buf()
# Vibraphone: sparse D-minor-pentatonic phrase, one pluck per beat on the half-bars
PHRASE = [587.33, 698.46, 880.0, 698.46, 523.25, 587.33, 440.0, 523.25,
          587.33, 880.0, 1046.5, 698.46, 587.33, 523.25, 440.0, 349.23]
for i, f in enumerate(PHRASE):
    t0 = 2.0 + i * BAR / 2.0
    if t0 > 66.0:
        break
    x = tone(f, 0.9, 0.45, 0.16) + tone(f * 2.0, 0.9, 0.20, 0.05)
    add(bed, x, t0, 1.0, -0.2 if i % 2 == 0 else 0.2)
# Pizzicato bass: D2 on bar starts, A2 on beat 3
for bar in range(30):
    t0 = bar * BAR
    if t0 > 70.0:
        break
    add(bed, tone(73.42, 0.4, 0.22, 0.28), t0, 1.0, -0.1)
    add(bed, tone(110.0, 0.35, 0.20, 0.20), t0 + 2 * BEAT, 1.0, 0.1)
# Plotter tick in 16ths: the pen ticking as the drawing writes itself
for i in range(int(DUR / SIXTEENTH)):
    t0 = i * SIXTEENTH
    if t0 > 73.0:
        break
    add(bed, tone(2400.0, 0.03, 0.012, 0.035), t0, 1.0, 0.5 if i % 4 == 0 else -0.5)
# One bright chord at the end card (D major): bowed vibraphone
for f, g in [(293.66, 0.20), (369.99, 0.15), (440.0, 0.15), (587.33, 0.10)]:
    add(bed, tone(f, 2.5, 1.6, g), T['card'], 1.0)
for i, f in enumerate([1174.66, 1567.98, 1760.0]):
    add(bed, tone(f, 0.6, 0.25, 0.06), T['card'] + 0.4 + i * 0.35, 1.0)

# Apply the bed gain envelope (near-silences + end-card fade)
env = np.array([bed_gain(i / SR) for i in range(N)], dtype=np.float32)
env = uniform_filter1d(env, size=int(0.08 * SR))
bed *= env[:, None]

# ---------------- Foley from events.json ----------------
foley = buf()
for e in EV:
    typ, t0 = e['type'], float(e['t'])
    d = float(e.get('d', 0.0))
    pan = float(e.get('pan', 0.0))
    if typ == 'sweep':
        # the section plane sweeping across the barrel: soft filtered noise, L->R
        sw = bp(noise(d + 0.2), 300, 2400) * env_exp(d + 0.2, 0.5) * 0.35
        add(foley, sw, t0, 1.0, pan)
        add(foley, gliss(220.0, 440.0, d, 0.10), t0, 1.0, pan)
    elif typ == 'type':
        # plotter writing the title: a run of short pen ticks
        n = max(1, int(d / 0.07))
        for i in range(n):
            add(foley, tone(1800.0, 0.03, 0.012, 0.12), t0 + i * 0.07, 1.0, pan)
    elif typ == 'tick':
        # a single glockenspiel tick (a label lands, a pad lights)
        g = 0.22 if e.get('accent') else 0.14
        add(foley, tone(2093.0, 0.25, 0.12, g), t0, 1.0, pan)
    elif typ == 'lift':
        # the door lifting out: airy whoosh, rising
        whoosh = bp(noise(d + 0.3), 500, 4000) * env_exp(d + 0.3, 0.45) * 0.4
        add(foley, whoosh, t0, 1.0, pan)
        add(foley, gliss(330.0, 660.0, d, 0.08), t0, 1.0, pan)
    elif typ == 'zip':
        # the plug sliding in from inside: a zip of rising bandpassed noise
        z = bp(noise(d + 0.2), 400, 3200) * env_exp(d + 0.2, 0.7) * 0.35
        add(foley, z, t0, 1.0, pan)
        add(foley, gliss(180.0, 520.0, d, 0.12), t0, 1.0, pan)
    elif typ == 'seat':
        # the plug seats: a click, a low knock, and a short metallic ring
        add(foley, tone(2500.0, 0.04, 0.015, 0.4), t0, 1.0, pan)
        add(foley, tone(55.0, 0.5, 0.18, 0.6), t0, 1.0, pan)
        for f, g in [(523.25, 0.25), (791.0, 0.15)]:
            add(foley, tone(f, 0.9, 0.35, g), t0, 1.0, pan)
    elif typ == 'ruler':
        # the dimension line / title-block rules growing: a ratchet of ticks
        n = max(1, int(d / 0.09))
        for i in range(n):
            add(foley, tone(1500.0, 0.03, 0.012, 0.10), t0 + i * 0.09, 1.0, pan)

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
