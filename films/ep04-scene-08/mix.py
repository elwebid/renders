"""Sound design, original F-minor score (100 BPM), underwater sonar foley, and voice mix
for Episode 4, Scene 8 ("The Warning on Dive 80").

Reads timeline.json + events.json + voice/wav/*.wav and writes out/mix.wav (48 kHz stereo).
Mastered to -14 LUFS via core/render/mux.sh.
Run from library root:
  .venv/bin/python films/ep04-scene-08/mix.py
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
BEAT = float(TL['BEAT'])  # 0.600 s (100 BPM)
EV = EV_DATA['ev']
N = int(round(DUR * SR)) + SR * 3
tt = np.arange(N) / SR
rng = np.random.default_rng(20251002)
S.seed(2536)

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

# ================= 1. AMBIENCE (Abyssal Hydrostatic Rumble, Survey Room Tone, 2 Near-Silences) =================
def filtered_bed(seed, lo, hi, mod_hz=0.28):
    r = np.random.default_rng(seed)
    x = lp(hp(r.standard_normal(N), lo, 2), hi, 2)
    g = lp(r.standard_normal(N), mod_hz, 1)
    g = (g - g.min()) / (g.max() - g.min() + 1e-9)
    return x * (0.55 + 0.65 * g ** 1.4)

abyss_lo = np.stack([filtered_bed(11, 55, 290, 0.25), filtered_bed(12, 55, 290, 0.25)], 1)
abyss_lo /= np.abs(abyss_lo).max() + 1e-9

room_hi = np.stack([filtered_bed(13, 300, 1750, 0.42), filtered_bed(14, 300, 1750, 0.42)], 1)
room_hi /= np.abs(room_hi).max() + 1e-9

# Subtle hydrostatic compression drone (with 2nd & 3rd harmonics so it speaks on small speakers)
f_hull = env_pts([
    (0, 86), (T['bang'], 94), (T['c2'], 84), (T['jCut1'], 92), (T['zero'], 114), (DUR, 80)
])
ph_hull = 2 * np.pi * np.cumsum(f_hull) / SR
hull_sig = 0.50 * np.sin(ph_hull) + 0.34 * np.sin(2 * ph_hull) + 0.18 * np.sin(3 * ph_hull)
hull_st = np.stack([hull_sig, np.roll(hull_sig, 89)], 1)

abyss_env = env_pts([
    (0.0, 0.48), (T['bang'], 0.60), (T['c2'] - 0.10, 0.46), (T['c2'] + 0.15, 0.10),
    (T['hush1_0'], 0.03), (T['hush1_1'], 0.03), (T['jCut1'], 0.06), (T['c3'], 0.52),
    (T['zero'], 0.80), (T['hush2_0'], 0.04), (T['hush2_1'], 0.03),
    (T['jCut2'], 0.05), (T['c5'], 0.14), (DUR - 0.9, 0.10), (DUR, 0.0)
])

room_env = env_pts([
    (0.0, 0.02), (T['c2'], 0.22), (T['hush1_0'] - 0.10, 0.20),
    (T['hush1_0'], 0.03), (T['hush1_1'], 0.03), (T['c3'], 0.02),
    (T['c4'], 0.08), (T['c5'], 0.26), (T['finalPing'], 0.24), (DUR - 0.9, 0.16), (DUR, 0.0)
])

hull_env = env_pts([
    (0.0, 0.16), (T['bang'], 0.22), (T['c2'], 0.05), (T['jCut1'], 0.12),
    (T['c3'], 0.22), (T['zero'] - 0.04, 0.32), (T['zero'] + 0.12, 0.02), (DUR, 0.0)
])

amb += abyss_lo * (abyss_env * 0.25)[:, None]
amb += room_hi * (room_env * 0.16)[:, None]
amb += hull_st * (hull_env * 0.08)[:, None]

# ================= 2. PROCEDURAL FOLEY (Event-Locked from events.json) =================
def sonar(f, d=1.5, v=1.0, tau=0.22):
    x = t_(d)
    e = np.minimum(1, x / 0.004) * np.exp(-x / tau)
    s = np.sin(2 * np.pi * f * x) * e + 0.22 * np.sin(2 * np.pi * 2 * f * x) * e * np.exp(-x / 0.055)
    out = s.copy()
    for dl, a in [(0.20, 0.34), (0.40, 0.13)]:
        j = int(dl * SR)
        if j < len(out):
            out[j:] += s[:len(s) - j] * a
    return out * v

def surge(d=0.55, v=1.0, lo=1500, hi=6600, reverse=False):
    x = t_(d)
    e = (x / d) ** 2.2 * np.minimum(1, (d - x) / 0.015) if reverse else np.minimum(1, x / 0.014) * (1 - x / d) ** 2.2
    return bp(noise(d), lo, hi, 2) * e * v

def clank(v=1.0, freqs=(220, 610, 1540, 2720)):
    c = t_(1.4)
    s = sum(a * np.sin(2 * np.pi * f * c) * np.exp(-c / tau)
            for f, a, tau in zip(freqs, (0.50, 0.32, 0.18, 0.10), (0.45, 0.22, 0.10, 0.05)))
    return (s + bp(noise(1.4), 850, 5200, 2) * np.exp(-c / 0.016) * 0.80) * v

# Cold open hydrophone ping + hull creak
for e in ev('coldopen'):
    x = t_(1.8)
    sub = np.sin(2 * np.pi * 52 * x) * np.minimum(1, x / 0.01) * np.exp(-x / 0.55)
    ring = (0.40 * np.sin(2 * np.pi * 349.2 * x) * np.exp(-x / 0.8)
            + 0.22 * np.sin(2 * np.pi * 523.3 * x) * np.exp(-x / 0.5))
    place(fol, st(hp(sub, 36) * 0.18 + ring * 0.08), e['t'])

# Beat-locked sonar pings
PING_F = [1396.9, 1568.0, 1661.2, 1396.9]
for e in ev('ping'):
    place(fol, st(surge(0.42, 0.7), e['pan']), e['t'], 0.05)
    place(fol, st(sonar(PING_F[e['k'] % len(PING_F)], d=1.1, tau=0.16), e['pan']), e['t'], 0.06)

# Dive 80 "loud bang" acoustic delamination crack + sub thump
for e in ev('dive80_bang'):
    place(fol, st(hp(thump(1.0, 48), 32), e['pan']), e['t'], 0.38)
    x = t_(0.95)
    bang = bp(noise(0.95), 480, 6800, 2) * np.minimum(1, x / 0.003) * np.exp(-x / 0.12)
    place(fol, st(bang, e['pan']), e['t'], 0.30)
    place(fol, st(clank(0.9, (210, 580, 1480, 2840)), e['pan']), e['t'] + 0.01, 0.16)

# Scan wipes bridging cuts
for e in ev('wipe'):
    place(fol, st(surge(0.44, 1.0, 1800, 8200), 0.0), e['t'] - 0.20, 0.085)

# Permanent strain-gauge shift + fibrous ply separation
for e in ev('strain_shift'):
    x = t_(1.2)
    creak = bp(noise(1.2), 1100, 4600, 2) * (0.55 + 0.45 * np.sin(2 * np.pi * 18 * x) ** 4) * np.minimum(1, x / 0.06) * np.exp(-x / 0.45)
    place(fol, st(creak, e['pan']), e['t'], 0.11)
    for j, f_sh in enumerate([698.46, 1046.5]):
        c = t_(0.22)
        tone = np.sin(2 * np.pi * f_sh * c) * np.minimum(1, c / 0.006) * np.exp(-c / 0.09)
        place(fol, st(tone, e['pan'] + 0.1 * j), e['t'] + j * 0.09, 0.065)

# Near-Silence #1 lone high ping
for e in ev('ping_hi'):
    place(fol, st(sonar(1396.9, d=0.9, tau=0.14), e['pan']), e['t'], 0.055)

# J-cut #1 rising hydrostatic swell
for e in ev('jcut_pressure'):
    place(fol, st(surge(0.40, 0.9, 180, 1400, reverse=True), 0.0), e['t'], 0.12)

# Dive 80 -> 88 rapid telemetry ticks
for e in ev('dive_tick'):
    c = t_(0.035)
    tk = bp(noise(0.035), 2100, 6200, 2) * np.exp(-c / 0.005) + np.sin(2 * np.pi * (1046.5 + 85 * e['k']) * c) * np.exp(-c / 0.012) * 0.26
    place(fol, st(tk, -0.25 + 0.06 * e['k']), e['t'], 0.065)

# Dive 88 implosion snap + sub thump + long metallic L-cut ring across Near-Silence #2 into S4!
for e in ev('implode'):
    place(fol, st(hp(thump(1.1, 44), 32), 0.0), e['t'], 0.44)
    x = t_(0.95)
    snap = bp(noise(0.95), 420, 7400, 2) * np.minimum(1, x / 0.004) * np.exp(-x / 0.13)
    place(fol, st(snap, 0.08), e['t'], 0.34)
    # Long composite/metallic ring spanning across Near-Silence #2 -> S4 hard cut (L-cut!)
    r_dur = 3.2
    rx = t_(r_dur)
    lcut_ring = (0.38 * np.sin(2 * np.pi * 349.23 * rx) * np.exp(-rx / 1.45)
                 + 0.24 * np.sin(2 * np.pi * 523.25 * rx) * np.exp(-rx / 1.15)
                 + 0.14 * np.sin(2 * np.pi * 1046.5 * rx) * np.exp(-rx / 0.70))
    place(fol, st(lcut_ring * np.minimum(1, rx / 0.005), -0.15), e['t'] + 0.02, 0.095)

# Closing Thesis scan-bar ticks & verdict ping
for e in ev('thesis1') + ev('thesis2'):
    place(fol, st(surge(0.32, 0.8, 2200, 8000), e['pan']), e['t'], 0.065)
for e in ev('thesisping'):
    place(fol, st(sonar(698.46, d=2.2, tau=0.45), e['pan']), e['t'], 0.075)

# J-cut #2 & S5 vertical sonar cut
for e in ev('jcut_quad'):
    place(fol, st(surge(0.45, 0.9, 600, 4800, reverse=True), -0.2), e['t'], 0.11)
for e in ev('quad_cut'):
    place(fol, st(surge(0.55, 1.0, 1400, 7200), 0.0), e['t'], 0.10)

# 4 ascending bay pings locked to "Bayesian, Dali, Flight 1282, and Titan"
BAY_F = [698.46, 830.61, 1046.50, 1244.51]
for e in ev('bay_ping'):
    place(fol, st(surge(0.28, 0.7, 1800, 7400), e['pan']), e['t'] - 0.05, 0.055)
    place(fol, st(sonar(BAY_F[e['k'] % 4], d=1.4, tau=0.22), e['pan']), e['t'], 0.075)

# 3 flaw-correlation beam lock ticks
for e in ev('flaw_lock'):
    c = t_(0.06)
    f_l = [1046.5, 1396.9, 1568.0][e['k'] % 3]
    tk = bp(noise(0.06), 2400, 7600, 2) * np.exp(-c / 0.007) + np.sin(2 * np.pi * f_l * c) * np.exp(-c / 0.022) * 0.35
    place(fol, st(tk, e['pan']), e['t'], 0.075)
    place(fol, st(surge(0.38, 0.8, 1200, 6200), e['pan']), e['t'], 0.050)

# Final quad-bay radial ping
for e in ev('final_ping'):
    place(fol, st(hp(thump(0.85, 58), 36), 0.0), e['t'], 0.16)
    place(fol, st(sonar(349.23, d=4.2, tau=0.90), 0.0), e['t'], 0.11)
    place(fol, st(sonar(698.46, d=3.8, tau=0.65), 0.0), e['t'] + 0.02, 0.065)
    place(fol, st(surge(0.95, 0.8, 950, 5000), 0.0), e['t'], 0.075)

# ================= 3. ORIGINAL F-MINOR SCORE (100 BPM · CC0 Samples) =================
sc = []
add = lambda *a, **k: sc.append(dict(zip(['t', 'inst', 'pitch', 'dur', 'vel', 'pan', 'gain'], a), **k))

# S1 (0.00 -> 5.65 s): Dive 80 acoustic warning
add(0.04, 'contrabass', 'F2', 5.5, 0.48, 0.0, 0.24, attack=0.35)
add(0.35, 'contrabass', 'C3', 5.0, 0.38, 0.15, 0.16, attack=0.55)
add(0.20, 'vibraphone_bowed', 'F4', 4.6, 0.44, -0.25, 0.32, attack=0.45)
add(0.45, 'vibraphone_bowed', 'C5', 4.2, 0.40, 0.25, 0.26, attack=0.55)
add(T['bang'], 'harp', 'C5', 1.8, 0.42, -0.15, 0.18)

# S2 (5.65 -> 8.30 s): Macro strain gauges — taut 8th-note vibraphone ostinato
add(T['c2'] + 0.04, 'contrabass', 'F2', 2.6, 0.44, 0.0, 0.22, attack=0.35)
n_p = int((T['hush1_0'] - T['c2'] - 0.12) / (BEAT * 0.5))
pat = ['F4', 'C5', 'Ab4', 'C5']
for j in range(n_p):
    add(T['c2'] + 0.10 + j * BEAT * 0.5, 'vibraphone', pat[j % 4], 0.36, 0.28 + 0.14 * (j / max(1, n_p)),
        0.26 * ((j % 2) * 2 - 1), 0.10)

# (Near-Silence #1: 8.30 -> 8.90 s — zero new score notes!)

# S3 (9.45 -> 13.35 s): Dive 80 -> 88 margin collapse & implosion
add(T['c3'], 'contrabass', 'F2', 3.9, 0.48, 0.0, 0.24, attack=0.40)
add(T['c3'] + 0.15, 'cellos', 'F3', 1.5, 0.48, -0.22, 0.25, attack=0.45)
add(T['c3'] + 1.55, 'cellos', 'Ab3', 1.4, 0.52, 0.20, 0.26, attack=0.35)
add(T['c3'] + 2.45, 'violins_trem', 'C6', 1.4, 0.38, -0.25, 0.075, attack=0.35)
add(T['zero'], 'timpani', 'F2', 2.2, 0.94, 0.0, 0.48)
add(T['zero'] + 0.02, 'contrabass', 'F2', 1.6, 0.55, 0.0, 0.24, attack=0.05)

# Near-Silence #2 (13.35 -> 15.15 s): solitary fragile harp harmonic
add(T['hush2_0'] + 0.45, 'harp', 'Ab4', 1.6, 0.32, 0.18, 0.15)

# S4 (15.15 -> 19.65 s): Zero-VO Closing Thesis Flash — stark F-minor verdict chord!
tc = T['thesis1']
add(tc, 'contrabass', 'F2', 4.3, 0.54, 0.0, 0.28, attack=0.08)
add(tc, 'cellos', 'C3', 4.2, 0.52, -0.20, 0.26, attack=0.10)
add(tc + 0.02, 'cellos', 'Ab3', 4.1, 0.48, 0.20, 0.22, attack=0.15)
add(tc, 'vibraphone_bowed', 'F4', 4.2, 0.55, -0.28, 0.38, attack=0.05)
add(tc + 0.04, 'vibraphone_bowed', 'C5', 4.1, 0.50, 0.28, 0.32, attack=0.08)
add(tc, 'timpani', 'F2', 2.4, 0.72, 0.0, 0.34)
add(T['thesis2'], 'harp', 'C5', 3.0, 0.42, 0.15, 0.18)

# S5 (19.65 -> 34.50 s): Episode 5 Bridge — 4 closed reports + 3 flaw beams + unresolved F-G-C suspension
add(T['c5'] + 0.05, 'contrabass', 'F2', 10.5, 0.44, 0.0, 0.22, attack=0.60)
add(T['c5'] + 0.20, 'vibraphone_bowed', 'C4', 6.5, 0.36, -0.25, 0.24, attack=0.80)
for idx, bt in enumerate([T['bay1'], T['bay2'], T['bay3'], T['bay4']]):
    add(bt, 'glockenspiel', ['F5', 'Ab5', 'C6', 'Eb6'][idx], 1.5, 0.36, -0.45 + 0.30 * idx, 0.10)

fp = T['finalPing']
add(fp - 0.10, 'contrabass', 'F2', 3.9, 0.46, 0.0, 0.23, attack=0.40)
add(fp, 'vibraphone_bowed', 'F4', 3.7, 0.46, -0.28, 0.34, attack=0.45)
add(fp + 0.08, 'vibraphone_bowed', 'G4', 3.6, 0.42, 0.0, 0.28, attack=0.55)
add(fp + 0.16, 'vibraphone_bowed', 'C5', 3.5, 0.44, 0.28, 0.30, attack=0.50)
add(fp, 'harp', 'G5', 3.2, 0.36, 0.22, 0.16)
add(fp + 0.15, 'glockenspiel', 'C6', 2.6, 0.26, 0.28, 0.08)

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
bed = mus + 0.72 * amb
target_bed = rms(vo, on) / (10 ** (10.2 / 20))
bed_scale = target_bed / (rms(bed, on) + 1e-9)
bed *= bed_scale * 1.45

duck = 1.0 - 0.42 * voenv
dip = np.stack([bp(bed[:, i], 300, 4000, 2) for i in range(2)], 1)
bed_ducked = (bed - (0.48 * voenv)[:, None] * dip) * duck[:, None]

fol_scaled = fol * (bed_scale * 1.05) * (1.0 - 0.22 * voenv)[:, None]

non_vo = bed_ducked + fol_scaled
non_vo = 0.88 * non_vo + 0.12 * S.room(non_vo.astype(np.float32), size=0.45, mix=1.0)
mix = non_vo + vo

end_n = int(round(DUR * SR))
out = mix[:end_n].copy()
fade_n = int(round(0.85 * SR))
out[-fade_n:] *= np.linspace(1.0, 0.0, fade_n)[:, None] ** 1.8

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
