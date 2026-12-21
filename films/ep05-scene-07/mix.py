"""Original E-minor -> open E-add9 score (104 BPM), radar/sonar foley, ambience, and
voice mix for Episode 5, Scene 7 ("The Presence of Margin" — Season 1 Finale).

Reads timeline.json + events.json + voice/wav/*.wav and writes out/mix.wav (48 kHz stereo).
Mastered to -14 LUFS via core/render/mux.sh (grain=0 per STYLE.md §2).
Run from library root:
  .venv/bin/python films/ep05-scene-07/mix.py
"""
import json, os, sys
import numpy as np, soundfile as sf, soxr

LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, bp, lp, hp, limit, thump, noise, t_, compress

HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, 'timeline.json'), encoding='utf-8'))
EV_DATA = json.load(open(os.path.join(HERE, 'events.json'), encoding='utf-8'))

DUR = float(TL['DUR'])
T = TL['T']
BEAT = float(TL['BEAT'])  # 60/104 = 0.5769 s
EV = EV_DATA['ev']
N = int(round(DUR * SR)) + SR * 3
tt = np.arange(N) / SR
S.seed(2226)

ev = lambda kind: [e for e in EV if e['type'] == kind]

def st(x, pan=0.0):
    th = (np.clip(pan, -1.0, 1.0) + 1.0) * np.pi * 0.25
    return np.stack([x * np.cos(th), x * np.sin(th)], 1) * 1.4142

def place(buf, x2, at, g=1.0):
    i = int(round(at * SR))
    if i >= len(buf) or i + len(x2) <= 0:
        return
    if i < 0:
        x2 = x2[-i:]
        i = 0
    n = min(len(x2), len(buf) - i)
    buf[i:i + n] += x2[:n] * g

def env_pts(pts):
    xs, ys = zip(*pts)
    return np.interp(tt, xs, ys)

amb = np.zeros((N, 2))
fol = np.zeros((N, 2))

# ================= 1. AMBIENCE (Survey Room Tone + Low Air, 2 Real Near-Silences) =================
def filtered_bed(seed, lo, hi, mod_hz=0.26):
    r = np.random.default_rng(seed)
    x = lp(hp(r.standard_normal(N), lo, 2), hi, 2)
    g = lp(r.standard_normal(N), mod_hz, 1)
    g = (g - g.min()) / (g.max() - g.min() + 1e-9)
    return x * (0.55 + 0.65 * g ** 1.4)

low_air = np.stack([filtered_bed(31, 60, 260, 0.24), filtered_bed(32, 60, 260, 0.24)], 1)
low_air /= np.abs(low_air).max() + 1e-9

room_hi = np.stack([filtered_bed(33, 280, 1650, 0.36), filtered_bed(34, 280, 1650, 0.36)], 1)
room_hi /= np.abs(room_hi).max() + 1e-9

low_env = env_pts([
    (0.0, 0.38), (T['margin'], 0.44), (T['hush1_0'] - 0.08, 0.36),
    (T['hush1_0'], 0.025), (T['hush1_1'], 0.025), (T['c2'], 0.14),
    (T['jCut1'], 0.18), (T['c3'], 0.30), (T['c4'], 0.24),
    (T['hush2_0'] - 0.08, 0.22), (T['hush2_0'], 0.025), (T['hush2_1'], 0.025),
    (T['jCut2'], 0.14), (T['c5'], 0.22), (T['finalPing'], 0.20), (DUR - 0.7, 0.16), (DUR, 0.02)
])
room_env = env_pts([
    (0.0, 0.18), (T['hush1_0'] - 0.08, 0.18),
    (T['hush1_0'], 0.025), (T['hush1_1'], 0.025), (T['c2'], 0.12),
    (T['c3'], 0.26), (T['c4'], 0.24),
    (T['hush2_0'] - 0.08, 0.22), (T['hush2_0'], 0.025), (T['hush2_1'], 0.025),
    (T['c5'], 0.26), (DUR - 0.7, 0.20), (DUR, 0.02)
])

amb += low_air * (low_env * 0.22)[:, None]
amb += room_hi * (room_env * 0.15)[:, None]

# ================= 2. EVENT-LOCKED PROCEDURAL FOLEY =================
def sonar(f, d=1.5, v=1.0, tau=0.22):
    x = t_(d)
    e = np.minimum(1, x / 0.004) * np.exp(-x / tau)
    s = np.sin(2 * np.pi * f * x) * e + 0.20 * np.sin(2 * np.pi * 2 * f * x) * e * np.exp(-x / 0.055)
    out = s.copy()
    for dl, a in [(0.20, 0.34), (0.40, 0.12)]:
        j = int(dl * SR)
        if j < len(out):
            out[j:] += s[:len(s) - j] * a
    return out * v

def surge(d=0.55, v=1.0, lo=1500, hi=6800, reverse=False):
    x = t_(d)
    e = (x / d) ** 2.2 * np.minimum(1, (d - x) / 0.015) if reverse else np.minimum(1, x / 0.014) * (1 - x / d) ** 2.2
    return bp(noise(d), lo, hi, 2) * e * v

# Cold open ping
for e in ev('coldopen'):
    x = t_(1.6)
    sub = np.sin(2 * np.pi * 55 * x) * np.minimum(1, x / 0.01) * np.exp(-x / 0.50)
    ring = 0.42 * np.sin(2 * np.pi * 329.63 * x) * np.exp(-x / 0.85) + 0.22 * np.sin(2 * np.pi * 493.88 * x) * np.exp(-x / 0.55)
    place(fol, st(hp(sub, 38) * 0.16 + ring * 0.08), e['t'])

# Beat sonar pings
PING_F = [1318.5, 1480.0, 1318.5, 1661.2]
for e in ev('ping'):
    place(fol, st(surge(0.38, 0.65), e['pan']), e['t'], 0.045)
    place(fol, st(sonar(PING_F[e['k'] % len(PING_F)], d=1.1, tau=0.16), e['pan']), e['t'], 0.055)

# Load surge warning tone on "absence of failure"
for e in ev('load_pulse'):
    x = t_(0.65)
    p = np.sin(2 * np.pi * (164.8 + 42 * np.exp(-x * 4.5)) * x) * np.minimum(1, x / 0.04) * np.exp(-x / 0.28)
    place(fol, st(hp(p, 75), -0.15), e['t'], 0.16)
    place(fol, st(surge(0.38, 0.8, 700, 3200), -0.15), e['t'], 0.05)

# Radial ping + luminous L-cut harmonic ring across Near-Silence #1 into Shot 2!
for e in ev('margin_ping'):
    place(fol, st(hp(thump(0.85, 58), 38), 0.12), e['t'], 0.20)
    place(fol, st(sonar(659.25, d=2.8, tau=0.55), 0.12), e['t'], 0.10)
    rx = t_(2.8)
    lcut = (0.36 * np.sin(2 * np.pi * 329.63 * rx) * np.exp(-rx / 1.35)
            + 0.24 * np.sin(2 * np.pi * 493.88 * rx) * np.exp(-rx / 1.05))
    place(fol, st(lcut * np.minimum(1, rx / 0.008), 0.0), e['t'] + 0.02, 0.085)

# Manifesto scan-bar ticks & impact ping
for e in ev('manif1') + ev('manif2'):
    place(fol, st(surge(0.30, 0.85, 2200, 8000), e['pan']), e['t'], 0.065)
for e in ev('manif_ping'):
    place(fol, st(sonar(659.25, d=2.4, tau=0.45), -0.20), e['t'], 0.075)

# J-cuts & live 2-renderer scan wipes
for e in ev('jcut_fleet') + ev('jcut_rescan'):
    place(fol, st(surge(0.45, 0.95, 700, 5200, reverse=True), -0.15), e['t'], 0.11)
for e in ev('wipe'):
    place(fol, st(surge(0.46, 1.0, 1800, 8400), 0.0), e['t'] - 0.20, 0.09)
for e in ev('rescan'):
    place(fol, st(surge(0.95, 0.9, 1000, 6200), 0.15), e['t'], 0.085)

# 4 ascending vessel bay pings locked to "Bayesian, Dali, Flight 1282, or Titan"
BAY_F = [659.25, 783.99, 987.77, 1174.66]  # E5, G5, B5, D6
for e in ev('bay_ping'):
    place(fol, st(surge(0.26, 0.7, 1800, 7400), e['pan']), e['t'] - 0.04, 0.05)
    place(fol, st(sonar(BAY_F[e['k'] % 4], d=1.3, tau=0.22), e['pan']), e['t'], 0.075)

# 4 crisp agency harmonic ticks locked to "NTSB, MAIB, AAIB, or ATSB"
AG_F = [987.77, 1174.66, 1318.51, 1479.98]
for e in ev('agency_tick'):
    c = t_(0.12)
    tk = bp(noise(0.12), 2600, 7800, 2) * np.exp(-c / 0.008) + np.sin(2 * np.pi * AG_F[e['k'] % 4] * c) * np.exp(-c / 0.045) * 0.42
    place(fol, st(tk, e['pan']), e['t'], 0.075)

# Final quad-fleet radial ping (rings cleanly through 34.50 s without soft fade!)
for e in ev('final_ping'):
    place(fol, st(hp(thump(0.85, 55), 36), 0.0), e['t'], 0.18)
    place(fol, st(sonar(329.63, d=3.6, tau=0.85), 0.0), e['t'], 0.11)
    place(fol, st(sonar(659.25, d=3.4, tau=0.65), 0.0), e['t'] + 0.02, 0.065)
    place(fol, st(surge(0.85, 0.8, 950, 5200), 0.0), e['t'], 0.075)

# ================= 3. ORIGINAL E-MINOR -> OPEN E-ADD9 SCORE (104 BPM · CC0 Samples) =================
sc = []
add = lambda *a, **k: sc.append(dict(zip(['t', 'inst', 'pitch', 'dur', 'vel', 'pan', 'gain'], a), **k))

# S1 (0.00 -> T.hush1_0): Margin Datum Chamber
add(0.04, 'contrabass', 'E2', max(1.0, T['hush1_0'] - 0.10), 0.46, 0.0, 0.22, attack=0.30)
add(0.22, 'vibraphone_bowed', 'E4', max(1.0, T['hush1_0'] - 0.30), 0.42, -0.25, 0.30, attack=0.40)
add(0.42, 'vibraphone_bowed', 'B4', max(1.0, T['hush1_0'] - 0.50), 0.38, 0.25, 0.25, attack=0.48)
add(T['margin'], 'harp', 'B4', 1.6, 0.38, 0.15, 0.16)

# (Near-Silence #1: T.hush1_0 -> T.hush1_1 — zero new score notes!)

# S2 (T.c2 -> T.c3): Zero-VO Flash Manifesto — stark E-minor / open E5 manifesto chord!
tc = T['manif1']
dur_s2 = max(2.5, T['c3'] - tc - 0.05)
add(tc, 'contrabass', 'E2', dur_s2, 0.54, 0.0, 0.26, attack=0.06)
add(tc, 'cellos', 'B2', dur_s2 - 0.1, 0.50, -0.20, 0.24, attack=0.08)
add(tc + 0.02, 'cellos', 'G3', dur_s2 - 0.1, 0.46, 0.20, 0.20, attack=0.14)
add(tc, 'vibraphone_bowed', 'E4', dur_s2 - 0.1, 0.54, -0.28, 0.36, attack=0.05)
add(tc + 0.03, 'vibraphone_bowed', 'B4', dur_s2 - 0.1, 0.48, 0.28, 0.30, attack=0.08)
add(tc + 0.06, 'vibraphone_bowed', 'F#5', dur_s2 - 0.3, 0.34, 0.0, 0.14, attack=0.20)
add(tc, 'timpani', 'E2', 2.2, 0.72, 0.0, 0.32)
add(T['manif2'], 'harp', 'B4', 2.8, 0.42, 0.18, 0.18)

# S3 (T.c3 -> T.c4): Four-Case Precision Lineup — taut 8th-note vibraphone ostinato + bay pings
dur_s3 = max(1.0, T['c4'] - T['c3'])
add(T['c3'] + 0.04, 'contrabass', 'E2', dur_s3 - 0.05, 0.44, 0.0, 0.21, attack=0.40)
n_p = int((dur_s3 - 0.20) / (BEAT * 0.5))
pat = ['E4', 'B4', 'G4', 'B4']
for j in range(max(0, n_p)):
    add(T['c3'] + 0.12 + j * BEAT * 0.5, 'vibraphone', pat[j % 4], 0.34, 0.24 + 0.12 * (j / max(1, n_p)),
        0.26 * ((j % 2) * 2 - 1), 0.085)
for idx, bt in enumerate([T['bay1'], T['bay2'], T['bay3'], T['bay4']]):
    add(bt, 'glockenspiel', ['E5', 'G5', 'B5', 'D6'][idx], 1.4, 0.34, -0.45 + 0.30 * idx, 0.095)

# S4 (T.c4 -> T.hush2_0): High-Horizon Season 1 Fleet — calm spacious bed
dur_s4 = max(1.0, T['hush2_0'] - T['c4'])
add(T['c4'] + 0.05, 'contrabass', 'E2', dur_s4, 0.42, 0.0, 0.20, attack=0.45)
add(T['c4'] + 0.15, 'vibraphone_bowed', 'B3', dur_s4, 0.34, -0.22, 0.22, attack=0.60)

# (Near-Silence #2: T.hush2_0 -> T.hush2_1 — zero new score notes!)

# S5 (T.c5 -> 34.50 s): Season 2 Open Docket + Luminous Open E-add9 Finale Hold!
dur_s5 = max(2.0, T['finalPing'] - T['c5'])
add(T['c5'] + 0.05, 'contrabass', 'E2', dur_s5, 0.44, 0.0, 0.20, attack=0.45)
add(T['c5'] + 0.15, 'vibraphone_bowed', 'E4', dur_s5, 0.32, -0.25, 0.20, attack=0.65)
for idx, at in enumerate([T['ag1'], T['ag2'], T['ag3'], T['ag4']]):
    add(at, 'glockenspiel', ['B5', 'D6', 'E6', 'F#6'][idx], 1.2, 0.28, 0.10 + 0.12 * idx, 0.075)

fp = T['finalPing']
tail = max(1.8, DUR - fp)
add(fp - 0.06, 'contrabass', 'E2', tail + 0.4, 0.48, 0.0, 0.22, attack=0.35)
add(fp, 'cellos', 'B2', tail + 0.3, 0.44, -0.18, 0.20, attack=0.40)
add(fp, 'vibraphone_bowed', 'E4', tail + 0.3, 0.48, -0.28, 0.32, attack=0.40)
add(fp + 0.06, 'vibraphone_bowed', 'F#4', tail + 0.25, 0.42, 0.0, 0.26, attack=0.48)
add(fp + 0.12, 'vibraphone_bowed', 'B4', tail + 0.2, 0.46, 0.28, 0.28, attack=0.42)
add(fp, 'harp', 'B4', min(tail + 0.3, 3.2), 0.36, 0.22, 0.16)
add(fp + 0.12, 'glockenspiel', 'E6', min(tail + 0.2, 2.4), 0.26, 0.25, 0.08)

mus = S.render(sc, dur=N / SR, master=False)[:N]
mus = S.room(mus.astype(np.float32), size=0.72, mix=0.30)

# ================= 4. NARRATION (en-US-BrianMultilingualNeural) =================
vo = np.zeros((N, 2))
voenv = np.zeros(N)
for e in ev('vo'):
    wav_path = os.path.join(HERE, 'voice', 'wav', f"{e['id']}.wav")
    x, sr = sf.read(wav_path)
    if x.ndim > 1:
        x = x.mean(1)
    x = soxr.resample(x, sr, SR)
    x = hp(x, 80, 2)
    x = compress(x / (np.abs(x).max() + 1e-9) * 0.82, thr=0.20, ratio=2.8)
    place(vo, st(x, 0.0), e['t'])
    i0 = int(round(e['t'] * SR))
    voenv[i0:min(N, i0 + len(x))] = 1.0

voenv = np.convolve(voenv, np.ones(int(0.22 * SR)) / int(0.22 * SR), 'same')

# ================= 5. BALANCE & LOW-END CHECK =================
def rms(x, m=None):
    x = x.mean(1) if x.ndim > 1 else x
    if m is not None:
        x = x[m]
    return float(np.sqrt((x ** 2).mean() + 1e-12))

on = voenv > 0.5
bed = mus + 0.68 * amb
target_bed = rms(vo, on) / (10 ** (10.2 / 20))
bed_scale = target_bed / (rms(bed, on) + 1e-9)
bed *= bed_scale * 1.40

duck = 1.0 - 0.42 * voenv
dip = np.stack([bp(bed[:, i], 300, 4000, 2) for i in range(2)], 1)
bed_ducked = (bed - (0.48 * voenv)[:, None] * dip) * duck[:, None]

fol_scaled = fol * (bed_scale * 1.05) * (1.0 - 0.22 * voenv)[:, None]
non_vo = bed_ducked + fol_scaled
non_vo = 0.88 * non_vo + 0.12 * S.room(non_vo.astype(np.float32), size=0.45, mix=1.0)
mix = non_vo + vo

end_n = int(round(DUR * SR))
out = mix[:end_n].copy()
# Crisp short release (no soft fade-out outro!)
fade_n = int(round(0.28 * SR))
out[-fade_n:] *= np.linspace(1.0, 0.0, fade_n)[:, None] ** 1.4

out /= np.abs(out).max() + 1e-9
out *= 0.55
out = np.stack([limit(out[:, i], 0.90) for i in range(2)], 1)

os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
out_wav = os.path.join(HERE, 'out', 'mix.wav')
sf.write(out_wav, out.astype(np.float32), SR)

vr = rms(vo[:end_n], on[:end_n])
br = rms(bed_ducked[:end_n], on[:end_n])
mono_out = out.mean(1)
lo_band = lp(hp(mono_out, 20, 2), 120, 2)
lo_db = 20 * np.log10(rms(lo_band) / (rms(mono_out) + 1e-12))
print(f"mix.wav {len(out)/SR:.2f}s · voice/bed: {20*np.log10(vr/(br+1e-12)):+.1f} dB · 20-120Hz rel: {lo_db:+.1f} dB")
