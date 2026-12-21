"""Original 90 BPM E-minor score, adaptive signal carrier, procedural foley & voice mix for ep05-scene-04.
Run from $LIB: .venv/bin/python films/ep05-scene-04/mix.py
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
rng = np.random.default_rng(504)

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
air = lp(rng.standard_normal(N), 820, 2) * 0.0042
hum = (
    0.0010 * np.sin(2 * np.pi * 120 * tt)
    + 0.0006 * np.sin(2 * np.pi * 240 * tt + 0.7)
    + 0.0003 * np.sin(2 * np.pi * 360 * tt + 1.9)
)
s1_gate = 1.0 - np.clip((tt - T['sil1A']) / 0.08, 0, 1) * np.clip((T['sil1B'] - tt) / 0.08, 0, 1)
s2_gate = 1.0 - np.clip((tt - T['sil2A']) / 0.08, 0, 1) * np.clip((T['sil2B'] - tt) / 0.08, 0, 1)
amb_env = np.clip(tt / 0.35, 0, 1) * np.clip((DUR - tt) / 0.3, 0, 1) * s1_gate * s2_gate
fx += np.stack([air + hum, np.roll(air, 881) + hum], 1) * amb_env[:, None]

# ------------------------------------------------------------------ 2. Adaptive Signal Carrier (E3 = 164.81 Hz)
f0 = 164.814
sig_clean = np.sin(2 * np.pi * f0 * tt)
sig_odd = (
    np.sin(2 * np.pi * f0 * tt)
    + 0.42 * np.sin(2 * np.pi * 3 * f0 * tt)
    + 0.24 * np.sin(2 * np.pi * 5 * f0 * tt)
)
# 60 Hz outage hum during Dali MANUAL 58 s dead bus window
m_outage = np.clip((tt - T['breakerDrop']) / 0.08, 0, 1) * np.clip((T['breakerMan'] - tt) / 0.12, 0, 1)
sig_60 = (np.sin(2 * np.pi * 60 * tt) + 0.55 * np.sin(2 * np.pi * 120 * tt)) * 0.009 * m_outage

# 4-tone mono clipped sum during Dali VDR (67.0..74.0) -> thin open-circuit hiss (74.0..79.4)
s4 = (
    np.sin(2 * np.pi * 185 * tt)
    + np.sin(2 * np.pi * 247 * tt)
    + np.sin(2 * np.pi * 330 * tt)
    + 1.3 * np.sin(2 * np.pi * 520 * tt)
)
m_vdr = np.clip((tt - T['vdrCut']) / 0.15, 0, 1) * np.clip((T['phoneCut'] - tt) / 0.15, 0, 1)
sig_vdr = np.tanh(s4 * 0.9) * 0.008 * m_vdr
m_hiss = np.clip((tt - T['phoneCut']) / 0.15, 0, 1) * np.clip((T['sil2A'] - tt) / 0.10, 0, 1)
hiss = hp(rng.standard_normal(N), 2400, 2) * 0.0028 * m_hiss

m_clean = (
    np.clip((tt - 0.6) / 0.3, 0, 1) * np.clip((T['loopBreak'] - tt) / 0.08, 0, 1)
    + 0.7 * np.clip((tt - T['titanSweep0']) / 0.25, 0, 1) * np.clip((T['dive80'] - tt) / 0.08, 0, 1)
)
m_odd = np.clip((tt - T['dive80']) / 0.1, 0, 1) * np.clip((T['stop1'] - tt) / 0.08, 0, 1)
sig = lp(sig_clean * m_clean * 0.008 + sig_odd * m_odd * 0.010, 2600, 2) + sig_60 + sig_vdr + hiss
fx += np.stack([sig, sig], 1)


# ------------------------------------------------------------------ 3. Procedural Foley
def chirp(d, f_a, f_b, v, decay=0.45):
    t = np.arange(max(16, int(d * SR))) / SR
    f = f_a * (f_b / f_a) ** (t / max(d, 1e-4))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / max(d * decay, 1e-4)) * np.minimum(1, t / 0.01) * v


def blip(f=2400, d=0.032, v=1.0):
    t = np.arange(max(16, int(d * SR))) / SR
    return np.sin(2 * np.pi * f * t) * np.exp(-t / (d / 3.0)) * v


def tick(v=1.0, f=5200):
    t = np.arange(int(0.012 * SR)) / SR
    return hp(rng.standard_normal(len(t)) * np.exp(-t / 0.0025), 2400) * 0.55 * v + np.sin(2 * np.pi * f * t) * np.exp(-t / 0.002) * 0.25 * v


def sweep_noise(d, f_a, f_b, v):
    n = max(64, int(d * SR))
    z = rng.standard_normal(n)
    out = np.zeros(n)
    k = 12
    for i in range(k):
        a, b = i * n // k, (i + 1) * n // k
        fc = f_a * (f_b / f_a) ** (i / (k - 1))
        out[a:b] = bp(z, max(60, fc * 0.7), min(18000, fc * 1.4), 2)[a:b]
    u = np.arange(n) / n
    return out * (np.sin(np.pi * u) ** 0.8) * v


def fiber_snap(v=1.0):
    t = np.arange(int(0.16 * SR)) / SR
    n1 = hp(rng.standard_normal(len(t)), 1500) * np.exp(-t / 0.016) * 0.50
    r1 = np.sin(2 * np.pi * 1850 * t) * np.exp(-t / 0.05) * 0.20
    return (n1 + r1) * v


for e in EV:
    ty, t = e['type'], float(e['t'])
    if ty == 'ignite':
        add(fx, clack(pitch=0.88, v=1.0) * 0.26, t, 1.0, -0.1)
        add(fx, thump(v=1.0, f=62) * 0.14, t, 1.0, 0.0)
        add(fx, chirp(0.45, 200, 1280, 0.045), t + 0.02, 1.0, 0.0)
    elif ty == 'glyph':
        add(fx, tick(0.50, 6100) * 0.040, t, 1.0, e.get('pan', 0.0) * 0.55)
    elif ty == 'loop_break':
        add(fx, fiber_snap(1.0) * 0.44, t, 1.0, 0.0)
        add(fx, clack(pitch=0.72, v=1.0) * 0.30, t + 0.01, 1.0, 0.1)
        add(fx, thump(v=1.0, f=55) * 0.22, t, 1.0, 0.0)
    elif ty == 'morph':
        d = float(e.get('d', 1.35))
        add(fx, sweep_noise(d, 2800, 420, 0.085), t, 1.0, -0.1)
        add(fx, thump(v=1.0, f=68) * 0.09, t + d - 0.08, 1.0, 0.0)
    elif ty in ('run', 'stop'):
        add(fx, clack(pitch=1.22 if ty == 'run' else 0.90, v=1.0) * 0.28, t, 1.0, -0.1 if ty == 'run' else 0.15)
    elif ty == 'dive80':
        add(fx, fiber_snap(0.95) * 0.42, t, 1.0, 0.0)
        add(fx, thump(v=1.0, f=52) * 0.26, t, 1.0, 0.0)
    elif ty == 'dive_zoom':
        d = float(e.get('d', 2.1))
        add(fx, sweep_noise(d, 2300, 260, 0.095), t, 1.0, 0.0)
        add(fx, chirp(d, 780, 125, 0.032, 0.85), t, 1.0, 0.0)
    elif ty == 'detent':
        add(fx, click(pitch=1.38, v=0.9) * 0.11, t, 1.0, e.get('pan', 0.0))
    elif ty == 'cursor':
        add(fx, blip(1760, 0.04, 1.0) * 0.055, t, 1.0, 0.35)
        add(fx, blip(2640, 0.04, 1.0) * 0.055, t + 0.11, 1.0, 0.35)
    elif ty == 'matchcut':
        add(fx, tick(1.0, 4400) * 0.14, t, 1.0, 0.0)
    elif ty == 'breaker_drop':
        add(fx, clack(pitch=0.68, v=1.0) * 0.34, t, 1.0, -0.15)
        add(fx, thump(v=1.0, f=54) * 0.24, t, 1.0, 0.0)
    elif ty == 'breaker_auto':
        add(fx, tick(0.9, 3200) * 0.16, t, 1.0, -0.3)
        add(fx, blip(1320, 0.08, 0.05), t + 0.01, 1.0, -0.3)
    elif ty == 'breaker_man':
        add(fx, clack(pitch=0.62, v=1.0) * 0.36, t, 1.0, 0.25)
        add(fx, thump(v=1.0, f=50) * 0.26, t, 1.0, 0.2)
    elif ty == 'alarm_gap':
        add(fx, blip(880, 0.07, 0.04), t, 1.0, 0.0)
        add(fx, blip(880, 0.07, 0.025), t + 0.22, 1.0, 0.0)
    elif ty in ('wind_jcut', 'wind_burst'):
        d = float(e.get('d', 2.4))
        add(fx, sweep_noise(d, 260, 1450 if ty == 'wind_burst' else 720, 0.085 if ty == 'wind_burst' else 0.045), t, 1.0, -0.1)
    elif ty == 'heel_cliff':
        add(fx, thump(v=1.0, f=48) * 0.28, t, 1.0, 0.1)
        add(fx, sweep_noise(1.1, 1100, 180, 0.075), t, 1.0, 0.15)
    elif ty == 'cvr_wipe':
        d = float(e.get('d', 2.2))
        add(fx, sweep_noise(d, 1900, 420, 0.085), t, 1.0, 0.0)
    elif ty == 'pull':
        d = float(e.get('d', 2.6))
        add(fx, sweep_noise(d, 300, 2200, 0.08), t, 1.0, 0.0)
    elif ty == 'vdr_jcut':
        add(fx, blip(520, float(e.get('d', 1.0)), 0.032), t, 1.0, 0.0)
    elif ty == 'mono_sum':
        d = float(e.get('d', 2.2))
        add(fx, sweep_noise(d, 600, 2100, 0.065), t, 1.0, 0.0)
    elif ty == 'phone_cut':
        add(fx, clack(pitch=1.05, v=1.0) * 0.28, t, 1.0, 0.15)
        add(fx, tick(0.8, 3600) * 0.12, t + 0.03, 1.0, 0.15)
    elif ty == 'matrix_lock':
        add(fx, blip(1318.5, 0.45, 0.045), t, 1.0, 0.0)

# Tape clock ticks during Flight 1282 (56.2..66.5 s)
for k in range(int((66.5 - 56.2) / BEAT)):
    add(fx, tick(0.45, 2950) * 0.045, 56.2 + k * BEAT, 1.0, 0.32 if k % 2 else -0.32)

# ------------------------------------------------------------------ 4. Original 90 BPM E-Minor Score
def fpluck(m, n_terms, d=0.72, v=1.0):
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
    x = 0.65 * np.sin(2 * np.pi * f * t) + 0.55 * np.sin(4 * np.pi * f * t) + 0.32 * np.sin(6 * np.pi * f * t)
    return x * np.minimum(1, t / 0.025) * np.exp(-t / max(d * 0.85, 0.2)) * np.clip((d + 0.3 - t) / 0.3, 0, 1) * v


def timbre_at(t):
    if t < T['loopBreak']:
        return 1
    if t < T['dive80']:
        return 2
    if t < T['daliCut']:
        return 4
    if t < T['bayesCut']:
        return 3
    if t < T['sil1A']:
        return 5
    if t < T['vdrCut']:
        return 2
    if t < T['sil2A']:
        return 7
    return 2


prog = [
    ('E', ['E4', 'B4', 'G4', 'B4']),
    ('C', ['E4', 'C5', 'G4', 'C5']),
    ('A', ['E4', 'A4', 'C5', 'A4']),
    ('B', ['F#4', 'B4', 'D#5', 'B4']),
]

lead = []
t = 0.4
i = 0
while t < T['sil1A'] - 0.05:
    ch = prog[int(t // BAR) % 4][1]
    lead.append((t, ch[i % 4], 0.80 if i % 2 == 0 else 0.58))
    t += E8
    i += 1

t = T['cvrCut'] + 0.2
i = 0
while t < T['sil2A'] - 0.05:
    ch = prog[int((t - T['cvrCut']) // BAR) % 4][1]
    lead.append((t, ch[i % 4], 0.72 if i % 2 == 0 else 0.50))
    t += BEAT if t < T['vdrCut'] else E8
    i += 1

# Gentle closing open-question arpeggio Em(add9)
for j, nn in enumerate(['E4', 'B4', 'F#5', 'G5', 'B4', 'F#5']):
    tm = T['sil2B'] + 0.3 + j * BEAT * 1.5
    if tm < DUR - 0.6:
        lead.append((tm, nn, 0.58))

for tm, nn, v in lead:
    add(music, fpluck(m_(nn), timbre_at(tm), 0.72, v) * 0.050, tm, 1.0, 0.25 if int(tm / E8) % 2 else -0.25)

bass = []
for k in range(int(T['sil1A'] // BAR) + 1):
    t0_b = k * BAR
    if t0_b >= T['sil1A']:
        break
    root = {'E': 'E2', 'C': 'C2', 'A': 'A2', 'B': 'B1'}[prog[k % 4][0]]
    bass.append((t0_b, root, min(BAR, T['sil1A'] - t0_b)))
for k in range(int((T['sil2A'] - T['cvrCut']) // BAR) + 1):
    t0_b = T['cvrCut'] + k * BAR
    if t0_b >= T['sil2A']:
        break
    root = ['E2', 'C2', 'A2', 'B1'][k % 4]
    bass.append((t0_b, root, min(BAR, T['sil2A'] - t0_b)))
bass.append((T['sil2B'], 'E2', DUR - T['sil2B'] - 0.25))

for tm, nn, d in bass:
    add(music, sbass(m_(nn), d) * 0.032, tm, 1.0, 0.0)

# Sampled CC0 instruments (VCSL + VSCO 2 CE)
ev = []
for t0_s, chord, d in [
    (0.0, ['E5', 'B5'], 8.8),
    (12.8, ['E5', 'G5', 'B5'], 12.0),
    (25.2, ['E5', 'A5'], 16.0),
    (41.6, ['E5', 'F#5', 'B5'], 12.4),
    (55.8, ['E5', 'B5'], 11.0),
    (67.2, ['E5', 'G5', 'C6'], 12.0),
    (T['sil2B'], ['E4', 'B4', 'F#5', 'G5'], DUR - T['sil2B'] - 0.25),  # Unresolved Em(add9)
]:
    for j, nn in enumerate(chord):
        ev.append(dict(t=t0_s, inst='vibraphone_bowed', pitch=m_(nn), dur=d, vel=0.25, pan=-0.35 + 0.24 * j, attack=0.45))

for t0_s, nn, d in [
    (0.4, 'E2', 12.0),
    (12.8, 'E2', 12.0),
    (25.2, 'E2', 16.0),
    (41.6, 'E2', 12.4),
    (55.8, 'E2', 23.4),
    (T['sil2B'], 'E2', DUR - T['sil2B'] - 0.25),
]:
    ev.append(dict(t=t0_s, inst='contrabass', pitch=m_(nn), dur=d, vel=0.22, pan=0.0, attack=0.5))

for tm, nn in [(15.80, 'F#6'), (31.35, 'E6'), (46.80, 'G6'), (59.80, 'F#6'), (74.00, 'B5')]:
    ev.append(dict(t=tm, inst='glockenspiel', pitch=m_(nn), dur=1.8, vel=0.22, pan=0.22))

ev.append(dict(t=T['matrixLock'], inst='tubular_bells', pitch=m_('E3'), dur=6.8, vel=0.48, pan=0.0))

S.seed(504)
music += S.render(ev, dur=DUR, master=False)[:N] * 0.28

# Low zoom drone during Titan 5.2x dive
u_dr = np.clip((tt - T['diveZoom0']) / 0.6, 0, 1) * np.clip((T['daliCut'] - tt) / 0.6, 0, 1)
drone = 0.7 * np.sin(2 * np.pi * 82.407 * tt) + 0.5 * np.sin(2 * np.pi * 164.814 * tt)
music += np.stack([drone, drone], 1) * (u_dr * 0.012)[:, None]

# Hard silence gates before reverb
sil1 = (tt >= T['sil1A']) & (tt < T['sil1B'])
sil2 = (tt >= T['sil2A']) & (tt < T['sil2B'])
music[sil1 | sil2] = 0.0

music = music * 0.90 + S.room(music, size=0.45, mix=1.0) * 0.14
# Re-enforce true dead silence in core of Silence #1 and Silence #2
core_sil = ((tt >= T['sil1A'] + 0.05) & (tt < T['sil1B'] - 0.04)) | ((tt >= T['sil2A'] + 0.05) & (tt < T['sil2B'] - 0.04))
music[core_sil] = 0.0
fx[core_sil] = 0.0

# ------------------------------------------------------------------ 5. Voice: compress, place, duck music
voice = np.zeros(N, dtype=np.float64)
for item in TL['VO']:
    k = item['id']
    t0_v = float(item['t'])
    x, sr = sf.read(os.path.join(HERE, 'voice', 'wav', k + '.wav'))
    if x.ndim > 1:
        x = x.mean(1)
    x = soxr.resample(x, sr, SR)
    x = hp(x, 80, 2)
    x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * 0.08
    x = compress(x, thr=0.10, ratio=3.0, att=0.003, rel=0.08)
    i = int(round(t0_v * SR))
    voice[i:i + len(x)] += x[:max(0, N - i)]

win = int(0.25 * SR)
vbin = (np.abs(voice) > 1e-4).astype(np.float64)
cs = np.cumsum(np.pad(vbin, (win // 2 + 1, win - win // 2), mode='constant'))
venv = (cs[win + 1:] - cs[1:len(voice) + 1]) / win
assert len(venv) == N
venv = np.clip(venv * 3.0, 0, 1)

# Carve 300 Hz - 4 kHz band under narration and duck music & foley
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

low_band = lp(music.mean(1), 120, 2)
rest_band = hp(music.mean(1), 120, 2)
low_rms = np.sqrt(np.mean(low_band ** 2)) + 1e-9
rest_rms = np.sqrt(np.mean(rest_band ** 2)) + 1e-9
print(f'music low(20-120Hz) vs rest: {20 * np.log10(low_rms / rest_rms):.1f} dB')

pk = np.abs(mix).max()
if pk > 0:
    mix *= 0.90 / pk
fo = int(0.30 * SR)
mix[-fo:] *= np.linspace(1, 0, fo)[:, None]

os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
out_wav = os.path.join(HERE, 'out', 'mix.wav')
sf.write(out_wav, mix.astype(np.float32), SR, subtype='FLOAT')

mr_final = np.sqrt(np.mean((music[spk] ** 2).mean(1)))
print(f'mix.py -> {out_wav}  voice/music RMS while speaking: {20 * np.log10(vr / (mr_final + 1e-9)):.1f} dB')
