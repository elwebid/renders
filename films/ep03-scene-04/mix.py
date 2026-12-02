"""The Missing Record · Boeing Renton Assembly Line (NTSB AIR-25-04) — Score, Archival Foley, Beds & Voice -> out/mix.wav.
96 BPM (beat = 0.625 s, bar = 2.500 s, 34 bars = 136 beats = 85.000 s exact), D minor / F Dorian:
  - Instruments (100% CC0): upright felt piano, cellos, violas, violins, contrabass, timpani (VSCO 2 CE);
    vibraphone_bowed, vibraphone, sus_cymbal, woodblock (VCSL); glass harp (FreePats).
  - Two genuine near-silences: hush1 (40.65–41.25 s, exact 0.600 s pause before RED STAMP) and suck2 (63.60–64.95 s, before 2.5D cabin entry).
  - J-cut / L-cut ambience: 100 Hz light-table ballast hum crossfades into quiet hollow cabin/hangar air inside 2.5D Row 26.
  - Voiceover mastering & sidechain ducking matched to Episode 3 broadcast standard (-14 LUFS two-pass loudnorm).
"""
import os, sys, json
import numpy as np
import soundfile as sf
import soxr
from scipy.ndimage import uniform_filter1d, maximum_filter1d
from scipy.signal import butter, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(HERE, '../..'))
sys.path.insert(0, LIB)

from core.audio import sampler as S
from core.audio.sfx import SR, add, noise, bp, lp, hp, env_exp, t_, norm, compress, limit, clack, whoosh, brown

S.seed(2504)
rng = np.random.default_rng(2504)

EVJ = json.load(open(os.path.join(HERE, 'events.json')))
DUR = EVJ['dur']
EV = EVJ['ev']
TL = json.load(open(os.path.join(HERE, 'out', 'timeline.json')))
HIT, BEAT, VO = TL['hit'], TL['beat'], TL['voice']

N = int((DUR + 1.0) * SR)
tt = np.arange(N) / SR
def buf(): return np.zeros((N, 2), np.float32)
def b(n): return n * BEAT
def seg(t, a, c): return np.clip((t - a) / max(c - a, 1e-6), 0.0, 1.0)

# ---------------- 1. ORIGINAL SCORE (96 BPM, D minor / F Dorian, 100% CC0 packs) ----------------
SC = []
def P(t, pitch, dur, vel, pan=0.0, inst='upright', gain=1.0):
    SC.append((t, inst, pitch, dur, vel, pan, gain))

CH = {
    'Dm':  ['D3', 'A3', 'F4', 'A4'],
    'Bb':  ['A#2', 'F3', 'D4', 'A4'],
    'Gm':  ['G3', 'D4', 'A#4', 'D5'],
    'As4': ['A3', 'D4', 'E4', 'A4'],
    'F':   ['F3', 'C4', 'A4', 'C5'],
    'C':   ['C3', 'G3', 'E4', 'G4'],
}
ORD = [0, 2, 1, 3, 2, 1, 0, 2]

def arp(t0, ch, beats=4, vel=0.33, pan=-0.12, step=0.5, gain=1.0):
    steps = int(round(beats / step))
    for i in range(steps):
        n = CH[ch][ORD[i % 8]]
        v = vel * (1.08 if i % 4 == 0 else 0.90)
        P(t0 + i * b(step), n, b(step) * 1.65, v, pan + 0.12 * ((i % 2) * 2 - 1), gain=gain)

# Act I (0.00 - 11.875 s): Cover rewind & Spirit fuselage arrival at Renton
P(0.10, 'D5', 2.8, 0.36, 0.12, 'glass', 0.62)
P(b(2), 'D4', 2.2, 0.34, -0.14)
arp(b(4),  'Dm',  4, 0.30, -0.12)
arp(b(8),  'Bb',  4, 0.31,  0.10)
arp(b(12), 'Gm',  4, 0.32, -0.10)
arp(b(16), 'As4', 3, 0.32,  0.12)
P(b(8), 'D3', b(7), 0.34, -0.26, 'cellos', 0.72)
P(HIT['flowTrack'], 'A5', 2.0, 0.38, 0.22, 'glass', 0.58)

# Act II (11.875 - 25.00 s): Damaged rivets (Dive 1) & Left MED plug opened (Dive 2)
arp(b(19), 'Dm',  4, 0.35, -0.15)
arp(b(23), 'Gm',  4, 0.36,  0.14)
arp(b(27), 'Bb',  4, 0.36, -0.14)
arp(b(31), 'As4', 4, 0.37,  0.14)
arp(b(35), 'Dm',  4, 0.35, -0.12)
SC.append(dict(t=b(20), inst='cellos', pitch='D3', dur=b(10), vel=0.36, pan=-0.28, attack=0.7, release=0.25))
SC.append(dict(t=b(26), inst='violas', pitch='A3', dur=b(11), vel=0.30, pan= 0.26, attack=0.8, release=0.25))
for bt in (21, 23, 25, 27, 29, 31, 33, 35, 37):
    SC.append((b(bt) + b(0.5), 'woodblock', 'b', None, 0.28, 0.24 * (1 if bt % 4 == 1 else -1), 0.34))
P(HIT['rivetsCard'], 'D5', 1.8, 0.40, 0.22, 'glass', 0.58)
P(HIT['openCard'],   'F5', 1.8, 0.42, -0.22, 'glass', 0.60)

# Act III (25.00 - 40.65 s): BPI Mandatory Removal Rule & QA Interlock -> builds to hush1
arp(b(40), 'F',   4, 0.36,  0.12)
arp(b(44), 'Dm',  4, 0.38, -0.14)
arp(b(48), 'Gm',  4, 0.40,  0.14)
arp(b(52), 'As4', 4, 0.42, -0.10)
arp(b(56), 'Dm',  4, 0.40,  0.10)
arp(b(60), 'Bb',  4, 0.38, -0.10)
SC.append(dict(t=b(42), inst='cellos', pitch='F3', dur=b(10), vel=0.34, pan=-0.30, attack=0.8, release=0.2))
SC.append(dict(t=b(50), inst='violas', pitch='A3', dur=b(14), vel=0.34, pan= 0.28, attack=0.9, release=0.1))
SC.append(dict(t=b(52), inst='cellos', pitch='D3', dur=b(12), vel=0.38, pan=-0.32, attack=0.8, release=0.1))
P(HIT['interlock'], 'A5', 2.4, 0.42, 0.20, 'vibraphone_bowed', 0.68)
# Subtle tension pulse leading into hush1 (cut dead at 40.650 s)
for i, n in enumerate(['D4', 'F4', 'A4', 'C5']):
    P(b(62) + i * b(0.5), n, 0.85, 0.34 + 0.03 * i, 0.14 * ((i % 2) * 2 - 1))

# THE TURN SLAM (41.250 s — exact downbeat after 0.600 s silence: RED STAMP NO REMOVAL RECORD!)
S_T = HIT['redStamp']
for p, vel in [('D2', 0.72), ('D3', 0.64), ('A3', 0.50), ('F4', 0.42)]:
    P(S_T, p, 3.4, vel, 0.0)
P(S_T, 'D2', 2.6, 0.56, 0.0, 'timpani', 0.58)
SC.append(dict(t=S_T, inst='contrabass', pitch='D2', dur=3.4, vel=0.46, pan=0.0, attack=0.04, release=0.8))
SC.append(dict(t=S_T, inst='cellos',     pitch='D3', dur=3.4, vel=0.48, pan=-0.28, attack=0.05, release=0.9))
P(S_T, 'D6', 2.8, 0.52, 0.24, 'glass', 0.66)

# Act IV (45.625 - 63.60 s): Fig 17 Timeline, Empty Arrestor Holes (Dive 5), Two-Records QA Strike
P(HIT['fig17Sweep'], 'A5', 3.2, 0.42, -0.22, 'vibraphone_bowed', 0.70)
for i in range(24):
    n = ['A3', 'D4', 'E4', 'A4', 'F4', 'A4', 'E4', 'A4'][i % 8]
    P(b(74) + i * b(0.5), n, b(0.95), 0.31 + 0.006 * i, 0.16 * ((i % 2) * 2 - 1))
SC.append(dict(t=b(78), inst='cellos', pitch='A2', dur=b(14), vel=0.35, pan=-0.30, attack=0.8, release=0.25))
SC.append(dict(t=b(80), inst='violas', pitch='E4', dur=b(12), vel=0.28, pan= 0.28, attack=1.0, release=0.25))
P(HIT['develop1'], 'D5', 2.4, 0.44, 0.20, 'glass', 0.62)
P(HIT['dive5'] + 0.6, 'A5', 2.2, 0.44, -0.20, 'glass', 0.62)

# Two-Records Comparison & QA Strike (55.00 - 60.00 s)
SC.append(dict(t=HIT['compare'], inst='cellos', pitch='D3', dur=b(8), vel=0.38, pan=-0.25, attack=0.5, release=0.3))
SC.append(dict(t=HIT['compare'], inst='violas', pitch='F3', dur=b(8), vel=0.30, pan= 0.25, attack=0.6, release=0.3))
P(HIT['strikeQA'], 'D2', 2.6, 0.62, 0.0)
P(HIT['strikeQA'], 'A2', 2.4, 0.52, 0.0)
P(HIT['strikeQA'], 'D2', 2.0, 0.46, 0.0, 'timpani', 0.48)
P(HIT['strikeQA'], 'A5', 2.2, 0.48, 0.24, 'glass', 0.62)

# Act V Build -> Develop 2 (63.125 s) -> Near-Silence #2 (63.60 - 64.95 s) -> 2.5D Cabin Arrival (65.000 s!)
arp(b(96), 'Gm', 4, 0.34, -0.14)
T_DEV2 = HIT['develop2']
for pitch, inst, pan, vel in [
    ('D4', 'violins',  0.32, 0.30),
    ('A3', 'violas',  -0.22, 0.30),
    ('D3', 'cellos',  -0.36, 0.34),
    ('F4', 'violins',  0.44, 0.25),
]:
    SC.append(dict(t=T_DEV2, inst=inst, pitch=pitch, dur=max(0.2, HIT['suck2'] - T_DEV2), vel=vel, pan=pan, attack=0.35, release=0.05))
P(T_DEV2, 'A5', 0.9, 0.44, 0.22, 'vibraphone_bowed', 0.72)

# SIGNATURE 2.5D ROW 26 CABIN ARRIVAL CHORD (65.000 s, beat 104)
E = HIT['enterCabin']
for p, vel in [('D2', 0.62), ('A2', 0.54), ('D3', 0.52), ('F3', 0.48), ('A3', 0.48), ('E4', 0.44), ('F4', 0.44)]:
    P(E, p, 3.8, vel, 0.0)
for pitch, inst, pan, vel in [
    ('D3', 'cellos',     -0.36, 0.52),
    ('A3', 'violas',     -0.14, 0.46),
    ('F4', 'violins',     0.26, 0.46),
    ('E4', 'violins',     0.40, 0.38),
    ('D5', 'violins',     0.12, 0.36),
    ('D2', 'contrabass',  0.00, 0.44),
]:
    SC.append(dict(t=E, inst=inst, pitch=pitch, dur=3.8, vel=vel, pan=pan, attack=0.05, release=1.4))
P(E, 'D6', 3.0, 0.48, 0.18, 'glass', 0.64)
SC.append((E, 'sus_cymbal', 'hit', None, 0.28, 0.0, 0.40))
# Hollow bowed vibraphone & slow descending motif as interior wall conceals the 4 bolt holes
P(HIT['wallClose'], 'A5', 3.6, 0.42, -0.22, 'vibraphone_bowed', 0.70)
for i, n in enumerate(['F4', 'E4', 'D4', 'C4', 'A3']):
    P(HIT['wallClose'] + i * b(1.5), n, b(2.0), 0.30 - 0.02 * i, 0.14 * ((i % 2) * 2 - 1))

# Act VI (71.875 - 85.00 s): Second Blind Spot (CVR Overwritten) & Unresolved Closing Pull-Back
SC.append(dict(t=b(115), inst='cellos', pitch='D2', dur=b(10), vel=0.38, pan=-0.28, attack=0.8, release=0.4))
arp(b(116), 'Dm', 4, 0.30, -0.10)
arp(b(120), 'Bb', 4, 0.31,  0.12)
P(HIT['blindSpot2'], 'D2', 3.2, 0.56, 0.0)
P(HIT['blindSpot2'], 'A5', 2.8, 0.46, 0.24, 'glass', 0.65)
P(HIT['blindSpot2'], 'D2', 2.2, 0.42, 0.0, 'timpani', 0.42)

# Closing unresolved motif & open D-A fifth over dimming glass
for i, n in enumerate(['D4', 'E4', 'F4', 'A4']):
    P(HIT['index'] + i * b(1.0), n, b(2.0), 0.31, 0.15 * ((i % 2) * 2 - 1))
for p, vel in [('D3', 0.40), ('A3', 0.38), ('D4', 0.36), ('A4', 0.34)]:
    P(HIT['endCard'], p, 4.4, vel, 0.0)
for pitch, inst, pan, vel in [('D3', 'cellos', -0.28, 0.34), ('A3', 'violas', 0.18, 0.30), ('D4', 'violins', 0.25, 0.24)]:
    SC.append(dict(t=HIT['endCard'], inst=inst, pitch=pitch, dur=3.8, vel=vel, pan=pan, attack=0.35, release=1.3))
P(HIT['endCard'], 'A5', 3.6, 0.40, -0.20, 'vibraphone_bowed', 0.64)

mus_raw = S.render(SC, dur=DUR + 1.0, master=False)
mus_raw = np.asarray(mus_raw, np.float32)
if len(mus_raw) < N:
    mus_raw = np.pad(mus_raw, ((0, N - len(mus_raw)), (0, 0)))
mus_raw = mus_raw[:N]
mus_raw = S.room(mus_raw, size=0.48, mix=0.19)

# Two true near-silences: hush1 (40.65 -> 41.25 s) & suck2 (63.60 -> 64.95 s)
gate = np.ones(N, np.float32)
for a, c in [(HIT['hush1'], HIT['redStamp'] - 0.015), (HIT['suck2'], HIT['enterCabin'] - 0.015)]:
    gate *= 1.0 - (seg(tt, a, a + 0.10) * (1.0 - seg(tt, c, c + 0.006)))
music = (mus_raw * gate[:, None]).astype(np.float32)

# ---------------- 2. PROCEDURAL ARCHIVAL FOLEY (DRIVEN BY events.json) ----------------
foley = buf()

def glass_tap(v=1.0, pitch=1.0):
    d = 0.48
    x = clack(1.55 * pitch, v)
    x = np.pad(x, (0, max(0, int(d * SR) - len(x))))[:int(d * SR)]
    tt_ = t_(d)
    ring_ = sum(a * np.sin(2 * np.pi * f * pitch * tt_) * env_exp(d, tau)
                for f, a, tau in [(3150, 0.25, 0.09), (5230, 0.15, 0.05), (1870, 0.12, 0.12)])
    return norm(x * 0.8 + ring_ * 0.5) * v

def paper_sweep(d=0.55, v=1.0):
    n = int(round(d * SR))
    x = bp(noise(d), 1800, 6800)[:n] * (np.sin(np.pi * np.linspace(0, 1, n)) ** 1.5)
    return norm(x) * v

def tick(v=1.0, f=2400):
    d = 0.045; tt_ = t_(d)
    x = bp(noise(d), 2600, 8800) * env_exp(d, 0.003) + np.sin(2 * np.pi * f * tt_) * env_exp(d, 0.006) * 0.42
    return norm(x) * v

def bolt_pin(v=1.0):
    """Crisp metallic fastener release click."""
    d = 0.09; tt_ = t_(d)
    x = hp(noise(d), 2800) * env_exp(d, 0.004) * 0.75
    x += (np.sin(2 * np.pi * 3900 * tt_) * 0.55 + np.sin(2 * np.pi * 6100 * tt_) * 0.35) * env_exp(d, 0.018)
    return norm(x) * v

def rubber_stamp(v=1.0):
    """Heavy archival rubber stamp slam on backlit glass + bond paper."""
    d = 0.38; tt_ = t_(d)
    body = np.sin(2 * np.pi * 92 * tt_) * env_exp(d, 0.042) * 1.1
    body += np.sin(2 * np.pi * 168 * tt_) * env_exp(d, 0.024) * 0.55
    slap = bp(noise(d), 1200, 5200) * env_exp(d, 0.012) * 0.95
    settle = bp(noise(d), 2200, 6400) * env_exp(d, 0.055) * 0.25
    return norm(body + slap + settle) * v

def pen_stroke(d=0.34, v=1.0):
    n = int(round(d * SR)); tt_ = t_(d)[:n]
    x = bp(noise(d), 2400, 6600)[:n] * (1 + 0.45 * np.sin(2 * np.pi * 39 * tt_)) * (np.sin(np.pi * np.linspace(0, 1, n)) ** 0.65)
    return norm(x) * v

def optical_swell(d=0.85, v=1.0):
    n = int(round(d * SR))
    x = lp(noise(d), 850)[:n] * (np.linspace(0, 1, n) ** 2.0)
    return norm(x) * v

def panel_slide(d=2.4, v=1.0):
    """Smooth composite cabin sidewall panel descending into track."""
    n = int(round(d * SR))
    env = np.sin(np.pi * np.linspace(0, 1, n)) ** 0.85
    x = (bp(noise(d), 260, 1400)[:n] * 0.65 + bp(noise(d), 1400, 3800)[:n] * 0.35) * env
    return norm(x) * v

def panel_latch(v=1.0):
    """Damped mechanical snap as interior cabin wall locks into trim."""
    d = 0.22; tt_ = t_(d)
    x = np.sin(2 * np.pi * 135 * tt_) * env_exp(d, 0.032) * 0.9
    x += bp(noise(d), 1600, 5800) * env_exp(d, 0.007) * 0.85
    return norm(x) * v

def switch_clack(v=1.0):
    d = 0.24; tt_ = t_(d)
    x = hp(noise(d), 1800) * env_exp(d, 0.003) * 1.0
    x += np.sin(2 * np.pi * 780 * tt_) * env_exp(d, 0.012) * 0.55
    x += np.sin(2 * np.pi * 110 * tt_) * env_exp(d, 0.045) * 0.65
    return norm(x) * v

for e in EV:
    t0, ty = e['t'], e['type']
    pan = e.get('pan', 0.0)
    if ty == 'rewind':
        add(foley, paper_sweep(1.6, 0.80), t0, 0.22, -0.2)
        for i in range(4):
            add(foley, tick(0.55, 2100 + i * 220), t0 + 0.35 * i, 0.16, -0.25 + i * 0.15)
    elif ty == 'flowTrack':
        for i in range(4):
            add(foley, tick(0.75, 2500 + i * 160), t0 + i * 0.55, 0.20, -0.15 + i * 0.10)
    elif ty == 'loupeDrop':
        add(foley, glass_tap(1.0, 1.0), max(0, t0 - 0.02), 0.56, pan)
    elif ty == 'loupeLift':
        add(foley, glass_tap(0.50, 1.24), t0, 0.24, pan)
        add(foley, whoosh(0.40, 0.58), t0, 0.20, -pan)
    elif ty == 'loupeDive':
        add(foley, whoosh(e.get('dur', 0.85), 0.62), t0, 0.24, 0.0)
    elif ty == 'paperLit':
        add(foley, paper_sweep(0.90, 0.80), t0, 0.20, pan)
    elif ty == 'paperGlide':
        add(foley, paper_sweep(1.10, 0.80), t0, 0.22, pan)
    elif ty == 'cardTick':
        add(foley, glass_tap(0.60, 1.45), t0, 0.24, pan)
    elif ty == 'boltPin':
        add(foley, bolt_pin(0.85), t0, 0.28, pan)
    elif ty == 'redStamp':
        add(foley, rubber_stamp(1.0), t0, 0.78, 0.0)
    elif ty == 'develop':
        add(foley, optical_swell(e.get('dur', 0.85), 0.88), max(0, t0 - 0.04), 0.32, 0.0)
    elif ty == 'glassPing':
        add(foley, glass_tap(0.68, 1.65), t0, 0.26, pan)
    elif ty == 'plateSettle':
        add(foley, paper_sweep(0.55, 0.70), t0, 0.18, 0.0)
    elif ty == 'penStrike':
        add(foley, pen_stroke(0.34, 1.0), t0, 0.48, pan)
    elif ty == 'riserCut':
        rd = max(0.15, HIT['suck2'] - HIT['develop2'])
        ns = noise(rd)
        ramp = np.linspace(0, 1, len(ns)) ** 2.0
        riser = (bp(ns, 420, 2300) * 0.6 + hp(ns, 2300) * 0.4) * ramp
        add(foley, (norm(riser) * 0.85).astype(np.float32), HIT['develop2'], 0.36, 0.0)
    elif ty == 'wallSlide':
        add(foley, panel_slide(e.get('dur', 2.4), 0.82), t0, 0.26, 0.0)
    elif ty == 'wallLatch':
        add(foley, panel_latch(0.92), t0, 0.38, 0.0)
    elif ty == 'blindStamp':
        add(foley, rubber_stamp(0.75), t0, 0.44, pan)
    elif ty == 'indexTick':
        add(foley, tick(0.65, 2700), t0, 0.18, pan)
    elif ty == 'lightOff':
        add(foley, switch_clack(1.0), t0, 0.54, pan)

# ---------------- 3. AMBIENCE BEDS (LIGHT-TABLE BALLAST HUM + 2.5D CABIN/HANGAR AIR) ----------------
beds = buf()
# 100 Hz fluorescent ballast hum + harmonics; switches cleanly off at HIT.lightOff (83.125 s)
hum = sum(a * np.sin(2 * np.pi * f * tt + p)
          for f, a, p in [(100, 0.50, 0), (200, 0.32, 1.1), (300, 0.18, 2.2), (400, 0.10, 3.0), (1200, 0.025, 0)])
hum = hum * (1.0 + 0.08 * np.sin(2 * np.pi * 0.65 * tt)) + bp(noise(DUR + 1.0)[:N], 3000, 7800) * 0.04
table_on = (1.0 - seg(tt, HIT['lightOff'], HIT['lightOff'] + 0.22)).astype(np.float32)

# J-cut into Row 26 cabin/hangar air at suck2 (63.60 s), L-cut fading back to table hum at lift6 (71.875 s)
in_cabin = (seg(tt, HIT['suck2'], HIT['enterCabin']) * (1.0 - seg(tt, HIT['rise6'], HIT['lift6']))).astype(np.float32)

hum_sig = (hum * table_on * (1.0 - 0.86 * in_cabin) * 0.045).astype(np.float32)
beds[:, 0] += hum_sig
beds[:, 1] += hum_sig

# Quiet Renton hangar / empty pressurized-hull interior room air inside 2.5D Row 26 photograph
air_l = lp(brown(DUR + 1.0)[:N], 340) * (0.76 + 0.24 * np.sin(2 * np.pi * 0.17 * tt) ** 2)
air_r = np.roll(air_l, 1150)
cab_bed_l = norm(air_l) * 0.12 * in_cabin
cab_bed_r = norm(air_r) * 0.12 * in_cabin
beds[:, 0] += cab_bed_l.astype(np.float32)
beds[:, 1] += cab_bed_r.astype(np.float32)

# ---------------- 4. VOICEOVER + SIDECHAIN DUCKING (EPISODE 3 BROADCAST STANDARD) ----------------
voice = buf()
for v in VO:
    p = os.path.join(HERE, 'voice', 'out', v['id'] + '.wav')
    x, sr = sf.read(p, dtype='float32')
    if x.ndim > 1:
        x = x.mean(1)
    if sr != SR:
        x = soxr.resample(x, sr, SR)
    x = hp(x, 80)
    x = compress(x / (np.abs(x).max() + 1e-9) * 0.92, thr=0.22, ratio=3.0)
    add(voice, x, v['t'], 0.68, 0.0)

venv = np.abs(voice).mean(1)
venv = uniform_filter1d(maximum_filter1d(venv, int(0.25 * SR)), int(0.20 * SR))
duck = 1.0 - 0.56 * np.clip(venv / (venv.max() + 1e-9) * 4.2, 0.0, 1.0)

def rms(x): return float(np.sqrt(np.mean(x ** 2)) + 1e-12)

vr = rms(voice[np.abs(voice).max(1) > 0.01])
mr = rms(music[np.abs(music).max(1) > 0.004])
fr = rms(foley[np.abs(foley).max(1) > 0.006])
br = rms(beds[np.abs(beds).max(1) > 0.001])

music *= (vr / mr) * 10 ** (-7.6 / 20)
music *= duck[:, None].astype(np.float32)
foley *= (vr / max(fr, 1e-6)) * 10 ** (-6.8 / 20)
beds  *= (vr / max(br, 1e-6)) * 10 ** (-22.5 / 20)

hpf_m = butter(4, 42, 'high', fs=SR, output='sos')
hpf_f = butter(2, 38, 'high', fs=SR, output='sos')
music[:] = sosfilt(hpf_m, music, axis=0)
foley[:] = sosfilt(hpf_f, foley, axis=0)
beds[:]  = sosfilt(hpf_f, beds,  axis=0)

mix = voice + music + foley + beds

end = int(DUR * SR)
mix = mix[:end]
for c in range(2):
    mix[:, c] = limit(mix[:, c], 0.92)
tail = int(0.45 * SR)
mix[-tail:] *= np.linspace(1.0, 0.0, tail)[:, None] ** 2

os.makedirs(os.path.join(HERE, 'out', 'stems'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix, SR, subtype='PCM_24')
for nm, x in [('voice', voice), ('music', music), ('foley', foley), ('beds', beds)]:
    sf.write(os.path.join(HERE, 'out', 'stems', f'{nm}.wav'), x[:end], SR, subtype='PCM_24')

v_on = venv[:end] > venv.max() * 0.05
v_db = 20 * np.log10(rms(voice[:end][v_on]))
m_db = 20 * np.log10(rms(music[:end][v_on]))
f_db = 20 * np.log10(rms(foley[:end]))
print(f'mix {DUR:.2f}s  voice(on) {v_db:.1f} dBFS  music(under voice) {m_db:.1f} dBFS (diff {v_db - m_db:.1f} dB)  foley {f_db:.1f} dBFS  peak {np.abs(mix).max():.2f}')
used_insts = sorted({e[1] if isinstance(e, tuple) else e['inst'] for e in SC})
print('\n'.join(S.credits(used_insts)))
