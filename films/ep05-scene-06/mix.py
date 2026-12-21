"""Score, foley, beds and voice for Three Links · Four Closed Reports (ep05-scene-06) -> out/mix.wav.
Reads out/timeline.json and voice/out/*.wav.
Score: 80 BPM, 4/4 (20 bars = 60.000 s exact), C minor -> C Dorian / open C5 resolution.
Instruments (all CC0 1.0, already installed):
  VSCO 2 CE: upright, cellos, violas, violins, contrabass, timpani, harp
  VCSL:      vibraphone_bowed, vibraphone, woodblock, sus_cymbal
  FreePats:  glass
"""
import sys, os, json
import numpy as np, soundfile as sf, soxr
from scipy.signal import butter, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, add, noise, bp, lp, hp, env_exp, t_, norm, compress, clack, whoosh, thump, brown, limit

TL = json.load(open(os.path.join(HERE, 'out', 'timeline.json')))
HIT, BEAT, DUR = TL['hit'], TL['beat'], TL['dur']
N = int((DUR + 0.5) * SR)
S.seed(2026)
st = lambda: np.zeros((N, 2), np.float32)
music, foley, beds, voice = st(), st(), st(), st()
b = lambda n: n * BEAT
tt = np.arange(N) / SR


def seg(t, a, c):
    return np.clip((t - a) / max(1e-6, c - a), 0.0, 1.0)


# ---------------- score (80 BPM, C minor -> open C5 resolution) ----------------
EV = []


def P(t, pitch, dur, vel, pan=0.0, inst='upright', gain=1.0):
    EV.append((t, inst, pitch, dur, vel, pan, gain))


CH = {
    'Cm': ['C3', 'G3', 'D4', 'Eb4'],
    'Cm9': ['C3', 'G3', 'Bb3', 'D4', 'Eb4'],
    'Ab': ['Ab2', 'Eb3', 'G3', 'C4'],
    'Fm': ['F3', 'Ab3', 'C4', 'Eb4'],
    'G7': ['G2', 'D3', 'F3', 'B3'],
    'Gm': ['G3', 'Bb3', 'D4', 'G4'],
    'C5': ['C3', 'G3', 'C4', 'D4', 'G4'],
}
ORDER = [0, 1, 2, 3, 2, 1, 0, 2]


def arp(t0, ch, bars=1, vel=0.34, pan=-0.12, step=0.5, gain=1.0):
    notes = CH[ch]
    count = int(round(bars * 4 / step))
    for i in range(count):
        n = notes[ORDER[i % len(ORDER)] % len(notes)]
        accent = 1.08 if i % 4 == 0 else 0.90
        P(t0 + i * b(step), n, b(step) * 1.5, vel * accent, pan + 0.12 * ((i % 2) * 2 - 1), 'upright', gain)


# A. Opening lift & quad matrix reveal (0.0 -> 13.5 s, bars 0..4.5)
P(HIT['lift0'], 'G5', 3.0, 0.42, 0.15, 'glass', 0.72)
P(HIT['lift0'], 'C5', 3.4, 0.36, -0.15, 'vibraphone_bowed', 0.65)
P(b(2), 'C3', 3.2, 0.38, -0.1, 'upright', 0.9)
for i in range(4):
    P(HIT['tags'] + i * b(1), ['G4', 'Bb4', 'C5', 'D5'][i], b(1.4), 0.30, -0.3 + 0.2 * i, 'glass', 0.48)
arp(b(4), 'Cm', 1.0, 0.28, -0.15, 0.5)
arp(b(8), 'Ab', 1.0, 0.28, 0.10, 0.5)
arp(b(12), 'Fm', 1.0, 0.30, -0.05, 0.5)
P(HIT['rails'], 'G3', 2.8, 0.30, 0.25, 'harp', 0.55)
P(HIT['rails'], 'D4', 2.8, 0.28, -0.25, 'harp', 0.52)
for i, tb in enumerate([HIT['flawRows'], HIT['flawRows'] + b(1.5), HIT['flawRows'] + b(3)]):
    P(tb, ['C4', 'Eb4', 'G4'][i], b(1.2), 0.26, -0.15 + 0.15 * i, 'vibraphone', 0.45)

# B. Flaw 01 Untested Reality dive & Row-1 sweep (13.5 -> 25.5 s, bars 4.5..8.5)
# J-cut cellos swell ahead of Dive 1
EV.append(dict(t=b(18), inst='cellos', pitch='C3', dur=b(8), vel=0.34, pan=-0.28, attack=1.4, release=0.4))
arp(b(19), 'Cm', 1.0, 0.32, -0.15, 0.5)
arp(b(23), 'Ab', 1.0, 0.32, 0.12, 0.5)
arp(b(27), 'Fm', 1.0, 0.34, -0.08, 0.5)
P(HIT['lit1a'], 'Eb4', 2.0, 0.34, 0.2, 'vibraphone_bowed', 0.55)
P(HIT['lit1b'], 'G4', 2.0, 0.34, -0.2, 'vibraphone_bowed', 0.55)
# Subtle rhythmic woodblock audit ticks on Row 1 checkmarks
for i, k in enumerate(('r1c1', 'r1c2', 'r1c3', 'r1c4')):
    P(HIT[k], ['a', 'b', 'a', 'c'][i], 0.22, 0.34 + 0.03 * i, -0.3 + 0.2 * i, 'woodblock', 0.38)
    P(HIT[k], ['C4', 'Eb4', 'G4', 'C5'][i], b(0.9), 0.28, -0.3 + 0.2 * i, 'upright', 0.72)
P(HIT['r1Lock'], 'C5', 1.8, 0.42, 0.2, 'glass', 0.62)

# C. Flaw 02 Silent Defect dive & Row-2 sweep (25.5 -> 31.5 s, bars 8.5..10.5)
arp(b(34), 'Gm', 1.0, 0.35, -0.15, 0.5)
EV.append(dict(t=HIT['dev2'], inst='violas', pitch='G3', dur=b(6), vel=0.34, pan=0.25, attack=0.9, release=0.3))
P(HIT['dev2'], 'Bb4', 2.4, 0.40, 0.2, 'vibraphone_bowed', 0.72)
arp(b(38), 'Cm', 1.0, 0.36, 0.05, 0.5)
for i, k in enumerate(('r2c1', 'r2c2', 'r2c3', 'r2c4')):
    P(HIT[k], ['b', 'a', 'b', 'c'][i], 0.22, 0.36 + 0.03 * i, -0.3 + 0.2 * i, 'woodblock', 0.40)
    P(HIT[k], ['D4', 'F4', 'G4', 'D5'][i], b(0.9), 0.30, -0.3 + 0.2 * i, 'upright', 0.75)

# D. Flaw 03 Broken Feedback dive & build (31.5 -> 41.4 s, bars 10.5..13.8)
EV.append(dict(t=HIT['drop3'], inst='cellos', pitch='C3', dur=HIT['hush1'] - HIT['drop3'], vel=0.40, pan=-0.32, attack=0.9, release=0.06))
EV.append(dict(t=HIT['dev3'], inst='violas', pitch='Bb3', dur=HIT['hush1'] - HIT['dev3'], vel=0.36, pan=0.28, attack=0.9, release=0.06))
EV.append(dict(t=HIT['dive3'], inst='violins', pitch='Eb4', dur=HIT['hush1'] - HIT['dive3'], vel=0.34, pan=0.35, attack=1.2, release=0.06))
P(HIT['dev3'], 'C5', 2.6, 0.42, -0.2, 'vibraphone_bowed', 0.72)
# Tighter rhythmic drive up into hush1
for step_i in range(18):
    t_n = b(44) + step_i * b(0.5)
    if t_n >= HIT['hush1'] - 0.05:
        break
    notes_run = ['C3', 'G3', 'Ab3', 'Eb4', 'G3', 'C4', 'Bb3', 'Eb4']
    P(t_n, notes_run[step_i % len(notes_run)], b(0.65), 0.31 + 0.008 * step_i, 0.16 * ((step_i % 2) * 2 - 1), 'upright', 0.85)
for i, k in enumerate(('r3c1', 'r3c2', 'r3c3', 'r3c4')):
    if HIT[k] < HIT['hush1'] - 0.05:
        P(HIT[k], ['Eb4', 'G4', 'Bb4', 'C5'][i], b(0.6), 0.34, -0.3 + 0.2 * i, 'glass', 0.45)

# E. Near-Silence #1 (41.40 -> 42.00 s) -> FULL 12/12 CONVERGENCE CHORD (42.000 s)
L = HIT['fullLock']
for p in ['C2', 'G2', 'C3', 'Eb3', 'G3', 'C4', 'Eb4', 'G4']:
    P(L, p, 3.6, 0.60, 0.0, 'upright', 1.0)
for pitch, inst, pan, v in [
    ('C2', 'contrabass', 0.0, 0.50),
    ('C3', 'cellos', -0.30, 0.54),
    ('G3', 'violas', -0.10, 0.48),
    ('Eb4', 'violins', 0.25, 0.48),
    ('G4', 'violins', 0.40, 0.42),
]:
    EV.append(dict(t=L, inst=inst, pitch=pitch, dur=3.5, vel=v, pan=pan, attack=0.04, release=0.9))
P(L, 'C3', 2.4, 0.52, 0.0, 'timpani', 0.58)
P(L, 'C6', 2.8, 0.50, 0.2, 'glass', 0.72)
P(L, 'hit', None, 0.26, 0.0, 'sus_cymbal', 0.36)

# F. Approach to Signature Break (45.0 -> 48.75 s) — taut suspended pedal
for i in range(8):
    t_n = b(60) + i * b(0.5)
    if t_n >= HIT['hush2'] - 0.05:
        break
    P(t_n, ['G3', 'D4', 'Eb4', 'G4'][i % 4], b(0.7), 0.28, -0.15 + 0.1 * (i % 4), 'upright', 0.78)
EV.append(dict(t=b(60), inst='cellos', pitch='G2', dur=HIT['hush2'] - b(60), vel=0.32, pan=-0.25, attack=0.6, release=0.06))

# G. Near-Silence #2 (48.75 -> 49.50 s) -> BREAK ANY ONE LINK -> OPEN C5 / C-add9 RESOLUTION (49.500 s)
BR = HIT['breakLink']
for p in ['C2', 'G2', 'C3', 'D4', 'G4', 'C5']:
    P(BR, p, 4.8, 0.56, 0.0, 'upright', 0.96)
for p, delay in [('C4', 0.00), ('G4', 0.06), ('D5', 0.12), ('G5', 0.18)]:
    P(BR + delay, p, 4.5, 0.44, -0.25 + delay * 2.5, 'harp', 0.80)
for pitch, inst, pan, v in [
    ('C3', 'cellos', -0.28, 0.46),
    ('G3', 'violas', -0.08, 0.42),
    ('D4', 'violins', 0.22, 0.40),
    ('G4', 'violins', 0.35, 0.36),
]:
    EV.append(dict(t=BR, inst=inst, pitch=pitch, dur=6.0, vel=v, pan=pan, attack=0.08, release=2.2))
P(BR, 'C6', 4.5, 0.54, 0.22, 'glass', 0.78)
P(BR, 'G5', 6.0, 0.46, -0.20, 'vibraphone_bowed', 0.72)

# H. Closing dim-down & quiet final cadence (54.0 -> 60.0 s)
P(HIT['endCard'], 'G3', 4.8, 0.34, -0.1, 'upright', 0.85)
P(HIT['endCard'], 'C4', 4.8, 0.32, 0.1, 'upright', 0.85)
P(HIT['endCard'] + b(1), 'D4', 4.0, 0.28, 0.18, 'harp', 0.60)
P(HIT['endCard'] + b(2), 'C5', 4.2, 0.32, -0.12, 'glass', 0.58)
EV.append(dict(t=HIT['endCard'], inst='cellos', pitch='C3', dur=5.2, vel=0.28, pan=-0.2, attack=0.4, release=2.2))

mus = S.render(EV, dur=DUR + 0.5, master=False)
mus = mus[:N] if len(mus) >= N else np.pad(mus, ((0, N - len(mus)), (0, 0)))
mus = S.room(mus, size=0.52, mix=0.22)

# Hard gates for BOTH Near-Silence #1 and Near-Silence #2
gate = np.ones(N, dtype=np.float32)
for a, c in [(HIT['hush1'], HIT['fullLock'] - 0.01), (HIT['hush2'], HIT['breakLink'] - 0.01)]:
    gate *= 1.0 - (seg(tt, a, a + 0.08) * (1.0 - seg(tt, c, c + 0.005)))
music += (mus * gate[:, None]).astype(np.float32)


# ---------------- foley ----------------
def glass_tap(v=1.0, pitch=1.0):
    d = 0.48
    x = clack(1.55 * pitch, v)
    x = np.pad(x, (0, max(0, int(d * SR) - len(x))))[:int(d * SR)]
    ring_ = sum(
        a * np.sin(2 * np.pi * f * pitch * t_(d)) * env_exp(d, tau)
        for f, a, tau in [(3120, 0.24, 0.09), (5180, 0.14, 0.05), (1850, 0.12, 0.12)]
    )
    return norm(x * 0.8 + ring_ * 0.5) * v


def paper(d=0.45, v=1.0):
    x = bp(noise(d), 1700, 6800) * np.sin(np.pi * np.linspace(0, 1, int(round(d * SR)))) ** 1.4
    return norm(x) * v


def audit_tick(v=1.0, pitch=1.0):
    d = 0.06
    x = (
        bp(noise(d), 2600, 9200) * env_exp(d, 0.003)
        + np.sin(2 * np.pi * 1980 * pitch * t_(d)) * env_exp(d, 0.008) * 0.45
    )
    return norm(x) * v


def shear_snap(v=1.0):
    d = 0.34
    t_arr = t_(d)
    pen_s = bp(noise(d), 2400, 7600) * env_exp(d, 0.028)
    crack = hp(noise(d), 1600) * env_exp(d, 0.004) * 1.15
    chime = np.sin(2 * np.pi * 2637 * t_arr) * env_exp(d, 0.09) * 0.30
    return norm(pen_s * 0.65 + crack * 0.85 + chime) * v


def swell(d=0.8, v=1.0):
    x = lp(noise(d), 880) * np.linspace(0, 1, int(round(d * SR))) ** 2.0
    return norm(x) * v


# Opening lift & card snaps
add(foley, glass_tap(0.65, 1.2), HIT['lift0'], 0.38, 0.0)
add(foley, whoosh(0.45, 0.55), HIT['lift0'], 0.25, 0.0)
for i in range(4):
    add(foley, audit_tick(0.75, 0.92 + 0.08 * i), HIT['tags'] + i * b(1), 0.28, -0.45 + 0.30 * i)
add(foley, paper(0.75, 0.7), HIT['rails'], 0.24, 0.0)
for i, tb in enumerate([HIT['flawRows'], HIT['flawRows'] + b(1.5), HIT['flawRows'] + b(3)]):
    add(foley, audit_tick(0.65, 0.95 + 0.06 * i), tb, 0.22, -0.3)

# Loupe drops & lifts
for k in ('drop1', 'drop2', 'drop3', 'drop4'):
    add(foley, glass_tap(1.0, 1.0), HIT[k] - 0.015, 0.58, 0.05)
for k in ('rise1', 'rise2', 'rise3', 'lift4'):
    add(foley, glass_tap(0.5, 1.22), HIT[k], 0.24, 0.05)
    add(foley, whoosh(0.42, 0.55), HIT[k], 0.22, -0.15)

# Lit lines & optical develops
for k in ('lit1a', 'lit1b', 'lit2', 'lit3a', 'lit3b'):
    add(foley, paper(0.95, 0.78), HIT[k], 0.24, 0.15)
for k in ('dev2', 'dev3'):
    add(foley, swell(0.78, 0.88), HIT[k] - 0.04, 0.36, 0.0)

# 12 Checkmark badge audit ticks (rising slight pitch across rows)
for r_idx, row_keys in enumerate([
    ('r1c1', 'r1c2', 'r1c3', 'r1c4'),
    ('r2c1', 'r2c2', 'r2c3', 'r2c4'),
    ('r3c1', 'r3c2', 'r3c3', 'r3c4'),
]):
    for c_idx, k in enumerate(row_keys):
        add(foley, audit_tick(0.95, 0.90 + r_idx * 0.12 + c_idx * 0.06), HIT[k], 0.34, -0.45 + 0.30 * c_idx)
add(foley, glass_tap(0.6, 1.35), HIT['r1Lock'], 0.24, 0.35)

# 12/12 lock thud & signature shear break snap
add(foley, thump(1.0, 0.9), HIT['fullLock'], 0.42, 0.0)
add(foley, shear_snap(1.0), HIT['breakLink'], 0.65, 0.0)
for i, pan in enumerate([-0.45, -0.15, 0.15, 0.45]):
    add(foley, audit_tick(0.65, 0.78 - 0.04 * i), HIT['breakLink'] + 0.16 + 0.10 * i, 0.24, pan)


# ---------------- beds ----------------
# Light-table 100 Hz fluorescent ballast hum + gentle tube shimmer (dims with table light)
hum = sum(
    a * np.sin(2 * np.pi * f * tt + p)
    for f, a, p in [(100, 0.50, 0.0), (200, 0.32, 0.8), (300, 0.18, 1.7), (400, 0.10, 2.5), (1200, 0.025, 0.0)]
)
hum = hum * (1.0 + 0.08 * np.sin(2 * np.pi * 0.65 * tt)) + bp(noise(DUR + 0.5)[:N], 3000, 8000) * 0.04
dim_env = 1.0 - 0.42 * seg(tt, HIT['dimDown'], DUR - 0.5)
beds[:, 0] += (hum * dim_env * 0.048).astype(np.float32)
beds[:, 1] += (hum * dim_env * 0.048).astype(np.float32)

# Subtle nocturnal bridge-room air during Dive 3 (L-cuts gently past rise3)
bridge_env = seg(tt, HIT['dev3'] - 0.3, HIT['dev3'] + 0.5) * (1.0 - seg(tt, HIT['rise3'] + 0.1, HIT['rise3'] + 1.5))
air = lp(brown(DUR + 0.5)[:N], 420) * bridge_env
beds[:, 0] += (norm(air) * 0.10).astype(np.float32)
beds[:, 1] += (np.roll(norm(air), 750) * 0.10).astype(np.float32)


# ---------------- voice ----------------
for v in TL['voice']:
    x, sr = sf.read(os.path.join(HERE, 'voice', 'out', v['id'] + '.wav'), dtype='float32')
    if x.ndim > 1:
        x = x.mean(1)
    x = soxr.resample(x, sr, SR)
    x = compress(x / max(1e-6, np.abs(x).max()) * 0.90, thr=0.22, ratio=3.0)
    x = hp(x, 70)
    add(voice, x.astype(np.float32), v['t'], 1.0, 0.0)


# ---------------- mix ----------------
def rms(x):
    return float(np.sqrt(np.mean(x ** 2)) + 1e-12)


vo = voice.mean(1)
env = np.convolve((np.abs(vo) > 0.02).astype(np.float32), np.ones(int(0.25 * SR)) / (0.25 * SR), 'same')
env = np.clip(env * 3.0, 0.0, 1.0)
duck = 1.0 - 0.45 * env

vr = rms(voice[np.abs(voice).max(1) > 0.01])
mr = rms(music[np.abs(music).max(1) > 0.005])
music *= (vr / mr) * 10 ** (-11.0 / 20.0)
music *= duck[:, None].astype(np.float32)
foley *= (vr / max(rms(foley[np.abs(foley).max(1) > 0.01]), 1e-6)) * 10 ** (-9.0 / 20.0)
beds *= (vr / max(rms(beds[np.abs(beds).max(1) > 0.002]), 1e-6)) * 10 ** (-24.0 / 20.0)

hpf = butter(4, 38, 'high', fs=SR, output='sos')
for x in (music, foley, beds):
    x[:] = sosfilt(hpf, x, axis=0)

mix = music + foley + beds + voice
pk0 = float(np.abs(mix).max())
vr_lvl = rms(mix)
ceil = min(pk0, vr_lvl * 10 ** (11.5 / 20.0))
mix = np.stack([limit(mix[:, 0], ceil), limit(mix[:, 1], ceil)], 1).astype(np.float32)
peak = float(np.abs(mix).max())
mix *= 0.89 / peak

print('limiter ceiling', round(20 * np.log10(ceil / pk0), 1), 'dB under raw peak')
os.makedirs(os.path.join(HERE, 'out', 'stems'), exist_ok=True)
for nm, x in (('music', music), ('foley', foley), ('beds', beds), ('voice', voice)):
    sf.write(os.path.join(HERE, 'out', 'stems', nm + '.wav'), (x / peak * 0.89).astype(np.float32), SR)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR)
print('mix written', round(len(mix) / SR, 2), 's; peak', round(peak, 3))
print('--- CREDITS ---')
used_insts = sorted({e[1] if isinstance(e, tuple) else e['inst'] for e in EV})
print('\n'.join(S.credits(used_insts)))
