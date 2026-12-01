"""Twenty Minutes in the Sky: Episode 3, Scene 6 — Score, Foley, Voice & Mix (80.00 s).
96 BPM (4/4), D minor, 32 bars = 80.00 s.
Follows styles/dark-documentary/STYLE.md strictly: low strings and bowed
vibraphone held long, wind and room tone; scan foley is a sonar ping per
sweep revolution (with two quieter echoes) and a struck metallic ring when
the scan meets the separation; a quindar-like beep at each threshold
crossing; two near-silences (14.9-15.5 s, before the plug separates;
62.4-63.0 s, before the landing); voice about 10 dB above the bed, bed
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
N = int((DUR + 1.0) * SR)
rng = np.random.default_rng(1282)

def buf(): return np.zeros((N, 2), np.float32)
def sine(f, d, phase=0.0):
    tt = t_(d)
    return np.sin(2 * np.pi * f * tt + phase).astype(np.float32)
def tone(f, d, tau, gain=1.0):
    return sine(f, d) * env_exp(d, tau) * gain
def strings(f, d, gain=1.0):
    # a slow string swell: two detuned sines with a slow attack
    tt = t_(d)
    env = np.minimum(1.0, tt / (d * 0.4)) * np.exp(-tt / (d * 0.8))
    return (np.sin(2 * np.pi * f * tt) + np.sin(2 * np.pi * f * 1.003 * tt)) * env * gain * 0.5
def ping(t0, gain=0.30):
    # a sonar ping with two quieter echoes
    out = buf()
    add(out, tone(880.0, 1.2, 0.6, gain), t0, 1.0, 0.0)
    add(out, tone(880.0, 1.0, 0.5, gain * 0.4), t0 + 0.35, 1.0, 0.0)
    add(out, tone(880.0, 0.8, 0.4, gain * 0.2), t0 + 0.7, 1.0, 0.0)
    return out

SILENCES = [(14.9, 15.5), (62.4, 63.0)]   # before the separation; before the landing
def bed_gain(t):
    g = 1.0
    for a, bnd in SILENCES:
        if a <= t < bnd:
            g = min(g, 0.06)
    if t >= T['card']:
        g *= max(0.0, 1.0 - (t - T['card']) / 3.0)
    return g

# ---------------- Bed: low strings + bowed vibraphone + wind ----------------
bed = buf()
# Low strings: contrabass D2 + A2 held, cellos tightening under the descent
for t0, f, g in [(0.0, 73.42, 0.14), (0.0, 110.0, 0.10), (15.5, 73.42, 0.16),
                 (34.0, 87.31, 0.14), (44.0, 82.41, 0.12), (55.0, 73.42, 0.14),
                 (63.0, 73.42, 0.12)]:
    if t0 >= T['card']:
        break
    add(bed, strings(f, 8.0, g) * bed_gain(t0), t0, 1.0, 0.0)
    add(bed, strings(f * 1.5, 8.0, g * 0.6) * bed_gain(t0), t0, 1.0, 0.0)
# Bowed vibraphone: open fifth under the title, a pulse when the signal arrives
for t0, f in [(2.0, 587.33), (2.0, 880.0), (34.0, 587.33), (55.0, 587.33)]:
    add(bed, tone(f, 3.0, 1.2, 0.08) * bed_gain(t0), t0, 1.0, 0.0)
# Wind: low, slow gusts (brown noise, low-passed, slowly modulated)
wind = lp(brown(DUR + 1.0), 220) * 0.10
tt = np.arange(N) / SR
wind *= (0.7 + 0.3 * np.sin(2 * np.pi * tt / 9.0)).astype(np.float32)
for a, bnd in SILENCES:
    i0, i1 = int(a * SR), int(bnd * SR)
    wind[i0:i1] *= 0.05
bed += np.stack([wind, wind], axis=1)
# End card: the brightest chord (bowed vibraphone D major) + a final low D
for f, g in [(587.33, 0.14), (739.99, 0.12), (880.0, 0.10)]:
    add(bed, tone(f, 4.0, 1.5, g), T['card'] + 1.0, 1.0, 0.0)
add(bed, strings(73.42, 6.0, 0.14), T['card'] + 1.0, 1.0, 0.0)

# ---------------- Foley from events.json ----------------
foley = buf()
for e in EV:
    typ, t0 = e['type'], float(e['t'])
    pan = float(e.get('pan', 0.0))
    if typ == 'ping':
        foley += ping(t0, 0.22)
    elif typ == 'takeoff':
        # an air surge as the jet leaves the ground
        sw = bp(noise(1.2), 300, 1200) * env_exp(1.2, 0.4) * 0.16
        add(foley, sw, t0, 1.0, pan)
    elif typ == 'separation':
        # a struck metallic ring + a deep hit when the plug departs
        add(foley, tone(1244.0, 1.5, 0.7, 0.30), t0, 1.0, pan)
        add(foley, tone(622.0, 1.0, 0.5, 0.18), t0, 1.0, pan)
        add(foley, tone(55.0, 0.8, 0.3, 0.35), t0, 1.0, pan)
    elif typ == 'peak':
        add(foley, quindar(t0, 0.20), t0, 1.0, pan)
    elif typ == 'apdown':
        add(foley, quindar(t0, 0.20), t0, 1.0, pan)
        add(foley, quindar(t0 + 0.3, 0.16), t0 + 0.3, 1.0, pan)
    elif typ == 'below10k':
        add(foley, quindar(t0, 0.22), t0, 1.0, pan)
    elif typ == 'turn':
        add(foley, tone(2400.0, 0.04, 0.015, 0.18), t0, 1.0, pan)
    elif typ == 'warnclear':
        add(foley, quindar(t0, 0.18), t0, 1.0, pan)
    elif typ == 'land':
        # a soft thud + the chord breathing again
        add(foley, tone(110.0, 0.6, 0.25, 0.25), t0, 1.0, pan)
        add(foley, tone(587.33, 2.0, 0.8, 0.10), t0 + 0.2, 1.0, pan)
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
