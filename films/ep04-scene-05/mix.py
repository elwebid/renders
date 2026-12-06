"""Original 84 BPM D-minor score, audible signal carrier, procedural foley & voice mix for ep04-scene-05.
Run from $LIB: .venv/bin/python films/ep04-scene-05/mix.py
"""
import json
import os
import sys
import numpy as np
import soundfile as sf
import soxr

HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, LIB)

from core.audio import sampler as S
from core.audio.sfx import SR, bp, lp, hp, add, click, clack, thump, compress

TL = json.load(open(os.path.join(HERE, 'timeline.json'), encoding='utf-8'))
EVF = json.load(open(os.path.join(HERE, 'events.json'), encoding='utf-8'))

DUR = float(TL['DUR'])
N = int(round(DUR * SR))
BEAT = float(TL['BEAT'])
E8 = BEAT * 0.5
BAR = 4.0 * BEAT
T = TL['T']
EV = EVF['ev']

tt = np.arange(N) / SR
rng = np.random.default_rng(405)

fx = np.zeros((N, 2), dtype=np.float64)
music = np.zeros((N, 2), dtype=np.float64)

NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def m_(s):
    acc = 0
    i = 1
    if len(s) > 1 and s[1] in ('#', 'b'):
        acc = 1 if s[1] == '#' else -1
        i = 2
    return 12 * (int(s[i:]) + 1) + NOTE[s[0]] + acc


def midi_hz(m):
    return 440.0 * 2.0 ** ((m - 69.0) / 12.0)


# ------------------------------------------------------------------ 1. Ambience (electrical air + phosphor hum)
air = lp(rng.standard_normal(N), 850, 2) * 0.0045
hum = (
    0.0011 * np.sin(2 * np.pi * 120 * tt)
    + 0.0007 * np.sin(2 * np.pi * 240 * tt + 0.9)
    + 0.0004 * np.sin(2 * np.pi * 360 * tt + 1.7)
)
# Silence #1 (34.25..35.04) & Silence #2 (68.50..70.00) drop hum completely
s1_cut = 1.0 - np.clip((tt - 34.10) / 0.12, 0, 1) * np.clip((35.08 - tt) / 0.08, 0, 1)
s2_cut = 1.0 - np.clip((tt - 68.50) / 0.12, 0, 1) * np.clip((70.00 - tt) / 0.12, 0, 1)
amb_env = np.clip(tt / 0.4, 0, 1) * np.clip((DUR - tt) / 0.3, 0, 1) * s1_cut * s2_cut
fx += np.stack([air + hum, np.roll(air, 947) + hum], 1) * amb_env[:, None]

# ------------------------------------------------------------------ 2. Audible D3 (146.83 Hz) signal carrier
f_sig = 146.832
sig_clean = np.sin(2 * np.pi * f_sig * tt)
sig_dirty = (
    np.sin(2 * np.pi * f_sig * tt)
    + 0.45 * np.sin(2 * np.pi * 3 * f_sig * tt)
    + 0.28 * np.sin(2 * np.pi * 5 * f_sig * tt)
    + 0.22 * np.sin(2 * np.pi * 2.76 * f_sig * tt)
)
# Active during RTM/Pre-80 (0..33.2), shallow spikes (48.0..68.5), Dives 81-88 (73.8..77.7)
m_clean = np.clip((tt - 1.0) / 0.4, 0, 1) * np.clip((T['dive80Bang'] - tt) / 0.1, 0, 1)
m_dirty = (
    np.clip((tt - T['run2']) / 0.25, 0, 1) * np.clip((T['stop2'] - tt) / 0.1, 0, 1)
    + 0.65 * np.clip((tt - T['dives81_88_0']) / 0.2, 0, 1) * np.clip((T['stampHit'] - tt) / 0.1, 0, 1)
)
sig = lp(sig_clean * m_clean * 0.008 + sig_dirty * m_dirty * 0.011, 2800, 2)
fx += np.stack([sig, sig], 1)


# ------------------------------------------------------------------ 3. Procedural Foley
def chirp(d, f0, f1, v, decay=0.45):
    t = np.arange(int(d * SR)) / SR
    f = f0 * (f1 / f0) ** (t / max(d, 1e-4))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / max(d * decay, 1e-4)) * np.minimum(1, t / 0.01) * v


def blip(f=2400, d=0.03, v=1.0):
    t = np.arange(int(d * SR)) / SR
    return np.sin(2 * np.pi * f * t) * np.exp(-t / (d / 3.0)) * v


def tick(v=1.0, f=5200):
    t = np.arange(int(0.012 * SR)) / SR
    return hp(rng.standard_normal(len(t)) * np.exp(-t / 0.0025), 2400) * 0.55 * v + np.sin(2 * np.pi * f * t) * np.exp(-t / 0.002) * 0.25 * v


def sweep_noise(d, f0, f1, v):
    n = max(64, int(d * SR))
    z = rng.standard_normal(n)
    out = np.zeros(n)
    k = 12
    for i in range(k):
        a, b = i * n // k, (i + 1) * n // k
        fc = f0 * (f1 / f0) ** (i / (k - 1))
        out[a:b] = bp(z, max(60, fc * 0.7), min(18000, fc * 1.4), 2)[a:b]
    u = np.arange(n) / n
    return out * (np.sin(np.pi * u) ** 0.8) * v


def fiber_snap(v=1.0):
    t = np.arange(int(0.18 * SR)) / SR
    n1 = hp(rng.standard_normal(len(t)), 1400) * np.exp(-t / 0.018) * 0.55
    r1 = np.sin(2 * np.pi * 1950 * t) * np.exp(-t / 0.055) * 0.22
    return (n1 + r1) * v


for e in EV:
    ty, t = e['type'], float(e['t'])
    if ty == 'ignite':
        add(fx, clack(pitch=0.85, v=1.0) * 0.28, t, 1.0, -0.1)
        add(fx, thump(v=1.0, f=58) * 0.14, t, 1.0, 0.0)
        add(fx, chirp(0.45, 180, 1250, 0.045), t + 0.02, 1.0, 0.0)
    elif ty == 'ae_ping':
        f = float(e.get('freq', 2100))
        add(fx, tick(0.9, f * 1.6) * 0.10, t, 1.0, e.get('pan', 0.0))
        add(fx, blip(f, 0.16, 0.06), t + 0.008, 1.0, e.get('pan', 0.0))
    elif ty == 'glyph':
        add(fx, tick(0.55, 6200) * 0.045, t, 1.0, e.get('pan', 0.0) * 0.6)
    elif ty == 'morph':
        d = float(e.get('d', 2.4))
        add(fx, sweep_noise(d, 2800, 420, 0.09), t, 1.0, -0.15)
        add(fx, thump(v=1.0, f=68) * 0.09, t + d - 0.1, 1.0, 0.0)
    elif ty in ('run', 'stop'):
        add(fx, clack(pitch=1.2 if ty == 'run' else 0.92, v=1.0) * 0.26, t, 1.0, -0.15 if ty == 'run' else 0.15)
    elif ty in ('sweep_tick', 'detent', 'dive_tick'):
        add(fx, click(pitch=1.5 if ty != 'dive_tick' else 1.25, v=0.9) * 0.11, t, 1.0, e.get('pan', 0.0))
    elif ty == 'dive80_bang':
        # Loud carbon-fiber bang well finished before 34.35 s silence
        add(fx, fiber_snap(1.0) * 0.50, t, 1.0, 0.0)
        add(fx, thump(v=1.0, f=48) * 0.34, t, 1.0, 0.0)
        add(fx, clack(pitch=0.75, v=1.0) * 0.32, t + 0.015, 1.0, 0.1)
    elif ty == 'dive_zoom':
        d = float(e.get('d', 2.6))
        add(fx, sweep_noise(d, 2200, 240, 0.10), t, 1.0, 0.0)
        add(fx, chirp(d, 820, 120, 0.035, 0.85), t, 1.0, 0.0)
    elif ty == 'cursor':
        add(fx, blip(1760, 0.04, 1.0) * 0.055, t, 1.0, 0.35)
        add(fx, blip(2640, 0.04, 1.0) * 0.055, t + 0.11, 1.0, 0.35)
    elif ty == 'spike':
        add(fx, fiber_snap(0.75) * 0.22, t, 1.0, e.get('pan', 0.0))
        add(fx, blip(2950, 0.035, 0.045), t, 1.0, e.get('pan', 0.0))
    elif ty == 'matchcut':
        add(fx, tick(1.0, 4400) * 0.15, t, 1.0, 0.0)
    elif ty == 'delam_scream':
        d = float(e.get('d', 3.6))
        add(fx, sweep_noise(d, 650, 3400, 0.11), t, 1.0, 0.0)
        for j in range(14):
            tj = t + d * (j / 14.0) ** 0.85
            add(fx, fiber_snap(0.6 + 0.4 * (j / 14.0)) * 0.16, tj, 1.0, -0.55 + 1.1 * ((j % 4) / 3.0))
    elif ty == 'pull':
        d = float(e.get('d', 3.0))
        add(fx, sweep_noise(d, 300, 2400, 0.085), t, 1.0, 0.0)
    elif ty == 'stamp':
        add(fx, clack(pitch=0.65, v=1.0) * 0.45, t, 1.0, 0.2)
        add(fx, thump(v=1.0, f=55) * 0.42, t + 0.01, 1.0, 0.15)
        add(fx, blip(980, 0.25, 0.08), t + 0.02, 1.0, 0.2)


# ------------------------------------------------------------------ 4. Original 84 BPM D-Minor Score
def fpluck(m, n_terms, d=0.75, v=1.0):
    f = midi_hz(m)
    t = np.arange(int(d * SR)) / SR
    x = np.zeros_like(t)
    for k in range(1, n_terms + 1):
        h = 2 * k - 1
        if f * h > 11000:
            break
        x += (np.sin(2 * np.pi * f * h * t) / h) * np.exp(-t * (1.0 + 0.45 * h) / 0.28)
    return x * np.minimum(1, t / 0.003) * v


def sbass(m, d, v=1.0):
    f = midi_hz(m)
    t = np.arange(int((d + 0.3) * SR)) / SR
    # Rich 2nd and 3rd harmonics so low end speaks clearly without booming
    x = 0.70 * np.sin(2 * np.pi * f * t) + 0.55 * np.sin(4 * np.pi * f * t) + 0.30 * np.sin(6 * np.pi * f * t)
    return x * np.minimum(1, t / 0.025) * np.exp(-t / max(d * 0.85, 0.2)) * np.clip((d + 0.3 - t) / 0.3, 0, 1) * v


def timbre_at(t):
    if t < T['dive80Bang']:
        return 1  # Pure sine telemetry pre-Dive 80
    if t < T['pullShallow0']:
        return 3
    if t < T['matchCut']:
        return 6
    return 9  # Rich jagged harmonics during delamination


lead = []
# S1-S2 (0..33.2s): Clean D-minor pulse
prog_clean = [
    ('D', ['D4', 'A4', 'F4', 'A4']),
    ('Bb', ['D4', 'Bb4', 'F4', 'Bb4']),
    ('G', ['D4', 'G4', 'Bb4', 'G4']),
    ('A', ['E4', 'A4', 'C#5', 'A4']),
]
t = 0.50
i = 0
while t < T['dive80Bang'] - 0.05:
    ch = prog_clean[int(t // BAR) % 4][1]
    lead.append((t, ch[i % 4], 0.82 if i % 2 == 0 else 0.62))
    t += E8
    i += 1

# S4-S5 (48.0..68.5s): Restless shallow-spike figure adding Eb dissonance
prog_spike = [
    ['D4', 'A4', 'Eb5', 'A4'],
    ['D4', 'Bb4', 'E5', 'Bb4'],
    ['D4', 'G4', 'Eb5', 'G4'],
    ['C#4', 'A4', 'E5', 'A4'],
]
t = T['run2']
i = 0
while t < T['stop2'] - 0.05:
    ch = prog_spike[int((t - T['run2']) // BAR) % 4]
    step = E8 * 0.5 if t >= T['matchCut'] else E8
    lead.append((t, ch[i % 4], 0.85 if i % 2 == 0 else 0.65))
    t += step
    i += 1

for tm, nn, v in lead:
    add(music, fpluck(m_(nn), timbre_at(tm), 0.72, v) * 0.055, tm, 1.0, 0.25 if int(tm / E8) % 2 else -0.25)

bass = []
for k in range(int(T['dive80Bang'] // BAR) + 1):
    t0 = k * BAR
    if t0 >= T['dive80Bang']:
        break
    root = {'D': 'D2', 'Bb': 'Bb1', 'G': 'G2', 'A': 'A2'}[prog_clean[k % 4][0]]
    bass.append((t0, root, min(BAR, T['dive80Bang'] - t0)))
for k in range(int((T['stop2'] - T['run2']) // BAR) + 1):
    t0 = T['run2'] + k * BAR
    if t0 >= T['stop2']:
        break
    root = ['D2', 'G2', 'Bb1', 'A2'][k % 4]
    bass.append((t0, root, min(BAR, T['stop2'] - t0)))
for tm, nn, d in bass:
    add(music, sbass(m_(nn), d) * 0.036, tm, 1.0, 0.0)

# Sampled CC0 orchestral & tuned percussion accents (VCSL + VSCO 2 CE)
ev = []
for t0, chord, d in [
    (0.0, ['D5', 'A5'], 8.5),
    (15.2, ['D5', 'F5', 'A5'], 11.0),
    (26.5, ['E5', 'A5'], 6.5),
    (48.0, ['D5', 'Eb5', 'A5'], 12.0),
    (60.0, ['D5', 'G5', 'Bb5'], 8.4),
    (70.0, ['D4', 'Eb5', 'A5'], 14.8),  # Unresolved bleak D-Eb-A cluster to end
]:
    for j, nn in enumerate(chord):
        ev.append(dict(t=t0, inst='vibraphone_bowed', pitch=m_(nn), dur=d, vel=0.28, pan=-0.35 + 0.35 * j, attack=0.45))

# Contrabass dark support (never during Silence #1 or #2)
for t0, nn, d in [(0.5, 'D2', 14.0), (15.4, 'D2', 17.5), (48.0, 'D2', 19.5), (70.0, 'D2', 14.8)]:
    ev.append(dict(t=t0, inst='contrabass', pitch=m_(nn), dur=d, vel=0.26, pan=0.0, attack=0.5))

# Glockenspiel accents on shallow spikes & multi-location reveal
for tm, nn in [(48.7, 'Eb6'), (50.15, 'E6'), (52.75, 'D6'), (59.2, 'F6'), (62.8, 'Eb6')]:
    ev.append(dict(t=tm, inst='glockenspiel', pitch=m_(nn), dur=1.8, vel=0.26, pan=0.25))

# Tubular bell strike on RED STAMP: HULL KEPT IN SERVICE
ev.append(dict(t=T['stampHit'], inst='tubular_bells', pitch=m_('D3'), dur=6.8, vel=0.58, pan=0.15))

S.seed(405)
music += S.render(ev, dur=DUR, master=False)[:N] * 0.28

# Low knob-zoom drone (38.6..45.8s) after Silence #1
dr0, dr1 = T['diveZoom0'], T['pullShallow0']
u_dr = np.clip((tt - dr0) / 0.8, 0, 1) * np.clip((dr1 - tt) / 0.8, 0, 1)
drone = (0.7 * np.sin(2 * np.pi * 73.416 * tt) + 0.55 * np.sin(2 * np.pi * 146.832 * tt) + 0.3 * np.sin(2 * np.pi * 220.0 * tt))
music += np.stack([drone, drone], 1) * (u_dr * 0.014)[:, None]

# Hard silence cuts: Silence #1 (33.20..38.55s) and Silence #2 (68.50..70.00s)
sil1 = (tt >= T['dive80Bang']) & (tt < T['diveZoom0'])
sil2 = (tt >= T['stop2']) & (tt < T['silence2_1'])
music[sil1 | sil2] = 0.0

music = music * 0.90 + S.room(music, size=0.45, mix=1.0) * 0.14
# Re-enforce dead silence inside Silence #1 core (34.15..35.06) and Silence #2 (68.60..69.98)
core_sil = ((tt >= 34.15) & (tt < 35.06)) | ((tt >= 68.60) & (tt < 69.98))
music[core_sil] = 0.0

# ------------------------------------------------------------------ 5. Voice: compress, place, duck music
voice = np.zeros(N, dtype=np.float64)
for item in TL['VO']:
    k = item['id']
    t0 = float(item['t'])
    x, sr = sf.read(os.path.join(HERE, 'voice', 'wav', k + '.wav'))
    if x.ndim > 1:
        x = x.mean(1)
    x = soxr.resample(x, sr, SR)
    x = hp(x, 80, 2)
    x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * 0.08
    x = compress(x, thr=0.10, ratio=3.0, att=0.003, rel=0.08)
    i = int(round(t0 * SR))
    voice[i:i + len(x)] += x[:max(0, N - i)]

win = int(0.25 * SR)
vbin = (np.abs(voice) > 1e-4).astype(np.float64)
cs = np.cumsum(np.pad(vbin, (win // 2 + 1, win - win // 2), mode='constant'))
venv = (cs[win + 1:] - cs[1:len(voice) + 1]) / win
assert len(venv) == N
venv = np.clip(venv * 3.0, 0, 1)

# Carve 300 Hz - 4 kHz band under narration and duck music & foley cleanly
band = np.stack([bp(music[:, c], 300, 4000, 2) for c in range(2)], 1)
music = music - band * (0.55 * venv)[:, None]
music *= (1.0 - 0.38 * venv)[:, None]
fxd = fx * (1.0 - 0.25 * venv)[:, None]

spk = venv > 0.5
vr = np.sqrt(np.mean(voice[spk] ** 2))
mr = np.sqrt(np.mean((music[spk] ** 2).mean(1)))
target_mr = vr / (10.0 ** (10.5 / 20.0))
music *= target_mr / (mr + 1e-9)

mix = fxd + music + np.stack([voice, voice], 1)

# Check low-end vs mid-high energy balance on music bed
low_band = lp(music.mean(1), 120, 2)
rest_band = hp(music.mean(1), 120, 2)
low_rms = np.sqrt(np.mean(low_band ** 2)) + 1e-9
rest_rms = np.sqrt(np.mean(rest_band ** 2)) + 1e-9
print(f'music low(20-120Hz) vs rest: {20 * np.log10(low_rms / rest_rms):.1f} dB')

pk = np.abs(mix).max()
if pk > 0:
    mix *= 0.90 / pk
fo = int(0.25 * SR)
mix[-fo:] *= np.linspace(1, 0, fo)[:, None]

os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
out_wav = os.path.join(HERE, 'out', 'mix.wav')
sf.write(out_wav, mix.astype(np.float32), SR, subtype='FLOAT')

mr_final = np.sqrt(np.mean((music[spk] ** 2).mean(1)))
print(f'mix.py -> {out_wav}  voice/music RMS while speaking: {20 * np.log10(vr / (mr_final + 1e-9)):.1f} dB')
