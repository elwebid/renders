"""The Door Plug: Episode 3, Scene 1 — Score, Foley, Voice & Mix (45.00 s).
96 BPM (4/4), D minor, 18 bars = 45.00 s.
Follows styles/dark-documentary/STYLE.md §7 strictly: wind ambience first, one sonar
ping per scan surge (with two quieter echoes, panned with the scan), a struck metallic
ring when the scan meets the subject — here, when the plug tears out — low strings and
bowed vibraphone held long, a quindar-like beep at the comparison, glockenspiel for the
end card, two true near-silences (14.55–15.50 s and 29.20–30.00 s), voice about 10 dB
above the bed, bed ducked under the voice. Mastering to -14 LUFS happens in mux.sh.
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
def b(bar, beat=0.0): return (bar - 1) * BAR + beat * BEAT
def sine(f, d, phase=0.0):
    tt = t_(d)
    return np.sin(2 * np.pi * f * tt + phase).astype(np.float32)
def tone(f, d, tau, gain=1.0):
    return sine(f, d) * env_exp(d, tau) * gain
def bed_gain(t):
    """Bed level over time: full during the climb, near-silence at the two silences."""
    g = 1.0
    for a, bnd in [(T['sil1Start'], T['event']), (T['sil2Start'], T['compare'])]:
        if a <= t < bnd:
            g = min(g, 0.06)
    # fade the bed out under the end card
    if t >= T['card']:
        g *= max(0.0, 1.0 - (t - T['card']) / 1.5)
    return g

# ---------------- Bed: low strings + bowed vibraphone (D minor) ----------------
bed = buf()
# Contrabass D2 + A2 held through the climb, with a slow bow swell
for f, g in [(73.42, 0.30), (110.0, 0.20)]:
    d = 14.5
    x = sine(f, d) * (0.4 + 0.6 * np.sin(np.pi * t_(d) / d)) * g
    add(bed, lp(x, 300), 0.0, 1.0)
# Bowed vibraphone open fifth under the title (4.2–9 s)
for f, g in [(587.33, 0.16), (880.0, 0.10)]:
    d = 5.0
    x = sine(f, d) * env_exp(d, 2.2) * g
    add(bed, x, 4.2, 1.0)
# Cello line tightening as the climb goes on: D3 -> F3 -> Eb3
for t0, f in [(9.0, 146.83), (11.0, 174.61), (13.0, 155.56)]:
    d = 2.2
    x = sine(f, d) * env_exp(d, 1.1) * 0.14
    add(bed, lp(x, 600), t0, 1.0)
# Vibraphone pulse in eighths under the comparison (30–43.5 s), getting denser
for i in range(22):
    t0 = 30.0 + i * BEAT / 2.0
    if t0 > 43.0:
        break
    f = 587.33 if i % 2 == 0 else 698.46
    add(bed, tone(f, 0.5, 0.35, 0.10), t0, 1.0)
# One bright chord at the end card (D major): bowed vibraphone + low strings
for f, g in [(293.66, 0.22), (369.99, 0.16), (440.0, 0.16), (587.33, 0.10)]:
    add(bed, tone(f, 2.0, 1.4, g), 43.5, 1.0)
# Glockenspiel sparkle as the card holds
for i, f in enumerate([1174.66, 1567.98, 1760.0]):
    add(bed, tone(f, 0.6, 0.25, 0.07), 43.5 + i * 0.35, 1.0)

# ---------------- Wind ambience (low, slow gusts) ----------------
wind = brown(46.0)
wind = lp(wind, 420)
tt = t_(46.0)
gust = 0.55 + 0.45 * np.sin(2 * np.pi * tt / 7.0 + 0.8) * np.sin(2 * np.pi * tt / 2.3)
wind = (wind * gust * 0.20).astype(np.float32)
add(bed, wind, 0.0, 1.0)
# Wind drops away in the two near-silences and after the event the cabin rush takes over
for a, bnd in [(T['sil1Start'], T['event']), (T['sil2Start'], T['compare'])]:
    pass  # handled by the bed_gain envelope below

# Apply the bed gain envelope (near-silences + end-card fade)
env = np.array([bed_gain(i / SR) for i in range(N)], dtype=np.float32)
env = uniform_filter1d(env, size=int(0.08 * SR))
bed *= env[:, None]

# ---------------- Foley from events.json ----------------
foley = buf()
for e in EV:
    typ, t0 = e['type'], float(e['t'])
    if typ == 'ping':
        # sonar ping with two quieter echoes, panned with the scan (left -> right)
        pan = -0.6 + 1.2 * (t0 / 9.0)
        for dt, g in [(0.0, 0.5), (0.18, 0.18), (0.36, 0.08)]:
            add(foley, tone(880.0, 0.7, 0.22, g), t0 + dt, 1.0, pan)
    elif typ == 'ignite':
        add(foley, tone(1318.5, 0.4, 0.12, 0.25), t0, 1.0)
    elif typ == 'blowout':
        # decompression rush: white-noise burst, band-passed, 0.8 s decay
        rush = bp(noise(1.2), 400, 3200) * env_exp(1.2, 0.28) * 0.9
        add(foley, rush, t0, 1.0)
        # struck metallic ring: inharmonic partials
        for f, g, tau in [(523.25, 0.5, 0.5), (791.0, 0.35, 0.35), (1244.0, 0.25, 0.22)]:
            add(foley, tone(f, 1.2, tau, g), t0, 1.0)
        # deep hit under the ring
        add(foley, tone(55.0, 0.9, 0.3, 0.7), t0, 1.0)
    elif typ == 'ring':
        for f, g in [(1046.5, 0.22), (1568.0, 0.12)]:
            add(foley, tone(f, 0.8, 0.4, g), t0, 1.0)
    elif typ == 'compare':
        add(foley, quindar(0.8), t0, 1.0)
    elif typ == 'card':
        add(foley, tone(880.0, 1.0, 0.6, 0.12), t0, 1.0)

# ---------------- Voice ----------------
voice = buf()
voice_gain = {}
for v in VO:
    path = os.path.join(HERE, 'voice', v['id'] + '.wav')
    data, sr = sf.read(path, dtype='float32')
    if sr != SR:
        data = soxr.resample(data, sr, SR)
    if data.ndim == 2:
        data = data.mean(axis=1)  # add() takes mono and pans it itself
    add(voice, data, v['t'], 1.0)
    voice_gain[v['id']] = (v['t'], v['t'] + v['dur'])

# Duck the bed under the voice: 300 Hz–4 kHz is the voice's band, so pull the bed
# down ~8 dB wherever speech is present (attack 40 ms, release 250 ms).
vmono = np.abs(voice[:, 0])
k = int(0.04 * SR)
env_v = uniform_filter1d(vmono, size=2 * k + 1)
duck = np.where(env_v > 0.01, 0.40, 1.0).astype(np.float32)
duck = uniform_filter1d(duck, size=int(0.25 * SR))
bed *= duck[:, None]

# ---------------- Mix + write ----------------
mix = bed * 0.9 + foley + voice
# compress() and limit() are mono: apply per channel
mix = np.stack([compress(mix[:, 0], thr=0.30, ratio=3.0),
                compress(mix[:, 1], thr=0.30, ratio=3.0)], axis=1)
mix = np.stack([limit(mix[:, 0], ceil=0.90), limit(mix[:, 1], ceil=0.90)], axis=1)
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'out', 'mix.wav')
os.makedirs(os.path.dirname(out), exist_ok=True)
sf.write(out, mix, SR, subtype='PCM_16')
print(f'wrote {out} ({len(mix) / SR:.2f} s, peak {np.abs(mix).max():.3f})')
