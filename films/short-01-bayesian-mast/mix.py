#!/usr/bin/env python3
"""Soundtrack, procedural drafting foley, and Brian narration mix for Short 01: Bayesian's Bare Mast (38.00 s).

Follows styles/hardcore-info/STYLE.md §7 strictly:
  - Tuned mallets & plucks (vibraphone hard/bowed, glockenspiel, harp, jazz bass, contrabass pizzicato) + quiet plotter ticks
  - Two near-silences (21.95-22.55s before crowbar turn; 28.55-29.20s before underwater centreboard reveal)
  - Foley generated from events.json (section sweeps, ruler ratchets, accent floods, crosswind, magnifier glass, hydraulic lock, hull roll creak)
  - Narration compressed first and balanced +10 dB RMS over bed while speaking; music dips 300 Hz - 4 kHz and ducks under voice.
"""
import json, os, sys
import numpy as np, soundfile as sf, soxr

LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, bp, lp, hp, add, compress, limit, click, whoosh, t_

HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, 'timeline.json')))
FILM = float(TL['end'])
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'out', 'mix.wav')
EV = json.load(open(os.path.join(HERE, 'events.json')))['ev']
NF = int((FILM + 0.5) * SR)
rng = np.random.default_rng(222026)

# 108 bpm D minor -> crisp analytical pulse
BEAT = 60.0 / 108.0   # 0.5556 s
BAR = BEAT * 4.0      # 2.2222 s


def stereo(n):
    return np.zeros((n, 2), dtype=np.float64)


def pan_st(x, pan):
    th = (np.clip(pan, -1, 1) + 1) * np.pi / 4
    return np.stack([x * np.cos(th), x * np.sin(th)], 1)


def place(buf, st, t):
    i0 = max(0, int(t * SR))
    n = min(len(st), len(buf) - i0)
    if n > 0:
        buf[i0:i0 + n] += st[:n]


def glide(d, f0, f1, harm=(1.0, 0.25, 0.08)):
    n = max(16, int(d * SR))
    f = np.geomspace(f0, f1, n)
    ph = np.cumsum(f) / SR * 2 * np.pi
    return sum(a * np.sin(ph * (i + 1)) for i, a in enumerate(harm))


def fadeio(x, a=0.015, b=0.06):
    n = len(x)
    e = np.ones(n)
    ia, ib = min(n // 2, max(1, int(a * SR))), min(n // 2, max(1, int(b * SR)))
    e[:ia] = np.linspace(0, 1, ia)
    e[-ib:] = np.minimum(e[-ib:], np.linspace(1, 0, ib))
    return x * e


# ---------------- 1. Procedural Drafting & Mechanical Foley (from events.json) ----------------
fol = stereo(NF)
for e in EV:
    t, ty, pan, d = float(e['t']), e['type'], float(e.get('pan', 0)), float(e.get('d', 0.3))
    n = max(64, int(max(d, 0.05) * SR))
    if ty == 'sweep':
        x = rng.standard_normal(n)
        fcs = np.geomspace(850, 4800, 8)
        pos = np.linspace(0, 7, n)
        y = np.zeros(n)
        for k, f in enumerate(fcs):
            y += bp(x, f * 0.85, f * 1.18, 2) * np.clip(1 - np.abs(pos - k), 0, 1)
        env_s = np.sin(np.linspace(0, np.pi, n)) ** 0.75 * 0.085
        place(fol, pan_st(y * env_s, np.linspace(pan, float(e.get('pan1', pan)), n)), t)
    elif ty == 'type':
        for k in range(max(1, int(d / 0.09))):
            add(fol, hp(click(pitch=1.45 + 0.2 * rng.random(), v=1), 2600) * 0.022, t + k * 0.09, 1.0, pan + 0.02 * k)
    elif ty == 'ruler':
        k = 0
        while k * 0.048 < d:
            add(fol, hp(click(pitch=1.75, v=1), 3000) * 0.019, t + k * 0.048, 1.0, pan + 0.2 * (k * 0.048 / max(d, 0.05)))
            k += 1
    elif ty == 'tick':
        c = hp(click(pitch=1.55 if e.get('accent') else 1.25, v=1), 1600)
        add(fol, c * (0.075 if e.get('accent') else 0.055), t, 1.0, pan)
    elif ty == 'flood':
        x = lp(rng.standard_normal(n + int(0.35 * SR)), 1700)
        x *= np.sin(np.linspace(0, np.pi, len(x))) ** 2
        add(fol, x * 0.05, t, 1.0, pan)
        add(fol, fadeio(glide(d, 587.3, 1174.7, (1.0, 0.22))) * 0.022, t, 1.0, pan)
    elif ty == 'ping':
        add(fol, glide(1.1, 2349.3, 2349.3, (1.0, 0.0, 0.12)) * np.exp(-t_(1.1) / 0.28) * 0.036, t, 1.0, pan)
    elif ty == 'glass':
        x = sum(a * np.sin(2 * np.pi * f * t_(0.95)) for f, a in [(2637, 1.0), (3951, 0.35), (5274, 0.18)]) * np.exp(-t_(0.95) / 0.22)
        add(fol, x * 0.024, t, 1.0, pan)
    elif ty == 'wind':
        x = rng.standard_normal(n)
        y = bp(x, 220, 950, 2) * 0.65 + bp(x, 950, 2400, 2) * 0.25
        env_w = np.sin(np.linspace(0, np.pi, n)) ** 0.85 * 0.048
        place(fol, pan_st(y * env_w, np.linspace(pan, float(e.get('pan1', pan)), n)), t)
    elif ty == 'lift':
        x = fadeio(glide(d, 440, 880, (1.0, 0.18)), 0.12, 0.25) * 0.015
        air = bp(rng.standard_normal(n), 1100, 3200, 2) * np.sin(np.linspace(0, np.pi, n)) ** 1.4 * 0.022
        add(fol, x + air, t, 1.0, pan)
    elif ty == 'seat':
        v = float(e.get('v', 0.85))
        add(fol, click(pitch=0.78, v=1.0) * 0.09 * v, t, 1.0, pan)
        add(fol, lp(click(pitch=0.32, v=1.0), 520) * 0.14 * v, t, 1.0, pan)
    elif ty == 'creak':
        # Low-passed deep structural roll resonance + subtle water turbulence
        x = rng.standard_normal(n)
        y = lp(x, 280) * 0.08 + bp(x, 120, 420, 2) * 0.04
        sub = fadeio(glide(d, 98.0, 58.0, (1.0, 0.35)), 0.2, 0.4) * 0.032
        env_c = np.sin(np.linspace(0, np.pi, n)) ** 0.7
        add(fol, y * env_c + sub, t, 1.0, pan)


# ---------------- 2. Score: 108 bpm D minor (vibraphone, glockenspiel, harp, jazz bass, contrabass pizz) ----------------
ev = []
# D minor voicings: [bass_root, mid, hi0, hi1, hi2]
Dm = [38, 50, 57, 62, 65]
Bb = [34, 46, 53, 58, 62]
C_ = [36, 48, 55, 60, 64]
Gm = [43, 55, 58, 62, 67]
A7 = [45, 52, 57, 61, 67]
F_ = [41, 53, 57, 60, 65]


def chord_bar(t0, ns, dens=1, vel=0.26, bass=True, glock=False):
    root, hi = ns[0], ns[2:] + [ns[2] + 12]
    if bass:
        ev.append((t0, 'jazz_bass', root, 0.85, 0.50, -0.05, 0.82))
        ev.append((t0 + 2 * BEAT, 'jazz_bass', root + 7, 0.55, 0.40, -0.05, 0.68))
    if dens == 1:
        for i in range(4):
            ev.append((t0 + i * BEAT, 'vibraphone_hard', hi[i % 4], 0.45, vel, 0.25 if i % 2 else -0.2, 0.48))
    elif dens == 2:
        pat = [0, 2, 1, 3, 0, 2, 3, 1]
        for i in range(8):
            ev.append((t0 + i * BEAT / 2, 'vibraphone_hard', hi[pat[i]], 0.32, vel + 0.04 * (i % 2 == 0), 0.28 * (1 if i % 2 else -1), 0.44))
    if glock:
        gpat = [1, 3, 0, 2, 3, 1, 2, 0]
        for i in range(8):
            ev.append((t0 + BEAT / 4 + i * BEAT / 2, 'glockenspiel', hi[gpat[i]] + 12, 0.28, 0.13, 0.40, 0.22))


# Beat 1 (0.0 – 5.55 s): Opening hook -> harp + pizz hit as bare mast floods at 2.95 s!
ev.append((0.0, 'glockenspiel', 86, 1.4, 0.38, 0.2, 0.45))
chord_bar(0.0, Dm, dens=1, vel=0.25, bass=False)
chord_bar(BAR, Bb, dens=1, vel=0.26, bass=True)
# Bare mast flood hit at 2.95 s
for i, p in enumerate([50, 57, 62, 65, 69, 74]):
    ev.append((2.95 + i * 0.028, 'harp', p, 1.6, 0.40, -0.25 + i * 0.1, 0.60))
ev.append((2.95, 'contrabass_pizz', 38, 1.0, 0.62, 0.0, 0.85))
chord_bar(2 * BAR, Gm, dens=2, vel=0.24, bass=True)

# Beat 2A (5.55 – 13.4 s): Vertical scale pan -> 20-story building reveal at 10.5 s!
chord_bar(3 * BAR, Dm, dens=2, vel=0.25, bass=True)
chord_bar(4 * BAR, C_, dens=2, vel=0.26, bass=True, glock=True)
# Building sweep reveal hit at 10.50 s
for i, p in enumerate([46, 53, 58, 62, 65, 70]):
    ev.append((10.50 + i * 0.03, 'harp', p, 1.8, 0.42, -0.3 + i * 0.12, 0.62))
chord_bar(5 * BAR, Bb, dens=2, vel=0.25, bass=True)

# Beat 2B (13.4 – 21.95 s): Wolfson Unit 50% Pie/Bar Study -> crisp clockwork pulse!
chord_bar(6 * BAR, Dm, dens=1, vel=0.22, bass=True)
chord_bar(7 * BAR, F_, dens=2, vel=0.24, bass=True)
# 50% tipping moment flash at 16.20 s!
ev.append((16.20, 'contrabass_pizz', 38, 1.1, 0.65, 0.0, 0.85))
ev.append((16.20, 'glockenspiel', 86, 1.3, 0.36, 0.25, 0.35))
for i, p in enumerate([50, 57, 62, 69, 74]):
    ev.append((16.20 + i * 0.025, 'harp', p, 1.5, 0.38, -0.2 + i * 0.1, 0.55))
chord_bar(8 * BAR, Gm, dens=2, vel=0.24, bass=True)
chord_bar(9 * BAR, A7, dens=1, vel=0.22, bass=True)

# NEAR-SILENCE #1 (21.95 – 22.55 s): low bowed vibraphone breath before Crowbar turn!
ev.append((21.85, 'vibraphone_bowed', 50, 1.3, 0.24, 0.0, 0.28))

# Beat 3 (22.55 – 28.55 s): Crowbar Lever Arm + Aerodynamic Lift + Spreaders turning vertical!
ev.append((22.55, 'contrabass_pizz', 38, 1.2, 0.68, 0.0, 0.88))
for i, p in enumerate([50, 53, 57, 62, 65, 69]):
    ev.append((22.55 + i * 0.024, 'harp', p, 1.6, 0.42, -0.25 + i * 0.1, 0.62))
# Driving eighth-note bass + climbing glockenspiel through heel past 50°
for i in range(12):
    t_n = 22.80 + i * BEAT * 0.5
    if t_n < 28.45:
        ev.append((t_n, 'jazz_bass', [38, 38, 45, 38][i % 4], 0.26, 0.36 + 0.02 * i, -0.05, 0.65))
chord_bar(23.10, Dm, dens=2, vel=0.25, bass=False, glock=True)
# Magnifier glass / Lift hit at 25.55 s
ev.append((25.55, 'glockenspiel', 89, 1.4, 0.35, -0.25, 0.38))
chord_bar(25.60, Gm, dens=2, vel=0.26, bass=False, glock=True)

# NEAR-SILENCE #2 (28.55 – 29.20 s): underwater cutaway dive -> bowed vibraphone only!
ev.append((28.50, 'vibraphone_bowed', 45, 2.2, 0.26, 0.0, 0.30))
ev.append((28.75, 'vibraphone_bowed', 50, 2.0, 0.22, 0.1, 0.24))

# Beat 4 (29.20 – 38.00 s): Raised centreboard -> Knockdown past 73° in <15s -> CTA resolve!
ev.append((29.25, 'contrabass_pizz', 38, 1.4, 0.70, 0.0, 0.88))
chord_bar(29.30, Bb, dens=1, vel=0.23, bass=True)
# Rapid knockdown tension into 73° critical at 32.55 s
for i, p in enumerate([74, 72, 70, 69, 67, 65]):
    ev.append((31.20 + i * 0.22, 'glockenspiel', p, 0.55, 0.22 + 0.03 * i, 0.25 - 0.08 * i, 0.32))
ev.append((32.55, 'contrabass_pizz', 33, 1.6, 0.72, 0.0, 0.90))
ev.append((32.55, 'vibraphone_bowed', 50, 3.2, 0.28, -0.1, 0.32))
ev.append((32.55, 'vibraphone_bowed', 57, 3.2, 0.25, 0.1, 0.28))
chord_bar(32.60, A7, dens=1, vel=0.22, bass=True)

# CTA resolve at 34.85 – 38.00 s: clean Dm cadence ringing to 38.0 s
for i, p in enumerate([38, 50, 57, 62, 65, 69]):
    ev.append((34.90 + i * 0.03, 'harp', p, 2.4, 0.40, -0.25 + i * 0.1, 0.62))
ev.append((35.05, 'glockenspiel', 86, 2.2, 0.32, 0.15, 0.36))
ev.append((35.10, 'vibraphone', 62, 2.4, 0.30, -0.1, 0.35))
ev.append((35.10, 'contrabass_pizz', 38, 1.8, 0.58, 0.0, 0.80))

S.seed(22)
music = S.render(ev, dur=FILM + 0.5, master=False)[:NF]
music = S.room(music, size=0.30, mix=0.15)

# Quiet drafting plotter ticks (absent during the two near-silences & final CTA hold)
tick = hp(click(pitch=2.05, v=1), 4100) * 0.011
for k in range(int(FILM / (BEAT / 4))):
    t = k * BEAT / 4
    if 21.85 < t < 22.55 or 28.50 < t < 29.25 or t > 35.1:
        continue
    dense = (13.3 < t < 21.8) or (22.6 < t < 28.4)
    if not dense and k % 4:
        continue
    add(music, tick * (1.0 if k % 4 == 0 else 0.5), t, 1.0, 0.45 if k % 2 else -0.45)

# Gentle 0.8 s fade-out at end of 38.0 s
tt = np.arange(NF) / SR
music *= np.clip((FILM - tt) / 0.8, 0, 1)[:, None] ** 1.3

# Carve 300 Hz – 4 kHz speech pocket (~5 dB) from music
def dip(x):
    return x - bp(x, 300, 4000, 2) * 0.44


music = np.stack([dip(music[:, 0]), dip(music[:, 1])], 1)

# ---------------- 3. Brian Narration + +10 dB RMS Balance & Smooth Ducking ----------------
vo = np.zeros(NF, dtype=np.float64)
for v in TL['vo']:
    x, sr = sf.read(os.path.join(HERE, 'voice', v['id'] + '.wav'))
    if x.ndim > 1:
        x = x.mean(1)
    x = soxr.resample(x, sr, SR)
    x = hp(x, 85)
    x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * 0.085
    x = compress(x, thr=0.12, ratio=3.0)
    i0 = int(v['vo'] * SR)
    n = min(len(x), NF - i0)
    if n > 0:
        vo[i0:i0 + n] += x[:n]

env_v = np.abs(vo)
kw = int(0.14 * SR)
env_v = np.convolve(env_v, np.ones(kw) / kw, 'same')
speaking = env_v > 0.009
duck = 1.0 - 0.38 * np.clip(np.convolve(speaking.astype(float), np.ones(int(0.26 * SR)) / int(0.26 * SR), 'same'), 0, 1)

bed = (music * 0.90 + fol) * duck[:, None]
rv = np.sqrt(np.mean(vo[speaking] ** 2))
rb = np.sqrt(np.mean(np.mean(bed[speaking] ** 2, 1)))
bed *= (rv / 10 ** (10.0 / 20.0)) / max(rb, 1e-9)

film = bed + np.stack([vo, vo], 1) * 0.98
N = int(round(FILM * SR))
mix = film[:N].copy()
fo = int(0.25 * SR)
mix[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 1.4
mix = np.stack([limit(mix[:, 0]), limit(mix[:, 1])], 1)

os.makedirs(os.path.dirname(OUT), exist_ok=True)
sf.write(OUT, mix.astype(np.float32), SR)
names = sorted({e[1] for e in ev})
print(f"{os.path.basename(OUT)} {N / SR:.2f}s | voice/bed RMS = +10 dB | instruments: {', '.join(names)}")
