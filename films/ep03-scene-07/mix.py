"""Original 120 BPM score, procedural mechanical foley, and Brian narration mix for Ep. 03 Scene 07 (70.0 s).

Reads events.json (exported from src/film.js) and voice/wav/<id>.wav (en-US-BrianMultilingualNeural).
Palette (STYLE.md §7): marimba, harp, vibraphone, glockenspiel, cellos_pizz, contrabass_pizz, cellos, violins_trem
(all CC0 1.0 via VCSL & VSCO 2 CE; zero generic piano+strings).
Includes TWO real silences before both decisive mechanical contacts:
  - Silence #1: 40.80–42.40 s -> 42.400 s heavy steel dead-stop lock impact (0 primary bolts)
  - Silence #2: 51.80–53.00 s -> 53.000 s composite-on-steel cabin sidewall physical rejection clank

Usage (from library root):
  .venv/bin/python films/ep03-scene-07/mix.py  -> out/mix.wav, out/instruments.txt
"""
import json, os, sys
import numpy as np, soundfile as sf
from scipy.signal import resample_poly

HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, LIB)

from core.audio import sampler as S
from core.audio.sfx import SR, bp, lp, hp, add, compress, limit, click, t_, env_exp, whoosh, thump

D = json.load(open(os.path.join(HERE, 'events.json'), encoding='utf-8'))
FULL = float(D['dur'])
EV = D['ev']
N = int(round(FULL * SR))
tt = np.arange(N) / SR
rng = np.random.default_rng(7379)

BEAT = 0.500   # 120 BPM
ev = lambda kind: [e for e in EV if e['type'] == kind]
SUBS = ev('sub')


# ───────────────────────── procedural mechanical foley ─────────────────────────
def mech_latch(v=1.0, bright=1.0):
    """Precision aerospace steel latch: 3 micro-clicks (release, detent snap, seat) inside 18 ms."""
    d = 0.22
    x0 = t_(d)
    out = np.zeros(len(x0))
    for off, amp in [(0.0, 0.55), (0.007, 0.45), (0.017, 1.0)]:
        s = int(off * SR)
        n = len(x0) - s
        x = x0[:n]
        tr = hp(rng.standard_normal(n), 2400) * np.exp(-x / 0.0012)
        res = sum(
            g * np.sin(2 * np.pi * f * bright * x + rng.random() * 6.28) * np.exp(-x / tau)
            for f, g, tau in [(2480, 0.7, 0.014), (4120, 0.55, 0.009), (6200, 0.35, 0.006), (680, 0.4, 0.025)]
        )
        out[s:] += amp * (tr * 0.65 + res)
    return out / (np.abs(out).max() + 1e-9) * v


def steel_deadstop():
    """Heavy steel-on-steel arrestor impact: authoritative dead-stop metal slam + low frame body."""
    d = 0.65
    x = t_(d)
    snap = hp(rng.standard_normal(len(x)), 1600) * np.exp(-x / 0.0022)
    ring = sum(
        g * np.sin(2 * np.pi * f * x + rng.random() * 6.28) * np.exp(-x / tau)
        for f, g, tau in [
            (1820, 0.65, 0.055), (2940, 0.50, 0.038), (4750, 0.35, 0.022),
            (540, 0.70, 0.065), (210, 0.80, 0.095), (96, 0.65, 0.140),
        ]
    )
    y = snap * 0.95 + ring
    return y / (np.abs(y).max() + 1e-9)


def composite_reject(v=1.0):
    """Hollow aircraft cabin sidewall panel hitting a steel interlock arm: dry composite knock + metallic ring."""
    d = 0.34
    x = t_(d)
    knock = bp(rng.standard_normal(len(x)), 260, 1450) * np.exp(-x / 0.008)
    hollow = sum(
        g * np.sin(2 * np.pi * f * x + rng.random() * 6.28) * np.exp(-x / tau)
        for f, g, tau in [(310, 0.85, 0.048), (585, 0.65, 0.032), (1120, 0.45, 0.020), (3280, 0.32, 0.024)]
    )
    # tiny secondary bounce rattle 45 ms later
    s2 = int(0.045 * SR)
    n2 = len(x) - s2
    bounce = bp(rng.standard_normal(n2), 400, 2200) * np.exp(-x[:n2] / 0.005) * 0.32
    y = knock * 0.85 + hollow
    y[s2:] += bounce
    return y / (np.abs(y).max() + 1e-9) * v


def metal_swish(d, f0, f1):
    """Clean architectural section-plane cut swish + high precision tink."""
    x0 = t_(d)
    n = rng.standard_normal(len(x0))
    out = np.zeros(len(x0))
    for i in range(0, len(n), 480):
        hi = min(len(n), i + 480)
        f = f0 + (f1 - f0) * (i / len(n)) ** 1.25
        out[i:hi] = bp(n[max(0, i - 2000):hi], f * 0.8, f * 1.25)[-(hi - i):]
    env = np.minimum(1, x0 / 0.04) * np.exp(-np.maximum(0, x0 - 0.06) / (d * 0.42))
    x = out * env
    x /= np.abs(x).max() + 1e-9
    y = np.zeros(int((d + 0.55) * SR))
    y[:len(x)] += x * 0.72
    tk = sum(g * np.sin(2 * np.pi * f * t_(0.5)) * env_exp(0.5, tau) for f, g, tau in [(4980, 0.48, 0.085), (7420, 0.28, 0.05)])
    s = int((d - 0.08) * SR)
    y[s:s + len(tk)] += tk * 0.34
    return y


def clack(v=1.0, pitch=1.0):
    """Two machined aluminum/steel sub-assemblies meeting."""
    d = 0.24
    x = t_(d)
    k = hp(rng.standard_normal(len(x)), 1700) * np.exp(-x / 0.0022)
    body = sum(
        g * np.sin(2 * np.pi * fr * pitch * x) * np.exp(-x / tau)
        for fr, g, tau in [(1720, 0.58, 0.028), (3150, 0.36, 0.018), (390, 0.68, 0.048), (155, 0.55, 0.070)]
    )
    y = k * 0.78 + body
    return y / (np.abs(y).max() + 1e-9) * v


def bolt_ratchet(pitch=1.0):
    """Three crisp wrench/thread unscrew ticks over 160 ms."""
    d = 0.28
    x0 = t_(d)
    out = np.zeros(len(x0))
    for off, amp in [(0.0, 0.65), (0.065, 0.85), (0.135, 1.0)]:
        s = int(off * SR)
        n = len(x0) - s
        x = x0[:n]
        c = hp(rng.standard_normal(n), 2800) * np.exp(-x / 0.0014)
        r = np.sin(2 * np.pi * 3400 * pitch * x) * np.exp(-x / 0.010) * 0.65
        out[s:] += amp * (c * 0.6 + r)
    return out / (np.abs(out).max() + 1e-9)


def creep_strain_tick(k):
    """Tense metallic micro-slip tick as the unbolted plug creeps upward under cabin pressure."""
    d = 0.16
    x = t_(d)
    p = 0.94 + 0.04 * k
    tr = bp(rng.standard_normal(len(x)), 1200, 4600) * np.exp(-x / 0.003)
    res = (np.sin(2 * np.pi * 1450 * p * x) * np.exp(-x / 0.020) * 0.65 +
           np.sin(2 * np.pi * 2880 * p * x) * np.exp(-x / 0.012) * 0.45)
    y = tr * 0.55 + res
    return y / (np.abs(y).max() + 1e-9)


# ───────────────────────── assemble foley track ─────────────────────────
foley = np.zeros((N, 2))

for e in ev('whoosh'):
    add(foley, lp(whoosh(e.get('dur', 1.2), 1.0), 2800), e['t'], 0.095, e.get('pan', 0.0))

for e in ev('clack'):
    add(foley, clack(e.get('v', 0.8), e.get('pitch', 1.0)), e['t'], 0.16, e.get('pan', 0.0))

for e in ev('seat'):
    add(foley, clack(0.95, 0.72), e['t'], 0.22, e.get('pan', 0.0))
    add(foley, thump(0.85, 84)[:int(0.32 * SR)], e['t'], 0.14, 0.0)

for e in ev('cut'):
    add(foley, metal_swish(e.get('dur', 1.35), 880, 4300), e['t'], 0.16, e.get('pan', 0.12))

for e in ev('lock_click'):
    add(foley, mech_latch(e.get('v', 0.9), 1.05), e['t'], 0.25, e.get('pan', 0.0))

for e in ev('bolt_out'):
    add(foley, bolt_ratchet(1.0 + 0.05 * e.get('i', 0)), e['t'], 0.14, e.get('pan', 0.0))

for e in ev('bolt_in'):
    add(foley, mech_latch(0.75, 1.15), e['t'], 0.16, e.get('pan', 0.0))

for e in ev('lanyard_tick'):
    add(foley, hp(click(pitch=1.8, v=1.0), 3200), e['t'], 0.055, e.get('pan', 0.0))

for e in ev('creep_tick'):
    k = e.get('k', 0)
    add(foley, creep_strain_tick(k), e['t'], 0.12 + 0.022 * k, e.get('pan', 0.0))

# SIGNATURE FOLEY #1 (FIRST SOUND AFTER SILENCE #1 at 42.400 s): DEAD-STOP STEEL LOCK IMPACT!
for e in ev('deadstop'):
    add(foley, steel_deadstop(), e['t'], 0.48, 0.0)
    add(foley, thump(1.0, 68)[:int(0.45 * SR)], e['t'] + 0.008, 0.24, 0.0)

for e in ev('unlatch'):
    add(foley, mech_latch(0.85, 0.82), e['t'], 0.22, e.get('pan', -0.25))

# SIGNATURE FOLEY #2 (FIRST SOUND AFTER SILENCE #2 at 53.000 s): COMPOSITE-ON-STEEL SIDEWALL REJECTION!
for e in ev('wall_reject'):
    v = e.get('v', 1.0)
    add(foley, composite_reject(v), e['t'], 0.42 * v, e.get('pan', 0.1))
    add(foley, thump(0.75 * v, 95)[:int(0.25 * SR)], e['t'] + 0.006, 0.15 * v, e.get('pan', 0.1))

for e in ev('wall_flush'):
    add(foley, clack(0.75, 0.65), e['t'], 0.18, 0.0)
    add(foley, mech_latch(0.70, 1.10), e['t'] + 0.04, 0.16, 0.0)
    add(foley, thump(0.70, 88)[:int(0.28 * SR)], e['t'], 0.12, 0.0)

for e in ev('label'):
    add(foley, hp(click(pitch=1.55, v=1.0), 2600), e['t'] + 0.14, 0.028, 0.0)

# Subtle warm room tone (drops out cleanly during BOTH Silence #1 & Silence #2!)
room_l = lp(rng.standard_normal(N), 380, 2) * 0.0026
room = np.stack([room_l, np.roll(room_l, 1823)], 1)

SIL1_A, SIL1_B = 40.80, 42.40
SIL2_A, SIL2_B = 51.80, 53.00

room_env = np.ones(N)
room_env *= 1.0 - np.clip((tt - (SIL1_A - 0.18)) / 0.18, 0, 1) * (tt < SIL1_B)
room_env *= 1.0 - np.clip((tt - (SIL2_A - 0.18)) / 0.18, 0, 1) * (tt < SIL2_B)
room_env *= np.clip((FULL - tt) / 1.2, 0, 1)
foley += room * room_env[:, None]


# ───────────────────────── original 120 BPM score (A minor -> A Dorian -> A major add9) ─────────────────────────
# Every bass/pad note stays >= MIDI 45 (A2) except final contrabass anchor at A2 (45) so low end stays super clean!
TONES = {
    'Am':    (45, [57, 60, 64, 67]),   # A2 | A3 C4 E4 G4
    'Fmaj7': (53, [57, 60, 64, 69]),   # F3 | A3 C4 E4 A4
    'Dm7':   (50, [57, 60, 62, 65]),   # D3 | A3 C4 D4 F4
    'Esus':  (52, [57, 59, 64, 69]),   # E3 | A3 B3 E4 A4
    'D9':    (50, [57, 62, 66, 69]),   # D3 | A3 D4 F#4 A4  (A Dorian shift)
    'Em7':   (52, [59, 62, 64, 67]),   # E3 | B3 D4 E4 G4
    'Gmaj7': (55, [59, 62, 66, 67]),   # G3 | B3 D4 F#4 G4
    'A':     (45, [57, 61, 64, 69]),   # A2 | A3 C#4 E4 A4 (A major verified lock!)
    'Dmaj7': (50, [57, 61, 62, 66]),   # D3 | A3 C#4 D4 F#4
    'E':     (52, [59, 64, 68, 71]),   # E3 | B3 E4 G#4 B4
}

CH = [
    (0.0,  'Am'),   (2.0,  'Fmaj7'), (4.0,  'Dm7'),  (6.0,  'Am'),
    (8.0,  'Esus'), (10.0, 'Am'),    (12.0, 'D9'),   (14.0, 'Am'),
    (16.0, 'D9'),   (18.0, 'Em7'),   (20.0, 'D9'),   (22.0, 'Gmaj7'),
    (24.0, 'Esus'), (25.0, 'Am'),    (27.0, 'D9'),   (29.0, 'Gmaj7'),
    (31.0, 'Am'),   (33.0, 'Dm7'),   (35.0, 'Fmaj7'),(37.0, 'Esus'),
    (42.4, 'A'),    (44.5, 'Dmaj7'), (46.5, 'E'),    (48.5, 'A'),
    (50.5, 'Am'),   (53.2, 'Dm7'),   (55.2, 'Esus'), (57.5, 'A'),
    (59.5, 'Dmaj7'),(61.5, 'E'),     (63.8, 'A'),
]
chord_at = lambda t: [c for s, c in CH if s <= t + 1e-6][-1]

score = []

def marimba_ostinato(t0, t1, lv, step=BEAT / 2):
    """Crisp architectural marimba 8ths — signature texture distinct from the demo's harp-only bed."""
    pat = [0, 2, 1, 3, 2, 0, 3, 1]
    t, i = t0, 0
    while t < t1 - 1e-6:
        _, ns = TONES[chord_at(t)]
        vel = (0.30 + 0.06 * (i % 4 == 0)) * lv
        score.append((t, 'marimba', ns[pat[i % 8]] + 12, 0.36, vel, -0.22 + 0.44 * (i % 2)))
        t += step
        i += 1


def harp_broken(t0, t1, lv, step=BEAT):
    pat = [0, 1, 2, 3]
    t, i = t0, 0
    while t < t1 - 1e-6:
        _, ns = TONES[chord_at(t)]
        score.append((t, 'harp', ns[pat[i % 4]], 0.95, (0.32 + 0.05 * (i % 2 == 0)) * lv, 0.24))
        t += step
        i += 1


def pizz_bass(t0, t1, lv, step=2 * BEAT):
    t = t0
    while t < t1 - 1e-6:
        root, _ = TONES[chord_at(t)]
        score.append((t, 'cellos_pizz', root, 0.75, 0.56 * lv, -0.06))
        t += step


# Beats 1–2 (0.0 -> 12.0 s): A minor architectural precision; J-cut harp shimmer enters at 5.75 s into Beat 2 cut
marimba_ostinato(0.0, 12.0, 0.72, BEAT / 2)
pizz_bass(0.0, 12.0, 0.78, 2 * BEAT)
score.append((5.75, 'harp', 69, 1.4, 0.36, 0.25))   # J-cut into Beat 2 section cut!
harp_broken(6.0, 12.0, 0.62, BEAT)

# Beats 3–5 (12.0 -> 31.0 s): A Dorian clarity, 19-rec cadence & system dyes
marimba_ostinato(12.0, 25.0, 0.80, BEAT / 2)
harp_broken(12.0, 31.0, 0.74, BEAT)
pizz_bass(12.0, 31.0, 0.84, 2 * BEAT)
# Hard cut at 25.0 s: warm vibraphone dyad on Beat 5 symmetrical twin-lock reveal
score.append(dict(t=25.0, inst='vibraphone', pitch=64, dur=2.6, vel=0.40, pan=-0.18))
score.append(dict(t=25.0, inst='vibraphone', pitch=69, dur=2.6, vel=0.38, pan=0.18))
marimba_ostinato(25.0, 31.0, 0.64, BEAT)

# Beat 6 (31.0 -> 38.0 s): All 4 primary bolts removed — sparse pulse + L-cut low cello pedal bridging into stress test
marimba_ostinato(31.0, 37.5, 0.48, BEAT)
pizz_bass(31.0, 37.0, 0.62, 4 * BEAT)
score.append(dict(t=36.8, inst='cellos', pitch=45, dur=4.0, vel=0.28, pan=-0.10, attack=0.6, release=0.05))  # L-cut into Beat 7!

# Beat 7 tension swell (37.6 -> 40.8 s): violin tremolo climbs until CUTTING DEAD at 40.800 s (Silence #1!)
for p, lv in [(64, 0.26), (71, 0.22)]:
    score.append(dict(t=37.6, inst='violins_trem', pitch=p, dur=SIL1_A - 37.6, vel=lv, pan=0.12, attack=2.2, release=0.03))

# FIRST MUSICAL RESPONSE AFTER SILENCE #1 (42.42 s, 20 ms after dead-stop slam): bright A-major confirmation!
score.append((42.42, 'glockenspiel', 81, 2.4, 0.50, 0.08))    # A5
score.append((42.42, 'contrabass_pizz', 45, 1.6, 0.62, 0.0))  # A2
score.append(dict(t=44.65, inst='vibraphone', pitch=69, dur=2.6, vel=0.40, pan=-0.15))
score.append(dict(t=44.65, inst='vibraphone', pitch=73, dur=2.6, vel=0.38, pan=0.15))

# Beat 8 (43.0 -> 51.6 s): Confident A major pulse, cuts cleanly before Silence #2 (51.80 s)
harp_broken(43.0, 51.6, 0.72, BEAT / 2)
pizz_bass(43.0, 51.5, 0.78, 2 * BEAT)

# Beat 9 after Silence #2 (53.25 -> 57.5 s): Dry marimba + cello pizz explaining wall rejection
marimba_ostinato(53.25, 57.5, 0.62, BEAT / 2)
pizz_bass(53.5, 57.5, 0.70, 2 * BEAT)

# Beat 10 (57.5 -> 63.8 s): Lock engages, 4 bolts home, wall closes flush -> rising A-major warmth + J-cut swell
harp_broken(57.5, 63.8, 0.78, BEAT / 2)
marimba_ostinato(57.5, 63.5, 0.58, BEAT)
pizz_bass(57.5, 63.5, 0.80, 2 * BEAT)
score.append(dict(t=62.6, inst='cellos', pitch=45, dur=4.8, vel=0.30, pan=-0.08, attack=0.9))  # J-cut into Beat 11 verdict!

# Beat 11 Verdict (63.8 -> 70.0 s): Triumphant warm A(add9) chord strum + graceful thinning over title block
FINAL = 63.80
for i, p in enumerate([45, 52, 57, 61, 64, 71, 76]):
    score.append((FINAL + i * 0.032, 'harp', p, 3.6, 0.54, -0.32 + i * 0.11))
score.append((FINAL, 'vibraphone', 69, 4.0, 0.42, -0.14))
score.append((FINAL, 'vibraphone', 73, 4.0, 0.38,  0.14))
score.append((FINAL + 0.03, 'glockenspiel', 81, 3.2, 0.40, 0.22))
score.append((FINAL, 'contrabass_pizz', 45, 1.8, 0.58, 0.0))
harp_broken(FINAL + 1.7, FULL - 1.8, 0.36, BEAT)
score.append((FULL - 1.8, 'harp', 57, 2.2, 0.38, -0.18))
score.append((FULL - 1.8, 'vibraphone', 64, 2.2, 0.28, 0.18))

# Panned system-dye notes (STYLE.md §7)
DYE_NOTES = {
    'load':   ('vibraphone',   57),
    'hinges': ('marimba',      69),
    'pads':   ('marimba',      71),
    'tracks': ('marimba',      74),
    'bolts':  ('marimba',      76),
    'secFwd': ('glockenspiel', 76),
    'secAft': ('glockenspiel', 81),
}
for e in ev('dye'):
    inst, pitch = DYE_NOTES[e['g']]
    vel = 0.46 if inst != 'glockenspiel' else 0.38
    score.append((e['t'], inst, pitch, 1.1, vel, float(np.clip(e['pan'] * 0.6, -0.65, 0.65))))

# 19 NTSB recommendation cadence pings (13.00 -> 15.70 s): delicate glockenspiel/marimba cascade
REC_SCALE = [76, 78, 81, 83, 85, 88]
for e in ev('rectick'):
    idx = e['i']
    pitch = REC_SCALE[idx % len(REC_SCALE)]
    inst = 'glockenspiel' if e.get('key') else 'marimba'
    vel = 0.36 if e.get('key') else 0.20
    score.append((e['t'], inst, pitch, 0.55 if e.get('key') else 0.28, vel, float(np.clip(e['pan'], -0.6, 0.6))))

S.seed(2026)
music = S.render(score, dur=FULL + 3.0, master=False)[:N]
music = S.room(music, size=0.34, mix=0.17)

# Shape music envelope: enforce TWO crisp real silences + smooth ending fade
g = np.ones(N)
g *= 1.0 - np.clip((tt - (SIL1_A - 0.22)) / 0.22, 0, 1) * (tt < SIL1_B)
g *= 1.0 - np.clip((tt - (SIL2_A - 0.22)) / 0.22, 0, 1) * (tt < SIL2_B)
g *= np.clip((FULL - tt) / 1.4, 0, 1) ** 1.5

# ───────────────────────── Brian narration + ducking + final master bus ─────────────────────────
voice = np.zeros(N)
duck = np.zeros(N)
for s in SUBS:
    wpath = os.path.join(HERE, 'voice', 'wav', s['id'] + '.wav')
    x, sr = sf.read(wpath)
    if x.ndim > 1:
        x = x.mean(1)
    x = resample_poly(x, SR, sr)
    x = hp(x, 80)
    x = compress(x / (np.abs(x).max() + 1e-9), thr=0.30, ratio=2.8)
    i0 = int(round(s['t'] * SR))
    i1 = min(N, i0 + len(x))
    voice[i0:i1] += x[:i1 - i0]
    a, b = s['t'] - 0.16, s['vEnd'] + 0.24
    duck = np.maximum(duck, np.clip(np.minimum((tt - a) / 0.16, (b - tt) / 0.28), 0, 1))

# Duck music cleanly under narration & carve 300 Hz–4 kHz speech presence pocket
mid = np.stack([bp(music[:, 0], 300, 4000), bp(music[:, 1], 300, 4000)], 1)
music = (music - mid * 0.45 * duck[:, None]) * (1.0 - 0.45 * duck)[:, None]
music *= g[:, None]

mix = foley + music * 0.46

speech = np.abs(voice) > 1e-4
rms = lambda a: float(np.sqrt(np.mean(a ** 2) + 1e-12))
m_rms = rms(music[speech].mean(1) * 0.46)
v_rms = rms(voice[speech])
voice *= (m_rms * 10 ** (10.0 / 20.0)) / v_rms                      # Voice +10 dB over music by RMS
voice = limit(voice, rms(voice[speech]) * 10 ** (8.5 / 20.0))       # Tame plosive spikes cleanly
mix += np.stack([voice, voice], 1) * 0.98

# Gentle glue bus compression + look-ahead transient control for clean −14 LUFS / ≤ −1.2 dBTP loudnorm
mix = np.stack([compress(mix[:, 0], thr=0.40, ratio=2.0), compress(mix[:, 1], thr=0.40, ratio=2.0)], 1)
pk = float(np.abs(mix).max())
ceil = pk * 10 ** (-9.0 / 20.0)
mix = np.stack([limit(mix[:, 0], ceil), limit(mix[:, 1], ceil)], 1)
mix *= 0.66 / (float(np.abs(mix).max()) + 1e-9)

os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
out_wav = os.path.join(HERE, 'out', 'mix.wav')
sf.write(out_wav, mix.astype(np.float32), SR)

used = ['marimba', 'harp', 'vibraphone', 'glockenspiel', 'cellos_pizz', 'contrabass_pizz', 'cellos', 'violins_trem']
with open(os.path.join(HERE, 'out', 'instruments.txt'), 'w', encoding='utf-8') as f:
    f.write('\n'.join(S.credits(used)) + '\n')

# Spectral low-end & silence sanity report
sil1_rms = 20 * np.log10(rms(mix[int((SIL1_A + 0.15) * SR):int((SIL1_B - 0.15) * SR)]) + 1e-12)
sil2_rms = 20 * np.log10(rms(mix[int((SIL2_A + 0.15) * SR):int((SIL2_B - 0.15) * SR)]) + 1e-12)
print(
    f'mix ok: {mix.shape} ({FULL:.1f}s) | peak={float(np.abs(mix).max()):.3f} | '
    f'music_in_speech={20*np.log10(m_rms):.1f} dB | voice={20*np.log10(rms(voice[speech])):.1f} dB | '
    f'sil1={sil1_rms:.1f} dB | sil2={sil2_rms:.1f} dB'
)
