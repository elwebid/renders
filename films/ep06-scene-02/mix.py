"""Original 80 BPM F-minor score, Lake Erie maritime/wind/chop foley, and user-uploaded voiceover mix
for films/ep06-scene-02/ ("Western Lake Erie: Empty Water Ahead").

Reads timeline.json + events.json + voice/user_vo.mp3 (unaltered voice/pacing, placed at t = 0.250 s).
Writes:
  1. films/ep06-scene-02/out/mix.wav (48 kHz stereo float32, exact 75.000 s)
  2. <LIB>/audio/ep06-scene-02.wav   (48 kHz stereo PCM s16le, exact 75.000 s, mastered to -14.0 LUFS / <= -1.2 dBTP)
"""
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf

LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, bp, lp, hp, limit, thump, noise, t_, compress

HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, 'timeline.json'), encoding='utf-8'))
EV_DATA = json.load(open(os.path.join(HERE, 'events.json'), encoding='utf-8'))

DUR = float(TL['DUR'])
T = TL['T']
VO_OFFSET = float(TL['VO'][0]['t'])  # 0.250 s
BEAT = float(TL['BEAT'])             # 60/80 = 0.750 s
BAR = 4 * BEAT                       # 3.000 s
EV = EV_DATA['ev']
N = int(round(DUR * SR))
N_PAD = N + SR * 2
tt = np.arange(N_PAD) / SR
S.seed(20240810)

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

amb = np.zeros((N_PAD, 2))
fol = np.zeros((N_PAD, 2))

# ================= 1. AMBIENCE BEDS (synced to user_vo.mp3 + 0.250 s) =================
def filtered_bed(seed, lo, hi, mod_hz=0.32):
    r = np.random.default_rng(seed)
    x = lp(hp(r.standard_normal(N_PAD), lo, 2), hi, 2)
    g = lp(r.standard_normal(N_PAD), mod_hz, 1)
    g = (g - g.min()) / (g.max() - g.min() + 1e-9)
    return x * (0.48 + 0.72 * g ** 1.3)

air_bed = np.stack([filtered_bed(11, 180, 1800, 0.28), filtered_bed(12, 180, 1800, 0.28)], 1)
air_bed /= np.abs(air_bed).max() + 1e-9

chop_bed = np.stack([filtered_bed(13, 380, 2900, 1.05), filtered_bed(14, 380, 2900, 1.05)], 1)
chop_bed /= np.abs(chop_bed).max() + 1e-9

wind_bed = np.stack([filtered_bed(15, 95, 680, 0.42), filtered_bed(16, 95, 680, 0.42)], 1)
wind_bed /= np.abs(wind_bed).max() + 1e-9

uw_bed = np.stack([filtered_bed(17, 45, 220, 0.25), filtered_bed(18, 45, 220, 0.25)], 1)
uw_bed /= np.abs(uw_bed).max() + 1e-9

air_env = env_pts([
    (0.0, 0.72), (6.0, 0.65), (6.4, 0.08), (11.3, 0.08), (11.95, 0.68),
    (T['hush1_0'], 0.60), (T['hush1_0'] + 0.12, 0.04), (T['hush1_1'], 0.04), (T['hush1_1'] + 0.25, 0.68),
    (42.8, 0.78), (47.8, 0.85), (T['hush2_0'], 0.70), (T['hush2_0'] + 0.12, 0.04),
    (T['hush2_1'], 0.04), (T['hush2_1'] + 0.25, 0.82), (DUR - 0.6, 0.55), (DUR + 0.5, 0.0),
])
uw_env = env_pts([
    (0.0, 0.0), (5.95, 0.0), (6.35, 0.88), (11.4, 0.85), (11.95, 0.02), (DUR + 0.5, 0.0),
])
wind_env = env_pts([
    (0.0, 0.22), (6.0, 0.18), (6.4, 0.0), (11.95, 0.25), (35.6, 0.28),
    (35.85, 0.03), (36.85, 0.03), (37.25, 0.34), (42.8, 0.42), (43.4, 0.98),
    (47.8, 0.82), (65.3, 0.70), (65.55, 0.04), (66.25, 0.04), (66.65, 0.78),
    (DUR - 0.6, 0.45), (DUR + 0.5, 0.0),
])
chop_env = env_pts([
    (0.0, 0.12), (6.0, 0.10), (6.4, 0.0), (11.95, 0.18), (35.6, 0.22),
    (35.85, 0.02), (36.85, 0.02), (42.8, 0.25), (44.6, 0.95), (48.2, 0.80),
    (65.3, 0.65), (65.55, 0.03), (66.25, 0.03), (66.65, 0.92), (DUR - 0.6, 0.50), (DUR + 0.5, 0.0),
])

# Yacht twin-engine 25 mph planing drone (Beat 5!)
eng_env = env_pts([
    (0.0, 0.0), (28.2, 0.0), (29.0, 0.32), (33.7, 0.50), (35.6, 0.42),
    (35.8, 0.0), (66.2, 0.0), (66.8, 0.24), (69.1, 0.16), (69.8, 0.0), (DUR + 0.5, 0.0),
])
f_eng = env_pts([(0.0, 88.0), (28.2, 88.0), (33.7, 112.0), (36.5, 96.0), (DUR + 0.5, 92.0)])
ph_eng = 2 * np.pi * np.cumsum(f_eng) / SR
eng_sig = 0.45 * np.sin(ph_eng) + 0.30 * np.sin(2 * ph_eng) + 0.16 * np.sin(3 * ph_eng)

amb += air_bed * (air_env * 0.18)[:, None]
amb += wind_bed * (wind_env * 0.26)[:, None]
amb += chop_bed * (chop_env * 0.18)[:, None]
amb += uw_bed * (uw_env * 0.30)[:, None]
amb += st(eng_sig, -0.1) * (eng_env * 0.10)[:, None]

# ================= 2. PROCEDURAL FOLEY (Driven directly from events.json) =================
def whoosh_f(d=0.65, lo=320, hi=2600):
    x = t_(d)
    e = np.minimum(1, x / (d * 0.28)) * np.exp(-x / (d * 0.38))
    return bp(noise(d), lo, hi, 2) * e

def tick_f(f=1400, d=0.08):
    x = t_(d)
    return (np.sin(2 * np.pi * f * x) + 0.35 * bp(noise(d), 1800, 5200, 2)) * np.exp(-x / 0.015)

def sonar_f(f=523.25, d=1.6, tau=0.28):
    x = t_(d)
    e = np.minimum(1, x / 0.004) * np.exp(-x / tau)
    return (np.sin(2 * np.pi * f * x) + 0.22 * np.sin(4 * np.pi * f * x)) * e

for e in ev('open'):
    place(fol, st(whoosh_f(0.95, 220, 2200), 0.0), e['t'], 0.16)
for e in ev('range'):
    for i in range(6):
        place(fol, st(tick_f(1180 + i * 95, 0.07), -0.25 + i * 0.1), e['t'] + i * 0.12, 0.075)
for e in ev('tick'):
    place(fol, st(tick_f(1580, 0.09), 0.2), e['t'], 0.10)
    place(fol, st(tick_f(1960, 0.09), 0.2), e['t'] + 0.08, 0.08)
for e in ev('cut'):
    place(fol, st(hp(thump(1.3, 44), 28), 0.0), e['t'], 0.42)
    place(fol, st(whoosh_f(1.1, 110, 1100), 0.0), e['t'], 0.24)
for e in ev('closeCut'):
    place(fol, st(whoosh_f(0.65, 260, 1900), 0.0), e['t'], 0.16)
for e in ev('depart'):
    place(fol, st(whoosh_f(0.85, 180, 1400), -0.25), e['t'], 0.12)
for e in ev('inset'):
    place(fol, st(tick_f(2100, 0.06), 0.38), e['t'], 0.16)
    place(fol, st(tick_f(1400, 0.05), 0.38), e['t'] + 0.045, 0.10)
for e in ev('ignite'):
    place(fol, st(hp(thump(0.9, 52), 30), 0.1), e['t'], 0.28)
    place(fol, st(whoosh_f(0.75, 420, 3200), 0.15), e['t'], 0.14)
for e in ev('freighterHorn'):
    x = t_(2.4)
    h = 0.55 * np.sin(2 * np.pi * 87.31 * x) + 0.35 * np.sin(2 * np.pi * 130.81 * x) + 0.18 * np.sin(2 * np.pi * 174.61 * x)
    h = lp(h, 520, 2) * np.minimum(1, x / 0.18) * np.minimum(1, (2.4 - x) / 0.55)
    place(fol, st(h, 0.28), e['t'], 0.16)
for e in ev('vector'):
    place(fol, st(hp(thump(0.9, 58), 32), 0.0), e['t'], 0.30)
    for i in range(4):
        place(fol, st(tick_f(1240 + i * 140, 0.07), -0.15 + i * 0.1), e['t'] + i * 0.09, 0.09)
for e in ev('windSurge'):
    place(fol, st(whoosh_f(1.4, 240, 3400), -0.35), e['t'], 0.22)
for e in ev('waveSurge'):
    place(fol, st(whoosh_f(1.2, 480, 3800), 0.25), e['t'], 0.20)
for e in ev('we08Pin'):
    place(fol, st(sonar_f(698.46, 1.5, 0.28), 0.05), e['t'], 0.12)
for e in ev('missingAlert'):
    place(fol, st(sonar_f(311.13, 0.9, 0.20), -0.15), e['t'], 0.18)
    place(fol, st(sonar_f(233.08, 1.3, 0.28), 0.15), e['t'] + 0.26, 0.18)
for e in ev('buoyTick'):
    for i in range(3):
        place(fol, st(tick_f(1680 + i * 120, 0.07), 0.28), e['t'] + i * 0.11, 0.11)
for e in ev('emptyLow'):
    place(fol, st(sonar_f(349.23, 2.8, 0.65), 0.0), e['t'], 0.14)
for e in ev('splitReveal'):
    place(fol, st(hp(thump(1.1, 48), 28), 0.0), e['t'], 0.30)
    place(fol, st(tick_f(1760, 0.09), 0.0), e['t'] + 0.03, 0.10)

# ================= 3. ORIGINAL SCORE (80 BPM · F Minor · ZERO piano · STYLE.md §7 ensemble) =================
sc = []
add = lambda *a, **k: sc.append(dict(zip(['t', 'inst', 'pitch', 'dur', 'vel', 'pan', 'gain'], a), **k))

CH = {
    'Fm': ['F2', 'C3', 'F3', 'Ab3', 'C4'],
    'Db': ['Db2', 'Ab2', 'Db3', 'F3', 'Ab3'],
    'Eb': ['Eb2', 'Bb2', 'Eb3', 'G3', 'Bb3'],
    'Ab': ['Ab1', 'Eb2', 'Ab2', 'C3', 'Eb3'],
}

# B1 (0 -> 6.15): Daytime open shimmer over F2 pedal
add(0.10, 'vibraphone_bowed', 'C5', 5.8, 0.42, -0.28, 0.30, attack=0.6)
add(0.15, 'vibraphone_bowed', 'F5', 5.6, 0.36,  0.28, 0.24, attack=0.8)
add(0.05, 'cellos', 'F2', 6.0, 0.44, 0.0, 0.26, attack=0.5)
add(0.40, 'hand_chimes', 'C6', 2.2, 0.40, 0.25, 0.32)

# B2 (6.15 -> 11.95): Cross-section thins to low pedal + sparse bowed fifth
add(6.15, 'contrabass', 'F1', 5.6, 0.48, 0.0, 0.32, attack=0.4)
add(6.20, 'cellos', 'C2', 5.6, 0.38, -0.15, 0.24, attack=0.6)
add(7.40, 'vibraphone_bowed', 'Ab4', 4.2, 0.32, 0.3, 0.20, attack=0.8)

# B3-B5 (11.95 -> 35.75): Maritime pulse builds
for b, ch_k in [(5, 'Fm'), (6, 'Db'), (7, 'Eb'), (8, 'Fm'), (9, 'Db'), (10, 'Eb'), (11, 'Fm'), (12, 'Fm')]:
    bt = (b - 1) * BAR
    c = CH[ch_k]
    for q in range(4):
        pt = bt + q * BEAT
        if pt >= 35.55: break
        add(pt, 'contrabass_pizz', c[0], 0.45, 0.48 if q == 0 else 0.36, -0.05, 0.42)
    if b >= 8:
        add(bt, 'frame_drum', 'large_muted', None, 0.38, 0.0, 0.34)
    if b in (8, 9, 10, 11, 12):
        for i in range(8):
            pt = bt + i * BEAT * 0.5
            if pt >= 35.55: break
            add(pt, 'cellos_spic', c[2 if i % 2 == 0 else 3], 0.24, 0.28 + 0.08 * (i % 2 == 0), 0.22, 0.32)

# Harp highlights on marina departure + channel ignition + 240° SW lock
for i, p in enumerate(['F4', 'Ab4', 'C5', 'F5']):
    add(T['b3Track0'] + i * 0.38, 'harp', p, 1.4, 0.38, -0.2 + i * 0.15, 0.32)
add(21.8, 'contrabass', 'F2', 3.5, 0.46, 0.0, 0.28, attack=0.2)
for i, p in enumerate(['F5', 'Ab5', 'C6', 'Eb6']):
    add(T['b4ChIgnite'] + i * 0.25, 'glockenspiel', p, 1.0, 0.30, 0.3 - i * 0.18, 0.20)
add(T['b5Vec0'], 'horn', 'C4', 3.6, 0.42, -0.1, 0.26, attack=0.45)
add(T['b5Vec0'], 'horn', 'F3', 3.6, 0.40,  0.1, 0.24, attack=0.45)

# Near-Silence #1: 35.75 -> 36.88

# B6-B9 (36.90 -> 65.45): Daylight air -> wind/chop urgency -> WE08 mystery -> missing buoy sting
add(T['b6Vis0'], 'vibraphone_bowed', 'F5', 5.6, 0.36, -0.25, 0.22, attack=0.6)
add(T['b6Vis0'] + 0.05, 'harp', 'Ab4', 2.4, 0.36, 0.22, 0.30)
add(T['b6VisArc'], 'harp', 'C5', 2.4, 0.36, -0.22, 0.28)
add(T['b7Wind0'], 'timpani', 'F2', 2.2, 0.65, 0.0, 0.42)
for i in range(16):
    pt = T['b7Wind0'] + 0.1 + i * (BEAT * 0.5)
    if pt >= 48.2: break
    add(pt, 'cellos_spic', ['F3', 'G3', 'Ab3', 'C4'][i % 4], 0.22, 0.34 + 0.10 * (i % 4 == 0), 0.25 * ((i % 2) * 2 - 1), 0.34)
add(T['b8We08'], 'contrabass', 'Db2', 7.2, 0.46, 0.0, 0.28, attack=0.4)
add(T['b8We08'] + 0.10, 'hand_chimes', 'Ab5', 2.4, 0.38, 0.28, 0.28)
add(T['b9Missing0'], 'timpani', 'C2', 2.4, 0.62, 0.0, 0.38)
add(T['b9Missing0'] + 0.05, 'contrabass', 'C2', 9.2, 0.48, 0.0, 0.28, attack=0.25)
add(T['b9Missing0'] + 0.20, 'cellos', 'Gb3', 5.0, 0.38, -0.2, 0.22, attack=0.4)
add(T['b9Buoy0'], 'glockenspiel', 'C6', 1.4, 0.30, 0.32, 0.22)

# Near-Silence #2: 65.45 -> 66.28

# B10-B11 (65.65 -> 75.00): Eerie unresolved F5 hollow tension through closing vessel comparison!
add(66.30, 'contrabass', 'F1', 8.4, 0.48, 0.0, 0.30, attack=0.5)
add(66.40, 'vibraphone_bowed', 'F4', 8.0, 0.40, -0.28, 0.26, attack=0.6)
add(66.60, 'vibraphone_bowed', 'C5', 7.8, 0.36,  0.28, 0.24, attack=0.7)
add(T['b11Split0'], 'horn', 'F3', 4.8, 0.40, 0.0, 0.22, attack=0.6)
add(T['b11Split0'] + 0.05, 'glockenspiel', 'F6', 2.6, 0.28, 0.28, 0.18)
add(T['b11Split0'] + 1.50, 'glockenspiel', 'C6', 2.8, 0.24, -0.28, 0.16)

mus = S.render(sc, dur=N_PAD / SR, master=False)[:N_PAD]
f0 = 43.65
drone = np.sin(2 * np.pi * f0 * tt) + 0.45 * np.sin(4 * np.pi * f0 * tt) + 0.22 * np.sin(6 * np.pi * f0 * tt)
drone *= env_pts([
    (0.0, 0.0), (1.0, 0.025), (6.15, 0.036), (11.95, 0.028), (T['b5Vec0'], 0.042),
    (35.6, 0.030), (35.8, 0.0), (36.85, 0.0), (37.4, 0.026), (T['b7Wind0'], 0.042),
    (T['b9Missing0'], 0.040), (65.3, 0.030), (65.5, 0.0), (66.25, 0.0), (66.8, 0.040),
    (DUR - 0.8, 0.024), (DUR, 0.0),
])
mus += st(drone)
mus = np.stack([hp(mus[:, c], 32, 2) for c in range(2)], 1)
mus = S.room(mus.astype(np.float32), size=0.62, mix=0.26)

sil_env = env_pts([
    (0.0, 1.0),
    (T['hush1_0'] - 0.18, 1.0), (T['hush1_0'] + 0.08, 0.04), (T['hush1_1'] - 0.05, 0.04), (T['hush1_1'] + 0.16, 1.0),
    (T['hush2_0'] - 0.18, 1.0), (T['hush2_0'] + 0.08, 0.04), (T['hush2_1'] - 0.05, 0.04), (T['hush2_1'] + 0.16, 1.0),
    (DUR - 0.65, 0.90), (DUR, 0.0),
])
mus *= sil_env[:, None]

# ================= 4. USER-UPLOADED VOICEOVER (48 kHz mono, 100% unaltered pacing/voice!) =================
user_mp3 = os.path.join(HERE, 'voice', 'user_vo.mp3')
user_wav = os.path.join(HERE, 'out', 'user_vo_48k.wav')
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
subprocess.run(
    ['ffmpeg', '-v', 'error', '-y', '-i', user_mp3, '-ar', str(SR), '-ac', '1', '-c:a', 'pcm_f32le', user_wav],
    check=True
)
x, sr = sf.read(user_wav, dtype='float64')
assert sr == SR
x = hp(x, 80, 2)
# Light broadcast smoothing only — preserves the user's natural voice timbre and dynamics
x = compress(x / (np.abs(x).max() + 1e-9) * 0.88, thr=0.22, ratio=2.4)

vo = np.zeros((N_PAD, 2))
place(vo, st(x, 0.0), VO_OFFSET)

# Organic RMS speech-activity detector (80 ms window > -40 dBFS, smoothed 220 ms)
vo_mono = np.zeros(N_PAD)
i0 = int(round(VO_OFFSET * SR))
vo_mono[i0:min(N_PAD, i0 + len(x))] = x[:max(0, N_PAD - i0)]
win = int(0.08 * SR)
rms_env = np.sqrt(np.convolve(vo_mono ** 2, np.ones(win) / win, 'same') + 1e-12)
thr_lin = 10 ** (-40.0 / 20.0) * (np.abs(x).max() + 1e-9)
voenv = (rms_env > thr_lin).astype(np.float64)
voenv = np.convolve(voenv, np.ones(int(0.22 * SR)) / int(0.22 * SR), 'same')

# ================= 5. BALANCE & DUCK (voice ~10-12 dB RMS above bed, 300 Hz-4 kHz dip) =================
def rms(a, m=None):
    a = a.mean(1) if a.ndim > 1 else a
    if m is not None:
        a = a[m]
    return np.sqrt((a ** 2).mean() + 1e-12)

on = voenv > 0.5
bed = mus + 0.68 * amb
target = rms(vo, on) / (10 ** (11.0 / 20))
bed_scale = target / (rms(bed, on) + 1e-9)
bed *= bed_scale * 1.38
duck = 1.0 - 0.42 * voenv
dip = np.stack([bp(bed[:, i], 300, 4000, 2) for i in range(2)], 1)
bed = bed - (0.48 * voenv)[:, None] * dip
fol_scaled = fol * (1.0 - 0.25 * voenv)[:, None] * bed_scale * 0.90
mix = bed * duck[:, None] + fol_scaled + vo
mix = 0.88 * mix + 0.12 * S.room(mix.astype(np.float32), size=0.45, mix=1.0)

out = mix[:N].copy()
fade = int(0.55 * SR)
out[-fade:] *= np.linspace(1.0, 0.0, fade)[:, None] ** 1.5
out /= np.abs(out).max() + 1e-9
out *= 0.64
out = np.stack([limit(out[:, i], 0.92) for i in range(2)], 1)

mix_path = os.path.join(HERE, 'out', 'mix.wav')
sf.write(mix_path, out.astype(np.float32), SR)

# Two-pass loudnorm -> exact -14.0 LUFS standalone audio/ep06-scene-02.wav
master_dir = os.path.join(LIB, 'audio')
os.makedirs(master_dir, exist_ok=True)
master_wav = os.path.join(master_dir, 'ep06-scene-02.wav')
m = subprocess.run(
    ['ffmpeg', '-hide_banner', '-nostats', '-i', mix_path,
     '-af', 'loudnorm=I=-14:TP=-1.2:LRA=11:print_format=json', '-f', 'null', '-'],
    capture_output=True, text=True, check=True
)
stats = json.loads(re.search(r'\{[^{}]*"input_i"[^{}]*\}', m.stderr, re.S).group(0))
af = (
    f"loudnorm=I=-14:TP=-1.2:LRA=11"
    f":measured_I={stats['input_i']}:measured_TP={stats['input_tp']}"
    f":measured_LRA={stats['input_lra']}:measured_thresh={stats['input_thresh']}"
    f":offset={stats['target_offset']}:linear=true"
)
subprocess.run(
    ['ffmpeg', '-v', 'error', '-y', '-i', mix_path, '-af', af,
     '-ar', str(SR), '-ac', '2', '-c:a', 'pcm_s16le', master_wav],
    check=True
)

vr = rms(vo[:N], on[:N])
br = rms((bed * duck[:, None])[:N], on[:N])
print(f"mix.wav {len(out)/SR:.3f}s · voice over bed: {20*np.log10(vr/(br+1e-12)):.1f} dB")
print(f"mastered {master_wav} (from input_i={stats['input_i']} LUFS -> -14.0 LUFS)")
