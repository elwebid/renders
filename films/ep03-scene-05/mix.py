"""September 18-19, 2023 in Renton: Episode 3, Scene 5 — Score, Foley, Voice & Mix (85.00 s).
96 BPM (4/4), B minor turning to D major, 34 bars = 85.00 s.
Follows styles/archive-lighttable/STYLE.md strictly: a felt piano, a few
strings, the light table's ballast hum (100 Hz and harmonics) and starter
clicks; foley is the archive (loupe clack with a high ring, paper sweeps for
glides and lit lines, ticks for readings, a pen stroke for the verdict);
two near-silences (45.4-46.0 s, before the blank form appears; 65.4-66.0 s,
before the two records are held side by side); voice about 10 dB above the
bed, bed ducked under the voice. Mastering to -14 LUFS happens in mux.sh.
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
def felt(f, d, gain=1.0):
    # a felt piano note: soft attack, muted harmonics (fundamental + a quiet 2nd)
    return (tone(f, d, d * 0.28, gain) + tone(f * 2, d, d * 0.12, gain * 0.18))
def strings(f, d, gain=1.0):
    # a slow string swell: two detuned sines with a slow attack
    tt = t_(d)
    env = np.minimum(1.0, tt / (d * 0.4)) * np.exp(-tt / (d * 0.8))
    return (np.sin(2 * np.pi * f * tt) + np.sin(2 * np.pi * f * 1.003 * tt)) * env * gain * 0.5

SILENCES = [(45.4, 46.0), (65.4, 66.0)]   # before the blank form; before the two records
def bed_gain(t):
    g = 1.0
    for a, bnd in SILENCES:
        if a <= t < bnd:
            g = min(g, 0.06)
    if t >= T['card']:
        g *= max(0.0, 1.0 - (t - T['card']) / 3.0)
    return g

# ---------------- Bed: felt piano + a few strings ----------------
bed = buf()
# Felt piano: broken chords in eighths, Bm - G - D - A (then D major at the index)
CHORDS = [(493.88, 587.33, 739.99), (392.0, 493.88, 587.33), (587.33, 739.99, 880.0), (440.0, 554.37, 659.25)]
for bar in range(34):
    ch = CHORDS[bar % 4]
    t0 = bar * BAR
    if t0 >= T['card']:
        break
    for i in range(8):
        f = ch[i % 3] * (2 if i >= 6 else 1)
        add(bed, felt(f, 0.5, 0.11) * bed_gain(t0 + i * BEAT / 2), t0 + i * BEAT / 2, 1.0, 0.0)
# Strings: cello + viola under the lit lines and the verdict
for t0, f, g in [(2.0, 146.83, 0.10), (18.0, 146.83, 0.10), (37.0, 146.83, 0.10),
                 (47.0, 110.0, 0.12), (56.0, 146.83, 0.10), (73.0, 146.83, 0.14), (78.0, 146.83, 0.12)]:
    if t0 >= T['card']:
        break
    add(bed, strings(f, 6.0, g) * bed_gain(t0), t0, 1.0, 0.0)
    add(bed, strings(f * 1.5, 6.0, g * 0.7) * bed_gain(t0), t0, 1.0, 0.0)
# Ballast hum: 100 Hz and harmonics, quiet, under everything (stops inside the silences)
hum = buf()
for f, g in [(100.0, 0.05), (200.0, 0.02), (300.0, 0.012)]:
    add(hum, sine(f, DUR, 0.0) * g, 0.0, 1.0, 0.0)
for a, bnd in SILENCES:
    i0, i1 = int(a * SR), int(bnd * SR)
    hum[i0:i1] *= 0.05
bed += hum
# End card: the theme in D (F#4 - A4 - D5 - C#5 - A4) + a final D chord
for i, f in enumerate([739.99, 880.0, 1174.7, 1108.7, 880.0]):
    add(bed, felt(f, 0.6, 0.12), T['card'] + i * BEAT, 1.0, 0.0)
for f, g in [(587.33, 0.16), (739.99, 0.14), (880.0, 0.12)]:
    add(bed, tone(f, 4.0, 1.5, g), T['card'] + 1.0, 1.0, 0.0)

# ---------------- Foley from events.json ----------------
foley = buf()
for e in EV:
    typ, t0 = e['type'], float(e['t'])
    d = float(e.get('d', 0.0))
    pan = float(e.get('pan', 0.0))
    if typ == 'light':
        # starter clicks as the tubes catch
        for dt in (0.0, 0.17, 0.42, 0.55):
            add(foley, tone(2500.0, 0.03, 0.01, 0.25), t0 + dt, 1.0, pan)
    elif typ == 'title':
        for i in range(6):
            add(foley, tone(1800.0, 0.03, 0.012, 0.08), t0 + i * 0.07, 1.0, pan)
    elif typ == 'loupe':
        # the loupe on glass: a clack with a high ring
        add(foley, tone(1800.0, 0.05, 0.02, 0.30), t0, 1.0, pan)
        add(foley, tone(3200.0, 0.5, 0.25, 0.12), t0, 1.0, pan)
        add(foley, tone(220.0, 0.1, 0.04, 0.20), t0, 1.0, pan)
    elif typ == 'line':
        # a paper sweep as the line lights up
        sw = bp(noise(0.6), 800, 3000) * env_exp(0.6, 0.2) * 0.14
        add(foley, sw, t0, 1.0, pan)
        add(foley, tone(2093.0, 0.1, 0.04, 0.08), t0 + 0.1, 1.0, pan)
    elif typ == 'read':
        # a tick as the reading lands
        add(foley, tone(2400.0, 0.04, 0.015, 0.22), t0, 1.0, pan)
        add(foley, tone(1200.0, 0.1, 0.04, 0.10), t0 + 0.05, 1.0, pan)
    elif typ == 'blank':
        # the blank form slides onto the table: a long paper sweep
        sw = bp(noise(1.0), 600, 2500) * env_exp(1.0, 0.35) * 0.18
        add(foley, sw, t0, 1.0, pan)
    elif typ == 'ring':
        add(foley, tone(2400.0, 0.04, 0.015, 0.22), t0, 1.0, pan)
    elif typ == 'compare':
        # two cards landing, one after the other
        for dt in (0.0, 0.3):
            add(foley, tone(1800.0, 0.05, 0.02, 0.22), t0 + dt, 1.0, pan)
    elif typ == 'verdict':
        # a pen stroke: a short dry scratch + a low piano note
        st = bp(noise(0.4), 1500, 4000) * env_exp(0.4, 0.15) * 0.20
        add(foley, st, t0, 1.0, pan)
        add(foley, felt(146.83, 1.5, 0.20), t0, 1.0, pan)
    elif typ == 'index':
        for i in range(5):
            add(foley, tone(2400.0, 0.03, 0.012, 0.12), t0 + 0.2 + i * 0.15, 1.0, pan)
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
