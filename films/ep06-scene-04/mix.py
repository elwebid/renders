"""Original 96 BPM A-minor score, teardown foley, and unaltered 6-take user voiceover mix
for films/ep06-scene-04/ ("Three Layers, All Failed", 80.000 s).

Ensemble strictly follows styles/teardown/STYLE.md §7 (zero piano, zero orchestral strings):
  marimba, vibraphone, vibraphone_bowed, glockenspiel, glass, electric_bass, claves, hihat
  + lean high-passed synth kick.

Writes:
  1. films/ep06-scene-04/out/mix.wav (48 kHz stereo float32, exact 80.000 s)
  2. <LIB>/audio/ep06-scene-04.wav   (48 kHz stereo pcm_s16le, exact 80.000 s, mastered to -14.0 LUFS / <= -1.2 dBTP)
"""
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf
from scipy.ndimage import uniform_filter1d, maximum_filter1d

HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, add, noise, lp, hp, bp, env_exp, t_, norm, compress, limit

S.seed(263204)
TL = json.load(open(os.path.join(HERE, 'timeline.json'), encoding='utf-8'))
EVJ = json.load(open(os.path.join(HERE, 'events.json'), encoding='utf-8'))

DUR = float(TL['DUR'])
BPM = float(TL['BPM'])
BEAT = 60.0 / BPM     # 0.625 s
BAR = 4.0 * BEAT      # 2.500 s
T = TL['T']
TAKES = TL['TAKES']
EV = EVJ['ev']

N = int(round(DUR * SR))
N_PAD = N + SR * 2
rng = np.random.default_rng(20240810)

def buf(): return np.zeros((N_PAD, 2), np.float32)
def b(bar, beat=0.0): return (bar - 1) * BAR + beat * BEAT
def up(p, n): return S.name(S.midi(p) + 12 * n)

def swoosh(d, up_dir=True, lo=320, hi=2600):
    n = max(1, int(d * SR))
    x = rng.standard_normal(n)
    fcs = np.geomspace(lo, hi, 6) if up_dir else np.geomspace(hi, lo, 6)
    pos = np.linspace(0, 5, n)
    y = np.zeros(n)
    for k, fc in enumerate(fcs):
        y += bp(x, fc * 0.72, fc * 1.38, 2) * np.clip(1.0 - np.abs(pos - k), 0.0, 1.0)
    win = np.sin(np.linspace(0, np.pi, n)) ** 0.85
    return (y * win / (np.abs(y * win).max() + 1e-9)).astype(np.float32)

def tick(f0=4800, d=0.032):
    tt = t_(d)
    y = (np.sin(2 * np.pi * f0 * tt) * 0.6 + hp(noise(d), 3000) * 0.4) * np.exp(-tt / 0.006)
    return (y / (np.abs(y).max() + 1e-9)).astype(np.float32)

def clack(f=620, d=0.09):
    tt = t_(d)
    y = (np.sin(2 * np.pi * f * tt) + 0.4 * np.sin(2 * np.pi * f * 2.13 * tt)) * np.exp(-tt / 0.018)
    y += bp(noise(d), f * 1.2, f * 3.5, 2) * np.exp(-tt / 0.009) * 0.6
    return (y / (np.abs(y).max() + 1e-9)).astype(np.float32)

def thud(f0=115, f1=48, d=0.28):
    tt = t_(d)
    f = np.geomspace(f0, f1, len(tt))
    ph = np.cumsum(f) / SR * 2 * np.pi
    y = np.sin(ph) * np.exp(-tt / 0.08) + lp(noise(d), 420) * np.exp(-tt / 0.04) * 0.45
    return (y / (np.abs(y).max() + 1e-9)).astype(np.float32)

def metal_ring(f0=1420, d=0.95):
    tt = t_(d)
    y = (np.sin(2 * np.pi * f0 * tt) + 0.45 * np.sin(2 * np.pi * f0 * 2.71 * tt) + 0.25 * np.sin(2 * np.pi * f0 * 4.18 * tt))
    y *= np.exp(-tt / 0.26)
    return (y / (np.abs(y).max() + 1e-9)).astype(np.float32)

# ================= 1. SCORE (96 BPM, 32 bars, A minor -> unresolved A-E-B fifth) =================
CH = [
    ['A2', 'C3', 'E3', 'G3', 'B3'],  # Am9
    ['F2', 'A2', 'C3', 'E3', 'G3'],  # Fmaj7
    ['D2', 'F2', 'A2', 'C3', 'E3'],  # Dm9
    ['E2', 'A2', 'B2', 'D3', 'E3'],  # E7sus4
]
ROOT = ['A1', 'F1', 'D2', 'E2']
ev = []
kick_t = []

def in_hush(t):
    return (T['hush1'][0] - 0.12 <= t <= T['hush1'][1] + 0.02) or (T['hush2'][0] - 0.12 <= t <= T['hush2'][1] + 0.02) or (T['drop0'] <= t < T['impact'] - 0.02)

for bar in range(1, 33):
    t0 = b(bar)
    c = CH[(bar - 1) % 4]
    r = ROOT[(bar - 1) % 4]

    # S1: Open (bars 1-2, 0.0..5.0): soft marimba 8ths + bowed vibraphone
    if bar <= 2:
        for i in range(8):
            tk = t0 + i * BEAT / 2
            if tk < T['lift0']:
                ev.append((tk, 'marimba', up(c[(i * 2) % 5], 1), 0.42, 0.34 + 0.07 * (i % 2 == 0), -0.25 + 0.5 * (i % 2), 1.3))
        if bar == 1:
            ev.append((t0, 'vibraphone_bowed', 'A3', 4.2, 0.34, 0.0, 0.85))

    # S2: Lift & strikes (bars 2 beat 3 .. bar 5, 4.2..11.2): full teardown pulse
    if 2 <= bar <= 5:
        for i in range(16):
            tk = t0 + i * BEAT / 4
            if tk < T['lift0'] or tk >= T['rise0']:
                continue
            p = up(c[[0, 2, 4, 2, 1, 3, 4, 3][i % 8]], 1 + (i % 8 == 2))
            ev.append((tk, 'marimba', p, 0.28, 0.38 + 0.16 * (i % 4 == 0), [-0.35, 0.35][i % 2], 0.82))
            ev.append((tk, 'hihat', 'closed', None, 0.22 + 0.12 * (i % 2 == 0), -0.28, 0.30))
        for k in (0, 1.5, 2, 3, 3.5):
            tk = t0 + k * BEAT
            if T['lift0'] <= tk < T['rise0']:
                ev.append((tk, 'electric_bass', r, BEAT * 0.85, 0.65, 0.0, 0.92))
        for k in (0, 2):
            tk = t0 + k * BEAT
            if T['lift0'] <= tk < T['rise0']:
                kick_t.append((tk, 0.82))
        for k in (1, 3):
            tk = t0 + k * BEAT
            if T['lift0'] <= tk < T['rise0']:
                ev.append((tk, 'claves', None, None, 0.45, 0.2, 0.45))

    # S3-S5: Electronics & radar arch (bars 5..14, 11.2..35.0): pedal hat 8ths, bass, glass motif
    if 5 <= bar <= 14:
        for j, p in enumerate(c[1:4]):
            tk = t0 + j * 0.04
            if T['rise0'] <= tk < 34.8:
                ev.append((tk, 'vibraphone_bowed', up(p, 1), BAR * 0.98, 0.34, -0.35 + 0.35 * j, 0.65))
        for k in range(8):
            tk = t0 + k * BEAT / 2
            if T['rise0'] <= tk < 34.8:
                ev.append((tk, 'hihat', 'pedal', None, 0.18 + 0.06 * (k % 2 == 0), 0.32, 0.20))
        for k in (0, 2.5):
            tk = t0 + k * BEAT
            if T['rise0'] <= tk < 34.8:
                ev.append((tk, 'electric_bass', r, BEAT * 1.1, 0.56, 0.0, 0.82))
        for k, idx in [(0, 4), (1.5, 2), (2.5, 3)]:
            tk = t0 + k * BEAT
            if T['rise0'] <= tk < 34.8:
                ev.append((tk, 'glass', up(c[idx], 2 if idx < 3 else 1), 1.1, 0.34, 0.28 - 0.25 * (k / 3), 0.48))

    # S6: Reflector & NOAA uncertainty (bars 15..19, 35.0..46.3): thin bowed + sparse bass
    if 15 <= bar <= 19:
        if t0 < T['hush1'][0] - 0.6:
            ev.append((t0, 'vibraphone_bowed', up(c[2], 1), min(BAR, T['hush1'][0] - t0 - 0.1), 0.32, -0.2, 0.68))
            ev.append((t0 + 1.5 * BEAT, 'glass', up(c[4], 1), 1.2, 0.28, 0.25, 0.42))
            if t0 + 0.2 < T['hush1'][0] - 1.0:
                ev.append((t0, 'electric_bass', r, 1.1, 0.45, 0.0, 0.72))

    # S7: Silent motor & missing horn (bars 20..24, 48.9..58.3): BOWED VIBRAPHONE ONLY (silence is the subject!)
    if 20 <= bar <= 24:
        for p, pan in [(up(c[1], 1), -0.25), (up(c[3], 1), 0.25)]:
            tk = max(t0, T['hush1'][1] + 0.08)
            if tk < 58.0:
                dur = min(BAR * 0.96, 58.3 - tk)
                if dur > 0.3:
                    ev.append((tk, 'vibraphone_bowed', p, dur, 0.30, pan, 0.62))

    # S8-S9: IPS pods reveal & rising pulse to impact (bars 24..26, 58.3..63.15)
    if 24 <= bar <= 26:
        for i in range(8):
            tk = t0 + i * BEAT / 2
            if 58.3 <= tk < T['drop0']:
                kick_t.append((tk, 0.65 + 0.45 * ((tk - 58.3) / 4.5)))
                if i % 2 == 0:
                    ev.append((tk, 'electric_bass', 'A1' if i < 4 else 'E2', BEAT * 0.85, 0.72, 0.0, 0.95))
                    ev.append((tk, 'marimba', up(CH[0][i % 5], 1), 0.25, 0.40, 0.3 * (1 if i % 4 else -1), 0.78))

    # S10: Evidence 1 (fig07, 63.15..70.9): low bowed vibraphone + sparse bass
    if 26 <= bar <= 29:
        tk = max(t0, T['impact'] + 0.25)
        if tk < T['hush2'][0] - 0.5:
            ev.append((tk, 'vibraphone_bowed', 'A3', min(BAR, T['hush2'][0] - tk - 0.1), 0.34, -0.2, 0.72))
            ev.append((tk, 'vibraphone_bowed', 'E4', min(BAR, T['hush2'][0] - tk - 0.1), 0.28, 0.2, 0.62))
            ev.append((tk, 'electric_bass', 'A1', 1.4, 0.52, 0.0, 0.78))

# Glockenspiel cue pings on key reveals
for gt, gp, gv in [
    (T['aisLbl'][0] + 0.08, 'E5', 0.42),
    (T['slotLbl'][0] + 0.06, 'C5', 0.36),
    (T['radarLbl'][0] + 0.06, 'B4', 0.36),
    (T['reflLbl'][0] + 0.06, 'A4', 0.36),
    (T['query'][0] + 0.04, 'E6', 0.30),
    (T['hornLbl'][0] + 0.05, 'F5', 0.32),
    (T['totalLbl'][0] + 0.12, 'A5', 0.38),
]:
    if not in_hush(gt):
        ev.append((gt, 'glockenspiel', gp, 1.3, gv, 0.22, 0.46))

# S12: Unresolved open fifth tail (73.65 -> 80.00): A3 + E4 + B4 bowed vibraphone + glockenspiel answer
tq = T['hush2'][1] + 0.05
ev.append((tq, 'vibraphone_bowed', 'A3', 5.9, 0.38, -0.25, 0.85))
ev.append((tq + 0.08, 'vibraphone_bowed', 'E4', 5.8, 0.34, 0.25, 0.78))
ev.append((tq + 0.25, 'vibraphone_bowed', 'B4', 5.5, 0.28, 0.0, 0.68))
ev.append((tq + 0.10, 'electric_bass', 'A1', 2.8, 0.55, 0.0, 0.72))
for dt, gp in [(1.4, 'E6'), (2.65, 'B5'), (3.85, 'E5')]:
    ev.append((tq + dt, 'glockenspiel', gp, 1.8, 0.28, 0.25, 0.38))

music = S.render(ev, dur=N_PAD / SR, master=False)[:N_PAD]
music = S.room(music.astype(np.float32), size=0.38, mix=0.20)

# Lean synthesized kick (high-passed cleanly so 20-60 Hz stays well below full band)
pulse = buf()
for kt, g in kick_t:
    tt = t_(0.19)
    f = np.geomspace(135, 52, len(tt))
    k = np.sin(np.cumsum(f) / SR * 2 * np.pi) * np.exp(-tt / 0.055)
    k = hp(k, 46, 2)
    add(pulse, (k / (np.abs(k).max() + 1e-9)) * 0.42 * g, kt, 1.0, 0.0)

# Enforce two genuine near-silences + brief pre-impact dropout
def gate(a, z, fade=0.14):
    g = np.ones(N_PAD, np.float32)
    i0, i1, fd = int(a * SR), int(z * SR), int(fade * SR)
    g[i0:i1] = 0.0
    if i0 > 0:
        g[max(0, i0 - fd):i0] *= np.linspace(1.0, 0.0, min(fd, i0))
    if i1 < N_PAD:
        g[i1:min(N_PAD, i1 + fd)] *= np.linspace(0.0, 1.0, min(fd, N_PAD - i1))
    return g[:, None]

sil = (
    gate(T['hush1'][0], T['hush1'][1], 0.16)
    * gate(T['hush2'][0], T['hush2'][1], 0.16)
    * gate(T['drop0'], T['impact'] - 0.02, 0.08)
)
mus = (music * 0.88 + pulse) * sil
for c in range(2):
    mus[:, c] = hp(mus[:, c], 48, 3)

# Subtle vocal-band dip (300 Hz - 3.6 kHz) for crisp narration intelligibility
for c in range(2):
    mus[:, c] -= bp(mus[:, c], 300, 3600, 2) * 0.36

# ================= 2. PROCEDURAL FOLEY (driven by events.json) =================
fol = buf()
for e in EV:
    t, ty = e['t'], e['type']
    pan = float(e.get('pan', 0.0))
    d = max(0.05, float(e.get('d', 0.25)))
    v = float(e.get('v', 1.0))

    if ty == 'air':
        add(fol, swoosh(d, True, 260, 1200) * 0.045, t, 1.0, pan)
    elif ty == 'lift':
        add(fol, swoosh(d, True, 340, 2400) * 0.11, t, 1.0, pan)
    elif ty == 'close':
        add(fol, swoosh(d, False, 300, 2200) * 0.13, t, 1.0, pan)
    elif ty == 'whoosh':
        add(fol, swoosh(d, True, 240, 1800) * 0.09, t, 1.0, pan)
    elif ty == 'clack':
        add(fol, clack(720, 0.085) * 0.14 * v, t, 1.0, pan)
    elif ty == 'seat':
        add(fol, clack(440, 0.10) * 0.16 * v, t, 1.0, pan)
        add(fol, thud(110, 52, 0.14) * 0.10 * v, t, 1.0, pan)
    elif ty == 'ring':
        add(fol, metal_ring(1560, 0.85) * 0.06, t, 1.0, pan)
    elif ty == 'tick':
        add(fol, tick(5200, 0.03) * 0.075, t, 1.0, pan)
    elif ty == 'strike':
        add(fol, tick(3600, 0.045) * 0.11, t, 1.0, pan)
        add(fol, thud(150, 68, 0.10) * 0.08, t, 1.0, pan)
    elif ty == 'fail':
        add(fol, tick(2900, 0.04) * 0.10, t, 1.0, pan)
        add(fol, tick(2100, 0.05) * 0.08, t + 0.09, 1.0, pan)
    elif ty == 'chirp':
        tt = t_(0.08)
        ch = np.sin(2 * np.pi * 2460 * tt) * np.exp(-tt / 0.025)
        add(fol, ch * 0.038 * v, t, 1.0, pan)
    elif ty == 'hinge':
        # Mechanical pivot friction sweep + creak modulation
        tt = t_(d)
        mod = 0.55 + 0.45 * np.sin(2 * np.pi * 6.5 * tt)
        y = bp(noise(d), 380, 1450, 2) * mod * np.sin(np.linspace(0, np.pi, len(tt))) ** 0.7
        add(fol, (y / (np.abs(y).max() + 1e-9)) * 0.11, t, 1.0, pan)
    elif ty == 'thud':
        add(fol, thud(120, 48, 0.30) * 0.24, t, 1.0, pan)
    elif ty == 'sweep':
        # Panning radar sweep air
        y = swoosh(d, True, 450, 2800) * 0.09
        n = len(y)
        p = np.linspace(pan, float(e.get('pan1', -pan)), n)
        th = (p + 1.0) * np.pi * 0.25
        i0 = int(t * SR)
        seg_n = min(n, N_PAD - i0)
        fol[i0:i0 + seg_n, 0] += y[:seg_n] * np.cos(th[:seg_n]) * 1.414
        fol[i0:i0 + seg_n, 1] += y[:seg_n] * np.sin(th[:seg_n]) * 1.414
    elif ty == 'ping':
        tt = t_(0.55)
        y = np.sin(2 * np.pi * 1320 * tt) * np.exp(-tt / 0.18)
        add(fol, y * 0.055, t, 1.0, pan)
    elif ty == 'hum':
        # Very faint 120 Hz brushless electric motor hum fading away into silence
        tt = t_(d)
        y = (np.sin(2 * np.pi * 120 * tt) + 0.25 * np.sin(2 * np.pi * 240 * tt))
        y *= np.exp(-tt / 1.1) * np.minimum(1.0, tt / 0.12)
        add(fol, y * 0.042, t, 1.0, pan)
    elif ty == 'approach':
        # J-cut rising bronze propeller cavitation wash leading directly to 63.15 s impact
        tt = t_(d)
        env = (tt / d) ** 1.9
        y = bp(noise(d), 140, 1100, 2) * env
        y += np.sin(2 * np.pi * (68 + 52 * tt / d) * tt) * 0.28 * env
        add(fol, (y / (np.abs(y).max() + 1e-9)) * 0.22, t, 1.0, pan)
    elif ty == 'impact':
        # Climax: fiberglass composite crack + deep structural split thud + L-cut ring-out
        tt = t_(1.8)
        crack = bp(noise(0.32), 900, 5200, 2) * np.exp(-t_(0.32) / 0.045)
        crack2 = bp(noise(0.55), 400, 2600, 2) * np.exp(-t_(0.55) / 0.12)
        boom = thud(160, 44, 0.85)
        ring = metal_ring(520, 1.6) * 0.25
        add(fol, crack * 0.42, t, 1.0, 0.0)
        add(fol, crack2 * 0.30, t + 0.04, 1.0, 0.15)
        add(fol, boom * 0.56, t, 1.0, 0.0)
        add(fol, ring * 0.22, t + 0.02, 1.0, -0.1)
    elif ty == 'photo':
        # Clean archival exhibit plate shutter lock
        add(fol, tick(3800, 0.03) * 0.13, t, 1.0, pan)
        add(fol, clack(520, 0.06) * 0.09, t + 0.035, 1.0, pan)

for c in range(2):
    fol[:, c] = hp(fol[:, c], 38, 2)

# Subtle warm studio room tone (stays gently alive during both near-silences!)
raw_bed = lp(hp(rng.standard_normal(N_PAD), 110, 2), 680, 2)
raw_bed = raw_bed / (np.abs(raw_bed).max() + 1e-9)
bed_stereo = np.stack([raw_bed, np.roll(raw_bed, 2400)], 1) * 0.014

# ================= 3. UNALTERED 6-TAKE USER VOICEOVER =================
user_mp3 = os.path.join(HERE, 'voice', 'user_vo.mp3')
user_wav = os.path.join(HERE, 'out', 'user_vo_48k.wav')
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
subprocess.run(
    ['ffmpeg', '-v', 'error', '-y', '-i', user_mp3, '-ar', str(SR), '-ac', '1', '-c:a', 'pcm_f32le', user_wav],
    check=True
)
x, sr = sf.read(user_wav, dtype='float32')
assert sr == SR
x = hp(x, 80, 2)
x = compress(x / (np.abs(x).max() + 1e-9) * 0.90, thr=0.22, ratio=2.6)

voice = buf()
fade_n = int(0.030 * SR) # 30 ms raised-cosine fades at verified -88 dBFS silence cuts
for tk in TAKES:
    i0 = int(round(tk['src0'] * SR))
    i1 = min(len(x), int(round(tk['src1'] * SR)))
    seg_x = x[i0:i1].copy()
    if len(seg_x) > 2 * fade_n:
        w = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, fade_n, dtype=np.float32))
        seg_x[:fade_n] *= w
        seg_x[-fade_n:] *= w[::-1]
    at = tk['src0'] + tk['off']
    add(voice, seg_x, at, 0.72, 0.0)

# Speech activity envelope for smooth music ducking
venv = np.abs(voice).mean(1)
venv = uniform_filter1d(maximum_filter1d(venv, int(0.24 * SR)), int(0.22 * SR))
duck = 1.0 - 0.52 * np.clip(venv / (venv.max() + 1e-9) * 4.2, 0.0, 1.0)

# ================= 4. BALANCE, MIX & TWO-PASS LOUDNORM (-14.0 LUFS) =================
def rms(a): return float(np.sqrt(np.mean(a ** 2)) + 1e-12)

mus_ducked = mus * duck[:, None] * 0.85
fol_mix = fol * (1.0 - 0.22 * np.clip(venv / (venv.max() + 1e-9) * 4.0, 0.0, 1.0))[:, None] * 0.92
mix = voice + mus_ducked + fol_mix + bed_stereo
mix = mix[:N].copy()
tail = int(0.65 * SR)
mix[-tail:] *= np.linspace(1.0, 0.0, tail)[:, None] ** 1.8
for c in range(2):
    mix[:, c] = limit(mix[:, c], 0.92)

mix_path = os.path.join(HERE, 'out', 'mix.wav')
sf.write(mix_path, mix, SR, subtype='PCM_24')

# Two-pass loudnorm -> exact -14.0 LUFS / <= -1.2 dBTP standalone audio/ep06-scene-04.wav
master_dir = os.path.join(LIB, 'audio')
os.makedirs(master_dir, exist_ok=True)
master_wav = os.path.join(master_dir, 'ep06-scene-04.wav')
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

inst_names = sorted({e[1] for e in ev})
open(os.path.join(HERE, 'out', 'instruments.txt'), 'w').write('\n'.join(S.credits(inst_names)))

v_on = venv[:N] > venv.max() * 0.06
vr = rms(voice[:N][v_on])
br = rms(mus_ducked[:N][v_on] + bed_stereo[:N][v_on])
low = lp(mix.mean(1), 60, 4)
print(f"mix.wav {len(mix)/SR:.3f}s · voice over bed: {20*np.log10(vr/br):.1f} dB · 20-60 Hz vs full: {20*np.log10(rms(low)/rms(mix.mean(1))):.1f} dB")
print(f"instruments: {', '.join(inst_names)}")
print(f"mastered {master_wav} (input_i={stats['input_i']} LUFS -> -14.0 LUFS)")
