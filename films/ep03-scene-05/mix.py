"""Original score, procedural foley, ambience beds, and voice mix for
Two Hours to Erase: The Overwritten Black Box (films/ep03-scene-05) -> out/mix.wav (+ out/stems/*.wav).
Reads out/timeline.json, events.json, and voice/out/*.wav (en-US-BrianMultilingualNeural).
Score: 96 BPM, E minor / E Dorian (circular loop ostinato + two true near-silences).
CC0 instruments: upright, cellos, violas, violins, contrabass, timpani (VSCO 2 CE);
vibraphone_bowed, vibraphone, woodblock, sus_cymbal (VCSL); glass (FreePats).
"""
import sys, os, json
import numpy as np
import soundfile as sf
import soxr
from scipy.signal import butter, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, LIB)

from core.audio import sampler as S
from core.audio.sfx import (
    SR, add, noise, bp, lp, hp, env_exp, t_, norm, compress, clack, whoosh, thump, brown, limit
)

TL = json.load(open(os.path.join(HERE, 'out', 'timeline.json')))
EV_PIC = json.load(open(os.path.join(HERE, 'events.json')))['events']
HIT, BEAT, DUR = TL['hit'], TL['beat'], TL['dur']
N = int((DUR + 0.5) * SR)

S.seed(12825)
rng = np.random.default_rng(12825)
st = lambda: np.zeros((N, 2), np.float32)
music, foley, beds, voice = st(), st(), st(), st()
b = lambda n: n * BEAT
tt = np.arange(N) / SR
seg = lambda x, a, c: np.clip((x - a) / max(c - a, 1e-6), 0.0, 1.0)

# ---------------- 1. ORIGINAL SCORE (96 BPM, E minor -> E Dorian / open fifth) ----------------
EV = []
def P(t, pitch, dur, vel, pan=0.0, inst='upright', gain=1.0):
    EV.append((t, inst, pitch, dur, vel, pan, gain))

# Beat 1 (0.00–6.25 s): Seated loupe developing FA2100 CVR -> 2.5D lab space -> "emergency was gone"
P(HIT['develop'], 'E5', 2.8, 0.44, 0.15, 'glass', 0.85)
EV.append(dict(t=HIT['develop'], inst='vibraphone_bowed', pitch='B4', dur=3.2, vel=0.38, pan=-0.2, attack=0.35, release=0.8))
EV.append(dict(t=HIT['dive1'], inst='cellos', pitch='E3', dur=4.2, vel=0.34, pan=-0.3, attack=0.8, release=0.6))
P(HIT['enterCvr'], 'E4', 1.8, 0.34, -0.1)
P(HIT['enterCvr'] + b(1), 'B3', 1.6, 0.30, 0.1)
P(HIT['audioGone'], 'E2', 2.2, 0.56, 0.0)
P(HIT['audioGone'], 'B2', 2.0, 0.44, -0.1)
P(HIT['audioGone'], 'B5', 2.2, 0.46, 0.25, 'glass', 0.78)

# Beat 2 (6.25–12.50 s): 14 CFR Part 121 2-Hour Loop -> circular mechanical 8th-note piano ostinato + woodblock clock
CH = {
    'Em': ['E3', 'G3', 'B3', 'E4'],
    'C':  ['E3', 'G3', 'C4', 'E4'],
    'Am': ['E3', 'A3', 'C4', 'E4'],
    'B7': ['D#3', 'F#3', 'B3', 'D#4'],
}
cyc = [0, 1, 2, 3, 2, 1, 0, 2]
def loop_arp(t0, ch, bars=1.0, vel=0.36, pan=-0.12, step=0.5):
    steps = int(round(bars * 4 / step))
    for i in range(steps):
        n = CH[ch][cyc[i % len(cyc)]]
        P(t0 + i * b(step), n, b(step) * 1.45, vel * (1.08 if i % 4 == 0 else 0.90), pan + 0.12 * ((i % 2) * 2 - 1))

loop_arp(b(12), 'Em', 1.0, 0.35, -0.10)   # 7.50–10.00 s
loop_arp(b(16), 'C',  1.0, 0.36,  0.10)   # 10.00–12.50 s
for i in range(8):
    P(b(12) + i * b(1.0), 'hit', 0.12, 0.24 if i % 2 == 0 else 0.16, 0.18 if i % 2 == 0 else -0.18, 'woodblock', 0.45)

# Beat 3 (12.50–19.35 s): Power stays on after landing -> circular ostinato tightens & swells up to hush1!
loop_arp(b(20), 'Am', 1.0, 0.38, -0.12)   # 12.50–15.00 s
loop_arp(b(24), 'Em', 1.0, 0.40,  0.12)   # 15.00–17.50 s
# Accelerating 16th-note subdivision pulse (16.25 -> 19.30 s) as ring closes in on 17:12:33!
hi_notes = ['E4', 'G4', 'B4', 'E5', 'B4', 'G4', 'F#4', 'B4']
for i in range(10):
    t_n = HIT['ringRun'] + i * b(0.5)
    if t_n < HIT['hush1'] - 0.08:
        P(t_n, hi_notes[i % len(hi_notes)], b(0.65), 0.34 + 0.02 * i, 0.16 * ((i % 2) * 2 - 1))
        P(t_n, 'hit', 0.10, 0.22 + 0.015 * i, -0.22, 'woodblock', 0.45)
EV.append(dict(t=HIT['breakerLine'], inst='cellos', pitch='E3', dur=HIT['hush1'] - HIT['breakerLine'], vel=0.38, pan=-0.30, attack=1.0, release=0.06))
EV.append(dict(t=HIT['ringRun'], inst='violas', pitch='B3', dur=HIT['hush1'] - HIT['ringRun'], vel=0.34, pan=0.25, attack=1.0, release=0.06))
EV.append(dict(t=HIT['ringRun'], inst='violins', pitch='G4', dur=HIT['hush1'] - HIT['ringRun'], vel=0.26, pan=0.40, attack=1.2, release=0.06))

# Beat 4 (20.00–26.88 s): After Near-Silence #1 -> OVERWRITE ERASURE SLAM on E2!
E1 = HIT['eraseStart']
for p in ['E2', 'B2', 'E3', 'G3', 'B3']:
    P(E1, p, 2.8, 0.62, 0.0)
EV.append(dict(t=E1, inst='contrabass', pitch='E2', dur=3.2, vel=0.52, pan=0.0, attack=0.03, release=0.9))
EV.append(dict(t=E1, inst='cellos', pitch='E3', dur=3.6, vel=0.46, pan=-0.3, attack=0.04, release=1.0))
P(E1, 'E2', 2.4, 0.50, 0.0, 'timpani', 0.58)
P(E1, 'B5', 2.6, 0.48, 0.25, 'glass', 0.80)
P(E1, 'hit', None, 0.28, 0.0, 'sus_cymbal', 0.38)
# Sparse hollow descent across the erasure
for i, n in enumerate(['G4', 'F#4', 'E4', 'B3']):
    P(E1 + b(1.5) + i * b(1.0), n, b(1.5), 0.32 - 0.02 * i, 0.14 * ((i % 2) * 2 - 1))
P(HIT['eraseDone'], 'E2', 2.6, 0.64, 0.0)
P(HIT['eraseDone'], 'E3', 2.4, 0.50, 0.0)
P(HIT['eraseDone'], 'E2', 2.0, 0.42, 0.0, 'timpani', 0.50)

# Beats 5 & 6 (26.88–38.13 s): Table 4 (22 lost cases) & §4.2 Reiterated A-18-30 / A-24-9 -> ascending urgent pedal
ped = ['B3', 'E4', 'F#4', 'B4', 'E4', 'G4', 'B4', 'E5']
for i in range(28):
    t_n = HIT['drop4'] + i * b(0.5)
    if t_n >= HIT['compare'] - 0.1:
        break
    P(t_n, ped[i % len(ped)], b(0.85), 0.30 + 0.006 * i, 0.18 * ((i % 2) * 2 - 1))
P(HIT['ringDca'], 'E6', 2.2, 0.52, 0.22, 'glass', 0.82)
P(HIT['ringDca'], 'E3', 1.8, 0.44, -0.15)
EV.append(dict(t=HIT['drop4'], inst='cellos', pitch='E3', dur=HIT['hush2'] - HIT['drop4'], vel=0.34, pan=-0.32, attack=1.2, release=0.08))
EV.append(dict(t=HIT['drop5'], inst='violas', pitch='B3', dur=HIT['hush2'] - HIT['drop5'], vel=0.34, pan=0.22, attack=0.8, release=0.08))
EV.append(dict(t=HIT['litA1830'], inst='violins', pitch='E4', dur=HIT['hush2'] - HIT['litA1830'], vel=0.32, pan=0.36, attack=0.8, release=0.08))
EV.append(dict(t=HIT['litA249'], inst='violins', pitch='G4', dur=HIT['hush2'] - HIT['litA249'], vel=0.34, pan=-0.28, attack=0.6, release=0.08))
P(HIT['litA1830'], 'B5', 2.0, 0.42, 0.2, 'glass', 0.72)
P(HIT['litA249'], 'E6', 2.0, 0.48, -0.2, 'glass', 0.76)

# Beat 7 (38.13–45.63 s): Twin Ring Comparison -> Near-Silence #2 (40.60–41.25) -> DECISIVE VERDICT CHORD (41.25 s)!
P(HIT['compare'], 'B2', 2.4, 0.46, 0.0)
P(HIT['compare'], 'F#3', 2.4, 0.38, 0.1)
V = HIT['strike2h']
for p in ['E2', 'B2', 'E3', 'G#3', 'B3', 'E4', 'B4']:
    P(V, p, 3.6, 0.62, 0.0)
for pitch, inst, pan, vel in [
    ('E2', 'contrabass', 0.0, 0.50), ('E3', 'cellos', -0.32, 0.48),
    ('B3', 'violas', -0.12, 0.44), ('G#4', 'violins', 0.26, 0.42), ('E5', 'violins', 0.38, 0.36),
]:
    EV.append(dict(t=V, inst=inst, pitch=pitch, dur=3.5, vel=vel, pan=pan, attack=0.04, release=1.1))
P(V, 'E2', 2.5, 0.48, 0.0, 'timpani', 0.55)
P(V, 'E6', 3.0, 0.54, 0.28, 'glass', 0.84)
P(V, 'hit', None, 0.30, 0.0, 'sus_cymbal', 0.40)

# Beats 8 & 9 (45.63–60.00 s): Factory Paper Trail -> §3.2 Probable Cause -> Full-Table Pull-Back & Open Fifth Coda
trail_mel = ['E4', 'F#4', 'G4', 'B4', 'A4', 'F#4', 'E4', 'D4']
for i, n in enumerate(trail_mel):
    P(HIT['lift5'] + i * b(1.0), n, b(1.6), 0.36, 0.14 * ((i % 2) * 2 - 1))
EV.append(dict(t=HIT['drop6'], inst='cellos', pitch='E3', dur=4.5, vel=0.40, pan=-0.3, attack=0.4, release=0.9))
EV.append(dict(t=HIT['litSystemic'], inst='contrabass', pitch='E2', dur=3.5, vel=0.42, pan=0.0, attack=0.2, release=0.8))
P(HIT['litSystemic'], 'E2', 2.6, 0.54, 0.0)
P(HIT['litSystemic'], 'B5', 2.4, 0.44, -0.25, 'glass', 0.76)

# Closing Archive Index & Title Plate (54.375–60.000 s): open unresolved E–B fifth
for i, n in enumerate(['B4', 'A4', 'G4', 'F#4', 'E4']):
    P(HIT['index'] + i * b(1.0), n, b(2.0), 0.34 - 0.02 * i, 0.15 * ((i % 2) * 2 - 1))
EC = HIT['endCard']
for p in ['E2', 'B2', 'E3', 'B3', 'E4', 'B4']:
    P(EC, p, 4.8, 0.42, 0.0)
for pitch, inst, pan, vel in [
    ('E3', 'cellos', -0.30, 0.36), ('B3', 'violas', -0.10, 0.32), ('E4', 'violins', 0.25, 0.28),
]:
    EV.append(dict(t=EC, inst=inst, pitch=pitch, dur=4.6, vel=vel, pan=pan, attack=0.35, release=1.4))
P(EC, 'E5', 4.6, 0.44, -0.20, 'vibraphone_bowed', 0.72)
P(EC, 'B5', 4.4, 0.42,  0.22, 'glass', 0.68)

mus = S.render(EV, dur=DUR + 0.5, master=False)
mus = mus[:N] if len(mus) >= N else np.pad(mus, ((0, N - len(mus)), (0, 0)))
mus = S.room(mus, size=0.52, mix=0.22)

# Two true acoustic silences: cut music dead at hush1 (19.35 -> 20.00) & hush2 (40.60 -> 41.25)
gate = np.ones(N, dtype=np.float32)
for a, c in [(HIT['hush1'], HIT['eraseStart'] - 0.008), (HIT['hush2'], HIT['strike2h'] - 0.008)]:
    gate *= 1.0 - (seg(tt, a, a + 0.09) * (1.0 - seg(tt, c, c + 0.006)))
music += (mus * gate[:, None]).astype(np.float32)

# ---------------- 2. PROCEDURAL FOLEY (driven by events.json) ----------------
def glass_tap(v=1.0, pitch=1.0):
    d = 0.48
    x = clack(1.55 * pitch, v)
    x = np.pad(x, (0, max(0, int(d * SR) - len(x))))[:int(d * SR)]
    ring_ = sum(
        a * np.sin(2 * np.pi * f * pitch * t_(d)) * env_exp(d, tau)
        for f, a, tau in [(3120, 0.24, 0.085), (5180, 0.14, 0.048), (1860, 0.12, 0.11)]
    )
    return norm(x * 0.8 + ring_ * 0.48) * v

def paper_sw(d=0.50, v=1.0):
    n = int(round(d * SR))
    x = bp(noise(d), 1700, 6800)[:n] * np.sin(np.pi * np.linspace(0, 1, n)) ** 1.4
    return norm(x) * v

def tick(v=1.0, freq=2300):
    d = 0.048
    n = int(round(d * SR))
    x = bp(noise(d), 2400, 8800)[:n] * env_exp(d, 0.003)[:n] + np.sin(2 * np.pi * freq * t_(d))[:n] * env_exp(d, 0.0055)[:n] * 0.42
    return norm(x) * v

def pen_slash(d=0.30, v=1.0):
    n = int(round(d * SR))
    x = bp(noise(d), 2400, 6600)[:n] * (1 + 0.5 * np.sin(2 * np.pi * 41 * t_(d))[:n]) * np.sin(np.pi * np.linspace(0, 1, n)) ** 0.55
    return norm(x) * v

def develop_swell(d=0.82, v=1.0):
    n = int(round(d * SR))
    x = lp(noise(d), 950)[:n] * np.linspace(0, 1, n) ** 1.8 * (1.0 - np.linspace(0, 1, n) ** 6)
    return norm(x) * v

def tape_wipe_sfx(d=2.5, v=1.0):
    """Tactile magnetic/digital CVR overwrite sweep: descending bandpass hiss + subtle bias whine."""
    n = int(round(d * SR))
    ts = np.linspace(0, 1, n)
    raw = bp(noise(d), 900, 4200)[:n] * (0.45 + 0.55 * np.sin(np.pi * ts))
    whine = np.sin(2 * np.pi * (1400 - 650 * ts) * np.arange(n) / SR) * 0.14 * np.sin(np.pi * ts)
    # Crisp erasure flutter modulation
    flut = 0.72 + 0.28 * np.sin(2 * np.pi * 16.0 * np.arange(n) / SR)
    return norm((raw + whine) * flut) * v

def stamp_thud(v=1.0):
    d = 0.28
    n = int(round(d * SR))
    body = thump(78, 0.24, 1.0)[:n]
    slap = bp(noise(d), 1200, 4600)[:n] * env_exp(d, 0.012)[:n] * 0.55
    return norm(body * 0.85 + slap) * v

for e in EV_PIC:
    t0, typ, pan = e['t'], e['type'], e.get('pan', 0.0)
    if typ == 'develop':
        add(foley, develop_swell(0.84, 0.85), t0, 0.36, pan)
    elif typ == 'drop':
        add(foley, glass_tap(1.0, 1.0), max(0.0, t0 - 0.015), 0.62, pan)
    elif typ == 'lift':
        add(foley, glass_tap(0.48, 1.22), t0, 0.26, pan)
        add(foley, whoosh(0.38, 0.55), t0, 0.24, -pan)
    elif typ == 'whoosh':
        add(foley, whoosh(e.get('dur', 0.65), 0.68), t0, 0.30, pan)
    elif typ == 'paper':
        add(foley, paper_sw(0.75, 0.85), t0, 0.26, pan)
    elif typ == 'click':
        add(foley, tick(0.9, 1950), t0, 0.34, pan)
    elif typ == 'ping':
        add(foley, glass_tap(0.78, 1.45), t0, 0.36, pan)
    elif typ == 'pen':
        add(foley, pen_slash(0.32, 1.0), t0, 0.48, pan)
    elif typ == 'stamp':
        add(foley, stamp_thud(1.0), t0, 0.52, pan)
    elif typ == 'tape_wipe':
        add(foley, tape_wipe_sfx(e.get('dur', 2.5), 0.9), t0, 0.32, pan)
    elif typ == 'tick':
        add(foley, tick(0.72, 2400), t0, 0.24, pan)
    elif typ == 'tick_seq':
        for i in range(e.get('n', 6)):
            add(foley, tick(0.65, 2100 + i * 90), t0 + i * e.get('step', 0.1), 0.22, pan)
    elif typ == 'scan_ticks':
        for i in range(e.get('n', 9)):
            add(foley, tick(0.62, 2000 + i * 60), t0 + i * e.get('step', 0.125), 0.20, pan)
    elif typ == 'loop_ticks':
        t_cur = t0
        step_t = 0.28
        idx = 0
        while t_cur < e.get('t1', HIT['hush1'] - 0.05):
            add(foley, tick(0.58 + 0.03 * min(idx, 10), 2200 + idx * 45), t_cur, 0.22, pan)
            step_t = max(0.14, step_t * 0.93)
            t_cur += step_t
            idx += 1

# ---------------- 3. AMBIENCE BEDS (with J-cut & L-cut transitions) ----------------
# A. Cool backlit light-table ballast hum (100 Hz + harmonics), J-cutting smoothly in as we rise out of 2.5D lab space!
hum = sum(a * np.sin(2 * np.pi * f * tt + p) for f, a, p in [(100, 0.48, 0), (200, 0.32, 1), (300, 0.18, 2), (400, 0.10, 3)])
hum = hum * (1.0 + 0.08 * np.sin(2 * np.pi * 0.65 * tt)) + bp(noise(DUR + 0.5)[:N], 3000, 7600) * 0.04
in_lab = (1.0 - seg(tt, HIT['rise1'] - 0.3, HIT['lift1'] + 0.4))
hum_env = (1.0 - 0.78 * in_lab) * (1.0 - 0.35 * seg(tt, HIT['dimCvr'], DUR))
beds[:, 0] += (hum * hum_env * 0.048).astype(np.float32)
beds[:, 1] += (hum * hum_env * 0.048).astype(np.float32)

# B. Quiet NTSB Vehicle Recorder Laboratory room air inside Beat 1 2.5D space (J-cuts cleanly out to light table!)
lab_air = lp(brown(DUR + 0.5)[:N], 520) * (0.75 + 0.25 * np.sin(2 * np.pi * 0.19 * tt))
beds[:, 0] += (norm(lab_air) * in_lab * 0.11).astype(np.float32)
beds[:, 1] += (np.roll(norm(lab_air), 640) * in_lab * 0.11).astype(np.float32)

# C. Subtle 400 Hz aircraft ground-power electrical tone L-cutting under Beats 3–4 until breaker pulled at eraseDone!
pwr_env = seg(tt, HIT['drop3'] - 0.3, HIT['dive3'] + 0.2) * (1.0 - seg(tt, HIT['eraseDone'], HIT['eraseDone'] + 0.15))
# Cut power tone out during hush1? Keep a razor-thin whisper so the viewer FEELS power still running during silence!
pwr_tone = (0.65 * np.sin(2 * np.pi * 400 * tt) + 0.25 * np.sin(2 * np.pi * 800 * tt + 0.7)) * pwr_env * 0.022
beds[:, 0] += pwr_tone.astype(np.float32)
beds[:, 1] += pwr_tone.astype(np.float32)

# ---------------- 4. VOICE (en-US-BrianMultilingualNeural, compressed & high-passed) ----------------
for v in TL['voice']:
    x, sr = sf.read(os.path.join(HERE, 'voice', 'out', v['id'] + '.wav'), dtype='float32')
    if x.ndim > 1:
        x = x.mean(1)
    x = soxr.resample(x, sr, SR)
    x = compress(x / max(1e-6, np.abs(x).max()) * 0.90, thr=0.22, ratio=3.0)
    x = hp(x, 70)
    add(voice, x.astype(np.float32), v['t'], 1.0, 0.0)

# ---------------- 5. MIX, DUCK & MASTER LIMIT ----------------
def rms(x):
    return float(np.sqrt(np.mean(x ** 2)) + 1e-12)

vo = voice.mean(1)
env = np.convolve((np.abs(vo) > 0.02).astype(np.float32), np.ones(int(0.24 * SR)) / (0.24 * SR), 'same')
env = np.clip(env * 3.0, 0.0, 1.0)
duck = 1.0 - 0.48 * env

vr = rms(voice[np.abs(voice).max(1) > 0.01])
mr = rms(music[np.abs(music).max(1) > 0.005])
music *= (vr / mr) * 10 ** (-10.5 / 20)
music *= duck[:, None].astype(np.float32)
foley *= (vr / max(rms(foley[np.abs(foley).max(1) > 0.01]), 1e-6)) * 10 ** (-9.5 / 20)
beds  *= (vr / max(rms(beds[np.abs(beds).max(1) > 0.002]), 1e-6)) * 10 ** (-24.0 / 20)

# High-pass non-voice stems at 38 Hz to keep sub-bass clean
hpf = butter(4, 38, 'high', fs=SR, output='sos')
for x in (music, foley, beds):
    x[:] = sosfilt(hpf, x, axis=0)

mix = music + foley + beds + voice

# Peak-to-RMS limiter (~11.5 dB) so mux.sh two-pass loudnorm hits -14.0 LUFS with true peak <= -1.0 dBTP
pk0 = float(np.abs(mix).max())
lvl = rms(mix)
ceil = min(pk0, lvl * 10 ** (11.5 / 20))
mix = np.stack([limit(mix[:, 0], ceil), limit(mix[:, 1], ceil)], 1).astype(np.float32)
peak = float(np.abs(mix).max())
mix *= 0.89 / peak

os.makedirs(os.path.join(HERE, 'out', 'stems'), exist_ok=True)
for nm, x in (('music', music), ('foley', foley), ('beds', beds), ('voice', voice)):
    sf.write(os.path.join(HERE, 'out', 'stems', nm + '.wav'), (x / peak * 0.89).astype(np.float32), SR)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR)
print(f'mix.wav written: {len(mix)/SR:.2f} s | limiter {20*np.log10(ceil/pk0):.1f} dB under raw peak')
used_insts = sorted({e[1] if isinstance(e, tuple) else e['inst'] for e in EV})
print('--- SAMPLER CREDITS ---')
print('\n'.join(S.credits(used_insts)))
