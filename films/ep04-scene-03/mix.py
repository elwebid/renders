"""Episode 4, Scene 3 ("Five Layers, Five Cycles") — Original Score, Foley, Voice & Mix.
96 BPM (1 beat = 0.625 s exact, 1 bar = 2.500 s, 34 bars = 85.000 s), 4/4, E minor (unresolved dark suspension).
Strictly follows styles/teardown/STYLE.md §7: tuned mallets (marimba, bowed vibraphone, glockenspiel, glass),
round electric bass, lean synth kick, dry percussion (claves, hi-hat), and material-matched procedural foley.
Run from library root: .venv/bin/python films/ep04-scene-03/mix.py
"""
import os, sys, json
import numpy as np, soundfile as sf, soxr
from scipy.ndimage import uniform_filter1d, maximum_filter1d

HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(HERE, '../..'))
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, add, noise, lp, hp, bp, env_exp, t_, norm, compress, limit

S.seed(403)
EVJ = json.load(open(os.path.join(HERE, 'events.json'), encoding='utf-8'))
TL  = json.load(open(os.path.join(HERE, 'timeline.json'), encoding='utf-8'))
DUR = float(TL['dur'])
EV  = EVJ['ev']
T   = TL['T']
VO  = TL['vo']
BPM = float(TL['bpm'])
BEAT = 60.0 / BPM   # 0.625 s
BAR  = 4.0 * BEAT   # 2.500 s
N = int((DUR + 2.0) * SR)

def buf(): return np.zeros((N, 2), np.float32)
def b(bar, beat=0.0): return (bar - 1) * BAR + beat * BEAT
def up(p, n): return S.name(S.midi(p) + 12 * n)

# ==================== 1. ORIGINAL SCORE (96 BPM · E MINOR) ====================
# Em9 -> Cmaj7 -> Am9 -> B7sus4
CH = [
    ['E3', 'F#3', 'G3', 'B3', 'D4'],
    ['C3', 'E3', 'G3', 'B3', 'D4'],
    ['A2', 'C3', 'E3', 'G3', 'B3'],
    ['B2', 'E3', 'F#3', 'A3', 'B3'],
]
ROOT = ['E2', 'C2', 'A1', 'B1']
ev = []
kick_t = []

for bar in range(1, 35):
    t0 = b(bar)
    if t0 >= DUR:
        break
    c = CH[(bar - 1) % 4]
    r = ROOT[(bar - 1) % 4]

    # Bars 1-3 (0 -> 7.5 s): Machined titanium sphere — sparse soft marimba 8ths + bowed vibraphone bed
    if 1 <= bar <= 3:
        for i in range(8):
            tt = t0 + i * BEAT / 2
            p = up(c[[0, 2, 3, 2, 4, 3, 1, 2][i]], 1)
            ev.append((tt, 'marimba', p, 0.38, 0.30 + 0.08 * (i % 2 == 0), -0.25 + 0.50 * (i % 2), 1.35))
        if bar % 2 == 1:
            ev.append((t0, 'vibraphone_bowed', up(c[3], 1), BAR * 1.85, 0.34, 0.2, 0.72))

    # Bars 4-6 (7.5 -> 15.0 s): Sphere compression & Titan 8.1-ft cabin entry — bass & hi-hat enter
    if 4 <= bar <= 6:
        for i in range(8):
            tt = t0 + i * BEAT / 2
            p = up(c[[0, 2, 4, 3, 1, 2, 3, 2][i]], 1)
            ev.append((tt, 'marimba', p, 0.34, 0.36 + 0.10 * (i % 2 == 0), -0.3 + 0.6 * (i % 2), 1.15))
            ev.append((tt, 'hihat', 'closed', None, 0.20 + 0.08 * (i % 2 == 0), -0.26, 0.26))
        ev.append((t0, 'electric_bass', r, BEAT * 1.6, 0.62, 0.0, 0.92))
        ev.append((t0 + 2.5 * BEAT, 'electric_bass', r, BEAT * 1.1, 0.54, 0.0, 0.85))
        for k in (1, 3):
            ev.append((t0 + k * BEAT, 'claves', None, None, 0.40, 0.22, 0.42))

    # Bars 7-11 (15.0 -> 27.5 s): Exploded-Axis Disassembly #1 — tight 16th precision groove
    if 7 <= bar <= 11:
        for i in range(16):
            tt = t0 + i * BEAT / 4
            pat = [0, 2, 4, 3, 1, 2, 4, 2][i % 8]
            ev.append((tt, 'marimba', up(c[pat], 1 + (i % 8 == 2)), 0.28, 0.40 + 0.16 * (i % 4 == 0), [-0.34, 0.34][i % 2], 0.90))
            if i % 2 == 0:
                ev.append((tt, 'hihat', 'closed', None, 0.22 + 0.10 * (i % 4 == 0), -0.30, 0.28))
        for k in (0, 1.5, 2.0, 3.0):
            ev.append((t0 + k * BEAT, 'electric_bass', r, BEAT * 0.85, 0.68, 0.0, 1.02))
        for k in (0, 2):
            kick_t.append((t0 + k * BEAT, 0.86))
        for k in (1, 3):
            ev.append((t0 + k * BEAT, 'claves', None, None, 0.44, 0.22, 0.44))

    # Bars 12-14 (27.5 -> 35.0 s): Airliner outward tension — airy upper glass shimmer + marimba
    if 12 <= bar <= 14:
        for i in range(8):
            tt = t0 + i * BEAT / 2
            ev.append((tt, 'marimba', up(c[(i * 2) % 5], 1 + (i >= 4)), 0.36, 0.34 + 0.08 * (i % 2 == 0), -0.3 + 0.08 * i, 0.95))
        for k, idx in [(0.0, 2), (1.5, 4), (3.0, 3)]:
            ev.append((t0 + k * BEAT, 'glass', up(c[idx], 2), 1.3, 0.38, 0.25 - 0.18 * k, 0.52))
        ev.append((t0, 'electric_bass', r, BEAT * 1.8, 0.56, 0.0, 0.85))

    # Bars 16-18 (37.5 -> 45.0 s): 4,800 PSI compression slam + urgent fatigue pulse
    if 16 <= bar <= 18:
        for i in range(16):
            tt = t0 + i * BEAT / 4
            pat = [0, 2, 3, 2, 4, 3, 2, 1][i % 8]
            ev.append((tt, 'marimba', up(c[pat], 1), 0.24, 0.44 + 0.18 * (i % 4 == 0), [-0.35, 0.35][i % 2], 0.96))
            ev.append((tt, 'hihat', 'closed', None, 0.24 + 0.10 * (i % 2 == 0), -0.28, 0.30))
        for k in (0, 1, 2, 3):
            kick_t.append((t0 + k * BEAT, 0.92))
        for k in (0, 1.5, 2.0, 3.0, 3.5):
            ev.append((t0 + k * BEAT, 'electric_bass', r, BEAT * 0.78, 0.74, 0.0, 1.08))
        for k in (1, 3):
            ev.append((t0 + k * BEAT, 'claves', None, None, 0.48, 0.24, 0.48))

    # Bars 19-21 (45.0 -> 52.5 s): 5 Co-bonded layers coaxial telescope
    if 19 <= bar <= 21:
        for i in range(16):
            tt = t0 + i * BEAT / 4
            if tt >= T['autoIn']:
                break
            pat = [0, 2, 4, 3, 1, 2, 4, 2][i % 8]
            ev.append((tt, 'marimba', up(c[pat], 1 + (i % 8 == 2)), 0.26, 0.38 + 0.14 * (i % 4 == 0), [-0.32, 0.32][i % 2], 0.88))
        for k in (0, 2):
            if t0 + k * BEAT < T['autoIn']:
                kick_t.append((t0 + k * BEAT, 0.78))
                ev.append((t0 + k * BEAT, 'electric_bass', r, BEAT * 1.2, 0.62, 0.0, 0.94))

    # Bars 22-29 (52.5 -> 71.875 s): Autoclave Cycles 1->5 & Layer 1 Bore Macro — bowed vibraphone + pedal hat
    if 22 <= bar <= 29:
        if t0 < T['sil2A'] - 0.1:
            for j, p in enumerate([c[0], c[2], c[3]]):
                ev.append((t0 + j * 0.05, 'vibraphone_bowed', up(p, 1), BAR * 0.98, 0.40, -0.4 + 0.4 * j, 0.78))
            for k in range(4):
                tt = t0 + k * BEAT
                if tt < T['sil2A'] - 0.1:
                    ev.append((tt, 'hihat', 'pedal', None, 0.18, 0.32, 0.22))
            if t0 < T['sil2A'] - 0.25:
                kick_t.append((t0, 0.56))

# Bars 30-34 (73.125 -> 85.00 s): Saw slice & radial cutoff seam peel -> dark unresolved E-B-F#-G suspension
kick_t.append((T['sawSlice'], 1.15))
ev.append((T['sawSlice'], 'electric_bass', 'E2', 3.4, 0.82, 0.0, 1.15))
for j, p in enumerate(['E3', 'B3', 'F#4', 'G4']):
    ev.append((T['sawSlice'] + 0.10 + j * 0.05, 'vibraphone_bowed', p, 4.8, 0.42, -0.4 + 0.26 * j, 0.78))

te = T['seamPeel']
for j, p in enumerate(['E3', 'B3', 'F#4']):
    ev.append((te + j * 0.07, 'vibraphone_bowed', p, 5.2, 0.40, -0.35 + 0.35 * j, 0.85))
ev.append((te, 'electric_bass', 'E2', 4.2, 0.60, 0.0, 0.86))
for dt, p, pan in [(0.5, 'B5', -0.25), (1.8, 'F#5', 0.25), (3.4, 'G5', 0.0)]:
    ev.append((te + dt, 'glass', p, 2.8, 0.34, pan, 0.50))

# Event-driven melodic pings on telescope layers & 5 autoclave cycles
for e in EV:
    ty, t = e['type'], e['t']
    if ty == 'teleLayer':
        p = ['E5', 'F#5', 'G5', 'A5', 'B5'][e['n'] % 5]
        ev.append((t, 'glass', p, 1.4, 0.42, e.get('pan', 0), 0.48))
    elif ty == 'heatCycle':
        p = ['E5', 'F#5', 'G5', 'A5', 'B5'][(e['n'] - 1) % 5]
        ev.append((t, 'glockenspiel', p, 1.8, 0.46, 0.15, 0.52))
    elif ty == 'peelTick':
        p = ['B5', 'A5', 'G5', 'F#5', 'E5'][e['n'] % 5]
        ev.append((t, 'glass', p, 1.6, 0.38, e.get('pan', 0), 0.44))

music = S.render([e for e in ev if e[0] < DUR], dur=N / SR, master=False)
music = np.asarray(music, np.float32)
if len(music) < N:
    music = np.pad(music, ((0, N - len(music)), (0, 0)))
music = music[:N]

def synth_kick(v=1.0):
    d = 0.42; tt = t_(d); f = 52 + 88 * np.exp(-tt / 0.032)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) * env_exp(d, 0.14) + np.sin(2 * ph) * 0.24 * env_exp(d, 0.045) + hp(noise(d), 3200) * env_exp(d, 0.0025) * 0.24
    return norm(x) * v

pulse = buf()
for t, v in kick_t:
    add(pulse, synth_kick(v), t, 0.50)

# ==================== 2. MATERIAL-MATCHED PROCEDURAL FOLEY ====================
fol = buf()

def metal_ring(f=2150, v=1.0, d=0.80):
    tt = t_(d)
    x = sum(a * np.sin(2 * np.pi * f * k * tt) * env_exp(d, tau)
            for k, a, tau in [(1.0, 1.0, 0.28), (2.74, 0.48, 0.15), (5.38, 0.24, 0.08), (8.7, 0.10, 0.04)])
    return norm(x + hp(noise(d), 4600) * env_exp(d, 0.002) * 0.5) * v

def heavy_thud(v=1.0, d=0.45):
    tt = t_(d)
    return norm(np.sin(2 * np.pi * 66 * tt * (1 - 0.24 * tt)) * env_exp(d, 0.095)
                + lp(noise(d), 420) * env_exp(d, 0.03) * 0.65) * v

def carbon_tock(v=1.0, d=0.16):
    tt = t_(d)
    x = bp(noise(d), 480, 2200) * env_exp(d, 0.011) + np.sin(2 * np.pi * 340 * tt) * env_exp(d, 0.025) * 0.65
    return norm(x) * v

def creak(v=1.0, d=0.36):
    tt = t_(d)
    rate = 22 + 16 * np.sin(2 * np.pi * 3.5 * tt)
    x = bp(noise(d), 900, 3800) * (0.35 + 0.65 * np.abs(np.sin(2 * np.pi * np.cumsum(rate) / SR)))
    return norm(x * np.sin(np.pi * tt / d) ** 1.3) * v

def swoosh(d=0.65, v=1.0, rise=True):
    n = noise(d); out = np.zeros_like(n); tt = t_(d)
    for i in range(0, len(n), 480):
        hi = min(len(n), i + 480); u = i / len(n); u = u if rise else 1 - u
        f = 260 + 3200 * u ** 1.45
        seg_ = bp(n[max(0, i - 2400):hi], f * 0.58, f * 1.42)[-(hi - i):]
        out[i:hi] = seg_
    return norm(out * (np.sin(np.pi * tt / d) ** 1.4)) * v

def thermal_swell(d=1.1, v=1.0):
    tt = t_(d)
    x = bp(noise(d), 220, 760) * np.sin(np.pi * tt / d) ** 1.2
    x += np.sin(2 * np.pi * 110 * tt) * np.sin(np.pi * tt / d) * 0.25
    return norm(x) * v

def cool_vent(d=0.75, v=1.0):
    tt = t_(d)
    x = bp(noise(d), 1600, 5200) * env_exp(d, 0.24) * np.clip(tt / 0.05, 0, 1)
    return norm(x) * v

def saw_cut(d=1.6, v=1.0):
    tt = t_(d)
    whine = (np.sin(2 * np.pi * (2450 - 380 * tt) * tt) * 0.35 +
             np.sin(2 * np.pi * (4900 - 700 * tt) * tt) * 0.18)
    grit = bp(noise(d), 1800, 7400) * 0.85
    env = np.clip(tt / 0.08, 0, 1) * np.clip((d - tt) / 0.22, 0, 1)
    return norm((whine + grit) * env) * v

def pen_hiss(d=0.52, v=1.0):
    tt = t_(d)
    return norm(bp(noise(d), 3200, 8800) * np.sin(np.pi * tt / d) ** 2 * (1 + 0.28 * np.sin(2 * np.pi * 29 * tt))) * v

def tick(f=5100, v=1.0):
    d = 0.028; tt = t_(d)
    return norm(np.sin(2 * np.pi * f * tt) * env_exp(d, 0.0028) + hp(noise(d), 5800) * env_exp(d, 0.001) * 0.35) * v

def suck(d=1.2):
    tt = t_(d)
    return norm(lp(noise(d), 2200) * (tt / d) ** 2.6) * 0.65

for e in EV:
    t, ty = e['t'], e['type']
    if ty == 'sweep':         add(fol, swoosh(1.3, 0.5, True), t, 0.14, 0.0)
    elif ty == 'hemiOpen':    add(fol, swoosh(1.1, 0.8, True), t, 0.20, 0.0); add(fol, metal_ring(1650, 0.7, 0.9), t, 0.12, 0.0)
    elif ty == 'hemiClamp':   add(fol, heavy_thud(1.0, 0.45), t, 0.48, 0.0); add(fol, metal_ring(1920, 0.8, 0.85), t, 0.16, 0.0)
    elif ty == 'isoLock':     add(fol, metal_ring(2600, 0.65, 0.6), t, 0.12, 0.0)
    elif ty == 'swooshUp':    add(fol, swoosh(0.85, 0.8, True), t, 0.20, 0.0)
    elif ty == 'swooshDown':  add(fol, swoosh(0.95, 0.8, False), t, 0.20, 0.0)
    elif ty == 'cutOpen':     add(fol, swoosh(0.85, 0.8, True), t, 0.18, 0.1); add(fol, carbon_tock(0.8), t, 0.22, 0.1)
    elif ty == 'cutClose':    add(fol, swoosh(0.75, 0.7, False), t, 0.16, 0.1); add(fol, carbon_tock(0.9), t + 0.45, 0.28, 0.0)
    elif ty == 'expPart':
        if e['n'] in (0, 1, 3, 4):
            add(fol, metal_ring(1800 + 220 * e['n'], 0.75, 0.65), t, 0.12, e.get('pan', 0))
        else:
            add(fol, carbon_tock(0.95), t, 0.30, 0.0)
        add(fol, swoosh(0.6, 0.7, True), t, 0.14, e.get('pan', 0))
    elif ty == 'tensionOn':   add(fol, swoosh(1.1, 0.7, True), t, 0.18, 0.0)
    elif ty == 'suck':        add(fol, suck(1.3), t, 0.22, 0.0)
    elif ty == 'compSlam':    add(fol, heavy_thud(1.25, 0.55), t, 0.65, 0.0); add(fol, carbon_tock(1.1, 0.24), t + 0.02, 0.42, 0.0)
    elif ty == 'fatigueCreak':add(fol, creak(0.9, 0.38), t, 0.26, e.get('pan', 0))
    elif ty == 'teleLayer':   add(fol, swoosh(0.55, 0.6, True), t, 0.14, e.get('pan', 0)); add(fol, carbon_tock(0.8), t + 0.1, 0.22, e.get('pan', 0))
    elif ty == 'sleeveSlide': add(fol, swoosh(0.45, 0.7, False), t, 0.16, 0.15); add(fol, carbon_tock(0.9), t + 0.38, 0.26, 0.0)
    elif ty == 'heatCycle':   add(fol, thermal_swell(e.get('dur', 1.1), 0.9), t, 0.22, 0.0)
    elif ty == 'coolVent':    add(fol, cool_vent(e.get('dur', 0.75), 0.85), t, 0.18, 0.0)
    elif ty == 'sawAlign':    add(fol, tick(6400, 0.9), t, 0.10, 0.0)
    elif ty == 'sawSlice':    add(fol, saw_cut(1.55, 1.0), t, 0.36, 0.15); add(fol, heavy_thud(0.9), t, 0.42, 0.0)
    elif ty == 'cutoffTurn':  add(fol, swoosh(1.2, 0.8, False), t, 0.20, 0.0)
    elif ty == 'seamPeel':    add(fol, swoosh(1.1, 0.85, True), t, 0.22, 0.15); add(fol, creak(0.95, 0.55), t + 0.1, 0.24, 0.15)
    elif ty == 'peelTick':    add(fol, carbon_tock(0.75, 0.1), t, 0.18, e.get('pan', 0))
    elif ty == 'endPlate':    add(fol, heavy_thud(0.8, 0.4), t, 0.25, -0.3)
    elif ty == 'dim':         add(fol, pen_hiss(0.52, 1.0), t, 0.10, 0.25); add(fol, tick(6000, 0.9), t + 0.52, 0.06, 0.25)
    elif ty == 'label':       add(fol, tick(4800 + 250 * (len(e.get('id', '')) % 5), 0.85), t, 0.065, 0.45)

# Studio room tone bed (lifted subtly inside Layer 1 bore & cutoff seam inspection)
tt_all = np.arange(N) / SR
bed = lp(np.cumsum(noise(N / SR)) * 0.002, 280)
bed -= np.convolve(bed, np.ones(4800) / 4800, 'same')
bed = norm(bed) * 0.45
hum = np.sin(2 * np.pi * 55 * tt_all) * 0.14 + np.sin(2 * np.pi * 110 * tt_all) * 0.05
inside = np.clip((tt_all - 64.0) / 0.8, 0, 1)
bedmix = (bed * (0.018 + 0.022 * inside) + hum * 0.004 * inside)[:, None] * np.ones((1, 2), np.float32)

# ==================== 3. TWO HARD-GATED NEAR-SILENCES ====================
def gate(a, z, fade=0.09):
    g = np.ones(N, np.float32)
    i0, i1, f = int(a * SR), int(z * SR), int(fade * SR)
    g[i0:i1] = 0.0
    if f > 0:
        g[max(0, i0 - f):i0] *= np.linspace(1.0, 0.0, min(f, i0))
        g[i1:min(N, i1 + f)] *= np.linspace(0.0, 1.0, min(f, N - i1))
    return g[:, None]

sil = gate(T['sil1A'] + 0.02, T['sil1B'] - 0.01, 0.09) * gate(T['sil2A'] + 0.02, T['sil2B'] - 0.01, 0.08)
music *= sil
pulse *= sil

# ==================== 4. VOICE (en-US-BrianMultilingualNeural) & DUCKING ====================
voice = buf()
for v in VO:
    wav_path = os.path.join(HERE, 'voice/wav', v['id'] + '.wav')
    x, sr = sf.read(wav_path, dtype='float32')
    if x.ndim > 1:
        x = x.mean(1)
    if sr != SR:
        x = soxr.resample(x, sr, SR, quality='HQ')
    x = hp(x, 80)
    x = compress(x / (np.abs(x).max() + 1e-9) * 0.90, thr=0.22, ratio=3.0)
    add(voice, x, v['t'], 0.56, 0.0)

venv = np.abs(voice).mean(1)
venv = uniform_filter1d(maximum_filter1d(venv, int(0.24 * SR)), int(0.18 * SR))
duck = 1.0 - 0.56 * np.clip(venv / (venv.max() + 1e-9) * 4.0, 0.0, 1.0)

def rms(x): return float(np.sqrt(np.mean(x ** 2)) + 1e-12)

mus = music * 0.90 + pulse
for c in range(2):
    mus[:, c] = hp(mus[:, c], 46, 4)   # keep sub-bass 20-60 Hz lean per STYLE.md §7
    fol[:, c] = hp(fol[:, c], 38, 2)
mus *= duck[:, None]

mix = voice * 1.0 + mus * 0.48 + fol * 0.88 + bedmix
for c in range(2):
    mix[:, c] = limit(mix[:, c], 0.92)

os.makedirs(os.path.join(HERE, 'out/stems'), exist_ok=True)
end = int(DUR * SR)
tail = int(0.85 * SR)
mix = mix[:end]
mix[-tail:] *= np.linspace(1.0, 0.0, tail)[:, None] ** 2

sf.write(os.path.join(HERE, 'out/mix.wav'), mix, SR, subtype='PCM_24')
for nm, x in [('voice', voice), ('music', mus * 0.48), ('foley', fol * 0.88)]:
    sf.write(os.path.join(HERE, f'out/stems/{nm}.wav'), x[:end], SR, subtype='PCM_24')

sub_band = lp(mix.mean(1), 60, 4)
sub_rel = 20 * np.log10(rms(sub_band) / rms(mix.mean(1)))
v_on = venv[:end] > venv.max() * 0.05
print(
    f"mix {DUR:.2f}s | voice rms {20*np.log10(rms(voice[:end][v_on])):.1f} dBFS | "
    f"music rms {20*np.log10(rms((mus*0.48)[:end])):.1f} dBFS | "
    f"foley rms {20*np.log10(rms((fol*0.88)[:end])):.1f} dBFS | "
    f"sub(20-60Hz) {sub_rel:+.1f} dB | peak {np.abs(mix).max():.2f}"
)
