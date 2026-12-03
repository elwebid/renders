"""Original Score, Procedural Foley & Narration Mix for Episode 3, Scene 8: "One Flight of Physics"
34.50 s (100 BPM C Minor, BEAT = 0.600 s), 48 kHz stereo -> out/mix.wav.
Driven directly from events.json (single source of truth).

Layers:
  - Ambience: hushed cabin slipstream -> J-cut climbing LEAP-1B turbofan & wind ->
    macro metallic chamber (two genuine near-silences at 14.95-15.55 s and 18.35-18.90 s) ->
    J-cut abyssal 3,346 m hydrostatic underwater rumble.
  - Event-locked Foley: aisle radar scan, Seat 26A ping, scan wipes, stop-pad release clank,
    altitude pings, 153-cycle millimeter ratchet ticks, Flight 154 steel lip shear & L-cut ring,
    thesis scan strikes, underwater submarine sonar pings, and dry carbon-fiber delamination crackles.
  - Original Score (CC0 VSCO 2 CE + VCSL via core/audio/sampler.py): contrabass, cellos,
    violins_trem, timpani, harp, glockenspiel, vibraphone, vibraphone_bowed.
  - Narration: en-US-BrianMultilingualNeural (+10%), dry close-mic broadcast, ~10 dB above bed
    (bed ducked and 300 Hz - 4 kHz notched under speech).
"""
import json, os, sys
import numpy as np
import soundfile as sf
import soxr

HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, LIB)

from core.audio import sampler as S
from core.audio.sfx import SR, bp, lp, hp, limit, thump, noise, t_, compress

D = json.load(open(os.path.join(HERE, 'events.json')))
DUR = float(D['dur'])
EV = D['ev']

N = int(round(DUR * SR))
PAD = N + SR * 4
rng = np.random.default_rng(20240105)
S.seed(154)
BEAT = 60.0 / 100.0
tt = np.arange(PAD) / SR

ev = lambda kind: [e for e in EV if e['type'] == kind]
evt = lambda kind, default=0.0: (ev(kind)[0]['t'] if ev(kind) else default)

def st(x, pan=0.0):
    th = (np.clip(pan, -1.0, 1.0) + 1.0) * np.pi / 4.0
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

# Key timeline points from events.json
c2 = evt('wipe', 6.75)
wipes = sorted(e['t'] for e in ev('wipe'))
c3 = wipes[1] if len(wipes) > 1 else 12.15
c4 = evt('cut_thesis', 18.60)
c5 = evt('sonar_cut', 22.80)
h1 = evt('hush1', 14.95)
h1_end = evt('creep_resume', 15.55)
h2 = evt('hush2', 18.35)
rel_t = evt('pad_release', 17.55)
j_wind = evt('jcut_wind', 6.40)
j_deep = evt('jcut_deep', 22.35)

amb = np.zeros((PAD, 2))
fol = np.zeros((PAD, 2))

# ================= 1. AMBIENCE BEDS =================
def stereo_band(seed, lo, hi):
    a = bp(np.random.default_rng(seed).standard_normal(PAD), lo, hi, 2)
    b = bp(np.random.default_rng(seed + 100).standard_normal(PAD), lo, hi, 2)
    x = np.stack([a, b], 1)
    return x / (np.abs(x).max() + 1e-9)

# 1A. Hushed cabin Row 26 slipstream (S1: 0 -> c2)
cab_wind = stereo_band(11, 220, 1450)
cab_env = env_pts([(0.0, 0.35), (0.35, 0.80), (c2 - 0.15, 0.85), (c2 + 0.18, 0.0), (DUR + 4, 0.0)])
amb += cab_wind * (cab_env * 0.14)[:, None]

# 1B. Exterior climbing wind + LEAP-1B turbofan hum (J-cut at 6.40 -> c3)
ext_wind = stereo_band(21, 90, 900)
ext_hiss = stereo_band(22, 1600, 5600)
f_eng = 92.0 + 10.0 * np.clip((tt - j_wind) / 6.0, 0.0, 1.0)
ph_eng = 2.0 * np.pi * np.cumsum(f_eng) / SR
eng_drone = (0.55 * np.sin(ph_eng) + 0.35 * np.sin(2 * ph_eng) + 0.18 * np.sin(3 * ph_eng))
eng_drone = hp(lp(eng_drone, 480, 2), 65, 2)
ext_env = env_pts([
    (0.0, 0.0), (j_wind - 0.05, 0.0), (c2 + 0.15, 0.92),
    (c3 - 0.12, 0.95), (c3 + 0.18, 0.0), (DUR + 4, 0.0)
])
amb += ext_wind * (ext_env * 0.24)[:, None]
amb += ext_hiss * (ext_env * 0.06)[:, None]
amb += st(eng_drone, 0.0) * (ext_env * 0.11)[:, None]

# 1C. Macro pressurized chamber tone + strain (S3: c3 -> c4, with Near-Silence #1 & #2 cutouts!)
cham_bed = stereo_band(31, 80, 340)
cham_env = env_pts([
    (0.0, 0.0), (c3 - 0.1, 0.0), (c3 + 0.2, 0.72),
    (h1 - 0.05, 0.75), (h1 + 0.04, 0.05),      # Near-Silence #1 (14.95 - 15.55 s)
    (h1_end - 0.04, 0.05), (h1_end + 0.08, 0.85),
    (rel_t, 1.0), (h2 - 0.04, 0.65), (h2 + 0.04, 0.04),  # Near-Silence #2 (18.35 - 18.90 s)
    (c4 + 0.45, 0.06), (c5 - 0.35, 0.06), (c5, 0.0), (DUR + 4, 0.0)
])
amb += cham_bed * (cham_env * 0.16)[:, None]

# 1D. Deep Abyssal 3,346 m Hydrostatic Underwater Rumble (J-cut at 22.35 -> 34.50 s)
abyss_lo = stereo_band(41, 42, 185)
abyss_mid = stereo_band(42, 180, 520)
abyss_env = env_pts([
    (0.0, 0.0), (j_deep - 0.05, 0.0), (c5 + 0.20, 0.90),
    (31.5, 0.95), (33.5, 0.55), (DUR, 0.0), (DUR + 4, 0.0)
])
amb += abyss_lo * (abyss_env * 0.28)[:, None]
amb += abyss_mid * (abyss_env * 0.08)[:, None]

# ================= 2. EVENT-LOCKED PROCEDURAL FOLEY =================
def sonar_ping(f, d=1.8, tau=0.22, echoes=((0.24, 0.30), (0.48, 0.12))):
    x = t_(d)
    env = np.minimum(1.0, x / 0.004) * np.exp(-x / tau)
    s = np.sin(2 * np.pi * f * x) * env + 0.22 * np.sin(4 * np.pi * f * x) * env * np.exp(-x / 0.06)
    out = s.copy()
    for dl, a in echoes:
        j = int(dl * SR)
        if j < len(out):
            out[j:] += s[:len(s) - j] * a
    return out

def surge(d=0.55, lo=1600, hi=6800):
    x = t_(d)
    e = np.minimum(1.0, x / 0.012) * np.power(np.maximum(0.0, 1.0 - x / d), 2.1)
    return bp(noise(d), lo, hi, 2) * e

def clank(f=(320, 890, 2140), d=1.6):
    x = t_(d)
    s = sum(a * np.sin(2 * np.pi * ff * x) * np.exp(-x / tau)
            for ff, a, tau in zip(f, (0.50, 0.32, 0.18), (0.55, 0.24, 0.09)))
    hit = bp(noise(d), 900, 5200, 2) * np.exp(-x / 0.014) * 0.85
    return s + hit

def click_sharp(lo=2000, hi=6800, f_res=2800, d=0.055):
    x = t_(d)
    return bp(noise(d), lo, hi, 2) * np.exp(-x / 0.0055) + 0.32 * np.sin(2 * np.pi * f_res * x) * np.exp(-x / 0.011)

for e in ev('aislescan'):
    place(fol, st(surge(0.85, 1100, 6200), e.get('pan', -0.2)), e['t'], 0.10)
    place(fol, st(sonar_ping(1046.5, 1.6, 0.19), e.get('pan', -0.2)), e['t'] + 0.05, 0.065)

for e in ev('labeltick'):
    place(fol, st(click_sharp(2400, 7200, 3200), e.get('pan', -0.3)), e['t'], 0.05)

for e in ev('ping'):
    place(fol, st(sonar_ping(1046.5, 1.5, 0.18), e.get('pan', 0.1)), e['t'], 0.065)

for e in ev('seatping'):
    # Warm resonant double-harmonic sonar lock on hollow Seat 26A
    place(fol, st(sonar_ping(783.99, 2.2, 0.34), e.get('pan', 0.2)), e['t'], 0.095)
    place(fol, st(sonar_ping(1567.98, 1.6, 0.18), e.get('pan', 0.2)), e['t'] + 0.02, 0.045)

for e in ev('wipe'):
    place(fol, st(surge(0.46, 2200, 8800), 0.0), e['t'] - 0.18, 0.095)

for e in ev('plugclear'):
    # Plug clears its 12 stop pads at 14,830 ft: mechanical release clank + quick slipstream burst
    place(fol, st(hp(thump(0.9, 54), 34), e.get('pan', -0.15)), e['t'], 0.24)
    place(fol, st(clank((280, 760, 1940), 1.4), e.get('pan', -0.15)), e['t'], 0.13)
    place(fol, st(surge(0.95, 700, 4600), e.get('pan', -0.1)), e['t'] + 0.03, 0.14)

for e in ev('alt14830'):
    place(fol, st(sonar_ping(1244.5, 1.8, 0.22), e.get('pan', 0.35)), e['t'], 0.085)

for e in ev('alt35000'):
    place(fol, st(sonar_ping(1568.0, 1.4, 0.16), e.get('pan', 0.35)), e['t'], 0.060)

for e in ev('creep_tick'):
    k = e.get('k', 0)
    f_r = 2100 + k * 95
    place(fol, st(click_sharp(1600, 6200, f_r), e.get('pan', 0.0)), e['t'], 0.068 + 0.004 * k)

for e in ev('ratchet_final'):
    # Exposed razor-crisp millimeter slip click inside Near-Silence #1!
    place(fol, st(click_sharp(1800, 7600, 3100, 0.08), e.get('pan', 0.05)), e['t'], 0.14)

for e in ev('ping_hi'):
    # Solitary haunting high sonar tick inside Near-Silence #1!
    place(fol, st(sonar_ping(1568.0, 1.4, 0.22, echoes=((0.20, 0.28),)), e.get('pan', 0.15)), e['t'], 0.075)

for e in ev('creep_tick_hi'):
    k = e.get('k', 0)
    place(fol, st(click_sharp(2000, 7400, 3200 + k * 240, 0.065), e.get('pan', 0.05)), e['t'], 0.10 + 0.015 * k)

for e in ev('pad_release'):
    # Flight 154 clears the top stop-pad lip -> sharp steel shear + deep pressure release + long L-cut ring!
    place(fol, st(hp(thump(1.0, 48), 32), 0.0), e['t'], 0.32)
    place(fol, st(clank((261.63, 685.0, 1820.0), 3.2), 0.05), e['t'], 0.17)
    place(fol, st(surge(0.65, 1100, 6800), 0.12), e['t'] + 0.02, 0.14)

for e in ev('thesis1'):
    place(fol, st(surge(0.35, 2400, 9000), 0.0), e['t'], 0.085)
    place(fol, st(click_sharp(2200, 7800, 2900), 0.05), e['t'], 0.08)

for e in ev('thesisping'):
    place(fol, st(sonar_ping(523.25, 3.4, 0.55), e.get('pan', -0.2)), e['t'], 0.105)

for e in ev('thesis2'):
    place(fol, st(surge(0.38, 2200, 8600), 0.05), e['t'], 0.095)
    place(fol, st(hp(thump(0.7, 52), 34), 0.0), e['t'], 0.20)

for e in ev('jcut_deep'):
    # J-cut #2: low underwater sonar echo swells ahead of the hard vertical cut to 3,346 m
    place(fol, st(sonar_ping(392.0, 2.8, 0.45, echoes=((0.34, 0.36), (0.68, 0.16))), 0.15), e['t'] + 0.10, 0.075)

for e in ev('sonar_cut'):
    # Hard downward underwater sonar sweep
    x = t_(0.65)
    f = 1800.0 * np.exp(-x * 4.5) + 120.0
    swp = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1.0, x / 0.01) * np.exp(-x / 0.22)
    place(fol, st(swp * 0.09 + surge(0.65, 450, 2800) * 0.11, 0.0), e['t'])

for e in ev('sonar_ping'):
    # Deep submarine abyssal sonar ping with 3 underwater echoes
    k = e.get('k', 1)
    f = 523.25 if k != 2 else 466.16
    place(fol, st(sonar_ping(f, 3.2, 0.42, echoes=((0.36, 0.36), (0.72, 0.18), (1.08, 0.08))), e.get('pan', 0.2)), e['t'], 0.095 if k == 1 else 0.080)

for e in ev('delam_scan'):
    place(fol, st(surge(0.95, 700, 3800), e.get('pan', 0.2)), e['t'], 0.09)
    place(fol, st(sonar_ping(587.33, 2.6, 0.36, echoes=((0.32, 0.32), (0.64, 0.14))), e.get('pan', 0.2)), e['t'], 0.085)

for e in ev('cf_crack'):
    # Authentic dry brittle carbon-fiber composite delamination snap/crackle!
    k = e.get('k', 1)
    d = 0.14
    x = t_(d)
    snap = bp(noise(d), 2200, 9600, 2) * np.exp(-x / 0.0045)
    resin = (0.45 * np.sin(2 * np.pi * (1950 + k * 230) * x) * np.exp(-x / 0.012)
             + 0.35 * np.sin(2 * np.pi * (3850 + k * 310) * x) * np.exp(-x / 0.008))
    crk = snap + resin * 0.45
    # Add tiny micro-splinter precursor 28 ms earlier
    place(fol, st(click_sharp(2800, 9200, 4200, 0.03), e.get('pan', 0.22)), e['t'] - 0.028, 0.07)
    place(fol, st(crk, e.get('pan', 0.22)), e['t'], 0.16 if k == 1 else 0.13)

for e in ev('buckle_echo'):
    # Low hydrostatic pressure groan across the composite hull
    x = t_(1.8)
    f0 = 68.0 - 16.0 * (x / 1.8)
    ph = 2 * np.pi * np.cumsum(f0) / SR
    grn = bp(np.sin(ph) + 0.55 * np.sin(2 * ph) + 0.28 * np.sin(3 * ph), 55, 360, 2)
    grn *= np.minimum(1.0, x / 0.18) * np.exp(-x / 0.85)
    place(fol, st(grn, e.get('pan', 0.2)), e['t'], 0.15)

# ================= 3. ORIGINAL SCORE (100 BPM · C MINOR · CC0 SAMPLES) =================
sc = []
add = lambda *a, **k: sc.append(dict(zip(['t', 'inst', 'pitch', 'dur', 'vel', 'pan', 'gain'], a), **k))

# I. S1 Cabin Row 26 (0.00 - 6.75 s)
add(0.05, 'contrabass', 'C2', 6.8, 0.45, 0.0, 0.25, attack=0.6)
add(0.15, 'vibraphone_bowed', 'C4', 6.4, 0.42, -0.25, 0.34, attack=0.9)
add(0.30, 'vibraphone_bowed', 'G4', 6.2, 0.40, 0.25, 0.30, attack=1.1)
add(4.45, 'glockenspiel', 'G6', 2.0, 0.30, 0.22, 0.10)
add(4.75, 'glockenspiel', 'C7', 1.8, 0.25, 0.28, 0.07)

# II. S2 Exterior 737-9 MAX Climb (6.75 - 12.15 s)
add(c2, 'contrabass', 'C2', 5.5, 0.50, 0.0, 0.27, attack=0.4)
add(c2 + 0.10, 'cellos', 'C3', 3.4, 0.48, -0.2, 0.24, attack=0.6)
add(c2 + 0.10, 'violins_trem', 'G5', 5.1, 0.32, 0.25, 0.06, attack=1.2)
add(evt('plugclear', 7.40), 'timpani', 'C2', 2.0, 0.65, -0.1, 0.36)
add(evt('alt14830', 8.45), 'cellos', 'Eb3', 3.6, 0.52, 0.2, 0.25, attack=0.4)

# III. S3 Macro Stop-Pad Creep (12.15 - 14.95 s) -> Near-Silence #1 (14.95 - 15.55 s) -> Release (15.55 - 18.35 s)
add(c3, 'contrabass', 'C2', 2.80, 0.48, 0.0, 0.26, attack=0.25)
pat = ['C5', 'G4', 'Eb5', 'G4', 'D5', 'G4', 'Eb5', 'C5', 'G4']
for j, p in enumerate(pat):
    tj = c3 + 0.10 + j * (BEAT * 0.5)
    if tj < h1 - 0.12:
        add(tj, 'vibraphone', p, 0.26, 0.28 + 0.03 * j, 0.28 * ((j % 2) * 2 - 1), 0.11 + 0.01 * j)

# (14.95 - 15.55 s: Near-Silence #1 — zero music events!)

add(h1_end, 'contrabass', 'C2', 2.75, 0.54, 0.0, 0.28, attack=0.2)
add(h1_end, 'cellos', 'Eb3', 1.25, 0.52, -0.15, 0.26, attack=0.25)
add(h1_end + 1.15, 'cellos', 'F3', 1.55, 0.58, 0.15, 0.28, attack=0.2)
add(h1_end + 0.20, 'violins_trem', 'Ab5', 2.40, 0.36, -0.25, 0.07, attack=0.7)
add(rel_t, 'timpani', 'G2', 1.6, 0.78, 0.0, 0.44)

# (18.35 - 18.90 s: Near-Silence #2 — music drops cleanly out before the thesis chord!)

# IV. S4 Closing Thesis Flash (18.60 - 22.80 s · ZERO VO — full stark C-minor verdict chord!)
t_ch = evt('thesis2', 19.20)
add(t_ch - 0.02, 'contrabass', 'C2', 3.5, 0.62, 0.0, 0.36, attack=0.06)
add(t_ch, 'cellos', 'G2', 3.4, 0.56, -0.2, 0.30, attack=0.10)
add(t_ch, 'cellos', 'Eb3', 3.4, 0.54, 0.2, 0.28, attack=0.12)
add(t_ch, 'vibraphone_bowed', 'C4', 3.5, 0.58, -0.28, 0.42, attack=0.08)
add(t_ch, 'vibraphone_bowed', 'G4', 3.5, 0.55, 0.28, 0.38, attack=0.10)
add(t_ch, 'timpani', 'C2', 2.4, 0.72, 0.0, 0.42)
add(t_ch + 0.02, 'harp', 'C5', 2.6, 0.48, -0.25, 0.20)
add(t_ch + 0.09, 'harp', 'G5', 2.5, 0.44, 0.25, 0.18)

# V. S5 Episode 4 — OceanGate Titan at 3,346 m (22.80 - 34.50 s)
add(c5, 'contrabass', 'C2', 6.2, 0.50, 0.0, 0.28, attack=0.45)
add(c5 + 0.15, 'vibraphone_bowed', 'C4', 6.0, 0.42, -0.25, 0.30, attack=0.9)
add(c5 + 0.30, 'vibraphone_bowed', 'G4', 5.8, 0.40, 0.25, 0.28, attack=1.0)
# Abyssal harmonic pulses under Titan
for tj, p, pan in [(23.40, 'G4', 0.2), (24.60, 'D5', -0.2), (25.80, 'C5', 0.2), (27.60, 'G4', -0.25)]:
    add(tj, 'vibraphone', p, 0.9, 0.30, pan, 0.12)
# Dive 80 delamination harmonic shift -> unresolved suspended C-G-D fifth fading cleanly to 34.50 s
t_dl = evt('delam_scan', 28.90)
add(t_dl, 'contrabass', 'G1', 5.6, 0.48, 0.0, 0.26, attack=0.6)
add(t_dl, 'cellos', 'C3', 5.4, 0.44, -0.18, 0.22, attack=0.8)
add(t_dl + 0.15, 'vibraphone_bowed', 'D5', 5.2, 0.38, 0.30, 0.26, attack=0.9)
add(t_dl + 0.35, 'vibraphone_bowed', 'G4', 5.0, 0.40, -0.28, 0.28, attack=0.9)
add(32.95, 'harp', 'C4', 1.6, 0.36, -0.15, 0.15)
add(33.10, 'glockenspiel', 'G6', 1.4, 0.22, 0.25, 0.07)

mus = S.render(sc, dur=PAD / SR, master=False)[:PAD]
mus = S.room(mus.astype(np.float32), size=0.72, mix=0.28)

# Strictly enforce clean Near-Silence #1 (14.95 - 15.55 s) and Near-Silence #2 (18.35 - 18.90 s) on the music tail!
mus_gate = env_pts([
    (0.0, 1.0),
    (h1 - 0.06, 1.0), (h1 + 0.04, 0.06), (h1_end - 0.05, 0.06), (h1_end + 0.04, 1.0),
    (h2 - 0.06, 1.0), (h2 + 0.04, 0.05), (c4 + 0.28, 0.05), (c4 + 0.42, 1.0),
    (DUR - 0.65, 1.0), (DUR, 0.0), (DUR + 4, 0.0)
])
mus *= mus_gate[:, None]

# ================= 4. DRY CLOSE-MIC NARRATION (en-US-BrianMultilingualNeural) =================
vo = np.zeros((PAD, 2))
voenv = np.zeros(PAD)
for e in ev('vo'):
    wav_path = os.path.join(HERE, 'voice', 'wav', e['id'] + '.wav')
    x, sr = sf.read(wav_path)
    if x.ndim > 1:
        x = x.mean(1)
    x = soxr.resample(x, sr, SR)
    x = hp(x, 80, 2)
    x = compress(x / (np.abs(x).max() + 1e-9) * 0.82, thr=0.18, ratio=2.8)
    place(vo, st(x, 0.0), e['t'])
    i0 = int(round(e['t'] * SR))
    voenv[i0:min(PAD, i0 + len(x))] = 1.0

voenv = np.convolve(voenv, np.ones(int(0.22 * SR)) / int(0.22 * SR), 'same')

# ================= 5. BALANCE: VOICE ~10 dB ABOVE BED WHILE SPEAKING =================
def rms(x, m=None):
    x = x.mean(1) if x.ndim > 1 else x
    if m is not None:
        x = x[m]
    return float(np.sqrt((x ** 2).mean() + 1e-12))

on = (voenv > 0.5)[:N]
bed_raw = mus + 0.68 * amb
# Target bed RMS while speaking so voice sits cleanly ~10.0 dB above bed
v_rms = rms(vo[:N], on)
b_rms = rms(bed_raw[:N], on)
target_bed = v_rms / (10.0 ** (10.0 / 20.0))
bed = bed_raw * (target_bed / (b_rms + 1e-9)) * 1.55

# Duck bed & carve 300 Hz - 4 kHz voice pocket strictly when narrator speaks
duck = 1.0 - 0.44 * voenv
dip = np.stack([bp(bed[:, i], 300, 4000, 2) for i in range(2)], 1)
bed_ducked = (bed - (0.48 * voenv)[:, None] * dip) * duck[:, None]

# Subtle room on foley + bed ONLY — keep narration 100% dry close-mic broadcast!
fol_scale = (target_bed / (b_rms + 1e-9)) * 1.15
bg = bed_ducked + fol * (1.0 - 0.25 * voenv)[:, None] * fol_scale
bg = 0.88 * bg + 0.12 * S.room(bg.astype(np.float32), size=0.45, mix=1.0)

mix = (bg + vo)[:N].copy()

# Clean short tail fade over the last 0.45 s so zero clicks at 34.50 s
f_len = int(0.45 * SR)
mix[-f_len:] *= np.linspace(1.0, 0.0, f_len)[:, None] ** 1.6

mix /= np.abs(mix).max() + 1e-9
mix *= 0.56
mix = np.stack([limit(mix[:, i], 0.90) for i in range(2)], 1)

os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
out_wav = os.path.join(HERE, 'out', 'mix.wav')
sf.write(out_wav, mix.astype(np.float32), SR)

vr = rms(vo[:N], on)
br = rms(bed_ducked[:N], on)
s1_db = 20 * np.log10(rms(mix[int(h1 * SR):int(h1_end * SR)]) / (rms(mix) + 1e-12))
s2_db = 20 * np.log10(rms(mix[int(h2 * SR):int((c4 + 0.25) * SR)]) / (rms(mix) + 1e-12))
print(f'mix.wav {len(mix) / SR:.2f} s · voice over bed: {20 * np.log10(vr / (br + 1e-12)):.1f} dB · silence1: {s1_db:.1f} dB · silence2: {s2_db:.1f} dB')
