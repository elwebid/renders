"""Sound design, original C-minor score, procedural foley, and voice mix for Episode 3, Scene 1 ("Four Missing Bolts").

Reads timeline.json + events.json + voice/wav/*.wav and writes out/mix.wav (48 kHz stereo).
Mastered to -14 LUFS via core/render/mux.sh.
Run from library root:
  .venv/bin/python films/ep03-scene-01/mix.py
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
BEAT = float(TL['BEAT']) # 0.60 s (100 BPM)
EV = EV_DATA['ev']
N = int(round(DUR * SR)) + SR * 3
tt = np.arange(N) / SR
rng = np.random.default_rng(20240105)
S.seed(1282)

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

# ================= 1. AMBIENCE (Altitude wind, LEAP-1B cabin/climb hum, blowout roar, 2 near-silences) =================
def filtered_air(seed, lo, hi, mod_hz=0.35):
    r = np.random.default_rng(seed)
    x = lp(hp(r.standard_normal(N), lo, 2), hi, 2)
    g = lp(r.standard_normal(N), mod_hz, 1)
    g = (g - g.min()) / (g.max() - g.min() + 1e-9)
    return x * (0.55 + 0.65 * g ** 1.4)

air_lo = np.stack([filtered_air(11, 65, 360), filtered_air(12, 65, 360)], 1)
air_lo /= np.abs(air_lo).max() + 1e-9

air_hi = np.stack([filtered_air(13, 800, 4200, 0.7), filtered_air(14, 800, 4200, 0.7)], 1)
air_hi /= np.abs(air_hi).max() + 1e-9

# Subtle turbofan climb hum (rich 2nd & 3rd harmonics so it reads on small speakers without muddying sub-bass)
f_eng = env_pts([(0, 118), (T['s2'], 102), (T['s3'], 104), (T['s4'], 132), (T['s5'], 96), (DUR, 94)])
ph_eng = 2 * np.pi * np.cumsum(f_eng) / SR
eng_sig = (0.55 * np.sin(ph_eng) + 0.32 * np.sin(2 * ph_eng) + 0.16 * np.sin(3 * ph_eng))
eng_st = np.stack([eng_sig, np.roll(eng_sig, 97)], 1)

# Envelopes honoring Near-Silence #1 (25.4-27.45s) and Near-Silence #2 (39.25-39.85s)
air_env = env_pts([
    (0.0, 0.42), (T['rewind0'], 0.36), (T['s2'], 0.24), (T['s3'] - 0.1, 0.24),
    (T['s3'] + 0.4, 0.48), (T['s4'], 0.52), (T['tear0'] - 0.05, 0.46),
    (T['tear0'] + 0.12, 1.00), (T['s5'] - 0.15, 0.85), (T['s5'] + 0.25, 0.26),
    (T['hush1_0'], 0.20), (T['hush1_0'] + 0.35, 0.04), (T['hush1_1'], 0.04),
    (T['s6'] + 0.3, 0.22), (T['pull0'], 0.24), (T['hush2_0'], 0.14),
    (T['hush2_0'] + 0.20, 0.02), (T['finalPing'], 0.02), (T['finalPing'] + 0.5, 0.16),
    (DUR - 0.8, 0.14), (DUR, 0.0)
])

roar_env = env_pts([
    (0.0, 0.14), (T['rewind0'], 0.10), (T['s2'], 0.04), (T['s3'], 0.12),
    (T['tear0'] - 0.04, 0.12), (T['tear0'] + 0.08, 0.95), (T['s5'] - 0.1, 0.72),
    (T['s5'] + 0.2, 0.10), (T['hush1_0'], 0.02), (DUR, 0.02)
])

eng_env = env_pts([
    (0.0, 0.16), (T['s2'], 0.18), (T['s3'], 0.22), (T['s4'], 0.30),
    (T['tear0'], 0.14), (T['s5'], 0.10), (T['hush1_0'], 0.015), (T['s6'], 0.09),
    (T['hush2_0'], 0.01), (DUR, 0.0)
])

amb += air_lo * (air_env * 0.26)[:, None]
amb += air_hi * (roar_env * 0.18)[:, None]
amb += eng_st * (eng_env * 0.075)[:, None]

# ================= 2. PROCEDURAL FOLEY (Driven directly from events.json) =================
def sonar(f, d=1.5, v=1.0, tau=0.20):
    x = t_(d)
    e = np.minimum(1, x / 0.004) * np.exp(-x / tau)
    s = np.sin(2 * np.pi * f * x) * e + 0.22 * np.sin(2 * np.pi * 2 * f * x) * e * np.exp(-x / 0.055)
    out = s.copy()
    for dl, a in [(0.19, 0.32), (0.38, 0.12)]:
        j = int(dl * SR)
        if j < len(out):
            out[j:] += s[:len(s) - j] * a
    return out * v

def surge(d=0.55, v=1.0, lo=1600, hi=6800, reverse=False):
    x = t_(d)
    e = (x / d) ** 2.2 * np.minimum(1, (d - x) / 0.015) if reverse else np.minimum(1, x / 0.014) * (1 - x / d) ** 2.2
    return bp(noise(d), lo, hi, 2) * e * v

def clank(v=1.0, freqs=(240, 680, 1690, 2940)):
    c = t_(1.2)
    s = sum(a * np.sin(2 * np.pi * f * c) * np.exp(-c / tau)
            for f, a, tau in zip(freqs, (0.50, 0.32, 0.18, 0.10), (0.34, 0.18, 0.08, 0.04)))
    return (s + bp(noise(1.2), 900, 5600, 2) * np.exp(-c / 0.016) * 0.85) * v

# Cold-open instant ignition + metallic tension ring at t=0.0
for e in ev('coldopen'):
    x = t_(1.8)
    sub = np.sin(2 * np.pi * 46 * x) * np.minimum(1, x / 0.01) * np.exp(-x / 0.55)
    ring = (0.45 * np.sin(2 * np.pi * 261.6 * x) * np.exp(-x / 0.9)
            + 0.28 * np.sin(2 * np.pi * 523.3 * x) * np.exp(-x / 0.55)
            + 0.15 * np.sin(2 * np.pi * 784.0 * x) * np.exp(-x / 0.35))
    place(fol, st(hp(sub, 32) * 0.20 + ring * 0.09), e['t'])

# Cold-open beat-locked sonar pings (C minor pentatonic)
PING_F = [1046.5, 1174.7, 1568.0, 1244.5, 1046.5, 1568.0, 1174.7, 1046.5]
for e in ev('ping'):
    place(fol, st(surge(0.45, 0.8), e['pan']), e['t'], 0.055)
    place(fol, st(sonar(PING_F[e['k'] % len(PING_F)], d=1.2, tau=0.16), e['pan']), e['t'], 0.065)

# Reverse time-rewind scan + crisp latch-back clunk on exact 0.60 s pause #1
for e in ev('rewind'):
    d = max(0.45, e['d'])
    place(fol, st(surge(d, 1.0, 700, 6200, reverse=True), -0.2), e['t'], 0.17)
    place(fol, st(sonar(523.25, d=1.5, tau=0.22), 0.1), e['t'] + d * 0.85, 0.09)
    place(fol, st(clank(0.75, (320, 910, 2120, 3400)), 0.15), e['t'] + d - 0.04, 0.11)

# Rapid mechanical flight-cycle ticks climbing to 153 (Shot 2)
for e in ev('counter'):
    d = e['d']
    n_ticks = 18
    for j in range(n_ticks):
        u = j / (n_ticks - 1)
        at = e['t'] + d * (u ** 0.82)
        c = t_(0.03)
        tk = bp(noise(0.03), 1800, 5400, 2) * np.exp(-c / 0.005) + np.sin(2 * np.pi * (1400 + 600 * u) * c) * np.exp(-c / 0.008) * 0.22
        place(fol, st(tk, -0.2 + 0.5 * u), at, 0.042)
    place(fol, st(sonar(1046.5, d=1.0, tau=0.14), 0.3), e['t'] + d, 0.075)

# Scan wipes (sound transitions bridging cuts!)
for e in ev('wipe'):
    place(fol, st(surge(0.48, 1.0, 2000, 8800), 0.0), e['t'] - 0.22, 0.09)

# Altitude threshold crossing chime at 14,830 FT
for e in ev('alt_threshold'):
    place(fol, st(sonar(1568.0, d=1.2, tau=0.16), 0.35), e['t'], 0.095)

# Structural metallic shudder right before blowout
for e in ev('impact_cut'):
    x = t_(1.8)
    f0 = 78 + 22 * x
    groan = bp(np.sin(2 * np.pi * np.cumsum(f0) / SR) + 0.65 * np.sin(4 * np.pi * np.cumsum(f0) / SR * 1.015), 110, 1600, 2)
    groan *= np.minimum(1, x / 0.15) * np.minimum(1, (1.8 - x) / 0.15)
    place(fol, st(groan, 0.05), e['t'] + 0.1, 0.095)

# VIOLENT DECOMPRESSION BLOWOUT at T.tear0 ("tore straight off")!
for e in ev('blowout'):
    place(fol, st(hp(thump(1.2, 46), 30), 0.0), e['t'], 0.42)
    place(fol, st(clank(1.15, (185, 510, 1340, 2750)), 0.12), e['t'], 0.24)
    # Explosive air burst + fluttering debris
    x = t_(2.4)
    burst = bp(noise(2.4), 350, 6200, 2) * np.minimum(1, x / 0.015) * np.exp(-x / 0.65)
    place(fol, st(burst, 0.15), e['t'] + 0.02, 0.30)
    place(fol, st(sonar(392.0, d=2.8, tau=0.45), 0.0), e['t'] + 0.04, 0.12)

# Delicate hollow wireframe resonance on Seat 26A
for e in ev('seat26a'):
    place(fol, st(sonar(784.0, d=2.2, tau=0.42), 0.25), e['t'], 0.065)

# 4 Sequential Forensic Bolt-Hole Reticle Locks (Shot 6)
BOLT_F = [1318.5, 1174.7, 1046.5, 784.0]
for e in ev('bolt_lock'):
    c = t_(0.045)
    click = bp(noise(0.045), 2200, 7200, 2) * np.exp(-c / 0.005)
    place(fol, st(click, e['pan']), e['t'], 0.10)
    place(fol, st(sonar(BOLT_F[(e['k'] - 1) % 4], d=1.1, tau=0.14), e['pan']), e['t'], 0.070)

# Grand Final Radial Ping blooming out of Near-Silence #2!
for e in ev('finalping'):
    place(fol, st(hp(thump(0.9, 54), 34), 0.0), e['t'], 0.16)
    place(fol, st(sonar(261.63, d=5.2, tau=1.05), 0.0), e['t'], 0.13)
    place(fol, st(sonar(523.25, d=4.8, tau=0.72), 0.0), e['t'] + 0.025, 0.075)
    place(fol, st(surge(1.2, 0.9, 900, 5200), 0.0), e['t'], 0.085)

# ================= 3. ORIGINAL C-MINOR SCORE (100 BPM · CC0 Samples) =================
sc = []
add = lambda *a, **k: sc.append(dict(zip(['t', 'inst', 'pitch', 'dur', 'vel', 'pan', 'gain'], a), **k))

# S1 (0.0 -> 5.4 s): Immediate dark tension swell (contrabass C2/G2 + bowed vibraphone fifth)
add(0.05, 'contrabass', 'C2', 5.5, 0.50, 0.0, 0.25, attack=0.45)
add(0.45, 'contrabass', 'G2', 5.0, 0.40, 0.18, 0.18, attack=0.80)
add(0.20, 'vibraphone_bowed', 'C4', 5.0, 0.48, -0.28, 0.36, attack=0.55)
add(0.35, 'vibraphone_bowed', 'G4', 4.8, 0.45, 0.28, 0.32, attack=0.65)

# S2 (6.0 -> 10.25 s): Deceptive calm mechanical pulse across 153 flights (vibraphone 8th-notes)
add(T['s2'] + 0.05, 'contrabass', 'C2', 4.3, 0.42, 0.0, 0.22, attack=0.60)
n_p = int((T['s3'] - T['s2'] - 0.15) / (BEAT * 0.5))
pat = ['C5', 'G4', 'Eb5', 'G4']
for j in range(n_p):
    add(T['s2'] + 0.10 + j * BEAT * 0.5, 'vibraphone', pat[j % 4], 0.38, 0.28 + 0.14 * (j / max(1, n_p)),
        0.28 * ((j % 2) * 2 - 1), 0.105)

# S3 (10.25 -> 15.65 s): Portland climb — rising minor cellos + tense high violin tremolo
add(T['s3'], 'contrabass', 'C2', 5.6, 0.50, 0.0, 0.25, attack=0.70)
add(T['s3'] + 0.1, 'cellos', 'C3', 2.4, 0.50, -0.22, 0.26, attack=0.60)
add(T['s3'] + 2.2, 'cellos', 'Eb3', 2.0, 0.54, 0.18, 0.28, attack=0.45)
add(T['s3'] + 3.8, 'cellos', 'F3', 2.0, 0.58, -0.15, 0.30, attack=0.35)
add(T['s3'] + 0.8, 'violins_trem', 'G5', 3.0, 0.32, 0.30, 0.065, attack=1.2)
add(T['s3'] + 3.4, 'violins_trem', 'Ab5', 2.4, 0.40, -0.28, 0.080, attack=0.7)

# S4 (15.65 -> 20.45 s): Impact build + blowout timpani hit at T.tear0
add(T['s4'], 'cellos', 'Gb3', 1.9, 0.55, 0.0, 0.24, attack=0.30)
add(T['tear0'], 'timpani', 'C2', 2.6, 0.92, 0.0, 0.48)
add(T['tear0'] + 0.02, 'contrabass', 'C2', 3.0, 0.58, 0.0, 0.28, attack=0.08)
add(T['tear0'] + 0.05, 'cellos', 'G2', 2.8, 0.52, 0.20, 0.24, attack=0.12)

# S5 (20.45 -> 27.50 s): Cabin Row 26A -> Near-Silence #1 (sparse bowed vibraphone + solitary harp)
add(T['s5'] + 0.15, 'vibraphone_bowed', 'C4', 4.8, 0.42, -0.25, 0.30, attack=0.9)
add(T['s5'] + 0.35, 'vibraphone_bowed', 'G4', 4.6, 0.38, 0.25, 0.26, attack=1.0)
# Near-silence #1 (25.40 -> 27.45 s): only one fragile harp resonance on "empty"
add(T['seat26A'] + 0.15, 'harp', 'Eb4', 2.4, 0.34, 0.20, 0.16)

# S6 (27.50 -> 39.25 s): NTSB AIR-25-04 forensic investigation — dark low strings + 4 glockenspiel bolt pips
add(T['s6'] + 0.10, 'contrabass', 'C2', 11.4, 0.46, 0.0, 0.24, attack=1.0)
add(T['s6'] + 0.40, 'cellos', 'Ab2', 5.2, 0.46, -0.20, 0.24, attack=1.0)
add(T['s6'] + 5.40, 'cellos', 'G2', 6.0, 0.48, 0.20, 0.25, attack=1.0)
for idx, (bt, gp) in enumerate([(T['bolt1'], 'G6'), (T['bolt2'], 'Eb6'), (T['bolt3'], 'D6'), (T['bolt4'], 'C6')]):
    add(bt, 'glockenspiel', gp, 1.8, 0.36, -0.3 + 0.2 * idx, 0.11)
add(T['pull0'], 'vibraphone_bowed', 'G3', 4.3, 0.42, -0.2, 0.26, attack=1.1)

# Near-Silence #2 (39.25 -> 39.65 s): breath before the final question!
# Final Paradox (39.65 -> 45.00 s): Unresolved suspended C-D-G chord fading cleanly to 45.0 s
fp = T['finalPing']
add(fp, 'contrabass', 'C2', 5.4, 0.48, 0.0, 0.25, attack=0.35)
add(fp, 'vibraphone_bowed', 'C4', 5.3, 0.46, -0.30, 0.34, attack=0.45)
add(fp + 0.08, 'vibraphone_bowed', 'D4', 5.2, 0.42, 0.0, 0.28, attack=0.65) # Unresolved 2nd suspension!
add(fp + 0.15, 'vibraphone_bowed', 'G4', 5.1, 0.44, 0.30, 0.32, attack=0.55)
add(fp + 0.30, 'harp', 'D5', 3.8, 0.38, 0.25, 0.16)
add(fp + 0.55, 'glockenspiel', 'G6', 2.8, 0.26, 0.30, 0.08)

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
# Target: voice ≈ 10 dB above bed while speaking
target_bed = rms(vo, on) / (10 ** (10.2 / 20))
bed_scale = target_bed / (rms(bed, on) + 1e-9)
bed *= bed_scale * 1.45

# Duck bed under narration + carve 300 Hz-4 kHz vocal pocket
duck = 1.0 - 0.42 * voenv
dip = np.stack([bp(bed[:, i], 300, 4000, 2) for i in range(2)], 1)
bed_ducked = (bed - (0.48 * voenv)[:, None] * dip) * duck[:, None]

# Foley sits crisp alongside narration without masking speech
fol_scaled = fol * (bed_scale * 1.05) * (1.0 - 0.22 * voenv)[:, None]

mix = bed_ducked + fol_scaled + vo
mix = 0.88 * mix + 0.12 * S.room(mix.astype(np.float32), size=0.45, mix=1.0)

# Exact 45.0 s trim + smooth musical release tail
end_n = int(round(DUR * SR))
out = mix[:end_n].copy()
fade_n = int(round(1.1 * SR))
out[-fade_n:] *= np.linspace(1.0, 0.0, fade_n)[:, None] ** 1.8

out /= np.abs(out).max() + 1e-9
out *= 0.55
out = np.stack([limit(out[:, i], 0.90) for i in range(2)], 1)

os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
out_wav = os.path.join(HERE, 'out', 'mix.wav')
sf.write(out_wav, out.astype(np.float32), SR)

vr = rms(vo[:end_n], on[:end_n])
br = rms(bed_ducked[:end_n], on[:end_n])
# Check low-end band energy (20-120 Hz vs full mix)
mono_out = out.mean(1)
lo_band = lp(hp(mono_out, 20, 2), 120, 2)
lo_db = 20 * np.log10(rms(lo_band) / (rms(mono_out) + 1e-12))
print(f"mix.wav {len(out)/SR:.2f}s · voice/bed: {20*np.log10(vr/(br+1e-12)):+.1f} dB · 20-120Hz rel: {lo_db:+.1f} dB")
