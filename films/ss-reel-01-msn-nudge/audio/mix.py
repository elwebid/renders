"""Master pre-mix for Silicon Sagas Reel 01 — MSN Nudge (48 kHz stereo, ~ -16 LUFS before mux.sh).
Places Brian's 8 utterances at exact wav_t0 from vo/timeline.json, applies gentle speech compression,
ducks music -16 dB under speech, keeps Frame-1 Nudge buzz punchy, and balances low-end energy.
"""
import json
import os
import re
import subprocess
import sys
import tempfile
import wave

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..'))
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(ROOT, '../..'))
sys.path.insert(0, os.path.join(LIB, 'core/audio'))

import numpy as np
import soundfile as sf
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from sfx import SR, compress, limit, lp

def read_wav_stereo(p):
    raw = subprocess.run(
        ['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'],
        capture_output=True,
        check=True,
    ).stdout
    return np.frombuffer(raw, '<f4').astype(np.float64).reshape(-1, 2)

TL = json.load(open(os.path.join(ROOT, 'vo/timeline.json'), encoding='utf-8'))
DUR = float(TL['dur'])
N = int(DUR * SR)

m = read_wav_stereo(os.path.join(ROOT, 'music/score.wav'))
f = read_wav_stereo(os.path.join(ROOT, 'out/sfx.wav'))
m = m[:N] if len(m) >= N else np.vstack([m, np.zeros((N - len(m), 2))])
f = f[:N] if len(f) >= N else np.vstack([f, np.zeros((N - len(f), 2))])

# Tame hot transient peaks in foley so slams sit comfortably in the mix
for c in range(2):
    f[:, c] = limit(f[:, c], 0.55)

# Voice track placed at exact wav_t0; speech activity mask covers actual audible speech windows
vo_mono = np.zeros(N, dtype=np.float64)
act = np.zeros(N, dtype=np.float64)
for item in TL['audio']:
    x, sr = sf.read(os.path.join(ROOT, 'vo', f"{item['id']}.wav"))
    if x.ndim > 1:
        x = x.mean(axis=1)
    x = np.interp(np.arange(int(len(x) * SR / sr)) * sr / SR, np.arange(len(x)), x)
    s = int(item['wav_t0'] * SR)
    n = min(len(x), N - s)
    if s < 0:
        x = x[-s:]
        s = 0
        n = min(len(x), N)
    vo_mono[s:s + n] += x[:n]
    a0 = max(0, int(item['speech_t0'] * SR))
    a1 = min(N, int(item['speech_t1'] * SR))
    act[a0:a1] = 1.0

# Smooth compression on TTS before mixing (TECHNIQUE.md §4)
vo_comp = compress(vo_mono, thr=0.18, ratio=2.8, att=0.006, rel=0.09)
rms_vo = float(np.sqrt(np.mean(vo_comp[act > 0] ** 2))) if (act > 0).any() else 1e-6
vo_comp *= (10 ** (-19.8 / 20.0)) / max(1e-9, rms_vo)
vo = np.column_stack([vo_comp, vo_comp])

# Ducking envelope: -16 dB under speech (0.15s lookahead, 0.35s smooth release)
a = maximum_filter1d(act, size=int(0.45 * SR))
a = uniform_filter1d(a, size=int(0.28 * SR))
duck_mus = 1.0 - a * (1.0 - 10 ** (-16.0 / 20.0))
duck_sfx = 1.0 - 0.35 * a

# Mild low-end check on music (20-120 Hz vs full band)
m_low = np.column_stack([lp(m[:, 0], 120), lp(m[:, 1], 120)])
low_ratio = 10 * np.log10(max(1e-12, float(np.mean(m_low ** 2))) / max(1e-12, float(np.mean(m ** 2))))
if low_ratio > -3.0:
    sub_trim = 1.0 - 0.35
    m = (m - m_low) + m_low * sub_trim

sfx_gain = 10 ** (-2.5 / 20.0)
mix = m * duck_mus[:, None] * 1.45 + f * sfx_gain * duck_sfx[:, None] + vo

# Micro fade on ends so loop transition has zero click
fi = int(0.015 * SR)
fo = int(0.050 * SR)
mix[:fi] *= np.linspace(0, 1, fi)[:, None]
mix[-fo:] *= np.linspace(1, 0, fo)[:, None]

for c in range(2):
    mix[:, c] = limit(mix[:, c], 0.80)

def lufs(x):
    with tempfile.NamedTemporaryFile(suffix='.wav') as tf:
        with wave.open(tf.name, 'wb') as w:
            w.setnchannels(2)
            w.setsampwidth(2)
            w.setframerate(SR)
            w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
        err = subprocess.run(
            ['ffmpeg', '-nostats', '-i', tf.name, '-af', 'ebur128', '-f', 'null', '-'],
            capture_output=True,
            text=True,
        ).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', err)[-1])

for _ in range(2):
    cur_lufs = lufs(mix)
    mix *= 10 ** ((-16.0 - cur_lufs) / 20.0)
    for c in range(2):
        mix[:, c] = limit(limit(mix[:, c], 0.72, 0.004), 0.74, 0.0015)

final_lufs = lufs(mix)
out_path = os.path.join(ROOT, 'out/mix.wav')
with wave.open(out_path, 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((np.clip(mix, -1, 1) * 32767).astype('<i2').tobytes())
print(f'mix loudness {final_lufs:.2f} LUFS  peak {np.abs(mix).max():.3f}  mus_low_db {low_ratio:.2f}')
