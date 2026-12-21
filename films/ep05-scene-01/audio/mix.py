"""Original 128 BPM C minor -> C Dorian -> stark C minor / C5 cliffhanger score,
procedural foley, and narration mix for ep05-scene-01.
Produces out/mix.wav (48 kHz stereo) + audio/stems/{music,fx,amb,vo}.wav.

Strictly per styles/briefing-board/STYLE.md §7:
- Small rhythmic briefing ensemble (electric bass, contrabass, MuldjordKit drums, toms, claves,
  shaker, hi-hat, marimba/vibraphone mallets, low brass stabs for landings & stamps, tubular bells
  & sparse glockenspiel at the unresolved C5 whole-wall reveal). NO piano, NO string pad.
- Two real silences (15.9375-16.8750 s and 31.8750-33.2813 s) keeping room tone ONLY.
- L-cut felt eraser sweep (12.1875 s); J-cut distant ship horn ahead of maritime Bays 3 & 4 (26.25 s).
- Voice (en-US-BrianMultilingualNeural) ~9 dB above music; room tone -20 dB below voice (never ducked).
"""
import json, os, sys
import numpy as np, soundfile as sf, soxr
from scipy.ndimage import maximum_filter1d, uniform_filter1d

HERE = os.path.dirname(os.path.abspath(__file__))
FILM = os.path.dirname(HERE)
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(FILM, '../..'))
sys.path.insert(0, LIB)

from core.audio import sampler as S
from core.audio.sfx import SR, add, compress, noise, bp, lp, hp, t_, env_exp, norm, whoosh, thump, brown

S.seed(71)
rng = np.random.default_rng(43)
scene = json.load(open(os.path.join(FILM, 'scenes', 'film.json')))
DUR = scene['dur']
EV = scene['ev']
C = scene['cues']
N = int((DUR + 1.5) * SR)
B = C['beat']                   # 0.46875 s (128 BPM)
BAR = 4 * B                     # 1.875 s (24 bars = 45.000 s)
SIL = [tuple(C['sil1']), tuple(C['sil2'])]
REVEAL = C['reveal']

def silent(t, pad=0.0):
    return any(a - pad <= t < b for a, b in SIL)

music = np.zeros((N, 2), np.float32)
fx = np.zeros((N, 2), np.float32)
amb = np.zeros((N, 2), np.float32)
vo = np.zeros((N, 2), np.float32)

# ================================================================= 1. ORIGINAL SCORE (128 BPM, Cm -> C Dorian -> C5 cliffhanger)
ev = []
def note(t, inst, p, d, v, pan=0.0, **k):
    if t < 0 or t >= DUR:
        return
    for a, b in SIL:
        if t < a < t + d:
            d = max(0.04, a - t - 0.025)
        if a <= t < b:
            return
    ev.append(dict(t=t, inst=inst, pitch=p, dur=d, vel=v, pan=pan, **k))

def hit(t, inst, var, v, gain=1.0, pan=0.0):
    if silent(t) or t < 0 or t >= DUR:
        return
    x = S.hit(inst, var, v)
    add(music, x, t, gain, pan)

def kit(t, var, v, gain=0.8, pan=0.0):
    hit(t, 'drum_kit', var, v, gain, pan)

# 24-bar harmonic plan (45.000 s at 128 BPM, 1.875 s/bar)
PLAN = [
    ('C2', 'Cm'), ('C2', 'Cm'), ('Ab1', 'Ab'), ('G1', 'G'),             #  0- 3: 2x2 Blueprint Hook (0.00-7.50)
    ('C2', 'Cm'), ('F2', 'Fm'), ('G1', 'G'),  ('Ab1', 'Ab'), ('G1', 'G'), # 4- 8: Synthesis Bay -> Sil #1 (7.50-16.88)
    ('C2', 'Cm'), ('Eb2', 'Eb'), ('F2', 'Fm'), ('G1', 'G'),             #  9-12: Timeline & Pair 1 (16.88-24.38)
    ('Ab1', 'Ab'), ('Bb1', 'Bb'), ('C2', 'Cm'), ('G1', 'G'),            # 13-16: J-cut & Pair 2 -> Sil #2 (24.38-31.88)
    ('C2', 'Cm'), ('Ab1', 'Ab'), ('G1', 'G'),                           # 17-19: Flaw 01 Return (31.88-37.50)
    ('C2', 'Cm'), ('G1', 'G'),  ('Ab1', 'Ab'), ('C2', 'C5'),            # 20-23: Whole-Wall Reveal cliffhanger (37.50-45.00)
]
CH = {
    'Cm': ['C3', 'Eb3', 'G3'], 'Fm': ['F3', 'Ab3', 'C4'], 'Ab': ['Ab2', 'C3', 'Eb3'],
    'Eb': ['Eb3', 'G3', 'Bb3'], 'Bb': ['Bb2', 'D3', 'F3'], 'G': ['G2', 'B2', 'D3'],
    'C5': ['C3', 'G3', 'C4'],
}
NBAR = len(PLAN)
def chord_at(t):
    return PLAN[min(NBAR - 1, max(0, int(t // BAR)))]

def stab(t, ch, v=0.65, root=None):
    for j, p in enumerate(CH[ch]):
        note(t + j * 0.007, 'trombone_stac', p, 0.24, v, -0.25 + 0.25 * j)
    if root:
        note(t, 'tuba_stac', root, 0.30, v)

# --- Bass groove (sparse pulse in blueprint hook -> driving eighths in synthesis & bays -> half-time Flaw 01)
FIG_HOOK = [0, 0, -1, 0, -1, 7, -1, 0]       # -1 = rest
FIG_DRV  = [0, 0, 7, 12, 0, 10, 7, 3]
for i in range(NBAR):
    root, _ = PLAN[i]
    t0 = i * BAR
    if t0 >= REVEAL - 0.1 or (33.1 <= t0 < 37.5):
        continue
    fig = FIG_HOOK if t0 < 7.5 else FIG_DRV
    for k, iv in enumerate(fig):
        if iv < 0:
            continue
        t = t0 + k * (B / 2.0)
        if t < 0.20 or silent(t) or (33.1 <= t < 37.5) or t >= REVEAL - 0.05:
            continue
        v = (0.58 if k % 2 == 0 else 0.42) * (0.76 if t < 7.5 else 1.0)
        note(t, 'electric_bass', S.midi(root) + iv, 0.20 if k % 2 else 0.28, v, 0.0)

# Half-time foundation after FLAW 01 PRE-DELIVERY stamp (33.2813 -> 37.500 s)
note(C['stamp_f01'], 'electric_bass', 'C2', 2.2, 0.72)
note(C['stamp_f01'], 'contrabass', 'C2', 2.4, 0.46, 0.0, attack=0.05)
note(C['stamp_f01'] + 2.0, 'electric_bass', 'G1', 1.8, 0.64)
for dt in (B * 2, B * 4, B * 6):
    hit(C['stamp_f01'] + dt, 'toms', 'low_mallet', 0.52, 0.72, -0.2)

# --- Marimba rhythmic ostinato (enters after blueprint hook, drops during half-time Flaw 01)
MALLET = {
    'Cm': [0, 3, 7, 12], 'Fm': [0, 3, 7, 12], 'Ab': [0, 4, 7, 12],
    'Eb': [0, 4, 7, 12], 'Bb': [0, 4, 7, 10], 'G':  [0, 4, 7, 10],
}
for i in range(4, 17):
    root, ch = PLAN[i]
    t0 = i * BAR
    base_m = S.midi(root) + 24
    offs = MALLET.get(ch, [0, 3, 7, 12])
    for step in range(8):
        t = t0 + step * (B / 2.0)
        if silent(t) or t >= REVEAL - 0.1:
            continue
        if step in (0, 2, 3, 5, 6):
            note(t, 'marimba', base_m + offs[step % len(offs)], 0.18, 0.30 if step % 2 == 0 else 0.21, -0.3 if step % 2 else 0.3)

# --- MuldjordKit & wood percussion (128 BPM)
for i in range(NBAR):
    t0 = i * BAR
    if t0 >= REVEAL - 0.05:
        break
    for s in range(16):
        t = t0 + s * (B / 4.0)
        if t < 0.20 or silent(t) or (33.1 <= t < 37.5) or t >= REVEAL - 0.04:
            continue
        if t < 7.5:   # Blueprint hook: taut kick + claves tick
            if s in (0, 8):
                kit(t, 'kick_drum_left', 0.56, 0.78)
            if s in (3, 7, 11, 14):
                hit(t, 'claves', None, 0.40, 0.30, 0.30)
        else:         # Synthesis & 4 Chronological Bays
            if s in (0, 8, 10):
                kit(t, 'kick_drum_left', 0.64, 0.84)
            if s in (4, 12):
                kit(t, 'snare_1', 0.50, 0.48, -0.06)
            if s % 2 == 0 and t < C['sil1'][0] - 0.7 and (t < 15.0 or t >= C['tl_zip']):
                hit(t, 'hihat', 'closed', 0.30 if s % 4 == 0 else 0.20, 0.26, 0.35)
            if (C['tl_zip'] <= t < C['tl_zip'] + 2.4) or (26.6 <= t < C['sil2'][0] - 0.7):
                hit(t, 'shaker', 'down' if s % 2 else 'up', 0.26 + 0.02 * (s % 4), 0.32, 0.40)

# --- Brass stabs, stamps, strikes & magnet chimes locked directly to EV
EVT = lambda ty: [e for e in EV if e['type'] == ty]

# Hook crimson fault-lock hit (0.2344 s)
stab(C['hook'], 'Cm', 0.78, 'C2')
hit(C['hook'], 'toms', 'low_mallet', 0.70, 0.80, -0.1)
kit(C['hook'], 'kick_drum_left', 0.82, 0.90)

# Convergence lock hit at "..." pause (9.3750 s)
stab(C['lock'], 'Cm', 0.62, 'C2')
note(C['lock'], 'vibraphone_hard', 'G5', 0.85, 0.32, 0.15)

# Timeline zip out of Silence #1 (16.8750 s — first sound after Silence #1!)
stab(C['tl_zip'], 'Cm', 0.82, 'C2')
hit(C['tl_zip'], 'timpani', 'drum1', 0.82, 0.88)

# Stamps (FLAW 01 out of Silence #2 gets biggest gran cassa slam!)
for e in EVT('stamp'):
    ts = e['t']
    root, ch = chord_at(ts)
    if abs(ts - C['stamp_f01']) < 0.05:
        stab(ts, 'Cm', 0.90, 'C2')
        hit(ts, 'timpani', 'drum1', 0.88, 0.94)
        hit(ts, 'gran_cassa', 'hit', 0.76, 0.84)
    elif abs(ts - C['stamp_3f']) < 0.05:
        stab(ts, 'Cm', 0.82, 'C2')
        hit(ts, 'timpani', 'drum3', 0.76, 0.82)
    else:
        stab(ts, ch, 0.56, root)
        hit(ts, 'timpani', 'drum3', 0.52, 0.60)

# Photo landings: crisp low-brass punctuation
for e in EVT('land'):
    root, ch = chord_at(e['t'])
    stab(e['t'], ch, 0.42, root)

# Red strike on NOTHING IN COMMON: sour minor-2nd trombone blat (C3 + Db3)
for e in EVT('strike'):
    ts = e['t']
    note(ts, 'trombone_stac', 'C3', 0.24, 0.64, -0.22)
    note(ts + 0.01, 'trombone_stac', 'Db3', 0.24, 0.54, 0.22)
    note(ts, 'tuba_stac', 'C2', 0.30, 0.58)

# 3 countable flaw magnets: ascending vibraphone pings (C5, Eb5, G5)
for k, tm in enumerate(C['mags']):
    note(tm, 'vibraphone_hard', ['C5', 'Eb5', 'G5'][k], 0.75, 0.42, -0.25 + 0.25 * k)

# --- WHOLE-WALL REVEAL (37.500 -> 45.000 s): Stark unresolved C minor / C5 cliffhanger!
R = REVEAL
note(R, 'tuba', 'C2', 6.5, 0.66)
note(R, 'contrabass', 'C2', 6.5, 0.48, 0.0, attack=0.18)
for j, p in enumerate(['C3', 'G3']):
    note(R + 0.02, 'trombone', p, 6.2, 0.54, -0.35 + 0.7 * j)
for j, p in enumerate(['Eb4', 'G4', 'C5']):
    note(R + 0.05 + j * 0.03, 'horn', p, 5.8, 0.46, -0.28 + 0.28 * j, attack=0.22)
note(R, 'tubular_bells', 'C5', 4.6, 0.50, 0.22)
note(R + 1.40, 'tubular_bells', 'G4', 3.8, 0.34, -0.22)
hit(R, 'timpani', 'drum1', 0.84, 0.86)
hit(R, 'sus_cymbal', 'cresc', 0.38, 0.32, 0.12)

# Unresolved cliffhanger fifth horn line over verdict write (G4 -> Eb4 -> D4 -> C4 -> G4)
VT0 = C['verdict'][0]
for k, (p, d) in enumerate([('G4', 0.28), ('Eb4', 0.28), ('D4', 0.34), ('C4', 0.85), ('G4', 1.50)]):
    note(VT0 + k * 0.34, 'horn', p, d, 0.42, 0.12)

# Sparse glockenspiel shimmer fading cleanly on open C5 (unresolved!)
for k, (dt, p) in enumerate([(2.4, 'G5'), (3.1, 'C6'), (4.0, 'Eb6'), (4.9, 'C6')]):
    note(R + dt, 'glockenspiel', p, 1.5, 0.18 - 0.02 * k, (-0.25, 0.25)[k % 2])
note(R + 4.4, 'vibraphone_hard', 'C5', 2.4, 0.20, 0.18)

mus = S.render(
    [(e['t'], e['inst'], e['pitch'], e['dur'], e['vel'], e['pan']) if 'attack' not in e
     else dict(t=e['t'], inst=e['inst'], pitch=e['pitch'], dur=e['dur'], vel=e['vel'], pan=e['pan'], attack=e['attack'])
     for e in ev],
    dur=N / SR, master=False
)
music[:len(mus)] += mus[:N]
music = S.room(music, size=0.36, mix=0.14)

def lp_sweep(x, t0, t1, f0, f1):
    a, b = int(t0 * SR), int(t1 * SR)
    seg = x[a:b].copy(); n = b - a; out = np.zeros_like(seg); blk = 1024
    for i in range(0, n, blk):
        f = f0 * (f1 / f0) ** (i / max(1, n))
        out[i:i + blk] = lp(seg[max(0, i - 4096):i + blk].T, f).T[-len(seg[i:i + blk]):]
    x[a:b] = out

lp_sweep(music, C['sil1'][0] - 1.05, C['sil1'][0], 9000, 260)
lp_sweep(music, C['sil2'][0] - 1.15, C['sil2'][0], 9000, 260)
for a, b in SIL:
    music[int(a * SR):int(b * SR)] *= 0.0

# ================================================================= 2. PROCEDURAL FOLEY (from EV)
def marker(d, kind='line', seed=0, v=1.0):
    r = np.random.default_rng(abs(int(seed)) + 1)
    n = max(128, int(d * SR)); tt = np.arange(n) / SR
    bed = bp(r.standard_normal(n), 1800, 6500) * (0.5 + 0.5 * np.sin(2 * np.pi * (7 + r.random() * 5) * tt)) * 0.34
    x = bed.copy(); count = int(d * (10 if kind == 'write' else 4)) + 1
    for _ in range(count):
        st = r.uniform(0, max(0.01, d - 0.1)); ln = r.uniform(0.035, 0.10); m = max(64, int(ln * SR)); s0 = int(st * SR)
        f0 = r.uniform(1900, 3300)
        f = f0 * (1 + 0.18 * np.sin(np.linspace(0, np.pi * r.uniform(1, 3), m))) + 40 * np.sin(2 * np.pi * 30 * np.arange(m) / SR)
        ph = 2 * np.pi * np.cumsum(f) / SR
        sq = (np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)) * np.sin(np.linspace(0, np.pi, m)) ** 1.5
        take = max(0, min(m, n - s0))
        if take > 0:
            x[s0:s0 + take] += sq[:take] * r.uniform(0.25, 0.55)
    fade = np.minimum(1.0, np.minimum(tt / 0.015, (d - tt) / 0.03))
    return (x * np.clip(fade, 0, 1) * v).astype(np.float32)

def tap(v=1.0, f=1.0):
    d = 0.06; tt = t_(d)
    return (norm(hp(noise(d), 2500) * env_exp(d, 0.002) + np.sin(2 * np.pi * 920 * f * tt) * env_exp(d, 0.008) * 0.6 + np.sin(2 * np.pi * 180 * tt) * env_exp(d, 0.02) * 0.4) * v).astype(np.float32)

def magnet_snap(v=1.0, heavy=False, pitch=1.0):
    d = 0.14; tt = t_(d)
    tr = hp(noise(d), 3000) * env_exp(d, 0.0012)
    ring = sum(a * np.sin(2 * np.pi * f * pitch * tt) * env_exp(d, tau) for f, a, tau in [(3400, 0.35, 0.006), (1850, 0.30, 0.01)])
    body = np.sin(2 * np.pi * (140 if heavy else 210) * pitch * tt) * env_exp(d, 0.025) * (0.9 if heavy else 0.45)
    return (norm(tr + ring + body) * v).astype(np.float32)

def landing(v=1.0, size='mid'):
    d = 0.72; tt = t_(d); f = 50 if size == 'big' else 68
    low = np.sin(2 * np.pi * f * tt * (1 - 0.25 * tt)) * env_exp(d, 0.12 if size == 'big' else 0.075)
    board = bp(noise(d), 150, 520) * env_exp(d, 0.055) * 0.8
    slap = hp(noise(d), 1200) * env_exp(d, 0.006) * 0.52
    return (norm(low * 1.15 + board + slap) * v).astype(np.float32)

def friction(d):
    n = len(t_(d)); tt = np.arange(n) / SR
    x = bp(rng.standard_normal(n), 600, 4000) * (0.6 + 0.4 * np.sin(2 * np.pi * 13 * tt))
    return (x * np.sin(np.pi * tt / d) ** 0.7 * 0.65).astype(np.float32)

def steel_ruler(v=1.0):
    d = 1.05; tt = t_(d)
    ring = sum(a * np.sin(2 * np.pi * f * tt + p) * env_exp(d, tau)
               for f, a, tau, p in [(523, 0.5, 0.34, 0), (1391, 0.4, 0.21, 1), (2716, 0.3, 0.13, 2), (4107, 0.2, 0.08, 0.5)])
    ld = landing(1.0, 'mid'); ld = np.pad(ld, (0, max(0, len(tt) - len(ld))))[:len(tt)]
    out = norm(ring * 0.62 + ld * 0.78) * v
    m2 = magnet_snap(0.7, True)
    s0 = int(0.035 * SR)
    out[s0:s0 + len(m2)] += m2[:len(out) - s0]
    return out.astype(np.float32)

def stamp_sfx(v=1.0):
    d = 0.58; tt = t_(d)
    low = np.sin(2 * np.pi * 56 * tt * (1 - 0.3 * tt)) * env_exp(d, 0.09)
    squish = lp(noise(d), 900) * env_exp(d, 0.025) * 0.9
    slap = hp(noise(d), 1500) * env_exp(d, 0.004) * 0.72
    return (norm(low * 1.2 + squish + slap) * v).astype(np.float32)

def fault_zip_sfx(d=0.2344, v=1.0):
    n = max(128, int(d * SR)); tt = np.arange(n) / SR
    f = np.linspace(380, 1480, n)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = (np.sin(ph) * 0.4 + bp(rng.standard_normal(n), 1400, 4800) * 0.55) * (tt / d) ** 0.7
    return (norm(x) * v).astype(np.float32)

def fault_lock_sfx(v=1.0):
    d = 0.42; tt = t_(d)
    snap = hp(noise(d), 2200) * env_exp(d, 0.003) * 0.9
    low = np.sin(2 * np.pi * 65.4 * tt * (1 - 0.2 * tt)) * env_exp(d, 0.11) * 1.1
    ping = np.sin(2 * np.pi * 1046.5 * tt) * env_exp(d, 0.065) * 0.35
    return (norm(snap + low + ping) * v).astype(np.float32)

def bp_pulse_sfx(q=0, v=0.8):
    d = 0.22; tt = t_(d)
    f = [523.25, 622.25, 783.99, 932.33][q % 4]
    x = (np.sin(2 * np.pi * f * tt) + 0.25 * np.sin(4 * np.pi * f * tt)) * env_exp(d, 0.048)
    return (norm(x) * v).astype(np.float32)

def ship_horn_jcut(d=2.8, v=1.0):
    """Distant maritime containership foghorn (C2 + G2 soft harmonics) J-cutting Bays 3 & 4."""
    n = int(d * SR); tt = np.arange(n) / SR
    h1 = (np.sin(2 * np.pi * 65.4 * tt) + 0.5 * np.sin(2 * np.pi * 130.8 * tt) + 0.25 * np.sin(2 * np.pi * 196.2 * tt))
    h2 = (np.sin(2 * np.pi * 98.0 * tt) + 0.4 * np.sin(2 * np.pi * 196.0 * tt)) * 0.55
    air = bp(rng.standard_normal(n), 180, 620) * 0.18
    env = np.minimum(1.0, tt / 0.42) * np.minimum(1.0, (d - tt) / 0.90)
    return (norm(lp(h1 + h2 + air, 480)) * env * v).astype(np.float32)

def room_tone(d):
    """Briefing room ambience: HVAC air-conditioning (R) + distant window traffic (L)."""
    d = round(d * SR) / SR; n = len(t_(d)); tt = np.arange(n) / SR
    hvac = bp(rng.standard_normal(n), 120, 1500) * 0.5 + lp(brown(d), 300) * 0.3 + (np.sin(2 * np.pi * 118 * tt) + 0.4 * np.sin(2 * np.pi * 236 * tt)) * 0.06
    traffic = lp(brown(d), 260) * 0.45
    r = np.random.default_rng(79); t = 1.0
    while t < d - 2.2:
        ln = r.uniform(2.2, 3.6); m = int(ln * SR); s0 = int(t * SR)
        sw = bp(r.standard_normal(m), r.uniform(160, 280), r.uniform(1050, 2100)) * np.sin(np.linspace(0, np.pi, m)) ** 2 * r.uniform(0.55, 1.05)
        take = max(0, min(m, n - s0))
        if take > 0:
            traffic[s0:s0 + take] += sw[:take]
        t += r.uniform(3.0, 5.8)
    return hvac.astype(np.float32), traffic.astype(np.float32)

for e in EV:
    t, ty, v = e['t'], e['type'], e.get('v', 1.0)
    if ty == 'fault_zip':
        add(fx, fault_zip_sfx(e['d'], v), t, 0.34)
    elif ty == 'fault_lock':
        add(fx, fault_lock_sfx(v), t, 0.62)
    elif ty == 'bp_pulse':
        add(fx, bp_pulse_sfx(e.get('q', 0), v), t, 0.16, pan=-0.28 + 0.18 * e.get('q', 0))
    elif ty == 'bp_converge':
        add(fx, fault_lock_sfx(v), t, 0.48)
    elif ty == 'ink':
        add(fx, marker(e['d'], e.get('kind', 'line'), int(t * 100) + 1, v), t, 0.15 if e.get('kind') == 'write' else 0.12, pan=0.08)
    elif ty == 'dimzip':
        add(fx, marker(e['d'], 'line', int(t * 100) + 7, 1.15), t, 0.16 * v, pan=0.1)
    elif ty == 'arrow':
        add(fx, tap(v), t, 0.28, pan=0.1)
    elif ty == 'tick':
        add(fx, tap(v, 1.3), t, 0.22, pan=-0.15)
    elif ty == 'pier':
        add(fx, magnet_snap(0.86, False, 1.0 + 0.08 * e['n']), t, 0.30, pan=-0.28 + 0.28 * e['n'])
    elif ty == 'pin':
        add(fx, magnet_snap(v, True, 1.12), t, 0.28, pan=float(rng.uniform(-0.25, 0.25)))
    elif ty == 'tag':
        add(fx, magnet_snap(v), t, 0.34 * v, pan=float(rng.uniform(-0.2, 0.2)))
    elif ty == 'land':
        add(fx, landing(v, e.get('size', 'mid')), t - 0.01, 0.54 * v)
    elif ty == 'ruler':
        add(fx, steel_ruler(1.0), t - 0.01, 0.48)
    elif ty == 'erase':
        add(fx, friction(e['d']), t, 0.34)
    elif ty == 'strike':
        add(fx, marker(0.26, 'line', 77, 1.4), t, 0.24)
    elif ty == 'stamp':
        add(fx, stamp_sfx(v), t, 0.78)
    elif ty == 'whoosh':
        add(fx, whoosh(0.45, 1.0), t - 0.08, 0.18 * v)
    elif ty == 'ship_horn':
        add(amb, ship_horn_jcut(e.get('d', 2.8), v), t, 0.30, pan=0.22)
    elif ty == 'reveal':
        add(fx, thump(0.95, 42), t, 0.52)
        add(fx, whoosh(1.05, 0.65), t, 0.16)

gate = np.ones(N, np.float32)
for a, b in SIL:
    i0, i1, f = int(a * SR), int(b * SR), int(0.04 * SR)
    gate[i0:i1] = 0.03
    gate[max(0, i0 - f):i0] = np.linspace(1.0, 0.03, i0 - max(0, i0 - f))
fx *= gate[:, None]
amb *= gate[:, None]

# ================================================================= 3. NARRATION (en-US-BrianMultilingualNeural)
for e in EV:
    if e['type'] != 'vo':
        continue
    x, sr = sf.read(os.path.join(HERE, 'vo', e['id'] + '.wav'), dtype='float32')
    if x.ndim > 1:
        x = x.mean(1)
    x = soxr.resample(x, sr, SR) if sr != SR else x
    x = hp(x, 80)
    x = compress(x / (np.abs(x).max() + 1e-9), thr=0.30, ratio=3.0)
    add(vo, x, e['t'], 1.0)

def rms(x):
    return float(np.sqrt(np.mean(x ** 2) + 1e-12))

vmask = np.abs(vo).max(1) > 1e-4
v_rms = rms(vo[vmask])

hv_, tr_ = room_tone(DUR + 0.8)
room = np.zeros_like(amb)
add(room, hv_, 0, 1.0, 0.25)
add(room, tr_, 0, 1.0, -0.50)
room *= v_rms * (10 ** (-20.0 / 20.0)) / rms(room)
amb += room

mmask = np.abs(music).max(1) > 1e-4
music *= (v_rms / rms(music[mmask])) * (10 ** (-9.0 / 20.0))
win = int(0.14 * SR)
venv = np.convolve(np.abs(vo).max(1), np.ones(win) / win, 'same')
duck = 1.0 - 0.42 * np.clip(venv / (venv.max() * 0.24 + 1e-9), 0.0, 1.0)
music *= duck[:, None]
fx *= (1.0 - 0.28 * (1.0 - duck))[:, None]
music = hp(music.T, 36).T.astype(np.float32)

mix = music + fx * 0.76 + amb + vo
mix = hp(mix.T, 30).T.astype(np.float32)

def bus_limit(x, ceil, look=0.006, rel=0.06):
    n = int(look * SR)
    pk = np.abs(x).max(1)
    m = maximum_filter1d(pk, size=2 * n + 1)
    g = np.minimum(1.0, ceil / np.maximum(m, 1e-9))
    g = uniform_filter1d(g, size=n)
    g = np.minimum(g, uniform_filter1d(g, size=int(rel * SR)))
    return x * g[:, None]

peak_rms = np.sqrt(np.mean(mix[np.abs(mix).max(1) > 1e-4] ** 2))
mix = bus_limit(mix, peak_rms * 4.5)
mix = mix / (np.abs(mix).max() + 1e-9) * 0.72

end = int(DUR * SR)
fo = int(1.0 * SR)
mix[end - fo:end] *= np.linspace(1.0, 0.0, fo)[:, None] ** 1.5

mono = mix[:end].mean(1)
freqs = np.fft.rfftfreq(len(mono), 1.0 / SR)
spec = np.abs(np.fft.rfft(mono)) ** 2
e_sub = spec[(freqs >= 20) & (freqs < 120)].sum()
e_mid = spec[(freqs >= 120) & (freqs <= 2000)].sum()
sub_rel_db = 10.0 * np.log10((e_sub + 1e-12) / (e_mid + 1e-12))

os.makedirs(os.path.join(FILM, 'out'), exist_ok=True)
out_wav = os.path.join(FILM, 'out', 'mix.wav')
sf.write(out_wav, mix[:end], SR)
os.makedirs(os.path.join(HERE, 'stems'), exist_ok=True)
for nm, st in (('music', music), ('fx', fx), ('amb', amb), ('vo', vo)):
    sf.write(os.path.join(HERE, 'stems', nm + '.wav'), st[:end], SR)
print(f'out/mix.wav {DUR:.2f}s · {len(ev)} score notes · voice RMS {v_rms:.4f} · 20-120Hz vs 120-2kHz: {sub_rel_db:+.1f} dB')
