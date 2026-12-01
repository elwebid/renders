"""The Record: Episode 3, Scene 2 — Score, Foley, Voice & Mix (45.00 s).
96 BPM (4/4), D minor, 18 bars = 45.00 s.
Follows styles/visual-investigation/STYLE.md §7: low D held by contrabass and
cellos, a filtered room tone about 30 dB under the voice, a pendulum tick every
0.5 s in the record section, a quiet pizzicato ostinato in eighths
(Dm – B♭ – Gm – A) under the slow sections, paper foley for the document card,
pencil scratch while the schematic draws, a resolving D minor add9 with
vibraphone for the closing headline, brief near-silences before the hard cuts,
voice about 9 dB above the bed, bed ducked under the voice. Mastering to
-14 LUFS happens in mux.sh.
"""
import os, sys, json
import numpy as np
import soundfile as sf
import soxr
from scipy.ndimage import uniform_filter1d

HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(HERE, '../..'))
sys.path.insert(0, LIB)

from core.audio.sfx import SR, add, noise, lp, hp, bp, env_exp, t_, norm, compress, limit, brown

EVJ = json.load(open(os.path.join(HERE, 'events.json'), encoding='utf-8'))
DUR = float(EVJ['dur'])
EV = EVJ['ev']
TL = json.load(open(os.path.join(HERE, 'timeline.json'), encoding='utf-8'))
T, VO, BPM = TL['T'], TL['VO'], TL['BPM']

BEAT = 60.0 / BPM   # 0.625 s
BAR = 4.0 * BEAT    # 2.50 s
N = int((DUR + 1.0) * SR)
rng = np.random.default_rng(1282)

def buf(): return np.zeros((N, 2), np.float32)
def sine(f, d, phase=0.0):
    tt = t_(d)
    return np.sin(2 * np.pi * f * tt + phase).astype(np.float32)
def tone(f, d, tau, gain=1.0):
    return sine(f, d) * env_exp(d, tau) * gain
def tick(gain=0.10):
    # pendulum tick: 2 kHz click, 30 ms decay
    return tone(2000.0, 0.08, 0.012, gain) + tone(1200.0, 0.08, 0.01, gain * 0.5)
def pluck(f, gain=0.06):
    # pizzicato: fundamental + 2nd harmonic, fast decay
    return tone(f, 0.35, 0.09, gain) + tone(f * 2, 0.35, 0.06, gain * 0.35)
def bed_gain(t):
    """Bed level over time: full in the slow sections, near-silence before cuts."""
    g = 1.0
    for a, bnd in [(13.5, 14.0), (20.5, 21.0), (27.0, 27.5)]:
        if a <= t < bnd:
            g = min(g, 0.06)
    if t >= T['headline']:
        g *= max(0.35, 1.0 - (t - T['headline']) / 1.5)
    return g

# ---------------- Bed: low D drone (contrabass + cellos) + room tone ----------------
bed = buf()
for f, g in [(73.42, 0.30), (110.0, 0.20), (146.83, 0.12)]:
    d = 45.0
    x = sine(f, d) * (0.5 + 0.5 * np.sin(np.pi * t_(d) / d)) * g
    add(bed, lp(x, 300), 0.0, 1.0)
# Room tone: brown noise, low-passed, about 30 dB under the voice
room = brown(46.0)
room = lp(room, 240)
add(bed, room * 0.05, 0.0, 1.0)

# ---------------- Pizzicato ostinato (Dm – B♭ – Gm – A), one chord per bar ----------------
CHORDS = [
    [146.83, 174.61, 220.00],   # Dm
    [116.54, 146.83, 174.61],   # Bb
    [98.00, 116.54, 146.83],    # Gm
    [110.00, 138.59, 164.81],   # A
]
for bar in range(0, 8):  # bars 1–8 = 0–20 s (slow sections)
    chord = CHORDS[bar % 4]
    for eighth in range(8):
        t0 = bar * BAR + eighth * BEAT / 2.0
        f = chord[eighth % 3]
        add(bed, pluck(f, 0.055), t0, 1.0)

# ---------------- Pendulum ticks in the record section (every 0.5 s, 2.0–14.0) ----------------
for i in range(24):
    add(bed, tick(0.10), 2.0 + i * 0.5, 1.0)

# ---------------- Resolving D minor add9 + vibraphone arpeggio at the headline ----------------
for f, g in [(146.83, 0.20), (174.61, 0.16), (220.0, 0.16), (329.63, 0.12)]:
    add(bed, tone(f, 3.0, 1.8, g), T['headline'], 1.0)
for i, f in enumerate([587.33, 698.46, 880.0, 659.25]):
    add(bed, tone(f, 0.8, 0.4, 0.09), T['headline'] + i * 0.5, 1.0)

# Apply the bed gain envelope (near-silences + headline fade)
env = np.array([bed_gain(i / SR) for i in range(N)], dtype=np.float32)
env = uniform_filter1d(env, size=int(0.08 * SR))
bed *= env[:, None]

# ---------------- Foley from events.json ----------------
foley = buf()
for e in EV:
    typ, t0 = e['type'], float(e['t'])
    if typ == 'paper':
        # paper rustle: filtered noise burst
        add(foley, bp(noise(0.3), 900, 2600) * env_exp(0.3, 0.09) * 0.30, t0, 1.0)
    elif typ == 'highlight':
        add(foley, tone(1046.5, 0.4, 0.2, 0.08), t0, 1.0)
    elif typ == 'flight1282':
        add(foley, tone(880.0, 0.6, 0.3, 0.12), t0, 1.0)
    elif typ == 'rings':
        # one soft mallet tick per injured dot as it turns red
        for k in range(8):
            add(foley, tone(1568.0, 0.3, 0.12, 0.06), t0 + k * 0.35, 1.0)
    elif typ == 'cut':
        # hard cut: a faint paper snap
        add(foley, bp(noise(0.12), 1500, 3500) * env_exp(0.12, 0.03) * 0.12, t0, 1.0)
    elif typ == 'plug':
        # the plug slides in: low wooden knock
        add(foley, tone(220.0, 0.3, 0.1, 0.10), t0, 1.0)
    elif typ == 'bolts':
        for k in range(4):
            add(foley, tone(2093.0, 0.2, 0.08, 0.05), t0 + k * 0.8, 1.0)
    elif typ == 'headline':
        add(foley, tone(587.33, 1.2, 0.7, 0.10), t0, 1.0)
# Pencil scratch while the schematic draws (27.5–34.0 s): bandpassed noise, slow AM
scratch = bp(noise(6.5), 700, 2400) * (0.5 + 0.5 * np.sin(2 * np.pi * t_(6.5) * 3.0)) * 0.10
add(foley, scratch, T['geometry'], 1.0)

# ---------------- Voice ----------------
voice = buf()
for v in VO:
    path = os.path.join(HERE, 'voice', v['id'] + '.wav')
    data, sr = sf.read(path, dtype='float32')
    if sr != SR:
        data = soxr.resample(data, sr, SR)
    if data.ndim == 2:
        data = data.mean(axis=1)  # add() takes mono and pans it itself
    add(voice, data, v['t'], 1.0)

# Duck the bed under the voice: 300 Hz–4 kHz is the voice's band, so pull the bed
# down ~8 dB wherever speech is present (attack 40 ms, release 250 ms).
vmono = np.abs(voice[:, 0])
k = int(0.04 * SR)
env_v = uniform_filter1d(vmono, size=2 * k + 1)
duck = np.where(env_v > 0.01, 0.40, 1.0).astype(np.float32)
duck = uniform_filter1d(duck, size=int(0.25 * SR))
bed *= duck[:, None]

# ---------------- Mix + write ----------------
mix = bed * 0.9 + foley + voice
# compress() and limit() are mono: apply per channel
mix = np.stack([compress(mix[:, 0], thr=0.30, ratio=3.0),
                compress(mix[:, 1], thr=0.30, ratio=3.0)], axis=1)
mix = np.stack([limit(mix[:, 0], ceil=0.90), limit(mix[:, 1], ceil=0.90)], axis=1)
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'out', 'mix.wav')
os.makedirs(os.path.dirname(out), exist_ok=True)
sf.write(out, mix, SR, subtype='PCM_16')
print(f'wrote {out} ({len(mix) / SR:.2f} s, peak {np.abs(mix).max():.3f})')
