"""Sound design, 90 bpm F-minor score, procedural foley, and narration mix for ep05-scene-02 (90.0 s).
Style: Line-Art Cutaway (STYLE.md §7) — vibraphone_hard, vibraphone_bowed, vibraphone, glockenspiel, harp, jazz_bass, contrabass_pizz + plotter ticks.
Two real near-silences:
  1. 16.0–19.0 s (calm breath before Bayesian flips to anchored REAL WORLD)
  2. 77.45–78.086 s (true dead silence across the exact 0.600 s "..." pause before Flaw 2 hardware reveal)
Two sound transitions:
  - J-cut: subtle autoclave chamber hum enters at 31.5 s (0.7 s before Titan sweeps in at 32.2 s)
  - L-cut: resonant metallic crack chime carries from Titan (52.0 s) across the circular iris into Key Bridge (53.4 s)
Master target: -14 LUFS via mux.sh, narration +10 dB RMS over bed during speech, music dipped 300 Hz–4 kHz and ducked under speech.
"""
import json, os, sys
import numpy as np, soundfile as sf, soxr

HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, bp, lp, hp, add, compress, limit, click, whoosh, thump, t_

TL = json.load(open(os.path.join(HERE, 'timeline.json'), encoding='utf-8'))
EV = json.load(open(os.path.join(HERE, 'events.json'), encoding='utf-8'))['ev']
FILM = float(TL['end'])
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'out', 'mix.wav')
NF = int((FILM + 1.0) * SR)
rng = np.random.default_rng(20260502)

BEAT = 60.0 / 90.0       # 0.666667 s
BAR = 4.0 * BEAT         # 2.666667 s

VO_MAP = {v['id']: v for v in TL['vo']}
PAUSE0 = VO_MAP['v09a']['t1']   # 77.486 s
PAUSE1 = VO_MAP['v09b']['t0']   # 78.086 s (exact 0.600 s pause!)


def stereo(n): return np.zeros((n, 2))
def pan_st(x, pan):
    th = (np.clip(pan, -1, 1) + 1) * np.pi / 4
    return np.stack([x * np.cos(th), x * np.sin(th)], 1)
def place(buf, st, t):
    i0 = int(t * SR); n = min(len(st), len(buf) - i0)
    if i0 >= 0 and n > 0: buf[i0:i0 + n] += st[:n]
def glide(d, f0, f1, harm=(1.0, 0.25, 0.08)):
    n = max(1, int(d * SR)); f = np.geomspace(f0, f1, n); ph = np.cumsum(f) / SR * 2 * np.pi
    return sum(a * np.sin(ph * (i + 1)) for i, a in enumerate(harm))
def fadeio(x, a=0.01, b=0.05):
    n = len(x); e = np.ones(n); ia, ib = max(1, int(a * SR)), max(1, int(b * SR))
    e[:ia] = np.linspace(0, 1, ia); e[-ib:] = np.minimum(e[-ib:], np.linspace(1, 0, ib)); return x * e


# ---------------- Foley from events.json + J-cut autoclave hum ----------------
fol = stereo(NF)

# J-cut subtle pressurized autoclave drafting hum (31.5 -> 52.0 s, dipped low under VO)
hum_t0, hum_t1 = 31.5, 52.0
nh = int((hum_t1 - hum_t0) * SR)
tt_h = np.arange(nh) / SR
hum = (np.sin(2 * np.pi * 62 * tt_h) * 0.4 + np.sin(2 * np.pi * 124 * tt_h) * 0.15 + lp(rng.standard_normal(nh), 180) * 0.35)
hum = fadeio(hum, 0.7, 0.9) * 0.014
place(fol, pan_st(hum, 0.0), hum_t0)

for e in EV:
    t, ty, pan, d = e['t'], e['type'], e.get('pan', 0), e.get('d', 0.3)
    n = int(max(d, 0.05) * SR)
    if ty == 'sweep':
        x = rng.standard_normal(n); fcs = np.geomspace(800, 4800, 8); pos = np.linspace(0, 7, n); y = np.zeros(n)
        for k, f in enumerate(fcs):
            y += bp(x, f * 0.85, f * 1.18, 2) * np.clip(1 - np.abs(pos - k), 0, 1)
        place(fol, pan_st(y * np.sin(np.linspace(0, np.pi, n)) ** 0.7 * 0.075, np.linspace(pan, e.get('pan1', pan), n)), t)
    elif ty == 'flip':
        c = hp(click(pitch=1.65 if e.get('accent') else 1.25, v=1), 1200)
        add(fol, c * (0.11 if e.get('accent') else 0.075), t, 1.0, pan)
        if e.get('accent'):
            add(fol, lp(thump(0.18, 95), 240) * 0.09, t, 1.0, pan)
    elif ty == 'type':
        for k in range(max(1, int(d / 0.10))):
            add(fol, hp(click(pitch=1.45 + 0.2 * rng.random(), v=1), 2400) * 0.020, t + k * 0.10, 1.0, pan + 0.02 * k)
    elif ty == 'tick':
        c = hp(click(pitch=1.6 if e.get('accent') else 1.3, v=1), 1400)
        add(fol, c * (0.08 if e.get('accent') else 0.055), t, 1.0, pan)
    elif ty == 'ruler':
        k = 0
        while k * 0.05 < d:
            add(fol, hp(click(pitch=1.75, v=1), 2800) * 0.018, t + k * 0.05, 1.0, pan + 0.2 * (k * 0.05 / max(d, 0.1)))
            k += 1
    elif ty == 'lift':
        add(fol, lp(whoosh(d, 1.0), 2600) * 0.055, t, 1.0, pan)
    elif ty == 'seat':
        add(fol, click(pitch=0.85 + 0.08 * rng.random(), v=1.0) * 0.085 * e.get('v', 0.8), t, 1.0, pan)
        add(fol, lp(click(pitch=0.35, v=1.0), 550) * 0.095, t, 1.0, pan)
    elif ty == 'glass':
        x = sum(a * np.sin(2 * np.pi * f * t_(0.9)) for f, a in [(2489, 1), (3729, 0.35), (4978, 0.18)]) * np.exp(-t_(0.9) / 0.24)
        add(fol, x * 0.022, t, 1.0, pan)
    elif ty == 'gust':
        # Filtered beam gust kept strictly polite under narration
        x = rng.standard_normal(n)
        ramp = np.sin(np.linspace(0, np.pi, n)) ** 1.1
        y = bp(x, 260, 1300, 2) * 0.8 + bp(x, 1400, 3200, 2) * 0.25
        place(fol, pan_st(y * ramp * 0.032, np.linspace(pan, e.get('pan1', pan), n)), t)
    elif ty == 'crack':
        # Crisp delamination / flaw propagation tone + light tick texture
        x = fadeio(glide(d, 480, 1280, (1.0, 0.28, 0.12)), 0.08, 0.18)
        place(fol, pan_st(x * 0.018, pan), t)
        for k in range(int(d / 0.35)):
            add(fol, hp(click(pitch=2.1 + 0.4 * rng.random(), v=1), 3000) * 0.026, t + k * 0.35, 1.0, pan)
    elif ty == 'iris':
        add(fol, hp(whoosh(d, 1.0), 900) * 0.065, t, 1.0, pan)
        add(fol, lp(click(pitch=0.32, v=1), 280) * 0.14, t, 1.0, 0)
    elif ty == 'drift':
        x = fadeio(glide(d, 220, 140, (1.0, 0.35)), 0.12, 0.2) + lp(rng.standard_normal(n), 420) * 0.15
        place(fol, pan_st(x * 0.028, np.linspace(pan, e.get('pan1', pan), n)), t)
    elif ty == 'impact':
        add(fol, lp(thump(0.45, 58), 220) * 0.16, t, 1.0, pan)
        add(fol, hp(click(pitch=0.65, v=1), 600) * 0.10, t, 1.0, pan)
    elif ty == 'grid':
        f = 1046.5 * (1 + 0.018 * (e.get('pan', 0) + 0.6))
        p = hp(click(pitch=1.8 if not e.get('accent') else 2.2, v=1), 2400)
        add(fol, p * (0.040 if e.get('accent') else 0.025), t, 1.0, pan)
        if e.get('accent'):
            add(fol, glide(0.9, 1397, 1397, (1.0, 0.2)) * np.exp(-t_(0.9) / 0.28) * 0.032, t, 1.0, pan)

# L-cut resonant metallic chime tail across circular iris from Titan (52.0 s) into Key Bridge (53.6 s)
lc_t = 52.0
lc_x = (np.sin(2 * np.pi * 1046.5 * t_(1.9)) * 0.6 + np.sin(2 * np.pi * 1568 * t_(1.9)) * 0.28) * np.exp(-t_(1.9) / 0.68)
add(fol, lc_x * 0.022, lc_t, 1.0, -0.15)


# ---------------- Score: 90 bpm, F minor, whole-film seconds ----------------
ev = []
def chord_bar(t0, ns, dens, vel=0.26, bass=True, glock=False):
    root, hi = ns[0], ns[1:] + [ns[1] + 12]
    if bass:
        ev.append((t0, 'jazz_bass', root - 12, 0.85, 0.44, -0.05, 0.78))
        ev.append((t0 + 2 * BEAT, 'jazz_bass', root - 5, 0.55, 0.36, -0.05, 0.62))
    if dens == 1:
        for i in range(4):
            ev.append((t0 + i * BEAT, 'vibraphone_hard', hi[i % len(hi)], 0.5, vel, 0.22 * (1 if i % 2 else -1), 0.48))
    elif dens == 2:
        for i in range(8):
            ev.append((t0 + i * BEAT / 2, 'vibraphone_hard', hi[[0, 2, 1, 3, 0, 2, 3, 1][i] % len(hi)], 0.35, vel + 0.03 * (i % 2 == 0), 0.28 * (1 if i % 2 else -1), 0.44))
    if glock:
        for i in range(4):
            ev.append((t0 + BEAT / 2 + i * BEAT, 'glockenspiel', hi[i % len(hi)] + 12, 0.35, 0.14, 0.35, 0.25))

Fm = [53, 60, 65, 68, 72]
Db = [49, 56, 61, 65, 68]
Eb = [51, 58, 63, 67, 70]
Cm = [48, 55, 60, 63, 67]
Ab = [56, 60, 63, 68, 72]
Bb = [58, 62, 65, 70, 74]

# B1–B2 (0–12 s): Sparse F minor hook
ev.append((0.0, 'glockenspiel', 77, 1.4, 0.36, 0.15, 0.45))
chord_bar(0.0, Fm, 1, 0.24, bass=False)
chord_bar(2.67, Db, 1, 0.24, bass=True)
chord_bar(5.33, Eb, 2, 0.23, bass=True)
chord_bar(8.00, Fm, 1, 0.22, bass=True)
chord_bar(10.67, Cm, 1, 0.20, bass=False)

# B3 (12–16 s): Bayesian PAPER MODEL orderly arpeggio
chord_bar(12.00, Fm, 1, 0.23, bass=True)
chord_bar(14.67, Db, 1, 0.18, bass=False)

# Near-Silence #1 (16.0–19.0 s): Single low bowed vibraphone breath
ev.append((16.0, 'vibraphone_bowed', 53, 2.9, 0.18, 0.0, 0.22))

# B4–B5 (19.0–32.2 s): Bayesian REAL WORLD flip + rising mast glockenspiel
ev.append((19.0, 'contrabass_pizz', 41, 1.1, 0.58, 0.0, 0.80))
chord_bar(19.33, Fm, 2, 0.24, bass=True)
chord_bar(22.00, Cm, 2, 0.24, bass=True)
for i, p in enumerate([65, 67, 68, 70, 72, 75, 77]):
    ev.append((24.0 + i * 0.55, 'glockenspiel', p, 0.55, 0.15 + 0.02 * i, 0.25, 0.28))
chord_bar(24.67, Db, 2, 0.24, bass=True)
chord_bar(27.33, Eb, 2, 0.26, bass=True)
chord_bar(30.00, Fm, 1, 0.21, bass=True)

# B6 (32.2–39.0 s): Titan PAPER MODEL
chord_bar(32.2, Eb, 1, 0.22, bass=True)
chord_bar(34.87, Cm, 1, 0.22, bass=True)
chord_bar(37.53, Fm, 1, 0.18, bass=False)

# B7–B8 (39.0–52.5 s): Titan REAL WORLD 5 autoclave cures
for i, p in enumerate([53, 60, 65, 68, 72]):
    ev.append((39.0 + i * 0.05, 'harp', p, 1.8, 0.36, -0.25 + i * 0.12, 0.55))
chord_bar(39.2, Fm, 2, 0.24, bass=True)
chord_bar(41.87, Db, 2, 0.24, bass=True, glock=True)
chord_bar(44.53, Cm, 2, 0.23, bass=True)
chord_bar(47.20, Bb, 1, 0.22, bass=True)
chord_bar(49.87, Eb, 1, 0.20, bass=True)

# B9 (52.5–59.5 s): Key Bridge PAPER MODEL clockwork
ev.append((52.5, 'contrabass_pizz', 36, 1.0, 0.52, 0.0, 0.72))
chord_bar(52.67, Cm, 1, 0.22, bass=True)
chord_bar(55.33, Ab, 1, 0.21, bass=True)
chord_bar(58.00, Eb, 1, 0.19, bass=True)

# B10 (59.5–65.0 s): MV Dali accelerating drift pizzicato -> impact at 62.65
for i in range(10):
    ev.append((59.6 + i * 0.31, 'contrabass_pizz', [41, 41, 48, 41][i % 4], 0.28, 0.30 + 0.025 * i, -0.1, 0.62))
ev.append((62.65, 'contrabass_pizz', 34, 1.4, 0.68, -0.2, 0.85))
chord_bar(62.8, Db, 1, 0.22, bass=False)

# B11 (65.0–73.5 s): 68 bridges matrix lift
chord_bar(65.0, Fm, 2, 0.24, bass=True, glock=True)
chord_bar(67.67, Ab, 2, 0.25, bass=True, glock=True)
chord_bar(70.33, Eb, 2, 0.24, bass=True)

# B12 (73.5–77.4 s): Triad settling gently before EXACT 0.600 s DEAD SILENCE at [77.45, 78.086]!
ev.append((73.5, 'vibraphone', 60, 2.4, 0.24, -0.1, 0.32))
ev.append((73.75, 'vibraphone', 65, 2.2, 0.22, 0.1, 0.30))
ev.append((74.0, 'vibraphone', 68, 2.0, 0.20, 0.0, 0.28))

# B13 (78.086–83.8 s): First sound after silence — Flaw 2 hardware reveal!
ev.append((PAUSE1, 'contrabass_pizz', 41, 1.3, 0.66, 0.0, 0.85))
ev.append((PAUSE1 + 0.02, 'glockenspiel', 72, 1.4, 0.32, 0.2, 0.35))
chord_bar(78.6, Fm, 1, 0.21, bass=True)
chord_bar(81.27, Db, 1, 0.20, bass=True)

# B14 (83.8–90.0 s): Unresolved F-minor suspended fifth + single glockenspiel harmonic
ev.append((83.8, 'vibraphone_bowed', 60, 5.4, 0.24, -0.12, 0.28))
ev.append((83.8, 'vibraphone_bowed', 67, 5.4, 0.22, 0.12, 0.26))
ev.append((84.6, 'glockenspiel', 84, 2.2, 0.28, 0.25, 0.30))
ev.append((85.6, 'harp', 65, 2.8, 0.32, 0.0, 0.45))

S.seed(2026)
music = S.render(ev, dur=FILM + 1.0, master=False)[:NF]
music = S.room(music, size=0.30, mix=0.14)

# Plotter ticks on 16ths (strictly silent during Near-Silence #1 & #2 and end tail!)
tick = hp(click(pitch=2.0, v=1), 4000) * 0.009
for k in range(int(FILM / (BEAT / 4))):
    t = k * BEAT / 4
    if 15.8 < t < 19.0 or 73.6 < t < PAUSE1 or t > 87.2:
        continue
    dense = (19.4 < t < 29.0) or (39.2 < t < 45.5) or (65.0 < t < 71.0)
    if not dense and k % 4:
        continue
    add(music, tick * (1.0 if k % 4 == 0 else 0.5), t, 1.0, 0.45 if k % 2 else -0.45)

# Music dips 300 Hz–4 kHz (~5 dB) to leave clean space for narration
def dip(x): return x - bp(x, 300, 4000, 2) * 0.44
music = np.stack([dip(music[:, 0]), dip(music[:, 1])], 1)

# ---------------- Narration ----------------
vo = np.zeros(NF)
for item in TL['vo']:
    x, sr = sf.read(os.path.join(HERE, 'voice', item['id'] + '.wav'))
    if x.ndim > 1: x = x.mean(1)
    x = soxr.resample(x, sr, SR)
    x = hp(x, 90)
    x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * 0.08
    x = compress(x, thr=0.12, ratio=3.0)
    i0 = int(item['t0'] * SR)
    vo[i0:i0 + len(x)] += x[:NF - i0]

# Duck bed under speech & balance voice RMS to +10 dB over bed during speech
env = np.abs(vo); k = int(0.15 * SR); env = np.convolve(env, np.ones(k) / k, 'same')
speaking = env > 0.01
duck = 1.0 - 0.37 * np.clip(np.convolve(speaking.astype(float), np.ones(int(0.30 * SR)) / int(0.30 * SR), 'same'), 0, 1)
bed = (music * 0.90 + fol) * duck[:, None]
rv = np.sqrt(np.mean(vo[speaking] ** 2))
rb = np.sqrt(np.mean(np.mean(bed[speaking] ** 2, 1)))
bed *= (rv / 10 ** (10.0 / 20.0)) / max(rb, 1e-9)

# Enforce TRUE DEAD SILENCE across exact 0.600 s "..." pause [PAUSE0 + 0.04 .. PAUSE1 - 0.01]
sil_gate = np.ones(NF)
s0, s1 = int((PAUSE0 - 0.03) * SR), int((PAUSE1 - 0.015) * SR)
ramp_len = int(0.05 * SR)
sil_gate[max(0, s0 - ramp_len):s0] = np.linspace(1, 0, min(ramp_len, s0))
sil_gate[s0:s1] = 0.0
sil_gate[s1:min(NF, s1 + int(0.015 * SR))] = np.linspace(0, 1, min(int(0.015 * SR), NF - s1))
bed *= sil_gate[:, None]

film = bed + np.stack([vo, vo], 1) * 0.98

# Cut exactly to FILM = 90.0 s with gentle 0.8 s end fade
N = int(FILM * SR)
mix = film[:N].copy()
fo = int(0.8 * SR)
mix[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 1.3
mix = np.stack([limit(mix[:, 0]), limit(mix[:, 1])], 1)

os.makedirs(os.path.dirname(OUT), exist_ok=True)
sf.write(OUT, mix.astype(np.float32), SR)

names = sorted({e[1] for e in ev})
open(os.path.join(HERE, 'out', 'instruments.txt'), 'w').write(str(S.credits(names)))

# Diagnostics
mono = mix.mean(1)
low = lp(mono, 120)
low_db = 20 * np.log10((np.sqrt(np.mean(low ** 2)) + 1e-12) / (np.sqrt(np.mean(mono ** 2)) + 1e-12))
pause_rms = 20 * np.log10(np.sqrt(np.mean(mono[int((PAUSE0 + 0.08) * SR):int((PAUSE1 - 0.08) * SR)] ** 2)) + 1e-12)
sp_slice = speaking[:N]
ratio_db = 20 * np.log10((np.sqrt(np.mean(vo[:N][sp_slice] ** 2)) + 1e-12) / (np.sqrt(np.mean(np.mean(bed[:N][sp_slice], 1) ** 2)) + 1e-12))
print(f'{os.path.basename(OUT)} {N / SR:.2f}s | VO/bed RMS={ratio_db:+.1f} dB | 20-120Hz={low_db:+.1f} dB | "..." pause RMS={pause_rms:.1f} dBFS')
print('instruments:', ', '.join(names))
