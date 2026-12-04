"""Original 30.0 s score for Silicon Sagas Reel 01 — MSN Nudge (120 BPM, G major, 15 bars).
Features two real near-silences synced to the two ellipsis pauses in vo/timeline.json,
warm marimba/vibraphone/glockenspiel/pizzicato/strings/shaker/claps (CC0 vcsl & vsco2ce),
and a seamless Gmaj9 loop turnaround back into Bar 0.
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

S.seed(1999)
TL = json.load(open(os.path.join(ROOT, 'vo/timeline.json'), encoding='utf-8'))
DUR = float(TL['dur'])
BEATS = TL['beats']
ELL1 = BEATS['ellipsis1']  # ~[0.75, 1.23]
ELL2 = BEATS['ellipsis2']  # ~[20.88, 21.38]

BAR = 2.0
BEAT = 0.5

# 15 bars = 30.0 s in G major
CH = [
    'G', 'D',                 # Bars 0-1: Hook
    'G', 'D', 'Em7', 'C',     # Bars 2-5: 1996-1999 Launch & Human Spark
    'Am7', 'D', 'G',          # Bars 6-8: 2004 Nudge Era
    'C', 'D',                 # Bars 9-10: 2009 330M+ Scale Twist
    'Em7', 'Cmaj7',           # Bars 11-12: 2011 Skype & 2013 Signed Out
    'Dsus4', 'Gmaj9',         # Bars 13-14: Loop & Comment Prompt resolving to Bar 0
]

PAD = {
    'G':     ['G3', 'B3', 'D4'],
    'D':     ['A3', 'D4', 'F#4'],
    'Em7':   ['G3', 'B3', 'D4', 'E4'],
    'C':     ['G3', 'C4', 'E4'],
    'Am7':   ['A3', 'C4', 'E4', 'G4'],
    'Cmaj7': ['G3', 'B3', 'C4', 'E4'],
    'Dsus4': ['A3', 'D4', 'G4'],
    'Gmaj9': ['A3', 'B3', 'D4', 'F#4'],
}
ROOT_ = {
    'G': 'G2', 'D': 'D2', 'Em7': 'E2', 'C': 'C2',
    'Am7': 'A2', 'Cmaj7': 'C2', 'Dsus4': 'D2', 'Gmaj9': 'G2',
}

# Sparse marimba melodies in breathing pockets & turnarounds
MEL = {
    0: [(0.0, 'B5', 0.5), (0.5, 'D6', 0.5), (1.0, 'G6', 0.6)],
    1: [(2.0, 'F#5', 0.5), (2.5, 'A5', 0.5), (3.0, 'D6', 1.0)],
    5: [(2.0, 'E5', 0.5), (2.5, 'G5', 0.5), (3.0, 'C6', 0.5), (3.5, 'B5', 0.5)],
    8: [(2.5, 'B5', 0.5), (3.0, 'D6', 0.5), (3.5, 'G6', 0.5)],
    11: [(1.0, 'E5', 1.0), (2.0, 'B5', 1.0), (3.0, 'G5', 1.0)],
    12: [(0.0, 'E5', 1.2), (2.0, 'B4', 1.6)],
    13: [(0.0, 'D5', 1.0), (1.0, 'G5', 1.0), (2.0, 'A5', 1.5)],
    14: [(0.0, 'B5', 1.0), (1.5, 'A5', 1.0), (2.5, 'G5', 1.4)],
}

ev = []
def E(t, inst, p, d, v, pan=0.0, **kw):
    ev.append(dict(t=t, inst=inst, pitch=p, dur=d, vel=v, pan=pan, **kw))

def in_silence(t):
    return (ELL1[0] - 0.08 <= t <= ELL1[1] - 0.04) or (ELL2[0] - 0.05 <= t <= ELL2[1] - 0.02)

for b, ch in enumerate(CH):
    t0 = b * BAR
    if t0 >= DUR:
        break

    # Warm pad (skip starting pads inside silence #2; light pad under nostalgic turn)
    pad_vel = 0.22 if b >= 11 else 0.19
    for i, p in enumerate(PAD[ch][:3]):
        pan = [-0.28, 0.0, 0.28][i]
        E(t0, 'violas' if i else 'cellos', p, BAR + 0.08, pad_vel, pan, attack=0.32, release=0.55)

    # Marimba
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

    # Pizzicato contrabass & light shaker (paused in silences & relaxed in final bars 12-14)
    rt = ROOT_[ch]
    if b < 12:
        for k, vel in [(0, 0.68), (2, 0.54)]:
            tt = t0 + k * BEAT
            if not in_silence(tt):
                E(tt, 'contrabass_pizz', rt, 0.42, vel, 0.0)
        for k in range(8):
            tt = t0 + k * (BEAT / 2)
            if not in_silence(tt):
                E(tt, 'shaker', 'down' if k % 2 == 0 else 'up', None, 0.16 + (0.05 if k % 2 == 0 else 0.0), 0.32)

    # Playful claps in Nudge Era & 2009 climb (Bars 6-9)
    if 6 <= b <= 9:
        for k in (1, 3):
            tt = t0 + k * BEAT
            if not in_silence(tt):
                E(tt, 'claps', 'solo', None, 0.30, -0.18)

# Crystalline accents synced to story moments
E(BEATS['hotmailDock'], 'glockenspiel', 'D6', 0.9, 0.34, 0.2)
E(BEATS['counterEnd'], 'glockenspiel', 'G6', 1.0, 0.36, 0.15)
E(BEATS['skypeSlam'], 'vibraphone', 'E4', 1.5, 0.32, -0.15)
E(BEATS['skypeSlam'], 'vibraphone', 'B4', 1.5, 0.28, 0.15)
E(28.0, 'vibraphone', 'D5', 1.8, 0.28, -0.1)
E(28.0, 'vibraphone', 'F#5', 1.8, 0.26, 0.1)

mus = S.render(ev, dur=DUR)

# Soft synthetic kick with 2nd harmonic warmth (skips silences & outro fade)
def kick(v):
    d = 0.20
    tt = t_(d)
    f = 65 + 75 * np.exp(-tt / 0.028)
    ph = 2 * np.pi * np.cumsum(f) / SR
    sig = (np.sin(ph) + 0.22 * np.sin(2 * ph)) * env_exp(d, 0.065) * v
    return sig.astype(np.float32)

for b in range(12):
    for k, v in [(0, 0.34), (2, 0.24)]:
        tt = b * BAR + k * BEAT
        if not in_silence(tt) and tt > 0.25:
            add(mus, kick(v), tt, 1.0, 0.0)

# Carve clean near-silences (-28 dB duck) across ellipsis #1 and ellipsis #2
def carve_silence(buf, t_start, t_end, depth_db=-28.0):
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

carve_silence(mus, ELL1[0] - 0.03, ELL1[1] - 0.02, -30.0)
carve_silence(mus, ELL2[0] - 0.03, ELL2[1] - 0.02, -30.0)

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
