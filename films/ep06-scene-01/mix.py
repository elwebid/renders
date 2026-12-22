"""Original 108 BPM E-minor score, maritime/sonar/forensic foley, and voice mix
for films/ep06-scene-01/ ("Vanished in Plain Sight", 47.500 s).

Reads timeline.json + events.json + private user voiceover (out/user_vo.wav).
Writes:
  1. films/ep06-scene-01/out/mix.wav (48 kHz stereo float32, exact 47.500 s)
  2. <LIB>/audio/ep06-scene-01.wav   (48 kHz stereo PCM s16le, exact 47.500 s, mastered to -14.0 LUFS / <= -1.2 dBTP)
"""
import json, os, re, subprocess, sys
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
BEAT = float(TL['BEAT'])  # 60/108 = 0.5556 s
VO_OFFSET = float(TL.get('VO_OFFSET', 0.055))
EV = EV_DATA['ev']
N = int(round(DUR * SR))
N_PAD = N + SR * 2
tt = np.arange(N_PAD) / SR
rng = np.random.default_rng(20240810)
S.seed(2632)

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

# ================= 1. AMBIENCE BEDS (Lake wind/chop, underwater hum, home room tone, 2 near-silences) =================
def filtered_bed(seed, lo, hi, mod_hz=0.35):
    r = np.random.default_rng(seed)
    x = lp(hp(r.standard_normal(N_PAD), lo, 2), hi, 2)
    g = lp(r.standard_normal(N_PAD), mod_hz, 1)
    g = (g - g.min()) / (g.max() - g.min() + 1e-9)
    return x * (0.50 + 0.72 * g ** 1.4)

wind_bed = np.stack([filtered_bed(1, 70, 520, 0.32), filtered_bed(2, 70, 520, 0.32)], 1)
wind_bed /= np.abs(wind_bed).max() + 1e-9

chop_bed = np.stack([filtered_bed(3, 550, 2600, 1.15), filtered_bed(4, 550, 2600, 1.15)], 1)
chop_bed /= np.abs(chop_bed).max() + 1e-9

uw_bed = np.stack([filtered_bed(5, 45, 240, 0.28), filtered_bed(6, 45, 240, 0.28)], 1)
uw_bed /= np.abs(uw_bed).max() + 1e-9

room_bed = np.stack([filtered_bed(7, 160, 950, 0.25), filtered_bed(8, 160, 950, 0.25)], 1)
room_bed /= np.abs(room_bed).max() + 1e-9

lake_env = env_pts([
    (0.0, 0.85), (T['s3'], 1.0), (T['s4'] - 0.15, 0.85), (T['s4'] + 0.25, 0.04),
    (T['s5'], 0.05), (T['s5'] + 0.9, 0.02), (T['s8'] - 0.25, 0.04),
    (T['s8'] + 0.2, 0.55), (DUR - 0.6, 0.45), (DUR + 0.5, 0.0),
])
uw_env = env_pts([
    (0.0, 0.0), (T['s4'] - 0.35, 0.0), (T['s4'] + 0.10, 0.85), (T['s5'] - 0.08, 0.78),
    (T['s5'] + 0.12, 0.02), (DUR + 0.5, 0.0),
])
room_env = env_pts([
    (0.0, 0.0), (T['s7'] - 0.30, 0.0), (T['s7'] + 0.10, 0.45),
    (T['hush2_0'] - 0.05, 0.30), (T['hush2_0'] + 0.10, 0.04),
    (T['s8'] - 0.15, 0.04), (T['s8'] + 0.15, 0.0), (DUR + 0.5, 0.0),
])

# Yacht twin-engine 25 mph planing drone (stops dead after collision!)
f_eng = env_pts([(0.0, 96.0), (T['s2'], 102.0), (T['s3'], 108.0), (T['s3'] + 0.35, 48.0), (DUR + 0.5, 48.0)])
ph_eng = 2 * np.pi * np.cumsum(f_eng) / SR
eng_sig = 0.45 * np.sin(ph_eng) + 0.32 * np.sin(2 * ph_eng) + 0.18 * np.sin(3 * ph_eng)
eng_env = env_pts([(0.0, 0.35), (T['s2'], 0.42), (T['s3'], 0.48), (T['s3'] + 0.25, 0.05), (T['s4'], 0.0), (DUR + 0.5, 0.0)])

amb += wind_bed * (lake_env * 0.24)[:, None]
amb += chop_bed * (lake_env * 0.09)[:, None]
amb += st(eng_sig, -0.15) * (eng_env * 0.11)[:, None]
amb += uw_bed * (uw_env * 0.28)[:, None]
amb += room_bed * (room_env * 0.12)[:, None]

# ================= 2. PROCEDURAL FOLEY (Driven directly from events.json) =================
def sonar(f, d=1.5, v=1.0, tau=0.22):
    x = t_(d)
    e = np.minimum(1, x / 0.004) * np.exp(-x / tau)
    s = np.sin(2 * np.pi * f * x) * e + 0.24 * np.sin(2 * np.pi * 2 * f * x) * e * np.exp(-x / 0.06)
    out = s.copy()
    for dl, a in [(0.19, 0.32), (0.38, 0.12)]:
        j = int(dl * SR)
        if j < len(out):
            out[j:] += s[:len(s) - j] * a
    return out * v

def surge(d=0.48, v=1.0, lo=1600, hi=6800):
    x = t_(d)
    e = np.minimum(1, x / 0.012) * (1 - x / d) ** 2.2
    return bp(noise(d), lo, hi, 2) * e * v

for e in ev('open_scan'):
    place(fol, st(surge(0.75, 1.0, 900, 5200), -0.3), e['t'], 0.16)
    place(fol, st(sonar(659.25, 1.4, tau=0.25), -0.2), e['t'] + 0.02, 0.09)

for e in ev('sonar_tick'):
    pan = -0.45 + 0.90 * ((e['k'] % 5) / 4.0)
    place(fol, st(sonar(987.77 if e['k'] % 2 == 0 else 1174.66, 0.9, tau=0.14), pan), e['t'], 0.042)

for e in ev('wipe'):
    place(fol, st(surge(0.46, 1.0, 1800, 7600), 0.0), max(0.0, e['t'] - 0.18), 0.11)

for e in ev('impact'):
    place(fol, st(hp(thump(1.4, 46), 28), 0.0), e['t'], 0.65)
    c = t_(0.65)
    crack = bp(noise(0.65), 1100, 6200, 2) * np.exp(-c / 0.042) * 0.95
    crack += bp(noise(0.65), 320, 1500, 2) * np.exp(-c / 0.11) * 0.72
    place(fol, st(crack, 0.18), e['t'], 0.42)
    m = t_(1.6)
    f0 = 310.0 * np.exp(-m * 2.2) + 88.0
    stall = np.sin(2 * np.pi * np.cumsum(f0) / SR) * np.exp(-m / 0.48)
    stall += 0.45 * np.sin(2 * np.pi * np.cumsum(f0 * 2.41) / SR) * np.exp(-m / 0.24)
    place(fol, st(bp(stall, 110, 2600, 2), 0.25), e['t'] + 0.03, 0.22)

for e in ev('sub_ping'):
    place(fol, st(sonar(329.63, 2.2, tau=0.42), 0.2), e['t'], 0.14)

for e in ev('archival_cut'):
    c = t_(0.16)
    click = bp(noise(0.16), 1400, 5600, 2) * np.exp(-c / 0.012) + 0.5 * np.sin(2 * np.pi * 1320 * c) * np.exp(-c / 0.025)
    place(fol, st(click, 0.0), e['t'], 0.20)
    place(fol, st(hp(thump(0.55, 68), 38), 0.0), e['t'], 0.22)

for e in ev('whip'):
    place(fol, st(surge(0.55, 1.0, 520, 4200), 0.45), e['t'], 0.14)

for e in ev('phone_call'):
    for offset in (0.0, 1.15):
        x = t_(0.68)
        vib = np.sin(2 * np.pi * 145 * x) * (0.65 + 0.35 * np.sin(2 * np.pi * 18 * x))
        ring = (np.sin(2 * np.pi * 880 * x) + 0.45 * np.sin(2 * np.pi * 1108.73 * x)) * (0.6 + 0.4 * np.sin(2 * np.pi * 14 * x))
        env = np.minimum(1, x / 0.02) * np.minimum(1, (0.68 - x) / 0.04)
        place(fol, st(bp(vib * 0.55 + ring * 0.24, 120, 3200, 2) * env, 0.52), e['t'] + offset, 0.20)

for e in ev('final_ping'):
    place(fol, st(sonar(329.63, 4.2, tau=0.85), 0.0), e['t'], 0.18)
    place(fol, st(sonar(659.25, 3.6, tau=0.58), 0.0), e['t'] + 0.02, 0.09)

# ================= 3. ORIGINAL SCORE (108 BPM · E Minor -> Unresolved E5 Cliffhanger · dynamically timed to T & DUR) =================
sc = []
add = lambda *a, **k: sc.append(dict(zip(['t', 'inst', 'pitch', 'dur', 'vel', 'pan', 'gain'], a), **k))

# S1–S2: Broad-daylight rising tension
add(0.10, 'contrabass', 'E2', T['s3'] - 0.15, 0.52, 0.0, 0.30, attack=0.6)
add(0.15, 'vibraphone_bowed', 'E4', T['s2'] + 0.6, 0.48, -0.25, 0.36, attack=0.8)
add(2.0,  'vibraphone_bowed', 'B4', max(3.5, T['s2'] - 1.2 + 4.0), 0.46, 0.25, 0.32, attack=0.9)
add(T['s2'], 'cellos', 'G3', T['s3'] - T['s2'] - 0.1, 0.50, -0.18, 0.28, attack=0.8)
add(T['s2'], 'violins_trem', 'B5', T['s3'] - T['s2'] + 0.1, 0.34, 0.30, 0.09, attack=1.2)
for j in range(14):
    pt = T['s2'] + j * BEAT
    if pt < T['s3'] - 0.15:
        add(pt, 'vibraphone', ['E4', 'B4', 'G4', 'A4'][j % 4], 0.45, 0.30 + 0.20 * (j / 12), 0.28 * ((j % 2) * 2 - 1), 0.11)

# S3: 25 MPH IMPACT slam!
add(T['s3'], 'timpani', 'E2', 2.8, 0.92, 0.0, 0.58)
add(T['s3'], 'contrabass', 'E2', T['s4'] - T['s3'] + 0.2, 0.65, 0.0, 0.34, attack=0.05)
add(T['s3'], 'cellos', 'E3', T['s4'] - T['s3'] + 0.1, 0.62, -0.20, 0.32, attack=0.08)
add(T['s3'] + 0.12, 'violins_trem', 'F5', max(2.8, T['s4'] - T['s3'] - 0.2), 0.40, 0.25, 0.10, attack=0.25)

# S4: Subsurface inspection — descending dark minor tension
s4_len = T['s5'] - T['s4']
add(T['s4'], 'contrabass', 'C2', s4_len, 0.50, 0.0, 0.28, attack=0.6)
add(T['s4'], 'cellos', 'G3', s4_len * 0.35, 0.48, -0.2, 0.26, attack=0.4)
add(T['s4'] + s4_len * 0.34, 'cellos', 'F#3', s4_len * 0.35, 0.48, -0.2, 0.26, attack=0.4)
add(T['s4'] + s4_len * 0.68, 'cellos', 'E3', s4_len * 0.34, 0.50, -0.2, 0.28, attack=0.3)

# S5: Archival fig04_conjoined.png — sparse forensic pulse dropping into Near-Silence #1 before 30.00 s
add(T['s5'], 'contrabass', 'E2', max(4.0, T['hush1_0'] - T['s5']), 0.46, 0.0, 0.26, attack=0.4)
add(T['s5'] + 0.15, 'vibraphone_bowed', 'B4', max(3.5, T['hush1_0'] - T['s5'] - 0.6), 0.42, 0.22, 0.28, attack=0.7)

# S6–S7: Haul-out reveal & pilot home desk (ticking vibraphone pulse)
add(T['s6'], 'timpani', 'B1', 2.6, 0.72, 0.0, 0.42)
add(T['s6'], 'contrabass', 'E2', max(6.0, T['hush2_0'] - T['s6']), 0.52, 0.0, 0.28, attack=0.3)
add(T['s6'] + 0.1, 'cellos', 'B2', max(4.5, T['s7'] - T['s6'] + 1.8), 0.48, -0.25, 0.26, attack=0.6)
for j in range(30):
    pt = T['s7'] + j * BEAT * 0.5
    if pt < T['hush2_0'] - 0.1:
        add(pt, 'vibraphone', ['E5', 'B4', 'C5', 'B4'][j % 4], 0.36, 0.26 + 0.16 * min(1.0, j / 14), 0.25 * ((j % 2) * 2 - 1), 0.09)

# S8: Unresolved eerie E5 cliffhanger fading cleanly before DUR
tail = max(2.2, DUR - T['s8'] - 0.35)
add(T['s8'], 'vibraphone_bowed', 'E4', tail, 0.48, -0.28, 0.34, attack=0.45)
add(T['s8'], 'vibraphone_bowed', 'B4', tail, 0.46, 0.28, 0.30, attack=0.55)
add(T['finalPing'], 'glockenspiel', 'E7', 2.4, 0.32, 0.32, 0.12)
add(T['finalPing'] + BEAT, 'glockenspiel', 'B6', 2.1, 0.28, -0.28, 0.10)
add(T['s8'], 'contrabass', 'E2', tail, 0.42, 0.0, 0.22, attack=0.6)

mus = S.render(sc, dur=N_PAD / SR, master=False)[:N_PAD]
mus = S.room(mus.astype(np.float32), size=0.68, mix=0.28)

sil_env = env_pts([
    (0.0, 1.0),
    (T['hush1_0'] - 0.20, 1.0), (T['hush1_0'] + 0.08, 0.05), (T['hush1_1'] - 0.05, 0.05), (T['hush1_1'] + 0.12, 1.0),
    (T['hush2_0'] - 0.18, 1.0), (T['hush2_0'] + 0.08, 0.05), (T['hush2_1'] - 0.05, 0.05), (T['hush2_1'] + 0.20, 1.0),
    (DUR - 0.55, 0.85), (DUR, 0.0),
])
mus *= sil_env[:, None]

# ================= 4. USER-PROVIDED VOICEOVER (Natural studio timbre, gentle dynamics polish) =================
vo = np.zeros((N_PAD, 2))
vo_wav = os.path.join(HERE, 'out', 'user_vo.wav')
if not os.path.exists(vo_wav):
    mp3_src = os.path.join(LIB, 'audio', 'ep06-scene-01-vo.mp3')
    if os.path.exists(mp3_src):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mp3_src, '-ar', str(SR), '-ac', '1', '-c:a', 'pcm_f32le', vo_wav], check=True)
    else:
        raise FileNotFoundError(f"Missing voiceover: {vo_wav} and {mp3_src}")

x, sr = sf.read(vo_wav, dtype='float32')
if x.ndim > 1:
    x = x.mean(1)
if sr != SR:
    x = soxr.resample(x, sr, SR)
x = hp(x, 80, 2)
x = compress(x / (np.abs(x).max() + 1e-9) * 0.88, thr=0.22, ratio=2.4)
place(vo, st(x, 0.0), VO_OFFSET)

# Compute smooth RMS speech envelope directly from placed user voiceover
win = int(0.24 * SR)
vo_mono = vo.mean(1)
vo_rms_curve = np.sqrt(np.convolve(vo_mono ** 2, np.ones(win) / win, mode='same') + 1e-12)
voenv = np.clip((vo_rms_curve - 0.012) / 0.045, 0.0, 1.0)
voenv = np.convolve(voenv, np.ones(int(0.14 * SR)) / int(0.14 * SR), mode='same')

# ================= 5. BALANCE & DUCK (voice ~11 dB above bed, 300 Hz-4 kHz dip) =================
def rms(arr, m=None):
    arr = arr.mean(1) if arr.ndim > 1 else arr
    if m is not None:
        arr = arr[m]
    return np.sqrt((arr ** 2).mean() + 1e-12)

on = voenv > 0.5
bed = mus + 0.65 * amb
target = rms(vo, on) / (10 ** (10.5 / 20))
bed_scale = target / (rms(bed, on) + 1e-9)
bed *= bed_scale * 1.48
duck = 1.0 - 0.40 * voenv
dip = np.stack([bp(bed[:, i], 300, 4000, 2) for i in range(2)], 1)
bed = bed - (0.48 * voenv)[:, None] * dip
fol_scaled = fol * (1.0 - 0.25 * voenv)[:, None] * bed_scale * 0.95
mix = bed * duck[:, None] + fol_scaled + vo
mix = 0.88 * mix + 0.12 * S.room(mix.astype(np.float32), size=0.45, mix=1.0)

out = mix[:N].copy()
fade = int(0.45 * SR)
out[-fade:] *= np.linspace(1.0, 0.0, fade)[:, None] ** 1.6
out /= np.abs(out).max() + 1e-9
out *= 0.62
out = np.stack([limit(out[:, i], 0.92) for i in range(2)], 1)

os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
mix_path = os.path.join(HERE, 'out', 'mix.wav')
sf.write(mix_path, out.astype(np.float32), SR)

master_dir = os.path.join(LIB, 'audio')
os.makedirs(master_dir, exist_ok=True)
master_wav = os.path.join(master_dir, 'ep06-scene-01.wav')
m = subprocess.run(
    ['ffmpeg', '-hide_banner', '-nostats', '-i', mix_path,
     '-af', 'loudnorm=I=-14:TP=-1.2:LRA=11:print_format=json', '-f', 'null', '-'],
    capture_output=True, text=True, check=True
)
jtxt = re.search(r'\{[^{}]*"input_i"[^{}]*\}', m.stderr, re.S).group(0)
stats = json.loads(jtxt)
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
