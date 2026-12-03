"""Sound design, original F-minor score (100 BPM), underwater sonar foley, and voice mix
for Episode 4, Scene 1 ("Eight Dives Earlier").

Reads timeline.json + events.json + voice/wav/*.wav and writes out/mix.wav (48 kHz stereo).
Mastered to -14 LUFS via core/render/mux.sh.
Run from library root:
  .venv/bin/python films/ep04-scene-01/mix.py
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
BEAT = float(TL['BEAT'])  # 0.60 s (100 BPM)
EV = EV_DATA['ev']
N = int(round(DUR * SR)) + SR * 3
tt = np.arange(N) / SR
rng = np.random.default_rng(20230618)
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

# ================= 1. AMBIENCE (Abyssal Hydrostatic Rumble, Lab Room Tone, 2 Near-Silences) =================
def filtered_bed(seed, lo, hi, mod_hz=0.28):
    r = np.random.default_rng(seed)
    x = lp(hp(r.standard_normal(N), lo, 2), hi, 2)
    g = lp(r.standard_normal(N), mod_hz, 1)
    g = (g - g.min()) / (g.max() - g.min() + 1e-9)
    return x * (0.55 + 0.65 * g ** 1.4)

abyss_lo = np.stack([filtered_bed(11, 55, 290, 0.25), filtered_bed(12, 55, 290, 0.25)], 1)
abyss_lo /= np.abs(abyss_lo).max() + 1e-9

room_hi = np.stack([filtered_bed(13, 320, 1800, 0.45), filtered_bed(14, 320, 1800, 0.45)], 1)
room_hi /= np.abs(room_hi).max() + 1e-9

# Subtle hydrostatic hull compression drone (with 2nd & 3rd harmonics for small speakers)
f_hull = env_pts([
    (0, 88), (T['s2'], 82), (T['s3'], 92), (T['s4'], 98), (T['implode'], 116), (DUR, 80)
])
ph_hull = 2 * np.pi * np.cumsum(f_hull) / SR
hull_sig = 0.50 * np.sin(ph_hull) + 0.34 * np.sin(2 * ph_hull) + 0.18 * np.sin(3 * ph_hull)
hull_st = np.stack([hull_sig, np.roll(hull_sig, 89)], 1)

# Envelopes honoring Near-Silence #1 (24.95-27.75 s) and Near-Silence #2 (36.55-39.85 s)
abyss_env = env_pts([
    (0.0, 0.48), (T['s2'], 0.42), (T['s3'], 0.46), (T['s4'], 0.58),
    (T['implode'], 0.85), (T['implode'] + 0.35, 0.22),
    (T['hush1_0'], 0.04), (T['hush1_1'], 0.03),
    (T['s5'], 0.02), (DUR, 0.0)
])

room_env = env_pts([
    (0.0, 0.02), (T['hush1_1'], 0.02), (T['s5'] + 0.05, 0.18), (T['s6'], 0.22),
    (T['hush2_0'], 0.12), (T['hush2_0'] + 0.30, 0.03), (T['delamOpen'], 0.03),
    (T['finalPing'], 0.18), (DUR - 0.8, 0.14), (DUR, 0.0)
])

hull_env = env_pts([
    (0.0, 0.16), (T['s2'], 0.15), (T['s3'], 0.18), (T['s4'], 0.26), (T['implode'] - 0.05, 0.32),
    (T['implode'] + 0.12, 0.02), (DUR, 0.0)
])

amb += abyss_lo * (abyss_env * 0.26)[:, None]
amb += room_hi * (room_env * 0.14)[:, None]
amb += hull_st * (hull_env * 0.08)[:, None]

# ================= 2. PROCEDURAL FOLEY (Driven directly from events.json) =================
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
    c = t_(1.2)
    s = sum(a * np.sin(2 * np.pi * f * c) * np.exp(-c / tau)
            for f, a, tau in zip(freqs, (0.50, 0.32, 0.18, 0.10), (0.34, 0.18, 0.08, 0.04)))
    return (s + bp(noise(1.2), 850, 5200, 2) * np.exp(-c / 0.016) * 0.85) * v

# Cold-open abyssal hydrophone ping + carbon-fiber tension creak at t=0.0
for e in ev('coldopen'):
    x = t_(1.9)
    sub = np.sin(2 * np.pi * 52 * x) * np.minimum(1, x / 0.01) * np.exp(-x / 0.60)
    creak = bp(np.sin(2 * np.pi * (175 + 24 * x) * x), 140, 900, 2) * np.minimum(1, x / 0.12) * np.exp(-x / 0.65)
    ring = (0.42 * np.sin(2 * np.pi * 349.2 * x) * np.exp(-x / 0.9)
            + 0.25 * np.sin(2 * np.pi * 523.3 * x) * np.exp(-x / 0.55))
    place(fol, st(hp(sub, 36) * 0.18 + creak * 0.10 + ring * 0.08), e['t'])

# Beat-locked sonar pings (F minor)
PING_F = [1396.9, 1568.0, 1661.2, 1396.9, 1046.5]
for e in ev('ping'):
    place(fol, st(surge(0.45, 0.75), e['pan']), e['t'], 0.055)
    place(fol, st(sonar(PING_F[e['k'] % len(PING_F)], d=1.2, tau=0.17), e['pan']), e['t'], 0.065)

# Reverse sonar rewind across exact 0.600 s pause
for e in ev('rewind'):
    d = max(0.45, e['d'])
    place(fol, st(surge(d, 1.0, 750, 6000, reverse=True), -0.15), e['t'], 0.16)
    place(fol, st(sonar(698.46, d=1.4, tau=0.22), 0.10), e['t'] + d * 0.85, 0.085)

# 8 dive-cycle fatigue clicks (Dive 88 -> Dive 80)
for e in ev('dive_ticks'):
    d = e['d']
    for j in range(9):
        u = j / 8
        at = e['t'] + d * u
        c = t_(0.03)
        tk = bp(noise(0.03), 1800, 5600, 2) * np.exp(-c / 0.005) + np.sin(2 * np.pi * (1600 - 450 * u) * c) * np.exp(-c / 0.009) * 0.24
        place(fol, st(tk, 0.35 - 0.5 * u), at, 0.055)

# Scan wipes (sound transitions bridging cuts!)
for e in ev('wipe'):
    place(fol, st(surge(0.48, 1.0, 1800, 8200), 0.0), e['t'] - 0.22, 0.085)

# Twin drop-weight ballast release + warm acoustic modem uplink chirp ("dropped two wts")
for e in ev('drop_weights'):
    place(fol, st(clank(0.95, (210, 560, 1420, 2480)), -0.15), e['t'], 0.18)
    place(fol, st(clank(0.75, (195, 520, 1340, 2300)),  0.15), e['t'] + 0.09, 0.14)
    # Muffled underwater drop whoosh
    place(fol, st(surge(0.85, 1.0, 220, 1200), 0.0), e['t'] + 0.04, 0.16)
    # Warm acoustic modem uplink chirp sequence
    for j, f_up in enumerate([1396.9, 1661.2, 2093.0]):
        c = t_(0.11)
        ch = np.sin(2 * np.pi * f_up * c) * np.minimum(1, c / 0.006) * np.exp(-c / 0.045)
        place(fol, st(ch, 0.22), e['t'] + 0.12 + j * 0.08, 0.065)

# Six tense 1-Hz hydrophone tracking pips (10:47:27 -> 10:47:33)
for e in ev('countdown_tick'):
    c = t_(0.06)
    pip = np.sin(2 * np.pi * (1046.5 + 75 * e['k']) * c) * np.minimum(1, c / 0.004) * np.exp(-c / 0.022)
    place(fol, st(pip, 0.25), e['t'], 0.060)

# Abrupt carrier drop when tracking ping vanishes
for e in ev('ping_lost'):
    x = t_(0.65)
    drop = np.sin(2 * np.pi * (880 * np.exp(-x * 3.5)) * x) * np.exp(-x / 0.18)
    place(fol, st(drop, 0.0), e['t'], 0.075)

# Instantaneous catastrophic hydrostatic implosion shock -> sudden Near-Silence #1!
for e in ev('implode'):
    place(fol, st(hp(thump(1.1, 44), 32), 0.0), e['t'], 0.44)
    # Broadband cavitation snap + carbon-fiber shatter burst
    x = t_(0.95)
    snap = bp(noise(0.95), 400, 7400, 2) * np.minimum(1, x / 0.004) * np.exp(-x / 0.14)
    place(fol, st(snap, 0.08), e['t'], 0.36)
    place(fol, st(clank(1.1, (165, 480, 1490, 3100)), -0.10), e['t'] + 0.015, 0.20)

# Dry tactile gamepad clicks & dismissal scan strike
for e in ev('controller_cut'):
    for dt, f_c in [(0.12, 2200), (0.58, 2600), (1.05, 1950)]:
        c = t_(0.03)
        tk = bp(noise(0.03), f_c, f_c + 2400, 2) * np.exp(-c / 0.004)
        place(fol, st(tk, -0.1 + dt * 0.2), e['t'] + dt, 0.08)
for e in ev('dismiss'):
    place(fol, st(surge(0.42, 1.0, 2200, 7800), -0.25), e['t'], 0.11)

# Lab CT ultrasonic sweep & 5 rising layer pips (L1..L5)
for e in ev('ct_scan'):
    place(fol, st(surge(e['d'], 0.9, 1400, 6200), 0.0), e['t'], 0.075)
for e in ev('layer_pip'):
    c = t_(0.08)
    f_l = [698.46, 830.61, 1046.5, 1244.5, 1396.9][e['k'] % 5]
    pip = np.sin(2 * np.pi * f_l * c) * np.minimum(1, c / 0.004) * np.exp(-c / 0.032)
    place(fol, st(pip, -0.35), e['t'], 0.055)

# Fibrous delamination split + deep final ultrasonic radial ping
for e in ev('delam_open'):
    x = t_(1.6)
    tear = bp(noise(1.6), 900, 4200, 2) * (0.55 + 0.45 * np.sin(2 * np.pi * 16 * x) ** 4) * np.minimum(1, x / 0.12) * np.exp(-x / 0.65)
    place(fol, st(tear, 0.05), e['t'], 0.11)
for e in ev('final_ping'):
    place(fol, st(hp(thump(0.85, 58), 36), 0.0), e['t'], 0.16)
    place(fol, st(sonar(349.23, d=4.4, tau=0.95), 0.0), e['t'], 0.12)
    place(fol, st(sonar(698.46, d=4.0, tau=0.68), 0.0), e['t'] + 0.025, 0.070)
    place(fol, st(surge(1.1, 0.85, 950, 5000), 0.0), e['t'], 0.080)

# ================= 3. ORIGINAL F-MINOR SCORE (100 BPM · CC0 Samples) =================
sc = []
add = lambda *a, **k: sc.append(dict(zip(['t', 'inst', 'pitch', 'dur', 'vel', 'pan', 'gain'], a), **k))

# S1 (0.0 -> 3.64 s): Deep underwater tension swell (contrabass F2/C3 + bowed vibraphone)
add(0.04, 'contrabass', 'F2', 3.7, 0.48, 0.0, 0.24, attack=0.35)
add(0.30, 'contrabass', 'C3', 3.4, 0.38, 0.15, 0.17, attack=0.55)
add(0.15, 'vibraphone_bowed', 'F4', 3.4, 0.46, -0.25, 0.34, attack=0.45)
add(0.35, 'vibraphone_bowed', 'C5', 3.2, 0.42, 0.25, 0.28, attack=0.55)

# S2 (3.64 -> 9.20 s): Dive 80 origin — muted vibraphone 8th-note pulse (F4-C5-Ab4-C5)
add(T['s2'] + 0.04, 'contrabass', 'F2', 5.5, 0.44, 0.0, 0.22, attack=0.50)
n_p = int((T['s3'] - T['s2'] - 0.15) / (BEAT * 0.5))
pat = ['F4', 'C5', 'Ab4', 'C5']
for j in range(n_p):
    add(T['s2'] + 0.12 + j * BEAT * 0.5, 'vibraphone', pat[j % 4], 0.36, 0.26 + 0.14 * (j / max(1, n_p)),
        0.26 * ((j % 2) * 2 - 1), 0.10)

# S3 (9.20 -> 17.00 s): Abyssal descent & "dropped two wts" — rising minor cellos
add(T['s3'], 'contrabass', 'F2', 7.8, 0.48, 0.0, 0.24, attack=0.60)
add(T['s3'] + 0.15, 'cellos', 'F3', 3.0, 0.48, -0.22, 0.25, attack=0.55)
add(T['s3'] + 3.00, 'cellos', 'Ab3', 2.8, 0.52, 0.20, 0.26, attack=0.45)
add(T['s3'] + 5.60, 'cellos', 'Bb3', 2.2, 0.54, -0.15, 0.28, attack=0.35)
add(T['dropWts'] + 0.05, 'harp', 'C5', 2.0, 0.36, 0.25, 0.15)

# S4 (17.00 -> 24.95 s): 4,800 PSI compression -> catastrophic implosion -> Near-Silence #1!
add(T['s4'], 'cellos', 'Db3', 4.4, 0.54, 0.0, 0.25, attack=0.35)
add(T['s4'] + 0.80, 'violins_trem', 'C6', 3.6, 0.34, 0.28, 0.065, attack=1.0)
add(T['pingLost'], 'violins_trem', 'Db6', 1.6, 0.42, -0.25, 0.080, attack=0.3)
add(T['implode'], 'timpani', 'F2', 2.4, 0.94, 0.0, 0.48)
add(T['implode'] + 0.02, 'contrabass', 'F2', 2.4, 0.55, 0.0, 0.26, attack=0.05)

# Near-Silence #1 (24.95 -> 27.75 s): solitary fragile harp harmonic on "killing all five people aboard."
add(T['hush1_0'] + 0.40, 'harp', 'Ab4', 2.2, 0.32, 0.18, 0.15)

# S5 (27.80 -> 31.10 s): Dry contrabass pulse beneath gamepad red herring
add(T['s5'] + 0.06, 'contrabass', 'F2', 3.1, 0.40, 0.0, 0.20, attack=0.25)

# S6 (31.10 -> 45.00 s): MIR-25-36 forensic lab -> Near-Silence #2 -> unresolved F-G-C chord!
add(T['s6'] + 0.10, 'contrabass', 'F2', 5.4, 0.44, 0.0, 0.22, attack=0.70)
add(T['s6'] + 0.35, 'cellos', 'Db3', 2.8, 0.44, -0.20, 0.22, attack=0.70)
add(T['s6'] + 3.10, 'cellos', 'C3', 2.4, 0.46, 0.20, 0.22, attack=0.60)
for idx in range(5):
    add(T['s6'] + 1.25 + idx * 0.22, 'glockenspiel', ['F5', 'Ab5', 'C6', 'Eb6', 'F6'][idx], 1.4, 0.32, -0.25 + 0.12 * idx, 0.09)

# Near-Silence #2 (36.55 -> 39.85 s): quiet tension breath before the smoking gun
# Final 5-layer smoking gun & radial ping (39.85 -> 45.00 s): unresolved suspended F4-G4-C5 chord
fp = T['delamOpen']
add(fp, 'contrabass', 'F2', 5.1, 0.46, 0.0, 0.23, attack=0.45)
add(fp + 0.10, 'vibraphone_bowed', 'F4', 4.9, 0.46, -0.28, 0.34, attack=0.50)
add(fp + 0.18, 'vibraphone_bowed', 'G4', 4.8, 0.42, 0.0, 0.28, attack=0.65)  # Unresolved 2nd suspension!
add(fp + 0.25, 'vibraphone_bowed', 'C5', 4.7, 0.44, 0.28, 0.30, attack=0.55)
add(T['finalPing'], 'harp', 'G5', 3.4, 0.36, 0.22, 0.16)
add(T['finalPing'] + 0.15, 'glockenspiel', 'C6', 2.8, 0.26, 0.28, 0.08)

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
fade_n = int(round(1.0 * SR))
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
