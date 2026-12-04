"""Procedural sensory foley for Silicon Sagas Reel 01 — MSN Nudge (48 kHz stereo).
Reads out/events.json, out/camspeed.json, music/harmony.json -> writes out/sfx.wav.
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..'))
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(ROOT, '../..'))
sys.path.insert(0, os.path.join(LIB, 'core/audio'))

import numpy as np
import wave
from sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, whoosh, thump, click, step, add

ev = json.load(open(os.path.join(ROOT, 'out/events.json'), encoding='utf-8'))['ev']
cam = json.load(open(os.path.join(ROOT, 'out/camspeed.json'), encoding='utf-8'))
HAR = json.load(open(os.path.join(ROOT, 'music/harmony.json'), encoding='utf-8'))
TL = json.load(open(os.path.join(ROOT, 'vo/timeline.json'), encoding='utf-8'))

DUR = float(TL['dur'])
N = int(DUR * SR)
out = np.zeros((N, 2), dtype=np.float64)

hz = lambda m: 440.0 * (2.0 ** ((m - 69) / 12.0))

def chord_notes(t):
    b = max(0, min(len(HAR) - 1, int(t // 2)))
    return HAR[b]['notes']

def g_major_note(idx, oct_base=79):
    # G major pentatonic: G, A, B, D, E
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

def nudge_buzz_sfx(d=0.62, amp=1.0):
    """Crisp synthesized retro MSN Nudge buzz + tactile desk rattle (32 Hz AM pulse + woody body)."""
    tt = t_(d)
    # 32 Hz rhythmic buzz pulse modulation
    pulse = np.maximum(0.0, np.sin(2 * np.pi * 32.0 * tt)) ** 0.75
    f_sweep = 178.0 - 26.0 * (tt / d)
    tone = (
        1.0 * np.sin(2 * np.pi * np.cumsum(f_sweep) / SR)
        + 0.65 * np.sin(2 * np.pi * np.cumsum(f_sweep * 2.02) / SR)
        + 0.35 * np.sin(2 * np.pi * np.cumsum(f_sweep * 3.05) / SR)
    )
    rattle = bp(noise(d), 420, 2400) * (0.35 + 0.65 * pulse)
    desk_thud = np.sin(2 * np.pi * 88.0 * tt * (1 - 0.15 * tt)) * env_exp(d, 0.14)
    env = env_exp(d, 0.24) * (1 - np.exp(-tt / 0.004))
    sig = (tone * (0.28 + 0.72 * pulse) + rattle * 0.55 + desk_thud * 0.45) * env
    return norm(sig) * 0.72 * amp

def retro_logoff_tone():
    """Gentle nostalgic descending 3-note chime (D6 -> B5 -> G5) for 2013 Signed Out."""
    d = 1.65
    buf = np.zeros(int(d * SR), dtype=np.float64)
    notes = [(0.00, hz(86), 0.75, 0.65), (0.24, hz(83), 0.85, 0.60), (0.48, hz(79), 1.15, 0.75)]
    for t0, f, nd, gv in notes:
        tt = t_(nd)
        tone = (
            np.sin(2 * np.pi * f * tt) * env_exp(nd, 0.42)
            + 0.28 * np.sin(2 * np.pi * f * 2.0 * tt) * env_exp(nd, 0.18)
            + 0.08 * np.sin(2 * np.pi * f * 3.0 * tt) * env_exp(nd, 0.08)
        )
        tone = lp(tone * (1 - np.exp(-tt / 0.006)), 3800)
        s = int(t0 * SR)
        n = min(len(tone), len(buf) - s)
        buf[s:s + n] += norm(tone[:n]) * gv
    return norm(buf) * 0.42

def ui_flip():
    d = 0.24
    buf = np.zeros(int(d * SR), dtype=np.float64)
    add_mono = lambda x, t0: buf.__setitem__(
        slice(int(t0 * SR), min(len(buf), int(t0 * SR) + len(x))),
        buf[int(t0 * SR):min(len(buf), int(t0 * SR) + len(x))] + x[:max(0, len(buf) - int(t0 * SR))]
    )
    add_mono(click(1.3, 0.5), 0.0)
    add_mono(poppy(880, 520, 0.11, 0.4), 0.02)
    add_mono(poppy(520, 680, 0.11, 0.35), 0.11)
    return norm(buf) * 0.36

R = np.random.default_rng(1999)

for e in sorted(ev, key=lambda x: x['t']):
    t = float(e['t'])
    ty = e['type']
    k = int(e.get('k', 0))
    pan = float(R.uniform(-0.22, 0.22))

    if ty == 'cursor_click':
        add(out, click(1.45, 0.48), t, 1.0, 0.05)
        add(out, poppy(750, 1200, 0.06, 0.16), t, 1.0, 0.05)
    elif ty == 'nudge_buzz':
        amp = float(e.get('amp', 1.0))
        add(out, nudge_buzz_sfx(0.62 if amp > 0.8 else 0.46, amp), t, 1.0, 0.0)
        add(out, thump(0.32 * amp, 78), t, 1.0, 0.0)
    elif ty == 'stamp':
        add(out, thump(0.45, 92), t, 1.0, -0.1)
        add(out, step(0.22), t + 0.01, 1.0, -0.1)
    elif ty == 'hotmail_fly':
        add(out, whoosh(0.65, 0.24), t, 1.0, 0.25)
        add(out, poppy(520, 1180, 0.18, 0.16), t, 1.0, 0.25)
    elif ty == 'hotmail_dock':
        add(out, bell(hz(79), 0.7, 0.26), t, 1.0, 0.1)
        add(out, bell(hz(86), 0.8, 0.24), t + 0.07, 1.0, 0.1)
    elif ty == 'online_chime':
        f = hz(g_major_note(k, 79))
        add(out, bell(f, 0.42, 0.24), t, 1.0, -0.25 + k * 0.08)
        add(out, poppy(600 + k * 90, 1100 + k * 110, 0.09, 0.12), t, 1.0, -0.25 + k * 0.08)
    elif ty == 'buddy_pop':
        add(out, poppy(440, 1320, 0.16, 0.28), t, 1.0, 0.15)
        add(out, bell(hz(83), 0.55, 0.18), t + 0.04, 1.0, 0.15)
    elif ty == 'badge_snap':
        add(out, poppy(540, 1420, 0.12, 0.24), t, 1.0, 0.15)
        add(out, bell(hz(86), 0.65, 0.20), t, 1.0, 0.15)
    elif ty == 'status_flip':
        add(out, ui_flip(), t, 1.0, 0.05)
    elif ty == 'counter_tick':
        add(out, click(1.0 + k * 0.08, 0.22), t, 1.0, -0.15 + k * 0.03)
    elif ty == 'peak_chime':
        for j, m in enumerate([79, 83, 86]):
            add(out, bell(hz(m), 0.9, 0.22), t + j * 0.05, 1.0, -0.2 + j * 0.2)
    elif ty == 'skype_slam':
        add(out, thump(0.55, 70), t, 1.0, 0.0)
        add(out, step(0.26), t + 0.01, 1.0, 0.0)
        add(out, bell(hz(81), 0.85, 0.22), t + 0.02, 1.0, 0.2)
    elif ty == 'logoff_tone':
        add(out, retro_logoff_tone(), t, 1.0, 0.0)
    elif ty == 'buddy_sleep':
        add(out, poppy(920, 380, 0.18, 0.16), t, 1.0, -0.1)
    elif ty == 'loop_settle':
        add(out, click(0.85, 0.08), t, 1.0, 0.0)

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
