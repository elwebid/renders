"""The Stop-Pad Paradox & 4 Missing Bolts: Episode 3, Scene 3 (REDO) — Score, Foley, Voice & Mix (90.00 s).
96 BPM (4/4), D major, 36 bars = 90.00 s.
Follows styles/teardown/STYLE.md strictly: tuned mallets (marimba, vibraphone,
glockenspiel), a round bass, a short synthetic kick and small dry percussion;
foley is the material (metal clacks, bolt clicks, ratchet ticks, blow-off whoosh),
two near-silences (33.4-34.0 s, before the explode; 68.4-69.0 s, before the
blow-off), voice about 10 dB above the bed, bed ducked under the voice.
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

SILENCES = [(33.4, 34.0), (68.4, 69.0)]   # before the explode; before the blow-off
def bed_gain(t):
    g = 1.0
    for a, bnd in SILENCES:
        if a <= t < bnd:
            g = min(g, 0.06)
    if t >= T['card']:
        g *= max(0.0, 1.0 - (t - T['card']) / 4.0)
    return g

# ---------------- Bed: marimba + vibraphone + round bass + kick/claves ----------------
bed = buf()
# Marimba: D-major phrase, one pluck per beat (D F# A B C# D E F#)
PHRASE = [587.33, 739.99, 880.0, 987.77, 1108.7, 1174.7, 1318.5, 1174.7,
          1108.7, 987.77, 880.0, 739.99, 587.33, 659.25, 739.99, 587.33]
for i, f in enumerate(PHRASE):
    t0 = 2.0 + i * BEAT
    if t0 >= T['card']:
        break
    add(bed, tone(f, 0.5, 0.22, 0.16) * bed_gain(t0), t0, 1.0, 0.0)
# Vibraphone: sparse chord tones on the half-bars (D major 7)
for i, f in enumerate([1174.7, 987.77, 880.0, 739.99]):
    t0 = 4.0 + i * BAR * 2
    if t0 >= T['card']:
        break
    add(bed, tone(f, 1.2, 0.6, 0.10) * bed_gain(t0), t0, 1.0, 0.0)
# Round bass: roots per bar (D A Bm G, repeating)
ROOTS = [73.42, 110.0, 98.0, 98.0, 73.42, 110.0, 98.0, 82.41]
for i, f in enumerate(ROOTS):
    t0 = i * BAR * 2
    if t0 >= T['card']:
        break
    add(bed, tone(f, 1.8, 0.5, 0.22) * bed_gain(t0), t0, 1.0, 0.0)
# Kick on 1 and 3, claves on 2 and 4 (soft, dry)
for bar in range(36):
    t0 = bar * BAR
    if t0 >= T['card']:
        break
    for b, g in [(0, 0.30), (2, 0.30)]:
        add(bed, tone(55.0, 0.18, 0.07, g) * bed_gain(t0 + b * BEAT), t0 + b * BEAT, 1.0, 0.0)
    for b in [1, 3]:
        add(bed, tone(2000.0, 0.03, 0.012, 0.06) * bed_gain(t0 + b * BEAT), t0 + b * BEAT, 1.0, 0.0)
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
    elif typ == 'doorOut':
        # the active door sliding away: a soft dry slide
        z = bp(noise(1.0), 500, 3000) * env_exp(1.0, 0.45) * 0.25
        add(foley, z, t0, 1.0, pan)
    elif typ == 'wider':
        # the wider-than-the-hole callout: one dry tick
        add(foley, tone(1800.0, 0.05, 0.02, 0.22), t0, 1.0, pan)
    elif typ == 'pressure':
        # cabin air pressing the plug outward: a low airy swell
        sw = bp(noise(2.0), 200, 1200) * env_exp(2.0, 0.8) * 0.22
        add(foley, sw, t0, 1.0, pan)
    elif typ == 'pad':
        # one stop pad lights: a short metallic tick, panned across the rim
        p = -0.8 + (e.get('n', 0) / 11.0) * 1.6
        add(foley, tone(2093.0, 0.25, 0.12, 0.20), t0, 1.0, p)
        add(foley, tone(1568.0, 0.15, 0.08, 0.10), t0, 1.0, p)
    elif typ == 'strain':
        # the plug straining against the pads: a low creak (filtered noise swell)
        cr = bp(noise(1.5), 120, 600) * env_exp(1.5, 0.6) * 0.30
        add(foley, cr, t0, 1.0, pan)
        add(foley, gliss(90.0, 70.0, 1.5, 0.12), t0, 1.0, pan)
    elif typ == 'boltOut':
        # the four bolts lifting out together: a metallic clink
        add(foley, tone(2500.0, 0.05, 0.02, 0.30), t0, 1.0, pan)
        add(foley, tone(1200.0, 0.2, 0.08, 0.18), t0 + 0.05, 1.0, pan)
    elif typ == 'slide':
        # the plug sliding up off the pads: a dry metal slide
        z = bp(noise(1.2), 600, 3600) * env_exp(1.2, 0.5) * 0.32
        add(foley, z, t0, 1.0, pan)
        add(foley, gliss(220.0, 520.0, 1.2, 0.10), t0, 1.0, pan)
    elif typ == 'lift':
        # the plug lifting clear: an airy whoosh, rising
        whoosh = bp(noise(1.5), 500, 4000) * env_exp(1.5, 0.45) * 0.35
        add(foley, whoosh, t0, 1.0, pan)
        add(foley, gliss(330.0, 660.0, 1.5, 0.08), t0, 1.0, pan)
    elif typ == 'dive':
        # the camera diving into the gap: a swoosh starting just before
        whoosh = bp(noise(1.0), 400, 3200) * env_exp(1.0, 0.4) * 0.30
        add(foley, whoosh, t0, 1.0, pan)
    elif typ == 'return':
        # the plug settling back: a soft thud
        add(foley, tone(55.0, 0.5, 0.18, 0.5), t0, 1.0, pan)
        add(foley, tone(1200.0, 0.1, 0.04, 0.15), t0, 1.0, pan)
    elif typ == 'boltIn':
        # one bolt seating: a click + a low thock
        add(foley, tone(2500.0, 0.04, 0.015, 0.35), t0, 1.0, pan)
        add(foley, tone(180.0, 0.15, 0.06, 0.25), t0, 1.0, pan)
    elif typ == 'seat':
        # all four home: a click, a low knock, a short metallic ring
        add(foley, tone(2500.0, 0.04, 0.015, 0.4), t0, 1.0, pan)
        add(foley, tone(55.0, 0.5, 0.18, 0.6), t0, 1.0, pan)
        for f, g in [(523.25, 0.25), (791.0, 0.15)]:
            add(foley, tone(f, 0.9, 0.35, g), t0, 1.0, pan)
    elif typ == 'ghost':
        # the bolts ghosting out: a soft shimmer (high, quiet)
        add(foley, tone(3136.0, 0.8, 0.4, 0.08), t0, 1.0, pan)
        add(foley, tone(2637.0, 0.8, 0.4, 0.06), t0 + 0.1, 1.0, pan)
    elif typ == 'ratchet':
        # one ratchet step: a short dry metallic click
        add(foley, tone(1800.0, 0.05, 0.02, 0.28), t0, 1.0, pan)
        add(foley, tone(900.0, 0.08, 0.03, 0.15), t0, 1.0, pan)
    elif typ == 'blowOff':
        # the panel blowing clean off: a big whoosh + a bang
        whoosh = bp(noise(1.2), 300, 5000) * env_exp(1.2, 0.35) * 0.55
        add(foley, whoosh, t0, 1.0, pan)
        add(foley, tone(50.0, 0.8, 0.25, 0.8), t0, 1.0, pan)
        add(foley, tone(3000.0, 0.06, 0.02, 0.35), t0, 1.0, pan)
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
