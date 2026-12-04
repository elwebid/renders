"""Procedural sensory foley for Silicon Sagas — Yahoo Messenger (48 kHz stereo).
Reads out/events.json, out/camspeed.json, music/harmony.json -> writes out/sfx.wav.
"""
import json
import os
import sys
import wave

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..'))
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(ROOT, '../..'))
sys.path.insert(0, os.path.join(LIB, 'core/audio'))

import numpy as np
from sfx import SR, t_, env_exp, bp, lp, noise, norm, whoosh, thump, click, step, add

ev = json.load(open(os.path.join(ROOT, 'out/events.json'), encoding='utf-8'))['ev']
cam = json.load(open(os.path.join(ROOT, 'out/camspeed.json'), encoding='utf-8'))
HAR = json.load(open(os.path.join(ROOT, 'music/harmony.json'), encoding='utf-8'))
TL = json.load(open(os.path.join(ROOT, 'vo/timeline.json'), encoding='utf-8'))

DUR = float(TL['dur'])
N = int(DUR * SR)
out = np.zeros((N, 2), dtype=np.float64)

hz = lambda m: 440.0 * (2.0 ** ((m - 69) / 12.0))

def f_major_note(idx, oct_base=77):
    # F major pentatonic: F, G, A, C, D
    deg = [0, 2, 4, 7, 9, 12, 14]
    return oct_base + deg[idx % len(deg)] + 12 * (idx // len(deg))

def bell(f, d=0.9, v=1.0):
    tt = t_(d)
    x = sum(
        a * np.sin(2 * np.pi * f * r * tt) * env_exp(d, tau)
        for r, a, tau in [(1.0, 1.0, 0.35), (2.01, 0.42, 0.22), (3.0, 0.22, 0.14), (4.18, 0.12, 0.08)]
    )
    return norm(x * (1 - np.exp(-tt / 0.002))) * v

def poppy(f0=500, f1=1350, d=0.14, v=1.0):
    tt = t_(d)
    f = f0 + (f1 - f0) * (tt / d)
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, 0.04)) * v

def yahoo_buzz_sfx(d=0.66, amp=1.0):
    """Sharp retro BUZZ buzzer + crisp wooden window rattle."""
    tt = t_(d)
    # 34 Hz rapid square-like buzzer pulse modulation
    pulse = np.maximum(0.0, np.sin(2 * np.pi * 34.0 * tt)) ** 0.65
    f_sweep = 215.0 - 28.0 * (tt / d)
    tone = (
        1.0 * np.sin(2 * np.pi * np.cumsum(f_sweep) / SR)
        + 0.72 * np.sin(2 * np.pi * np.cumsum(f_sweep * 2.01) / SR)
        + 0.42 * np.sin(2 * np.pi * np.cumsum(f_sweep * 3.04) / SR)
    )
    rattle = bp(noise(d), 480, 2900) * (0.30 + 0.70 * pulse)
    desk_thud = np.sin(2 * np.pi * 84.0 * tt * (1 - 0.15 * tt)) * env_exp(d, 0.14)
    env = env_exp(d, 0.26) * (1 - np.exp(-tt / 0.003))
    sig = (tone * (0.25 + 0.75 * pulse) + rattle * 0.58 + desk_thud * 0.42) * env
    return norm(sig) * 0.74 * amp

def retro_signout_chime():
    """Soft nostalgic descending 4-note retro sign-out chime (F6 -> D6 -> C6 -> A5) for 17 July 2018."""
    d = 1.85
    buf = np.zeros(int(d * SR), dtype=np.float64)
    notes = [(0.00, hz(89), 0.70, 0.58), (0.20, hz(86), 0.75, 0.54), (0.40, hz(84), 0.85, 0.58), (0.64, hz(81), 1.15, 0.72)]
    for t0, f, nd, gv in notes:
        tt = t_(nd)
        tone = (
            np.sin(2 * np.pi * f * tt) * env_exp(nd, 0.42)
            + 0.28 * np.sin(2 * np.pi * f * 2.0 * tt) * env_exp(nd, 0.18)
            + 0.08 * np.sin(2 * np.pi * f * 3.0 * tt) * env_exp(nd, 0.08)
        )
        tone = lp(tone * (1 - np.exp(-tt / 0.006)), 3600)
        s = int(t0 * SR)
        n = min(len(tone), len(buf) - s)
        buf[s:s + n] += norm(tone[:n]) * gv
    return norm(buf) * 0.44

def card_flip_snap():
    d = 0.24
    tt = t_(d)
    paper = bp(noise(d), 900, 4200) * np.sin(np.pi * tt / d) ** 1.4
    snap = click(1.4, 0.65)
    buf = np.zeros(int((d + 0.1) * SR), dtype=np.float64)
    buf[:len(paper)] += norm(paper) * 0.45
    s0 = int(0.14 * SR)
    buf[s0:s0 + len(snap)] += snap[:len(buf) - s0] * 0.65
    return norm(buf) * 0.42

R = np.random.default_rng(1998)

for e in sorted(ev, key=lambda x: x['t']):
    t = float(e['t'])
    ty = e['type']
    k = int(e.get('k', 0))
    pan = float(R.uniform(-0.22, 0.22))

    if ty == 'key_press':
        add(out, click(1.5, 0.48), t, 1.0, -0.05)
        add(out, click(1.8, 0.52), t + 0.015, 1.0, 0.05)
    elif ty == 'buzz_rattle':
        amp = float(e.get('amp', 1.0))
        add(out, yahoo_buzz_sfx(0.66 if amp > 0.8 else 0.46, amp), t, 1.0, 0.0)
        add(out, thump(0.32 * amp, 78), t, 1.0, 0.0)
    elif ty == 'stamp_pop':
        add(out, thump(0.45, 92), t, 1.0, 0.1)
        add(out, step(0.22), t + 0.01, 1.0, 0.1)
    elif ty == 'smiley_pop':
        add(out, poppy(440, 1340, 0.16, 0.28), t, 1.0, 0.15)
        add(out, bell(hz(81), 0.55, 0.18), t + 0.04, 1.0, 0.15)
    elif ty == 'status_chime':
        f = hz(f_major_note(k, 77))
        add(out, bell(f, 0.45, 0.24), t, 1.0, -0.20 + k * 0.20)
        add(out, poppy(620 + k * 100, 1180 + k * 120, 0.09, 0.12), t, 1.0, -0.20 + k * 0.20)
    elif ty == 'tab_pop':
        add(out, poppy(520, 1280, 0.11, 0.20), t, 1.0, 0.25)
        add(out, click(1.3 + k * 0.1, 0.24), t + 0.02, 1.0, 0.25)
    elif ty == 'cascade_tick':
        add(out, click(0.95 + k * 0.07, 0.18), t, 1.0, -0.22 + k * 0.08)
    elif ty == 'counter_tick':
        add(out, click(1.1 + k * 0.08, 0.22), t, 1.0, -0.15 + k * 0.04)
    elif ty == 'peak_chime':
        for j, m in enumerate([77, 81, 84, 89]):
            add(out, bell(hz(m), 0.9, 0.20), t + j * 0.045, 1.0, -0.2 + j * 0.13)
    elif ty == 'card_flip':
        add(out, card_flip_snap(), t, 1.0, -0.1 + k * 0.1)
    elif ty == 'ticker_click':
        for j in range(4):
            add(out, click(1.6 + j * 0.15, 0.26), t + j * 0.06, 1.0, 0.1)
    elif ty == 'signout_chime':
        add(out, retro_signout_chime(), t, 1.0, 0.0)
    elif ty == 'buddy_sleep':
        add(out, poppy(920, 380, 0.18, 0.16), t, 1.0, -0.1)
    elif ty == 'caret_tick':
        add(out, click(0.88, 0.08), t, 1.0, 0.0)

# Speed-scaled camera whip whooshes
sp = np.array([c[1] + 0.25 * c[2] for c in cam])
ts = np.array([c[0] for c in cam])
i = 0
while i < len(sp):
    if sp[i] > 0.85:
        j = i
        while j < len(sp) and sp[j] > 0.45:
            j += 1
        a = max(0, i - 3)
        pk = float(sp[i:j].max())
        d = max(0.24, (j - a) / 30.0 + 0.10)
        add(out, whoosh(d, min(0.55, 0.14 + pk * 0.12)), float(ts[a]), 1.0, float(R.uniform(-0.3, 0.3)))
        i = j + 4
    else:
        i += 1

out *= 0.88
peak = float(np.abs(out).max())
print('sfx peak', round(peak, 3))
if peak > 0.96:
    out *= 0.96 / peak

os.makedirs(os.path.join(ROOT, 'out'), exist_ok=True)
out_path = os.path.join(ROOT, 'out/sfx.wav')
with wave.open(out_path, 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((np.clip(out, -1, 1) * 32767).astype('<i2').tobytes())
print('wrote', out_path)
