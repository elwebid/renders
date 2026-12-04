"""Original 30.0 s score for Silicon Sagas — Yahoo Messenger (120 BPM, F major, 15 bars).
Features two real near-silences synced to silence1 & the 0.52s ellipsis pause in vo/timeline.json,
warm marimba/vibraphone/glockenspiel/pizzicato/strings/shaker/claps (CC0 vcsl & vsco2ce),
and a seamless Fmaj9 turnaround resolving cleanly back into Bar 0.
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..'))
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(ROOT, '../..'))
sys.path.insert(0, LIB)

import numpy as np
import soundfile as sf
from core.audio import sampler as S
from core.audio.sfx import SR, add, t_, env_exp

S.seed(1998)
TL = json.load(open(os.path.join(ROOT, 'vo/timeline.json'), encoding='utf-8'))
DUR = float(TL['dur'])
BEATS = TL['beats']
SIL1 = BEATS['silence1']   # [3.625, 4.045]
ELL = BEATS['ellipsis']    # [20.090, 20.610]

BAR = 2.0
BEAT = 0.5

# 15 bars = 30.0 s in F major
CH = [
    'F', 'C',                 # Bars 0-1: Hook (CTRL+G BUZZ)
    'F', 'Dm7', 'Bb', 'C',    # Bars 2-5: 1998 Launch & Smiley Buddy List
    'Dm7', 'Bb', 'C', 'Am7',  # Bars 6-9: Cascading Scale Peak (6B+ -> 122.6M)
    'Dm9', 'Gm7',             # Bars 10-11: Oil-Trader 2016 Surprise Flip
    'Bbmaj7', 'Csus4',        # Bars 12-13: 2018 Signed Off After 20 Years
    'Fmaj9',                  # Bar 14: Loop & Comment Prompt resolving to Bar 0
]

# All pad pitches >= MIDI 53 (F3) per TECHNIQUE.md §5
PAD = {
    'F':      ['F3', 'A3', 'C4'],
    'C':      ['G3', 'C4', 'E4'],
    'Dm7':    ['F3', 'A3', 'C4', 'D4'],
    'Bb':     ['F3', 'Bb3', 'D4'],
    'Am7':    ['G3', 'A3', 'C4', 'E4'],
    'Dm9':    ['F3', 'A3', 'C4', 'E4'],
    'Gm7':    ['F3', 'G3', 'Bb3', 'D4'],
    'Bbmaj7': ['F3', 'A3', 'Bb3', 'D4'],
    'Csus4':  ['G3', 'C4', 'F4'],
    'Fmaj9':  ['G3', 'A3', 'C4', 'E4'],
}
ROOT_ = {
    'F': 'F2', 'C': 'C2', 'Dm7': 'D2', 'Bb': 'Bb2',
    'Am7': 'A2', 'Dm9': 'D2', 'Gm7': 'G2', 'Bbmaj7': 'Bb2',
    'Csus4': 'C2', 'Fmaj9': 'F2',
}

MEL = {
    0: [(0.0, 'A5', 0.5), (0.5, 'C6', 0.5), (1.0, 'F6', 0.6)],
    1: [(2.0, 'E5', 0.5), (2.5, 'G5', 0.5), (3.0, 'C6', 0.8)],
    5: [(2.0, 'G5', 0.5), (2.5, 'A5', 0.5), (3.0, 'C6', 0.5), (3.5, 'E6', 0.5)],
    8: [(2.0, 'G5', 0.5), (2.5, 'C6', 0.5), (3.0, 'E6', 0.5), (3.5, 'G6', 0.5)],
    10: [(1.5, 'A5', 0.8), (2.5, 'D6', 0.8), (3.5, 'E6', 0.5)],
    11: [(0.5, 'D5', 1.0), (2.0, 'Bb5', 1.0), (3.0, 'G5', 1.0)],
    12: [(0.0, 'D5', 1.2), (2.0, 'A4', 1.6)],
    13: [(0.0, 'C5', 1.0), (1.0, 'F5', 1.0), (2.0, 'G5', 1.5)],
    14: [(0.0, 'A5', 1.0), (1.5, 'G5', 1.0), (2.5, 'F5', 1.4)],
}

ev = []
def E(t, inst, p, d, v, pan=0.0, **kw):
    ev.append(dict(t=t, inst=inst, pitch=p, dur=d, vel=v, pan=pan, **kw))

def in_silence(t):
    return (SIL1[0] - 0.06 <= t <= SIL1[1] - 0.03) or (ELL[0] - 0.06 <= t <= ELL[1] - 0.03)

for b, ch in enumerate(CH):
    t0 = b * BAR
    if t0 >= DUR:
        break

    pad_vel = 0.21 if b >= 12 else 0.18
    for i, p in enumerate(PAD[ch][:3]):
        pan = [-0.28, 0.0, 0.28][i]
        E(t0, 'violas' if i else 'cellos', p, BAR + 0.08, pad_vel, pan, attack=0.30, release=0.55)

    if b in MEL:
        for bt, n, d in MEL[b]:
            tt = t0 + bt * BEAT
            if in_silence(tt):
                continue
            E(tt, 'marimba', n, max(0.18, d * BEAT), 0.70, 0.06)
            if d >= 1.2:
                E(tt, 'vibraphone', n, d * BEAT, 0.28, -0.10)
    else:
        tones = sorted(S.midi(p) + 12 for p in PAD[ch])
        for k, deg_idx in [(0, -1), (2, 1)]:
            tt = t0 + k * BEAT
            if not in_silence(tt):
                E(tt, 'marimba', S.name(tones[deg_idx]), 0.36, 0.40 if k == 0 else 0.34, 0.08)

    rt = ROOT_[ch]
    if b < 12:
        for k, vel in [(0, 0.66), (2, 0.52)]:
            tt = t0 + k * BEAT
            if not in_silence(tt):
                E(tt, 'contrabass_pizz', rt, 0.42, vel, 0.0)
        for k in range(8):
            tt = t0 + k * (BEAT / 2)
            if not in_silence(tt):
                E(tt, 'shaker', 'down' if k % 2 == 0 else 'up', None, 0.16 + (0.05 if k % 2 == 0 else 0.0), 0.32)

    if 6 <= b <= 9:
        for k in (1, 3):
            tt = t0 + k * BEAT
            if not in_silence(tt):
                E(tt, 'claps', 'solo', None, 0.30, -0.18)

# Crystalline accents synced to story moments
E(BEATS['stamp1998'], 'glockenspiel', 'C6', 0.9, 0.32, 0.18)
E(15.20, 'glockenspiel', 'F6', 1.0, 0.36, 0.15)
E(BEATS['oilFlip'] + 0.05, 'vibraphone', 'D4', 1.4, 0.30, -0.15)
E(BEATS['oilFlip'] + 0.05, 'vibraphone', 'A4', 1.4, 0.28, 0.15)
E(28.0, 'vibraphone', 'C5', 1.8, 0.28, -0.10)
E(28.0, 'vibraphone', 'F5', 1.8, 0.26, 0.10)

mus = S.render(ev, dur=DUR)

def kick(v):
    d = 0.20
    tt = t_(d)
    f = 64 + 74 * np.exp(-tt / 0.028)
    ph = 2 * np.pi * np.cumsum(f) / SR
    sig = (np.sin(ph) + 0.22 * np.sin(2 * ph)) * env_exp(d, 0.065) * v
    return sig.astype(np.float32)

for b in range(12):
    for k, v in [(0, 0.32), (2, 0.22)]:
        tt = b * BAR + k * BEAT
        if not in_silence(tt) and tt > 0.25:
            add(mus, kick(v), tt, 1.0, 0.0)

def carve_silence(buf, t_start, t_end, depth_db=-30.0):
    i0 = max(0, int(t_start * SR))
    i1 = min(len(buf), int(t_end * SR))
    if i1 <= i0:
        return
    g = 10 ** (depth_db / 20.0)
    env = np.ones(i1 - i0)
    ramp = min((i1 - i0) // 3, int(0.08 * SR))
    env[:] = g
    if ramp > 0:
        env[:ramp] = np.linspace(1.0, g, ramp)
        env[-ramp:] = np.linspace(g, 1.0, ramp)
    buf[i0:i1] *= env[:, None]

carve_silence(mus, SIL1[0] - 0.03, SIL1[1] - 0.02, -30.0)
carve_silence(mus, ELL[0] - 0.03, ELL[1] - 0.02, -30.0)

mus = S.room(mus, size=0.30, mix=0.12)
fade_out = int(0.45 * SR)
fade_in = int(0.04 * SR)
mus[:fade_in] *= np.linspace(0, 1, fade_in)[:, None]
mus[-fade_out:] *= (np.linspace(1, 0, fade_out)[:, None] ** 1.6)
mus *= 0.5 / max(1e-9, float(np.abs(mus).max()))

os.makedirs(os.path.join(ROOT, 'music'), exist_ok=True)
sf.write(os.path.join(ROOT, 'music/score.wav'), mus[:int(DUR * SR)], SR, subtype='PCM_24')
har = [
    {'bar': b, 't0': b * BAR, 'chord': ch, 'notes': [S.midi(p) for p in PAD[ch]], 'root': S.midi(ROOT_[ch])}
    for b, ch in enumerate(CH)
]
json.dump(har, open(os.path.join(ROOT, 'music/harmony.json'), 'w'), indent=2)
used_insts = sorted({e['inst'] for e in ev})
print('score', mus.shape, 'peak', round(float(np.abs(mus).max()), 3))
print('CREDITS:\n' + '\n'.join(S.credits(used_insts)))
