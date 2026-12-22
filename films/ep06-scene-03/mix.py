"""Original 100 BPM D-minor score, drafting/mechanical foley, and unaltered user voiceover mix
for films/ep06-scene-03/ ("Hidden by Design: The SeaTrac SP-48", 60.000 s).

Reads timeline.json + events.json + voice/user_vo.mp3 (59.402 s placed unaltered at t = 0.200 s).
Ensemble strictly follows styles/hardcore-info/STYLE.md §7 (ZERO piano, ZERO drums, ZERO orchestral swells):
  vibraphone_hard, vibraphone_bowed, vibraphone, glockenspiel, harp, jazz_bass, contrabass_pizz
  + subtle 16th-note drafting plotter tick.

Writes:
  1. films/ep06-scene-03/out/mix.wav (48 kHz stereo float32, exact 60.000 s)
  2. <LIB>/audio/ep06-scene-03.wav   (48 kHz stereo pcm_s16le, exact 60.000 s, mastered to -14.0 LUFS / <= -1.2 dBTP)
"""
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf

LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, bp, lp, hp, add, click, whoosh, noise, limit, t_, compress

HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, 'timeline.json'), encoding='utf-8'))
EV_DATA = json.load(open(os.path.join(HERE, 'events.json'), encoding='utf-8'))

DUR = float(TL['DUR'])        # 60.000 s
T = TL['T']
VO_OFFSET = float(TL['VO_OFFSET'])  # 0.200 s
BEAT = float(TL['BEAT'])      # 0.600 s
BAR = float(TL['BAR'])        # 2.400 s
EV = EV_DATA['ev']
N = int(round(DUR * SR))
N_PAD = N + SR * 2
tt = np.arange(N_PAD) / SR
rng = np.random.default_rng(20240810)
S.seed(263203)

def st(x, pan=0.0):
    th = (np.clip(pan, -1.0, 1.0) + 1.0) * np.pi * 0.25
    return np.stack([x * np.cos(th), x * np.sin(th)], 1) * 1.4142

def place(buf, x2, at, g=1.0):
    i = int(round(at * SR))
    if i >= len(buf) or i + len(x2) <= 0: return
    if i < 0: x2 = x2[-i:]; i = 0
    n = min(len(x2), len(buf) - i)
    buf[i:i + n] += x2[:n] * g

def env_pts(pts):
    xs, ys = zip(*pts)
    return np.interp(tt, xs, ys)

def glide(d, f0, f1, harm=(1.0, 0.22, 0.08)):
    n = max(1, int(d * SR))
    f = np.geomspace(f0, f1, n)
    ph = np.cumsum(f) / SR * 2 * np.pi
    return sum(a * np.sin(ph * (i + 1)) for i, a in enumerate(harm))

def fadeio(x, a=0.015, b=0.06):
    n = len(x)
    e = np.ones(n)
    ia, ib = max(1, int(a * SR)), max(1, int(b * SR))
    e[:ia] = np.linspace(0, 1, ia)
    e[-ib:] = np.minimum(e[-ib:], np.linspace(1, 0, ib))
    return x * e

# ================= 1. AMBIENCE (Drafting room tone + subtle Lake Erie chop in B6 & B10) =================
amb = np.zeros((N_PAD, 2))
def filtered_bed(seed, lo, hi, mod_hz=0.35):
    r = np.random.default_rng(seed)
    x = lp(hp(r.standard_normal(N_PAD), lo, 2), hi, 2)
    g = lp(r.standard_normal(N_PAD), mod_hz, 1)
    g = (g - g.min()) / (g.max() - g.min() + 1e-9)
    return x * (0.48 + 0.65 * g ** 1.3)

room_bed = np.stack([filtered_bed(31, 120, 750, 0.22), filtered_bed(32, 120, 750, 0.22)], 1)
room_bed /= np.abs(room_bed).max() + 1e-9
chop_bed = np.stack([filtered_bed(33, 380, 2600, 0.95), filtered_bed(34, 380, 2600, 0.95)], 1)
chop_bed /= np.abs(chop_bed).max() + 1e-9

room_env = env_pts([
    (0.0, 0.35), (T['hush1_0'], 0.28), (T['hush1_0'] + 0.08, 0.06), (T['hush1_1'], 0.06), (T['hush1_1'] + 0.2, 0.32),
    (T['hush2_0'], 0.26), (T['hush2_0'] + 0.08, 0.05), (T['hush2_1'], 0.05), (T['hush2_1'] + 0.2, 0.30),
    (T['hush3_0'], 0.24), (T['hush3_0'] + 0.08, 0.04), (T['hush3_1'], 0.04), (T['hush3_1'] + 0.2, 0.28),
    (DUR - 0.5, 0.20), (DUR + 0.5, 0.0),
])
chop_env = env_pts([
    (0.0, 0.0), (T['wavesIn'] - 0.3, 0.0), (T['wavesIn'] + 0.7, 0.85), (T['wavesOut'] - 0.2, 0.78), (T['wavesOut'] + 0.5, 0.0),
    (T['waves2In'] - 0.3, 0.0), (T['waves2In'] + 0.6, 0.72), (DUR - 0.5, 0.45), (DUR + 0.5, 0.0),
])
amb += room_bed * (room_env * 0.055)[:, None]
amb += chop_bed * (chop_env * 0.12)[:, None]

# ================= 2. PROCEDURAL FOLEY (Driven directly from events.json) =================
fol = np.zeros((N_PAD, 2))
for e in EV:
    t, ty, pan, d = e['t'], e['type'], e.get('pan', 0.0), max(0.06, e.get('d', 0.3))
    n = int(d * SR)
    if ty == 'sweep':
        x = rng.standard_normal(n)
        fcs = np.geomspace(850, 4800, 8)
        pos = np.linspace(0, 7, n)
        y = np.zeros(n)
        for k, fc in enumerate(fcs):
            y += bp(x, fc * 0.85, fc * 1.18, 2) * np.clip(1 - np.abs(pos - k), 0, 1)
        win = np.sin(np.linspace(0, np.pi, n)) ** 0.75 * 0.08
        place(fol, st(y * win, pan), t)
    elif ty == 'ruler':
        k = 0
        while k * 0.055 < d:
            add(fol, hp(click(pitch=1.65, v=1), 2800) * 0.025, t + k * 0.055, 1.0, pan)
            k += 1
    elif ty == 'type':
        for k in range(max(1, int(d / 0.11))):
            add(fol, hp(click(pitch=1.4 + 0.15 * rng.random(), v=1), 2400) * 0.022, t + k * 0.11, 1.0, pan)
    elif ty in ('orbit', 'yachtIn', 'rejoin'):
        add(fol, lp(whoosh(d, 1.0), 1500) * 0.065, t, 1.0, pan)
    elif ty == 'lift':
        add(fol, lp(whoosh(d, 1.0), 2800) * 0.065, t, 1.0, pan)
    elif ty == 'seat':
        add(fol, click(pitch=0.82, v=1.0) * 0.095 * e.get('v', 0.7), t, 1.0, pan)
        add(fol, lp(click(pitch=0.35, v=1.0), 560) * 0.11, t, 1.0, pan)
    elif ty == 'photoIn':
        # Crisp camera shutter / exhibit plate lock click
        add(fol, hp(click(pitch=1.9, v=1), 1600) * 0.085, t, 1.0, pan)
        add(fol, hp(click(pitch=1.25, v=1), 1200) * 0.055, t + 0.045, 1.0, pan)
    elif ty == 'magOpen':
        x = sum(a * np.sin(2 * np.pi * f * t_(1.0)) for f, a in [(2349, 1.0), (3520, 0.35), (4699, 0.16)]) * np.exp(-t_(1.0) / 0.28)
        add(fol, x * 0.028, t, 1.0, pan)
    elif ty == 'waveSwell':
        x = bp(rng.standard_normal(n), 280, 1600, 2) * np.sin(np.linspace(0, np.pi, n)) ** 1.4
        add(fol, x * 0.075, t, 1.0, pan)
    elif ty == 'mastGrow':
        add(fol, fadeio(glide(d, 440, 880, (1, 0.25)), 0.04, 0.08) * 0.024, t, 1.0, pan)
    elif ty == 'powerFlow':
        x = fadeio(glide(d, 520, 1320, (1, 0.28, 0.1)), 0.06, 0.06)
        add(fol, x * 0.028, t, 1.0, pan)
    elif ty == 'shadowDrain':
        x = fadeio(glide(d, 990, 330, (1, 0.3, 0.1)), 0.06, 0.15)
        add(fol, x * 0.030, t, 1.0, pan)
    elif ty == 'tick':
        add(fol, hp(click(pitch=1.55, v=1), 1800) * 0.06, t, 1.0, pan)
    elif ty == 'radarFail':
        # Brief sonar ping cut off sharply with muted buzz
        x = np.sin(2 * np.pi * 1175 * t_(0.22)) * np.exp(-t_(0.22) / 0.06)
        add(fol, x * 0.042, t, 1.0, pan)
        add(fol, bp(noise(0.18), 400, 1900, 2) * np.exp(-t_(0.18) / 0.05) * 0.045, t + 0.35, 1.0, pan)
    elif ty == 'soundFlatline':
        x = fadeio(glide(d, 220, 196, (1, 0.15)), 0.04, 0.25) * np.exp(-t_(d) / 0.55)
        add(fol, x * 0.038, t, 1.0, pan)

# ================= 3. ORIGINAL SCORE (100 BPM · D Minor · STYLE.md §7 ensemble) =================
sc = []
def chord_bar(t0, ns, dens=1, vel=0.28, bass=True, glock=False):
    root, hi = ns[0], ns[2:] + [ns[2] + 12]
    if bass:
        sc.append((t0, 'jazz_bass', root, 0.85, 0.48, -0.05, 0.80))
        if t0 + 2 * BEAT < DUR - 0.6:
            sc.append((t0 + 2 * BEAT, 'jazz_bass', root + 7, 0.55, 0.40, -0.05, 0.68))
    if dens == 1:
        for i in range(4):
            sc.append((t0 + i * BEAT, 'vibraphone_hard', hi[i % 4], 0.48, vel, 0.25 * (1 if i % 2 else -1), 0.48))
    else:
        idx = [0, 2, 1, 3, 0, 2, 3, 1]
        for i in range(8):
            sc.append((t0 + i * BEAT / 2, 'vibraphone_hard', hi[idx[i]], 0.32, vel + 0.04 * (i % 2 == 0), 0.3 * (1 if i % 2 else -1), 0.44))
    if glock:
        for i in range(4):
            sc.append((t0 + BEAT * 0.5 + i * BEAT, 'glockenspiel', hi[i % 4] + 12, 0.32, 0.16, 0.38, 0.24))

# D minor palette (MIDI numbers; C4=60)
Dm = [38, 50, 57, 62, 65]
Bb = [34, 46, 53, 58, 62]
Gm = [43, 55, 58, 62, 67]
A7 = [33, 45, 55, 61, 64]
C  = [36, 48, 55, 60, 64]

# B1-B2 (0.0 -> 13.0): Crisp drafting introduction + scale reveal
sc.append((0.05, 'glockenspiel', 86, 1.4, 0.36, 0.22, 0.42))
chord_bar(0.0,  Dm, dens=1, vel=0.26, bass=False)
chord_bar(2.4,  Bb, dens=1, vel=0.27)
chord_bar(4.8,  Gm, dens=2, vel=0.25)
chord_bar(7.2,  A7, dens=2, vel=0.26)
for i, p in enumerate([50, 57, 62, 65, 69]):
    sc.append((9.0 + i * 0.04, 'harp', p, 1.9, 0.42, -0.3 + i * 0.12, 0.58))
chord_bar(9.6,  Dm, dens=1, vel=0.24, glock=True)
sc.append((12.0, 'jazz_bass', 38, 0.9, 0.45, 0.0, 0.72))

# Near-Silence #1 (13.12 -> 13.98): bare bowed D3
sc.append((13.15, 'vibraphone_bowed', 50, 1.4, 0.22, 0.0, 0.26))

# B3-B5 (14.0 -> 28.5): Side profile -> freeboard magnifier -> top-down solar deck
for i, p in enumerate([69, 65, 62, 57, 50]):
    sc.append((14.02 + i * 0.035, 'harp', p, 1.8, 0.40, 0.3 - i * 0.12, 0.56))
chord_bar(14.4, Dm, dens=1, vel=0.24)
chord_bar(16.8, C,  dens=1, vel=0.23)
chord_bar(19.2, Bb, dens=2, vel=0.22)
chord_bar(21.6, Gm, dens=2, vel=0.22)
chord_bar(24.0, Dm, dens=2, vel=0.24)
chord_bar(26.4, A7, dens=1, vel=0.23)

# B6 (28.6 -> 34.1): 3-ft wave trough tension ostinato
for i in range(18):
    pt = 28.65 + i * (BEAT * 0.5)
    if pt >= 34.0: break
    sc.append((pt, 'contrabass_pizz', [38, 38, 45, 41][i % 4], 0.28, 0.44 + 0.08 * (i % 4 == 0), -0.05, 0.65))
chord_bar(28.8, Gm, dens=2, vel=0.23, bass=False)
chord_bar(31.2, A7, dens=2, vel=0.23, bass=False)

# B7 (34.1 -> 36.06): Brief rising question, then Near-Silence #2 (36.06 -> 36.92)
for i, p in enumerate([62, 65, 69, 72]):
    sc.append((34.25 + i * 0.28, 'glockenspiel', p, 0.9, 0.24, 0.22, 0.30))
sc.append((36.10, 'vibraphone_bowed', 57, 1.1, 0.18, 0.0, 0.22))

# B7b-B8 (36.95 -> 45.8): Exploded cutaway -> shadow cuts solar power (descending thirds!)
chord_bar(37.0, Dm, dens=2, vel=0.24, glock=True)
chord_bar(39.4, Bb, dens=1, vel=0.24)
for i, p in enumerate([74, 70, 69, 65, 62, 58, 57, 53]):
    sc.append((40.4 + i * 0.58, 'vibraphone', p, 1.1, 0.28, 0.25 * (1 if i % 2 else -1), 0.38))
chord_bar(41.8, Gm, dens=1, vel=0.22)
chord_bar(44.2, A7, dens=1, vel=0.22)

# B9 (46.1 -> 52.4): Macro mast rulers (clean glockenspiel pings per measurement)
sc.append((46.20, 'glockenspiel', 86, 1.2, 0.30, 0.25, 0.34))
sc.append((46.80, 'glockenspiel', 81, 1.2, 0.28, 0.28, 0.32))
chord_bar(46.6, Dm, dens=1, vel=0.21)
sc.append((48.75, 'glockenspiel', 77, 1.2, 0.28, 0.25, 0.32))
chord_bar(49.0, Bb, dens=1, vel=0.20)
sc.append((51.4, 'jazz_bass', 33, 0.9, 0.40, 0.0, 0.65))

# Near-Silence #3 (52.42 -> 53.08): bare bowed A4
sc.append((52.45, 'vibraphone_bowed', 69, 0.9, 0.20, 0.0, 0.24))

# B10 (53.1 -> 60.0): Unresolved hollow D5 cliffhanger (D4 + A4 bowed vibraphone + low D2 pizz)
sc.append((53.15, 'contrabass_pizz', 38, 1.8, 0.56, 0.0, 0.78))
sc.append((53.20, 'vibraphone_bowed', 62, 6.4, 0.32, -0.22, 0.34))
sc.append((53.35, 'vibraphone_bowed', 69, 6.2, 0.28,  0.22, 0.30))
sc.append((56.15, 'contrabass_pizz', 33, 1.5, 0.50, 0.0, 0.70))
sc.append((57.70, 'glockenspiel', 74, 2.0, 0.26, 0.24, 0.30))
sc.append((57.75, 'glockenspiel', 81, 2.0, 0.22, -0.24, 0.26))

music = S.render(sc, dur=N_PAD / SR, master=False)[:N_PAD]
music = S.room(music.astype(np.float32), size=0.34, mix=0.18)

# Quiet 16th-note drafting plotter tick (skipped during all 3 near-silences & after 58.0 s)
tick_s = hp(click(pitch=2.0, v=1), 4000) * 0.009
for k in range(int(DUR / (BEAT / 4))):
    tk = k * BEAT / 4
    if (T['hush1_0'] < tk < T['hush1_1']) or (T['hush2_0'] < tk < T['hush2_1']) or (T['hush3_0'] < tk < T['hush3_1']) or tk > 58.0:
        continue
    dense = (23.2 < tk < 34.0) or (37.0 < tk < 46.0)
    if not dense and k % 4: continue
    add(music, tick_s * (1.0 if k % 4 == 0 else 0.5), tk, 1.0, 0.45 if k % 2 else -0.45)

# Carve music cleanly at 300 Hz - 4 kHz & enforce 3 real near-silences
def dip_mid(x): return x - bp(x, 300, 4000, 2) * 0.44
music = np.stack([dip_mid(music[:, 0]), dip_mid(music[:, 1])], 1)

sil_env = env_pts([
    (0.0, 1.0),
    (T['hush1_0'] - 0.14, 1.0), (T['hush1_0'] + 0.08, 0.10), (T['hush1_1'] - 0.06, 0.10), (T['hush1_1'] + 0.18, 1.0),
    (T['hush2_0'] - 0.14, 1.0), (T['hush2_0'] + 0.08, 0.09), (T['hush2_1'] - 0.06, 0.09), (T['hush2_1'] + 0.18, 1.0),
    (T['hush3_0'] - 0.14, 1.0), (T['hush3_0'] + 0.08, 0.08), (T['hush3_1'] - 0.06, 0.08), (T['hush3_1'] + 0.18, 1.0),
    (DUR - 0.70, 0.90), (DUR, 0.0),
])
music *= sil_env[:, None]

# ================= 4. USER-UPLOADED VOICEOVER (100% unaltered voice & pacing!) =================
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
x = compress(x / (np.abs(x).max() + 1e-9) * 0.88, thr=0.22, ratio=2.4)

vo = np.zeros((N_PAD, 2))
place(vo, st(x, 0.0), VO_OFFSET)

# Speech-activity detector for ducking
vo_mono = np.zeros(N_PAD)
i0 = int(round(VO_OFFSET * SR))
vo_mono[i0:min(N_PAD, i0 + len(x))] = x[:max(0, N_PAD - i0)]
win = int(0.08 * SR)
rms_env = np.sqrt(np.convolve(vo_mono ** 2, np.ones(win) / win, 'same') + 1e-12)
thr_lin = 10 ** (-40.0 / 20.0) * (np.abs(x).max() + 1e-9)
voenv = (rms_env > thr_lin).astype(np.float64)
voenv = np.convolve(voenv, np.ones(int(0.22 * SR)) / int(0.22 * SR), 'same')

# ================= 5. BALANCE & TWO-PASS LOUDNORM (-14.0 LUFS) =================
def rms(a, m=None):
    a = a.mean(1) if a.ndim > 1 else a
    if m is not None: a = a[m]
    return np.sqrt((a ** 2).mean() + 1e-12)

on = voenv > 0.5
bed = music * 0.95 + amb * 0.85
target = rms(vo, on) / (10 ** (10.5 / 20))
bed_scale = target / (rms(bed, on) + 1e-9)
bed *= bed_scale * 1.35
duck = 1.0 - 0.38 * voenv
fol_scaled = fol * (1.0 - 0.25 * voenv)[:, None] * bed_scale * 0.90
mix = bed * duck[:, None] + fol_scaled + vo
mix = 0.90 * mix + 0.10 * S.room(mix.astype(np.float32), size=0.35, mix=1.0)

out = mix[:N].copy()
fade = int(0.45 * SR)
out[-fade:] *= np.linspace(1.0, 0.0, fade)[:, None] ** 1.5
out /= np.abs(out).max() + 1e-9
out *= 0.65
out = np.stack([limit(out[:, i], 0.92) for i in range(2)], 1)

mix_path = os.path.join(HERE, 'out', 'mix.wav')
sf.write(mix_path, out.astype(np.float32), SR)

# Export exact -14.0 LUFS standalone audio/ep06-scene-03.wav
master_dir = os.path.join(LIB, 'audio')
os.makedirs(master_dir, exist_ok=True)
master_wav = os.path.join(master_dir, 'ep06-scene-03.wav')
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

inst_names = sorted({e[1] for e in sc})
open(os.path.join(HERE, 'out', 'instruments.txt'), 'w').write(str(S.credits(inst_names)))
vr = rms(vo[:N], on[:N])
br = rms((bed * duck[:, None])[:N], on[:N])
print(f"mix.wav {len(out)/SR:.3f}s · voice over bed: {20*np.log10(vr/(br+1e-12)):.1f} dB · instruments: {', '.join(inst_names)}")
print(f"mastered {master_wav} (from input_i={stats['input_i']} LUFS -> -14.0 LUFS)")
