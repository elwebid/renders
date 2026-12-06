"""Sound design, 88 bpm C-minor score, procedural mechanical foley, and narration mix for ep04-scene-06 (75.0 s).
Style: Line-Art Cutaway (STYLE.md §7) — vibraphone_hard, vibraphone_bowed, vibraphone, glockenspiel, harp, contrabass_pizz, jazz_bass + plotter ticks.
Two real near-silences: 17.6–21.0 s (titanium end-caps unseat) and 56.6–58.25 s (buckling threshold breath before millisecond collapse).
Two sound transitions: J-cut hydrostatic descent hum (~35.1 s) and L-cut resonant post-buckling chime tail (62.2–64.5 s).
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
rng = np.random.default_rng(20230618)

BEAT = 60.0 / 88.0       # 0.681818 s (88 bpm)
BAR = 4.0 * BEAT         # 2.727273 s


def stereo(n): return np.zeros((n, 2))
def pan_st(x, pan):
    th = (np.clip(pan, -1, 1) + 1) * np.pi / 4
    return np.stack([x * np.cos(th), x * np.sin(th)], 1)
def place(buf, st, t):
    i0 = int(t * SR)
    if i0 < 0: return
    n = min(len(st), len(buf) - i0)
    if n > 0: buf[i0:i0 + n] += st[:n]
def glide(d, f0, f1, harm=(1.0, 0.25, 0.08)):
    n = max(1, int(d * SR))
    f = np.geomspace(f0, f1, n)
    ph = np.cumsum(f) / SR * 2 * np.pi
    return sum(a * np.sin(ph * (i + 1)) for i, a in enumerate(harm))
def fadeio(x, a=0.015, b=0.06):
    n = len(x); e = np.ones(n)
    ia, ib = min(n, max(1, int(a * SR))), min(n, max(1, int(b * SR)))
    e[:ia] = np.linspace(0, 1, ia)
    e[-ib:] = np.minimum(e[-ib:], np.linspace(1, 0, ib))
    return x * e


# ---------------- 1. Procedural Structural & Drafting Foley (from events.json) ----------------
fol = stereo(NF)
for e in EV:
    t, ty, pan, d = float(e['t']), e['type'], float(e.get('pan', 0)), float(e.get('d', 0.3))
    n = int(max(d, 0.05) * SR)
    if ty == 'sweep':           # section plane sweeps open the 127 mm wall
        x = rng.standard_normal(n); fcs = np.geomspace(850, 4400, 8); pos = np.linspace(0, 7, n); y = np.zeros(n)
        for k, f in enumerate(fcs):
            y += bp(x, f * 0.85, f * 1.18, 2) * np.clip(1 - np.abs(pos - k), 0, 1)
        place(fol, pan_st(y * np.sin(np.linspace(0, np.pi, n)) ** 0.75 * 0.085, np.linspace(pan, float(e.get('pan1', pan)), n)), t)
    elif ty == 'type':          # left-to-right plotter text ticks
        for k in range(int(d / 0.095)):
            add(fol, hp(click(pitch=1.45 + 0.2 * rng.random(), v=1), 2600) * 0.019, t + k * 0.095, 1.0, pan + 0.025 * k)
    elif ty == 'tick':          # world-anchored leader pin click
        c = hp(click(pitch=1.55 if e.get('accent') else 1.25, v=1), 1600)
        add(fol, c * (0.062 if e.get('accent') else 0.048), t, 1.0, pan)
    elif ty == 'ruler':         # model-scale wall / depth ruler ratchet ticks
        k = 0
        while k * 0.052 < d:
            add(fol, hp(click(pitch=1.75, v=1), 3100) * 0.016, t + k * 0.052, 1.0, pan + 0.18 * (k * 0.052 / max(d, 0.01)))
            k += 1
    elif ty == 'crack':         # composite interlaminar micro-fracture tick
        strong = bool(e.get('strong', False))
        cr = hp(click(pitch=2.1 if strong else 1.85, v=1.0), 1900) * (0.095 if strong else 0.072)
        cr2 = bp(rng.standard_normal(int(0.055 * SR)), 1800, 5200, 2) * np.exp(-t_(0.055) / 0.014) * (0.055 if strong else 0.035)
        add(fol, cr, t, 1.0, pan)
        add(fol, cr2, t + 0.008, 1.0, pan)
    elif ty == 'slide':         # titanium interface rings glide axially open during Near-Silence #1
        x = bp(rng.standard_normal(n), 320, 1400, 2) * np.sin(np.linspace(0, np.pi, n)) ** 1.4
        add(fol, x * 0.045, t, 1.0, pan)
    elif ty == 'lift':          # 5 concentric thin shells separate radially on the beat
        add(fol, lp(whoosh(d, 1.0), 2700) * 0.054, t, 1.0, pan)
    elif ty == 'rejoin':        # titanium caps reseat before descent
        add(fol, lp(whoosh(d, 1.0), 2100) * 0.055, t, 1.0, pan)
    elif ty == 'seat':          # metallic click + damped low knock
        v = float(e.get('v', 0.8))
        add(fol, click(pitch=0.78 + 0.08 * rng.random(), v=1.0) * 0.082 * v, t, 1.0, pan)
        add(fol, lp(click(pitch=0.32, v=1.0), 520) * 0.105 * v, t, 1.0, pan)
    elif ty == 'glass':         # circular 4x magnifier glass chime
        x = sum(a * np.sin(2 * np.pi * f * t_(1.0)) for f, a in [(2349, 1.0), (3520, 0.36), (4698, 0.18)]) * np.exp(-t_(1.0) / 0.28)
        add(fol, x * 0.022, t, 1.0, pan)
    elif ty == 'load':          # 4,800 psi inward hydrostatic vectors lock onto cylinder
        add(fol, fadeio(glide(d, 220, 145, (1.0, 0.4, 0.15)), 0.08, 0.20) * 0.036, t, 1.0, pan)
        for j in range(4):
            add(fol, hp(click(pitch=1.35 + 0.08 * j, v=1.0), 1400) * 0.045, t + j * 0.24, 1.0, -0.3 + j * 0.2)
    elif ty == 'creak':         # subtle elastic pre-buckling creaks (strictly cut before 56.5 s Near-Silence #2)
        d_trim = min(d, max(0.2, 56.45 - t))
        for k in range(5):
            tk = t + k * (d_trim / 5.5)
            if tk + 0.18 > 56.45: break
            c = bp(rng.standard_normal(int(0.14 * SR)), 1200 + 220 * k, 2800 + 300 * k, 2) * np.sin(np.linspace(0, np.pi, int(0.14 * SR))) ** 1.5
            add(fol, c * (0.024 + 0.005 * k), tk, 1.0, pan + (k % 2 - 0.5) * 0.2)
    elif ty == 'buckle':        # instantaneous millisecond local buckling collapse transient (at 58.25 s!)
        snap = bp(rng.standard_normal(int(0.09 * SR)), 1400, 6800, 2) * np.exp(-t_(0.09) / 0.016) * 0.17
        sub = thump(v=1.0, f=52) * 0.16
        add(fol, snap, t, 1.0, pan)
        add(fol, sub, t, 1.0, 0.0)
        for k in range(5):      # 5 staggered sub-millisecond/rapid ply clicks
            add(fol, hp(click(pitch=1.9 - 0.12 * k, v=1.0), 1800) * 0.075, t + k * 0.032, 1.0, pan - 0.15 + 0.08 * k)
    elif ty == 'trace':         # closing failure-zone trace sweep
        x = fadeio(glide(d, 784, 1175, (1.0, 0.22, 0.08)), 0.06, 0.28) + bp(rng.standard_normal(n), 3800, 9000) * 0.12
        place(fol, pan_st(x * 0.020, np.linspace(pan, 0.0, n)), t)

# Continuous drafting-room ambience bed (muted in both near-silences) + J-cut abyssal descent hum (35.1–56.4 s)
tt = np.arange(NF) / SR
sil1 = np.clip((tt - 17.5) / 0.25, 0, 1) * np.clip((21.0 - tt) / 0.25, 0, 1)
sil2 = np.clip((tt - 56.55) / 0.15, 0, 1) * np.clip((58.25 - tt) / 0.05, 0, 1)
room_gate = 1.0 - np.maximum(sil1, sil2)
amb_room = lp(hp(rng.standard_normal(NF), 75), 420) * 0.0020 * room_gate
# J-cut hydrostatic descent hum starting at 35.1 s (before visual descent at 35.5 s)
desc_env = np.clip((tt - 35.1) / 1.2, 0, 1) * np.clip((56.55 - tt) / 0.25, 0, 1)
amb_depth = lp(hp(rng.standard_normal(NF), 46), 185) * 0.0026 * desc_env
fol += np.stack([amb_room + amb_depth, amb_room + amb_depth * 0.96], 1)


# ---------------- 2. Original C-Minor Score (88 BPM) ----------------
ev = []
def chord_bar(t0, ns, dens=1, vel=0.25, bass=True, glock=False, pizz=False):
    root, hi = ns[0], ns[2:] + [ns[2] + 12]
    if bass:
        inst = 'contrabass_pizz' if pizz else 'jazz_bass'
        ev.append((t0, inst, root, 0.90, 0.46, -0.06, 0.85))
        ev.append((t0 + 2 * BEAT, inst, root + 7, 0.62, 0.38, -0.06, 0.72))
    if dens == 1:
        for i in range(4):
            ev.append((t0 + i * BEAT, 'vibraphone_hard', hi[i % 4], 0.52, vel, 0.22 if i % 2 else -0.18, 0.46))
    elif dens == 2:
        pat = [0, 2, 1, 3, 0, 2, 3, 1]
        for i in range(8):
            ev.append((t0 + i * BEAT / 2, 'vibraphone_hard', hi[pat[i]], 0.36, vel + 0.03 * (i % 2 == 0), 0.28 * (1 if i % 2 else -1), 0.42))
    if glock:
        gpat = [1, 3, 0, 2, 3, 1, 2, 0]
        for i in range(8):
            ev.append((t0 + BEAT / 4 + i * BEAT / 2, 'glockenspiel', hi[gpat[i]] + 12, 0.30, 0.12, 0.42, 0.24))

# C minor voicings (MIDI; pad roots kept >= 48 per TECHNIQUE.md §5)
Cm   = [36, 48, 55, 60, 63]
Ab   = [44, 56, 60, 63, 68]
Fm   = [41, 53, 60, 65, 68]
G7   = [43, 55, 59, 62, 65]
Eb   = [39, 51, 58, 63, 67]
Bb   = [46, 58, 62, 65, 70]
Cm9  = [36, 48, 55, 62, 63]

# Section 1 (0.0 – 8.18 s): Dive 80 sweep & thickness ruler — sparse C minor quarters
ev.append((0.15, 'glockenspiel', 72, 1.6, 0.34, 0.22, 0.45))
chord_bar(0.0,     Cm, 1, 0.23, bass=False)
chord_bar(BAR,     Ab, 1, 0.24, bass=True)
chord_bar(2 * BAR, Fm, 1, 0.24, bass=True)

# Section 2 (8.18 – 17.5 s): Post-Dive 82 unknown damage — eighth-note clockwork propulsion
chord_bar(3 * BAR, Cm, 2, 0.24, bass=True)
chord_bar(4 * BAR, Ab, 2, 0.25, bass=True, glock=True)
chord_bar(5 * BAR, G7, 2, 0.24, bass=True)
ev.append((6 * BAR, 'vibraphone_hard', 60, 0.8, 0.22, 0.15, 0.4))

# NEAR-SILENCE #1 (17.6 – 21.0 s): Titanium end-caps unseat — solitary bowed vibraphone C3 (MIDI 48)
ev.append((17.6, 'vibraphone_bowed', 48, 3.2, 0.22, 0.0, 0.25))

# Section 3 (21.2 – 35.4 s): Separated Thin Shells & 4x Magnifier — brisk mechanical C minor
chord_bar(21.20,           Cm, 2, 0.25, bass=True)
chord_bar(21.20 + BAR,     Eb, 2, 0.25, bass=True, glock=True)
chord_bar(21.20 + 2 * BAR, Ab, 2, 0.24, bass=True, glock=True)
chord_bar(21.20 + 3 * BAR, Fm, 1, 0.22, bass=True)
chord_bar(21.20 + 4 * BAR, G7, 1, 0.21, bass=True)

# Section 4 (35.5 – 42.0 s): Dive 88 Descent to 3,346 m — grounded deep pizzicato
ev.append((35.5, 'contrabass_pizz', 36, 1.4, 0.56, 0.0, 0.82))
chord_bar(35.80,       Cm, 1, 0.20, bass=True, pizz=True)
chord_bar(35.80 + BAR, Ab, 1, 0.21, bass=True, pizz=True)

# Section 5 (42.0 – 56.5 s): 4,800 PSI Load & Buckling Threshold — rising tension
chord_bar(42.00,           Fm, 2, 0.24, bass=True)
chord_bar(42.00 + BAR,     G7, 2, 0.25, bass=True)
chord_bar(42.00 + 2 * BAR, Cm, 2, 0.26, bass=True, glock=True)
chord_bar(42.00 + 3 * BAR, Ab, 2, 0.25, bass=True, glock=True)
for i, p in enumerate([67, 68, 70, 72, 74, 75]):
    ev.append((51.4 + i * 0.72, 'glockenspiel', p, 0.85, 0.16 + 0.02 * i, 0.25, 0.30))

# NEAR-SILENCE #2 (56.6 – 58.25 s): "..." pause at buckling threshold — solitary bowed G5 (MIDI 79)
ev.append((56.55, 'vibraphone_bowed', 79, 1.65, 0.22, 0.0, 0.24))

# Section 6 (58.25 – 63.5 s): Millisecond local buckling collapse impact + L-cut resonant tail into pull-back!
ev.append((58.25, 'contrabass_pizz', 36, 1.4, 0.65, 0.0, 0.86))
ev.append((58.25, 'vibraphone', 60, 1.8, 0.42, 0.0, 0.44))
ev.append((58.27, 'glockenspiel', 84, 1.6, 0.34, 0.2, 0.36))
chord_bar(59.60, Fm, 1, 0.20, bass=True, pizz=True)
# L-cut bowed resonance crossing the 63.6 s pull-back
ev.append((62.20, 'vibraphone_bowed', 55, 2.4, 0.22, -0.1, 0.26))

# Section 7 (63.6 – 75.0 s): Unclassed, Untested & Engineering Title Block — unresolved suspended Cm9
chord_bar(63.60,       Cm,  1, 0.21, bass=True)
chord_bar(63.60 + BAR, Ab,  1, 0.20, bass=True)
chord_bar(63.60 + 2 * BAR, G7, 1, 0.19, bass=True)
for i, p in enumerate([48, 55, 60, 62, 63, 67, 74]):
    ev.append((69.40 + i * 0.038, 'harp', p, 2.8, 0.40, -0.3 + i * 0.10, 0.62))
ev.append((69.40, 'contrabass_pizz', 36, 1.8, 0.50, 0.0, 0.78))
ev.append((69.70, 'vibraphone_bowed', 60, 4.4, 0.24, -0.12, 0.28))
ev.append((69.70, 'vibraphone_bowed', 67, 4.4, 0.22,  0.12, 0.26))
ev.append((71.20, 'glockenspiel', 79, 2.8, 0.28, 0.18, 0.32))
ev.append((71.25, 'vibraphone',   74, 2.8, 0.26, -0.10, 0.30))

S.seed(2023)
music = S.render(ev, dur=FILM + 1.0, master=False)[:NF]
music = S.room(music, size=0.34, mix=0.17)

# Plotter ticks: densest during Post-Dive 82 cracks, shell separation & 4,800 psi; silent in both silences & after 71.0 s
tick = hp(click(pitch=2.05, v=1), 4000) * 0.0095
for k in range(int(FILM / (BEAT / 4))):
    t = k * BEAT / 4
    if (17.5 < t < 21.1) or (56.55 < t < 58.30) or (t > 71.0):
        continue
    dense = (8.2 < t < 17.0) or (21.6 < t < 35.0) or (42.5 < t < 56.0)
    if not dense and k % 4:
        continue
    add(music, tick * (1.0 if k % 4 == 0 else 0.48), t, 1.0, 0.45 if k % 2 else -0.45)

# Smooth 1.2 s fade-out to 75.0 s
music *= np.clip((FILM - tt) / 1.2, 0, 1)[:, None] ** 1.25
# Yield 300 Hz – 4 kHz (~5 dB) for narration intelligibility and trim sub-120 Hz music build-up per TECHNIQUE.md §5
def dip(x): return x - bp(x, 300, 4000, 2) * 0.44 - lp(x, 120) * 0.72
music = np.stack([dip(music[:, 0]), dip(music[:, 1])], 1)


# ---------------- 3. Narration (en-US-BrianMultilingualNeural) & Balance ----------------
vo = np.zeros(NF)
for item in TL['vo']:
    x, sr = sf.read(os.path.join(HERE, 'voice', item['id'] + '.wav'))
    if x.ndim > 1: x = x.mean(1)
    x = soxr.resample(x, sr, SR)
    x = hp(x, 85)
    x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * 0.085
    x = compress(x, thr=0.12, ratio=3.0)
    i0 = int(item['t0'] * SR)
    n = min(len(x), NF - i0)
    if n > 0: vo[i0:i0 + n] += x[:n]

env = np.abs(vo)
k = int(0.15 * SR)
env = np.convolve(env, np.ones(k) / k, 'same')
speaking = env > 0.01
duck = 1.0 - 0.38 * np.clip(np.convolve(speaking.astype(float), np.ones(int(0.30 * SR)) / int(0.30 * SR), 'same'), 0, 1)
bed = (music * 0.92 + fol) * duck[:, None]
rv = np.sqrt(np.mean(vo[speaking] ** 2))
rb = np.sqrt(np.mean(np.mean(bed[speaking] ** 2, 1)))
bed *= (rv / 10 ** (10.0 / 20.0)) / max(rb, 1e-9)
film = bed + np.stack([vo, vo], 1) * 0.98

# Exact 75.0 s cut + 0.4 s tail fade + limiter
N = int(FILM * SR)
mix = film[:N].copy()
fo = int(0.4 * SR)
mix[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 1.5
mix = np.stack([limit(mix[:, 0]), limit(mix[:, 1])], 1)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
sf.write(OUT, mix.astype(np.float32), SR)

# Low-end balance diagnostic (20–120 Hz vs 120–4000 Hz)
mono_bed = np.mean(bed[:N], 1)
e_low = np.mean(lp(hp(mono_bed, 20), 120) ** 2)
e_mid = np.mean(bp(mono_bed, 120, 4000, 2) ** 2)
low_rel_db = 10 * np.log10(max(e_low, 1e-12) / max(e_mid, 1e-12))

names = sorted({e[1] for e in ev})
open(os.path.join(HERE, 'out', 'instruments.txt'), 'w', encoding='utf-8').write(str(S.credits(names)))
print(f'wrote {OUT} ({N / SR:.2f}s) | voice/bed RMS = +10.0 dB | bed low/mid = {low_rel_db:+.1f} dB | instruments: {", ".join(names)}')
