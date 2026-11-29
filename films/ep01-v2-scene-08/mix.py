"""Original score, procedural foley, ambience beds, and narration mix for The Missing Red Line (ep01-v2-scene-08).
72 BPM, C minor / Dorian -> D-flat / C tension -> unresolved C-G hollow fifth.
All instruments are CC0 1.0: upright piano, strings, contrabass, timpani (VSCO 2 CE),
bowed vibraphone, harp, suspended cymbal (VCSL), glass harp (FreePats).
Usage: python mix.py [out_wav]"""
import sys, os, json
import numpy as np, soundfile as sf, soxr
from scipy.signal import butter, sosfilt, fftconvolve

HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, LIB)

from core.audio import sampler as S
from core.audio.sfx import SR, add, noise, bp, lp, hp, env_exp, t_, norm, compress, clack, whoosh, thump, brown, limit

OUT_WAV = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'out', 'mix.wav')
TL = json.load(open(os.path.join(HERE, 'out', 'timeline.json')))
HIT, BEAT, DUR = TL['hit'], TL['beat'], TL['dur']
N = int((DUR + 0.4) * SR)
S.seed(2026)
st = lambda: np.zeros((N, 2), np.float32)
music, foley, beds, voice = st(), st(), st(), st()
b = lambda n: n * BEAT
tt = np.arange(N) / SR
seg = lambda t, a, c: np.clip((t - a) / max(1e-6, c - a), 0.0, 1.0)

# ---------------- 1. Original Score (72 BPM · C minor / Dorian) ----------------
EV = []
def P(t, pitch, dur, vel, pan=0.0, inst='upright', gain=1.0):
    EV.append((t, inst, pitch, dur, vel, pan, gain))

CH = {
    'Cm':  ['C3', 'G3', 'Eb4', 'G4'],
    'Ab':  ['Ab2', 'Eb3', 'C4', 'Eb4'],
    'Fm':  ['F3', 'C4', 'Ab4', 'C5'],
    'Gm':  ['G3', 'D4', 'Bb4', 'D5'],
    'Bb':  ['Bb2', 'F3', 'D4', 'F4'],
    'Db':  ['Db3', 'Ab3', 'F4', 'Ab4'],
}
ORD = [0, 2, 1, 3, 2, 1, 0, 2]
def arp(t0, ch, beats=4, vel=0.34, pan=-0.12, step=0.5, inst='upright', gain=1.0):
    cnt = int(round(beats / step))
    for i in range(cnt):
        n = CH[ch][ORD[i % 8]]
        v = vel * (1.08 if i % 4 == 0 else 0.90)
        P(t0 + i * b(step), n, b(step) * 1.85, v, pan + 0.12 * ((i % 2) * 2 - 1), inst, gain)

# Section A: Opening & Early Inquiry (0.0 - 14.2 s)
P(b(0.5), 'C4', 3.0, 0.36, -0.1, 'upright')
P(b(0.5), 'G4', 3.0, 0.28,  0.15, 'upright')
EV.append(dict(t=HIT['lift0'], inst='cellos', pitch='C2', dur=b(14), vel=0.32, pan=-0.25, attack=1.2, release=0.6))
arp(b(4),  'Cm', 4, 0.32, -0.15)
arp(b(8),  'Ab', 4, 0.30,  0.10)
arp(b(12), 'Fm', 4, 0.30, -0.10)
EV.append(dict(t=HIT['litPros'], inst='violas', pitch='G3', dur=b(5), vel=0.28, pan=0.25, attack=0.9, release=0.5))

# Section B: Wolfson Unit Report 2980mp-ms Rev 9 (14.2 - 27.5 s)
P(HIT['drop1'], 'C3', 2.4, 0.42, 0.0, 'upright')
arp(b(18), 'Cm', 4, 0.32, 0.08, inst='harp', gain=0.82)
arp(b(22), 'Gm', 4, 0.30, -0.08, inst='upright')
P(HIT['litWolf1'], 'G5', 2.4, 0.44,  0.22, 'glass', 0.72)
P(HIT['litWolf2'], 'C6', 2.6, 0.48, -0.22, 'glass', 0.76)
EV.append(dict(t=HIT['litWolf1'], inst='cellos', pitch='G2', dur=b(8), vel=0.34, pan=-0.3, attack=1.0, release=0.6))
for i, n in enumerate(['G4', 'F4', 'Eb4', 'D4']):
    P(HIT['rise1'] + i * b(1.0), n, b(1.6), 0.30 - 0.02 * i, 0.12 * (i % 2 * 2 - 1), 'upright')

# Section C: Approved Stability Booklet 84.3°-92.3° -> NOT ASSESSED (27.5 - 49.5 s)
arp(b(34), 'Cm', 4, 0.31, -0.14)
arp(b(38), 'Bb', 4, 0.31,  0.12)
arp(b(42), 'Ab', 4, 0.30, -0.12)
P(HIT['pull84'], 'Eb5', 2.2, 0.46,  0.20, 'glass', 0.75)
P(HIT['pull84'] + b(0.5), 'G5', 2.2, 0.44, -0.20, 'glass', 0.72)
# Darkening turn on At Anchor / NOT ASSESSED
EV.append(dict(t=HIT['trackBlank'], inst='cellos', pitch='Ab2', dur=b(7.5), vel=0.38, pan=-0.28, attack=1.0, release=0.5))
EV.append(dict(t=HIT['trackBlank'], inst='violas', pitch='Eb3', dur=b(7.5), vel=0.32, pan=0.28, attack=1.2, release=0.5))
P(HIT['litBlank'], 'C2', 3.0, 0.56, 0.0, 'upright')
P(HIT['litBlank'], 'G2', 3.0, 0.44, 0.0, 'upright')
EV.append(dict(t=HIT['rise2'], inst='vibraphone_bowed', pitch='G5', dur=b(3.5), vel=0.38, pan=0.25, attack=0.6, release=0.5))

# Section D: SIGNATURE — GZ Statical Stability Curve Collapse & >63 kt Breach (50.0 - 65.7 s)
P(HIT['drop3'], 'C3', 2.5, 0.46, 0.0, 'upright')
EV.append(dict(t=HIT['dive3'], inst='cellos', pitch='C3', dur=HIT['hush1'] - HIT['dive3'], vel=0.34, pan=-0.32, attack=1.4, release=0.06))
EV.append(dict(t=HIT['dive3'], inst='violas', pitch='G3', dur=HIT['hush1'] - HIT['dive3'], vel=0.30, pan=0.32, attack=1.6, release=0.06))
# Certified steady pulse
for i in range(10):
    n = ['C4', 'G4', 'Eb4', 'G4', 'C5'][i % 5]
    P(HIT['dive3'] + i * b(0.5), n, b(1.0), 0.28 + 0.01 * i, 0.16 * (i % 2 * 2 - 1), 'upright')
# Margin collapse at gzCollapse (55.42 s): D-flat dissonance enters against C pedal
EV.append(dict(t=HIT['gzCollapse'], inst='violins_trem', pitch='Db4', dur=HIT['hush1'] - HIT['gzCollapse'], vel=0.30, pan=0.38, attack=0.9, release=0.05))
EV.append(dict(t=HIT['gzCollapse'], inst='vibraphone_bowed', pitch='Db5', dur=HIT['hush1'] - HIT['gzCollapse'], vel=0.40, pan=-0.25, attack=0.7, release=0.05))
for i in range(6):
    P(HIT['gzCollapse'] + i * b(0.5), ['Db4', 'C4', 'Ab3', 'G3', 'F3', 'Db3'][i], b(0.9), 0.36 + 0.02 * i, 0.18 * (i % 2 * 2 - 1), 'upright')
# Beam gust > 63 kt acceleration (57.50 - 60.42 s)
for i in range(7):
    P(HIT['gzGust'] + i * b(0.5), ['C4', 'Db4', 'G4', 'Ab4', 'Db5', 'C5', 'G5'][i], b(0.8), 0.38 + 0.03 * i, -0.2 + 0.06 * i, 'upright')
# 73° vanishing stability breach (60.42 s): deep contrabass + timpani + glass warning
P(HIT['gzCapsize'], 'C2', 4.2, 0.68, 0.0, 'upright')
P(HIT['gzCapsize'], 'G2', 4.2, 0.56, 0.0, 'upright')
P(HIT['gzCapsize'], 'Db3', 4.0, 0.44, 0.1, 'upright')
EV.append(dict(t=HIT['gzCapsize'], inst='contrabass', pitch='C2', dur=HIT['hush1'] - HIT['gzCapsize'], vel=0.54, pan=0.0, attack=0.08, release=0.06))
EV.append(dict(t=HIT['gzCapsize'], inst='timpani', pitch='F2', dur=2.2, vel=0.46, pan=0.0, gain=0.72))
P(HIT['gzCapsize'], 'D6', 2.8, 0.52, 0.25, 'glass', 0.80)
EV.append(dict(t=HIT['gzCapsize'], inst='sus_cymbal', pitch='hit', dur=2.6, vel=0.28, pan=0.0, gain=0.42))

# Real Silence #1: hush1 (65.667 s) -> rise3 (68.333 s) [music gated dead]

# Section E: Chief Inspector Rob Loder Quote & Side-by-Side Verdict (68.3 - 80.0 s)
P(HIT['rise3'] + b(0.5), 'C4', 2.2, 0.30, -0.15, 'upright')
arp(b(85), 'Cm', 4, 0.28, -0.12)
arp(b(89), 'Ab', 3, 0.28,  0.12)
EV.append(dict(t=HIT['dive4'], inst='cellos', pitch='C3', dur=HIT['hush2'] - HIT['dive4'], vel=0.30, pan=-0.25, attack=0.8, release=0.06))
# Real Silence #2: hush2 (77.167 s) -> verdict (77.917 s) [music gated dead]
# Verdict strike (77.917 s): deep stark C2/G2 + glass C6
P(HIT['verdict'], 'C2', 3.4, 0.68, 0.0, 'upright')
P(HIT['verdict'], 'C3', 3.4, 0.56, 0.0, 'upright')
P(HIT['verdict'], 'G3', 3.4, 0.44, 0.0, 'upright')
P(HIT['verdict'], 'C6', 2.8, 0.52, 0.25, 'glass', 0.80)
EV.append(dict(t=HIT['verdict'], inst='timpani', pitch='G2', dur=2.0, vel=0.42, pan=0.0, gain=0.58))

# Section F: Pullback & Light Table Dim-Out Ending (80.0 - 90.0 s): hollow unresolved C-G fifth
EV.append(dict(t=HIT['rise4'], inst='cellos', pitch='C3', dur=8.2, vel=0.32, pan=-0.30, attack=0.6, release=1.4))
EV.append(dict(t=HIT['rise4'], inst='violas', pitch='G3', dur=8.2, vel=0.28, pan=0.30, attack=0.8, release=1.4))
P(HIT['rise4'] + b(1), 'G4', 3.0, 0.32, -0.12, 'upright')
P(HIT['rise4'] + b(2.5), 'Eb4', 3.0, 0.28, 0.12, 'upright')
P(HIT['endCard'], 'C3', 4.6, 0.36, 0.0, 'upright')
P(HIT['endCard'], 'G3', 4.6, 0.32, 0.0, 'upright')
EV.append(dict(t=HIT['endCard'], inst='vibraphone_bowed', pitch='G5', dur=4.4, vel=0.36, pan=0.18, attack=0.4, release=1.2))

mus = S.render(EV, dur=DUR + 0.4, master=False)
mus = mus[:N] if len(mus) >= N else np.pad(mus, ((0, N - len(mus)), (0, 0)))
mus = S.room(mus, size=0.52, mix=0.22)

# Gate out music cleanly for both real silences (hush1 and hush2) + final tail fade
gate = np.ones(N)
for a, c in [(HIT['hush1'], HIT['rise3'] - 0.02), (HIT['hush2'], HIT['verdict'] - 0.01)]:
    gate *= 1.0 - (seg(tt, a, a + 0.14) * (1.0 - seg(tt, c, c + 0.008)))
gate *= 1.0 - seg(tt, DUR - 1.4, DUR - 0.08)
music += (mus * gate[:, None]).astype(np.float32)

# ---------------- 2. Procedural Foley ----------------
def glass_tap(v=1.0, pitch=1.0):
    d = 0.48
    x = clack(1.55 * pitch, v)
    x = np.pad(x, (0, max(0, int(d * SR) - len(x))))[:int(d * SR)]
    ring_ = sum(a * np.sin(2 * np.pi * f * pitch * t_(d)) * env_exp(d, tau)
                for f, a, tau in [(3120, 0.24, 0.085), (5180, 0.14, 0.05), (1850, 0.12, 0.11)])
    return norm(x * 0.8 + ring_ * 0.5) * v

def paper(d=0.45, v=1.0):
    x = bp(noise(d), 1700, 6800) * np.sin(np.pi * np.linspace(0, 1, int(round(d * SR)))) ** 1.5
    return norm(x) * v

def tick(v=1.0, f=2200):
    d = 0.05
    x = bp(noise(d), 2400, 8800) * env_exp(d, 0.003) + np.sin(2 * np.pi * f * t_(d)) * env_exp(d, 0.006) * 0.42
    return norm(x) * v

def pen_stroke(d=0.34, v=1.0):
    x = bp(noise(d), 2400, 6600) * (1.0 + 0.45 * np.sin(2 * np.pi * 38 * t_(d))) * np.sin(np.pi * np.linspace(0, 1, int(round(d * SR)))) ** 0.65
    return norm(x) * v

def relay_click(v=1.0):
    d = 0.09
    x = clack(1.1, v)
    x = np.pad(x, (0, max(0, int(d * SR) - len(x))))[:int(d * SR)]
    th = np.sin(2 * np.pi * 340 * t_(d)) * env_exp(d, 0.015) * 0.55
    return norm(x * 0.8 + th) * v

# Loupe drops & lifts
for k in ('drop1', 'drop2', 'drop3', 'drop4'):
    add(foley, glass_tap(1.0, 0.96 if k == 'drop3' else 1.0), HIT[k] - 0.02, 0.65, 0.08)
for t0 in (HIT['lift0'], HIT['rise1'] + 0.9, HIT['rise2'] + 0.8, HIT['rise3'] + 0.7, HIT['rise4'] + 0.8):
    add(foley, glass_tap(0.55, 1.22), t0, 0.30, -0.08)
    add(foley, whoosh(0.45, 0.65), t0, 0.25, -0.18)

# Lens pushes
for k, d in (('dive1', 0.9), ('dive2', 0.9), ('dive3', 1.3), ('dive4', 0.85)):
    add(foley, whoosh(d, 0.7), HIT[k], 0.32, 0.0)

# Paper sweeps on glides & lit lines
for k in ('doc1In', 'litBuilder', 'litPros', 'litWolf1', 'litWolf2', 'litBook1', 'litQ1', 'litQ2', 'litQ3'):
    add(foley, paper(0.95, 0.75), HIT[k], 0.22, 0.20)

# Catalogue card pull chimes & NOT ASSESSED dry stamp
add(foley, glass_tap(0.65, 1.45), HIT['litWolf2'] + 0.2, 0.28, 0.28)
add(foley, glass_tap(0.65, 1.40), HIT['pull84'], 0.28, 0.26)
add(foley, thump(0.85, 130), HIT['litBlank'], 0.42, 0.0)
add(foley, tick(0.9, 1800), HIT['litBlank'], 0.35, 0.12)

# GZ curve collapse ticks (55.42 - 56.9 s) & beam gust heel ticks (57.5 - 60.4 s)
for i in range(6):
    add(foley, tick(0.75, 2400 - i * 110), HIT['gzCollapse'] + i * 0.22, 0.28, -0.15 + 0.06 * i)
for i in range(8):
    add(foley, tick(0.85, 1900 + i * 140), HIT['gzGust'] + i * 0.34, 0.30, 0.15)
add(foley, thump(1.0, 82), HIT['gzCapsize'], 0.56, 0.0)
add(foley, glass_tap(0.85, 1.35), HIT['gzCapsize'], 0.34, 0.18)

# Verdict pen stroke & light-table switch-off relay click
add(foley, pen_stroke(0.36, 1.0), HIT['verdict'], 0.50, -0.18)
add(foley, relay_click(1.0), HIT['tableDim'], 0.62, 0.22)

# ---------------- 3. Ambience Beds ----------------
# Light-table 100 Hz ballast hum (switches off cleanly at HIT.tableDim!)
hum = sum(a * np.sin(2 * np.pi * f * tt + p) for f, a, p in [(100, 0.50, 0), (200, 0.32, 1.1), (300, 0.18, 2.2), (400, 0.10, 3.1), (1200, 0.025, 0)])
hum = hum * (1.0 + 0.08 * np.sin(2 * np.pi * 0.65 * tt)) + bp(noise(DUR + 0.4)[:N], 2800, 7500) * 0.04
table_on = 1.0 - seg(tt, HIT['tableDim'], HIT['tableDim'] + 0.35)
# Soft studio room tone beneath everything
room_air = lp(brown(DUR + 0.4)[:N], 420) * 0.08
beds[:, 0] += ((hum * table_on * 0.055 + room_air) * (1.0 - seg(tt, DUR - 1.0, DUR))).astype(np.float32)
beds[:, 1] += ((hum * table_on * 0.055 + np.roll(room_air, 700)) * (1.0 - seg(tt, DUR - 1.0, DUR))).astype(np.float32)

# Beam-gust (> 63 knots) wind-pressure swell inside the GZ curve breach (57.2 - 65.7 s)
gust_env = seg(tt, HIT['gzGust'] - 0.3, HIT['gzGust'] + 1.1) * (1.0 - seg(tt, HIT['hush1'] - 0.05, HIT['hush1'] + 0.25))
wind = lp(brown(DUR + 0.4)[:N], 620) * 0.65 + bp(noise(DUR + 0.4)[:N], 220, 1100) * 0.35
wind = norm(wind) * gust_env * 0.22
beds[:, 0] += wind.astype(np.float32)
beds[:, 1] += np.roll(wind, 850).astype(np.float32)

# ---------------- 4. Narration (en-US-BrianMultilingualNeural) ----------------
for v in TL['voice']:
    x, sr = sf.read(os.path.join(HERE, 'voice', 'out', v['id'] + '.wav'), dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    x = soxr.resample(x, sr, SR)
    x = compress(x / max(1e-6, np.abs(x).max()) * 0.90, thr=0.22, ratio=3.0)
    x = hp(x, 70)
    add(voice, x.astype(np.float32), v['t'], 1.0, 0.0)

# ---------------- 5. Balance, Duck, HPF & Limiter ----------------
def rms(x): return float(np.sqrt(np.mean(x ** 2)) + 1e-12)
vo = voice.mean(1)
win = int(0.28 * SR)
env = fftconvolve((np.abs(vo) > 0.018).astype(np.float32), np.ones(win, np.float32) / win, mode='same')
env = np.clip(env * 3.0, 0.0, 1.0)
duck = 1.0 - 0.47 * env

vr = rms(voice[np.abs(voice).max(1) > 0.01])
mr = rms(music[np.abs(music).max(1) > 0.004])
music *= (vr / mr) * 10 ** (-11.0 / 20)
music *= duck[:, None].astype(np.float32)
foley *= (vr / max(rms(foley[np.abs(foley).max(1) > 0.008]), 1e-6)) * 10 ** (-10.0 / 20)
beds  *= (vr / max(rms(beds[np.abs(beds).max(1) > 0.002]), 1e-6)) * 10 ** (-24.0 / 20)

hpf = butter(4, 38, 'high', fs=SR, output='sos')
for x in (music, foley, beds):
    x[:] = sosfilt(hpf, x, axis=0)

mix = music + foley + beds + voice
pk0 = float(np.abs(mix).max())
vr_lvl = rms(mix)
ceil = min(pk0, vr_lvl * 10 ** (11.5 / 20))
mix = np.stack([limit(mix[:, 0], ceil), limit(mix[:, 1], ceil)], 1).astype(np.float32)
peak = float(np.abs(mix).max())
mix *= 0.89 / peak

os.makedirs(os.path.join(HERE, 'out', 'stems'), exist_ok=True)
for nm, x in (('music', music), ('foley', foley), ('beds', beds), ('voice', voice)):
    sf.write(os.path.join(HERE, 'out', 'stems', nm + '.wav'), (x / peak * 0.89).astype(np.float32), SR)
sf.write(OUT_WAV, mix.astype(np.float32), SR)
print(f'mix written: {OUT_WAV} ({len(mix) / SR:.2f} s; limiter {20 * np.log10(ceil / pk0):.1f} dB)')
used = sorted({e[1] if isinstance(e, tuple) else e['inst'] for e in EV})
print('\n'.join(S.credits(used)))
