"""Episode 3, Scene 3 ("How a Door Plug Locks — And Escapes") — Original Score, Foley, Voice & Mix.
100 BPM (1 beat = 0.600 s exact, matching both 0.600 s '...' pauses), 4/4, C minor (unresolved dark open fifth at end).
Strictly follows styles/teardown/STYLE.md §7 sound palette: tuned mallets (marimba, bowed vibraphone, glockenspiel, glass),
round electric bass, lean synth kick, dry percussion (claves, hi-hat), and material-matched procedural foley synced to events.json.
Run from library root: .venv/bin/python films/ep03-scene-03/mix.py
"""
import os, sys, json
import numpy as np, soundfile as sf, soxr
from scipy.ndimage import uniform_filter1d, maximum_filter1d

HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(HERE, '../..'))
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, add, noise, lp, hp, bp, env_exp, t_, norm, compress, limit

S.seed(303)
EVJ = json.load(open(os.path.join(HERE, 'events.json'), encoding='utf-8'))
TL  = json.load(open(os.path.join(HERE, 'timeline.json'), encoding='utf-8'))
DUR = float(TL['dur'])
EV  = EVJ['ev']
T   = TL['T']
VO  = TL['vo']
BPM = float(TL['bpm'])
BEAT = 60.0 / BPM   # 0.600 s exact
BAR  = 4.0 * BEAT   # 2.400 s exact
N = int((DUR + 2.0) * SR)

def buf(): return np.zeros((N, 2), np.float32)
def b(bar, beat=0.0): return (bar - 1) * BAR + beat * BEAT
def up(p, n): return S.name(S.midi(p) + 12 * n)
rng = np.random.default_rng(154)

# ==================== 1. ORIGINAL SCORE (100 BPM · C MINOR) ====================
# Cm9 -> Abmaj7 -> Fm9 -> G7sus4 (dark engineering precision; NEVER resolves to major!)
CH = [
    ['C3', 'D3', 'Eb3', 'G3', 'Bb3'],
    ['Ab2', 'C3', 'Eb3', 'G3', 'Bb3'],
    ['F2', 'G2', 'Ab2', 'C3', 'Eb3'],
    ['G2', 'C3', 'D3', 'F3', 'G3'],
]
ROOT = ['C2', 'Ab1', 'F1', 'G1']
ev = []        # sampled notes: (t, inst, pitch, dur, vel, pan, gain)
kick_t = []    # synthetic dry kick hits: (t, vel)

for bar in range(1, 39):
    t0 = b(bar)
    if t0 >= DUR:
        break
    c = CH[(bar - 1) % 4]
    r = ROOT[(bar - 1) % 4]

    # ACT I (0.0 -> 14.4 s, bars 1-6): Crisp dry marimba 8ths + subtle bowed vibraphone harmonic bed
    if 1 <= bar <= 6:
        for i in range(8):
            t = t0 + i * BEAT / 2
            p = up(c[[0, 2, 3, 2, 4, 3, 1, 2][i]], 1)
            ev.append((t, 'marimba', p, 0.38, 0.34 + 0.08 * (i % 2 == 0), -0.28 + 0.56 * (i % 2), 1.35))
        if bar % 2 == 1:
            ev.append((t0, 'vibraphone_bowed', up(c[2], 1), BAR * 1.85, 0.36, 0.18, 0.78))
        if bar >= 3:
            for i in range(8):
                ev.append((t0 + i * BEAT / 2, 'hihat', 'closed', None, 0.18 + 0.08 * (i % 2 == 0), -0.25, 0.25))
            ev.append((t0, 'electric_bass', r, BEAT * 1.6, 0.56, 0.0, 0.85))
            ev.append((t0 + 2.5 * BEAT, 'electric_bass', r, BEAT * 1.1, 0.50, 0.0, 0.80))

    # ACT IIa (14.4 -> 28.04 s, bars 7-12): Wider-than-hole & 12 stop pads — tight precision mallet groove
    if 7 <= bar <= 12:
        for i in range(16):
            t = t0 + i * BEAT / 4
            if t >= T['sil1A'] - 0.04:
                break
            pat = [0, 2, 4, 3, 1, 2, 4, 2][i % 8]
            ev.append((t, 'marimba', up(c[pat], 1 + (i % 8 == 2)), 0.28, 0.38 + 0.16 * (i % 4 == 0), [-0.34, 0.34][i % 2], 0.92))
            if i % 2 == 0:
                ev.append((t, 'hihat', 'closed', None, 0.22 + 0.10 * (i % 4 == 0), -0.30, 0.30))
        for k in (0, 1.5, 2.0, 3.0):
            if t0 + k * BEAT < T['sil1A'] - 0.04:
                ev.append((t0 + k * BEAT, 'electric_bass', r, BEAT * 0.85, 0.68, 0.0, 1.05))
        for k in (0, 2):
            if t0 + k * BEAT < T['sil1A'] - 0.04:
                kick_t.append((t0 + k * BEAT, 0.88))
        for k in (1, 3):
            if t0 + k * BEAT < T['sil1A'] - 0.04:
                ev.append((t0 + k * BEAT, 'claves', None, None, 0.44, 0.22, 0.46))

    # ACT IIb (28.64 -> 36.8 s, bars 13-16): Outward cabin pressure clamp — heavy bass + tense sustained vibraphone
    if 13 <= bar <= 16:
        for j, p in enumerate(c[0:3]):
            tt = max(t0 + j * 0.04, T['sil1B'])
            if tt < 36.6:
                ev.append((tt, 'vibraphone_bowed', up(p, 1), BAR * 0.98, 0.44, -0.35 + 0.35 * j, 0.85))
        for k in (0, 2):
            tt = t0 + k * BEAT
            if T['sil1B'] <= tt < 36.6:
                kick_t.append((tt, 0.95))
                ev.append((tt, 'electric_bass', r, BEAT * 1.4, 0.76, 0.0, 1.15))
        for i in range(8):
            tt = t0 + i * BEAT / 2
            if T['sil1B'] <= tt < 36.6:
                ev.append((tt, 'marimba', up(c[(i * 2) % 5], 1), 0.32, 0.34, 0.28 * (1 if i % 2 else -1), 0.72))

    # ACT III (36.8 -> 48.6 s, bars 17-20): Upward escape geometry — sparse ascending crystalline glass + marimba
    if 17 <= bar <= 20:
        for i in range(8):
            tt = t0 + i * BEAT / 2
            if tt >= T['diveIn'] - 0.15:
                break
            asc = [0, 1, 2, 3, 4, 3, 2, 4][i]
            ev.append((tt, 'marimba', up(c[asc], 1 + (i >= 4)), 0.35, 0.32 + 0.08 * (i % 2 == 0), -0.3 + 0.08 * i, 0.95))
        for k, idx in [(0.0, 2), (1.5, 4), (3.0, 3)]:
            tt = t0 + k * BEAT
            if tt < T['diveIn'] - 0.15:
                ev.append((tt, 'glass', up(c[idx], 2), 1.3, 0.36, 0.25 - 0.18 * k, 0.52))
        if t0 < T['diveIn'] - 0.2:
            ev.append((t0, 'electric_bass', r, BEAT * 1.8, 0.54, 0.0, 0.85))

    # ACT IV (48.6 -> 61.6 s, bars 21-26): Macro INSIDE hardware cavity — eerie sustained bowed vibraphone + hollow glass
    if 21 <= bar <= 26:
        if t0 < 61.4:
            for j, p in enumerate([c[0], c[2], c[3]]):
                ev.append((t0 + j * 0.06, 'vibraphone_bowed', up(p, 1), BAR * 1.04, 0.40, -0.45 + 0.45 * j, 0.82))
            kick_t.append((t0, 0.52))
            for k in range(4):
                tt = t0 + k * BEAT
                if tt < 61.4:
                    ev.append((tt, 'hihat', 'pedal', None, 0.18, 0.32, 0.22))
            for k, idx in [(0.5, 4), (2.5, 2)]:
                tt = t0 + k * BEAT
                if tt < 61.4:
                    ev.append((tt, 'glass', up(c[idx], 2), 1.5, 0.35, -0.3 + 0.25 * k, 0.48))

    # ACT V (61.6 -> 74.015 s, bars 27-31): 153-Cycle Upward Ratchet Creep — accelerating urgent mallet ostinato!
    if 27 <= bar <= 31:
        intens = (bar - 26) / 5.0   # 0.2 -> 1.0 escalating tension right up to Cycle 153!
        for i in range(16):
            tt = t0 + i * BEAT / 4
            if tt >= T['sil2A'] - 0.03:
                break
            # Tight rising chromatic/minor tension pattern
            pat = [0, 2, 3, 2, 4, 3, 2, 1][i % 8]
            ev.append((tt, 'marimba', up(c[pat], 1 + (intens > 0.6 and i % 4 == 2)), 0.22,
                       0.38 + 0.26 * intens + 0.12 * (i % 4 == 0), [-0.36, 0.36][i % 2], 0.95 + 0.25 * intens))
            if i % 2 == 0 or intens > 0.55:
                ev.append((tt, 'hihat', 'closed', None, 0.22 + 0.14 * intens, -0.28, 0.32))
        for k in (0, 1, 2, 3):
            tt = t0 + k * BEAT
            if tt < T['sil2A'] - 0.03:
                if k in (0, 2) or intens > 0.55:
                    kick_t.append((tt, 0.78 + 0.28 * intens))
                if k in (1, 3):
                    ev.append((tt, 'claves', None, None, 0.48 + 0.20 * intens, 0.24, 0.52))
        for k in (0, 1.5, 2.0, 3.0, 3.5):
            tt = t0 + k * BEAT
            if tt < T['sil2A'] - 0.03:
                ev.append((tt, 'electric_bass', r, BEAT * 0.75, 0.66 + 0.16 * intens, 0.0, 1.05))

# ACT VI (74.615 -> 90.0 s): Flight 154 explosive release -> stark unresolved dark C-minor suspension (C-G-D)
kick_t.append((T['f154Blowout'], 1.35))
ev.append((T['f154Blowout'], 'electric_bass', 'C2', 3.6, 0.85, 0.0, 1.25))
for j, p in enumerate(['C3', 'G3', 'D4', 'Eb4']):
    ev.append((T['f154Blowout'] + 0.08 + j * 0.05, 'vibraphone_bowed', p, 4.8, 0.46, -0.45 + 0.30 * j, 0.82))

# Austere factory question stillness (80.8 -> 90.0 s): hollow open fifth C-G-D, NEVER resolves to major!
te = T['endingCard']
for j, p in enumerate(['C3', 'G3', 'D4']):
    ev.append((te + j * 0.08, 'vibraphone_bowed', p, 7.8, 0.40, -0.35 + 0.35 * j, 0.88))
ev.append((te, 'electric_bass', 'C2', 4.5, 0.60, 0.0, 0.85))
for dt, p, pan in [(0.6, 'G5', -0.25), (2.4, 'D6', 0.25), (4.8, 'C6', 0.0)]:
    ev.append((te + dt, 'glass', p, 3.2, 0.34, pan, 0.50))

# Event-driven melodic pings on key visual beats
for e in EV:
    ty, t = e['type'], e['t']
    if ty == 'clearChime':
        for i, p in enumerate(['C6', 'Eb6', 'G6']):
            ev.append((t + i * 0.09, 'glockenspiel', p, 1.8, 0.42, -0.2 + 0.2 * i, 0.45))
    elif ty == 'borePing':
        ev.append((t, 'glockenspiel', 'G5' if e['n'] == 0 else 'D5', 2.2, 0.48, e.get('pan', 0), 0.52))
    elif ty == 'fourHit':
        for j, p in enumerate(['C5', 'G5']):
            ev.append((t + j * 0.06, 'glass', p, 2.4, 0.44, -0.25 + 0.5 * j, 0.58))

music = S.render([e for e in ev if e[0] < DUR], dur=N / SR, master=False)
music = np.asarray(music, np.float32)
if len(music) < N:
    music = np.pad(music, ((0, N - len(music)), (0, 0)))
music = music[:N]

def synth_kick(v=1.0):
    d = 0.42; tt = t_(d); f = 52 + 88 * np.exp(-tt / 0.032)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) * env_exp(d, 0.14) + np.sin(2 * ph) * 0.24 * env_exp(d, 0.045) + hp(noise(d), 3200) * env_exp(d, 0.0025) * 0.24
    return norm(x) * v

pulse = buf()
for t, v in kick_t:
    add(pulse, synth_kick(v), t, 0.50)

# ==================== 2. MATERIAL-MATCHED PROCEDURAL FOLEY ====================
fol = buf()

def metal_ring(f=2200, v=1.0, d=0.75):
    tt = t_(d)
    x = sum(a * np.sin(2 * np.pi * f * k * tt) * env_exp(d, tau)
            for k, a, tau in [(1.0, 1.0, 0.26), (2.74, 0.48, 0.14), (5.38, 0.24, 0.07), (8.7, 0.10, 0.035)])
    return norm(x + hp(noise(d), 4800) * env_exp(d, 0.0018) * 0.55) * v

def steel_clank(f0=145, v=1.0, d=0.42):
    tt = t_(d)
    body = np.sin(2 * np.pi * f0 * tt * (1 - 0.18 * tt)) * env_exp(d, 0.065)
    ring = sum(a * np.sin(2 * np.pi * f * tt) * env_exp(d, tau)
               for f, a, tau in [(680, 0.55, 0.07), (1540, 0.35, 0.045), (3120, 0.18, 0.02)])
    trans = bp(noise(d), 900, 4800) * env_exp(d, 0.006) * 0.85
    return norm(body + ring + trans) * v

def ratchet_click(u=0.5, v=1.0):
    d = 0.055; tt = t_(d)
    f = 1850 + 1650 * u
    x = hp(noise(d), 3600) * env_exp(d, 0.0014) * 0.85
    x += np.sin(2 * np.pi * f * tt) * env_exp(d, 0.0065) * 0.75
    x += np.sin(2 * np.pi * (f * 2.31) * tt) * env_exp(d, 0.0035) * 0.40
    x += np.sin(2 * np.pi * 240 * tt) * env_exp(d, 0.012) * 0.35
    return norm(x) * v

def panel_thud(v=1.0, d=0.38):
    tt = t_(d)
    return norm(np.sin(2 * np.pi * 68 * tt * (1 - 0.22 * tt)) * env_exp(d, 0.085)
                + lp(noise(d), 460) * env_exp(d, 0.028) * 0.65) * v

def foil_crinkle(d=0.85, v=1.0):
    tt = t_(d)
    x = bp(noise(d), 2400, 7800) * (0.45 + 0.55 * np.abs(np.sin(2 * np.pi * 17 * tt + 0.7 * np.sin(2 * np.pi * 5 * tt))))
    return norm(x * np.sin(np.pi * tt / d) ** 1.4) * v

def swoosh(d=0.65, v=1.0, rise=True):
    n = noise(d); out = np.zeros_like(n); tt = t_(d)
    for i in range(0, len(n), 480):
        hi = min(len(n), i + 480); u = i / len(n); u = u if rise else 1 - u
        f = 260 + 3200 * u ** 1.45
        seg_ = bp(n[max(0, i - 2400):hi], f * 0.58, f * 1.42)[-(hi - i):]
        out[i:hi] = seg_
    return norm(out * (np.sin(np.pi * tt / d) ** 1.4)) * v

def pressure_swell(d=6.2, v=1.0):
    tt = t_(d)
    n = noise(d)
    air_lo = bp(n, 160, 520) * (0.4 + 0.6 * np.clip(tt / (d * 0.65), 0, 1))
    air_hi = bp(noise(d), 1100, 3200) * 0.22 * np.clip(tt / (d * 0.75), 0, 1)
    env = np.clip(tt / 0.45, 0, 1) * np.clip((d - tt) / 0.70, 0, 1)
    return norm((air_lo + air_hi) * env) * v

def cycle_air_bed(d=11.4, v=1.0):
    tt = t_(d)
    # Rhythmic pressurization breathing bed underneath the 153-cycle upward creep
    rate = 1.4 + 3.2 * (tt / d) ** 1.3
    mod = 0.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(rate) / SR)
    x = bp(noise(d), 220, 920) * (0.28 + 0.72 * mod)
    env = np.clip(tt / 0.6, 0, 1) * np.clip((d - tt) / 0.25, 0, 1)
    return norm(x * env) * v

def blowout_blast(d=2.8, v=1.0):
    tt = t_(d)
    # Explosive pneumatic decompression pop + heavy 63-lb steel/aluminum separation clang + roaring slipstream tail
    sub = np.sin(2 * np.pi * (86 * np.exp(-tt / 0.18) + 34) * tt) * env_exp(d, 0.24) * 1.2
    pop = bp(noise(d), 180, 2600) * env_exp(d, 0.075) * 1.15
    clang = metal_ring(1320, 0.65, d) * env_exp(d, 0.35)
    rush = bp(noise(d), 320, 2400) * np.clip(tt / 0.06, 0, 1) * env_exp(d, 0.85) * 0.75
    return norm(sub + pop + clang * 0.55 + rush) * v

def pen_hiss(d=0.52, v=1.0):
    tt = t_(d)
    return norm(bp(noise(d), 3200, 8800) * np.sin(np.pi * tt / d) ** 2 * (1 + 0.28 * np.sin(2 * np.pi * 29 * tt))) * v

def label_tick(f=5100, v=1.0):
    d = 0.028; tt = t_(d)
    return norm(np.sin(2 * np.pi * f * tt) * env_exp(d, 0.0028) + hp(noise(d), 5800) * env_exp(d, 0.001) * 0.35) * v

def bolt_dissolve(v=1.0):
    d = 0.72; tt = t_(d)
    f = 2800 * np.exp(-tt * 0.9)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, 0.24) * 0.45
    x += bp(noise(d), 2200, 5600) * np.sin(np.pi * tt / d) ** 1.5 * 0.55
    return norm(x) * v

for e in EV:
    t, ty = e['t'], e['type']
    if ty == 'sweep':         add(fol, swoosh(1.4, 0.5, True), t, 0.14, 0.0)
    elif ty == 'activeSplit': add(fol, steel_clank(190, 0.7), t, 0.28, 0.15); add(fol, swoosh(1.1, 0.9, True), t + 0.08, 0.22, 0.25)
    elif ty == 'plugClick':   add(fol, steel_clank(165, 0.85), t, 0.34, 0.0)
    elif ty == 'wallPeel':    add(fol, panel_thud(0.85), t, 0.28, -0.2); add(fol, swoosh(1.2, 0.85, False), t, 0.24, -0.3)
    elif ty == 'foilPeel':    add(fol, foil_crinkle(0.95, 0.9), t, 0.22, -0.15)
    elif ty == 'slideSoft':   add(fol, swoosh(0.85, 0.7, False), t, 0.18, 0.0)
    elif ty == 'dim':         add(fol, pen_hiss(0.52, 1.0), t, 0.10, 0.25); add(fol, label_tick(6000, 0.9), t + 0.52, 0.06, 0.25)
    elif ty == 'padPing':     add(fol, metal_ring(1900 + 115 * e['n'], 0.85, 0.55), t, 0.14, e.get('pan', 0))
    elif ty == 'seatClank':   add(fol, steel_clank(128, 1.0), t, 0.52, 0.0)
    elif ty == 'clampLock':   add(fol, steel_clank(105, 1.15, 0.55), t, 0.62, 0.0); add(fol, panel_thud(1.0), t, 0.42, 0.0)
    elif ty == 'pressureSwell': add(fol, pressure_swell(e.get('dur', 6.4), 0.9), t, 0.28, 0.0)
    elif ty == 'pushBlock':   add(fol, panel_thud(0.95, 0.28), t, 0.44, 0.0); add(fol, steel_clank(175, 0.75, 0.25), t + 0.02, 0.28, 0.0)
    elif ty == 'slideUp':     add(fol, swoosh(1.8, 0.8, True), t, 0.22, 0.1); add(fol, metal_ring(2600, 0.5, 0.45), t, 0.10, 0.2)
    elif ty == 'slideDown':   add(fol, swoosh(1.1, 0.7, False), t, 0.20, 0.1)
    elif ty == 'seatSoft':    add(fol, steel_clank(160, 0.7), t, 0.30, 0.0)
    elif ty == 'dive':        add(fol, swoosh(1.5, 1.0, False), t, 0.28, 0.0)
    elif ty == 'travel':      add(fol, swoosh(1.1, 0.85, False), t, 0.22, 0.0)
    elif ty == 'borePing':    add(fol, metal_ring(2850 if e['n'] == 0 else 2350, 0.75, 0.65), t, 0.15, e.get('pan', 0))
    elif ty == 'boltVanish':  add(fol, bolt_dissolve(0.95), t, 0.24, e.get('pan', 0))
    elif ty == 'fourHit':     add(fol, panel_thud(0.9), t, 0.34, 0.0)
    elif ty == 'ratchet':     add(fol, ratchet_click(e.get('u', 0.5), 0.75 + 0.35 * e.get('u', 0.5)), t, 0.26, e.get('pan', 0))
    elif ty == 'cycleBed':    add(fol, cycle_air_bed(e.get('dur', 11.4), 0.85), t, 0.18, 0.0)
    elif ty == 'lipClear':    add(fol, metal_ring(3400, 1.0, 0.55), t, 0.42, 0.18); add(fol, ratchet_click(1.0, 1.1), t, 0.50, 0.18)
    elif ty == 'blowout':     add(fol, blowout_blast(2.9, 1.15), t, 0.72, 0.0)
    elif ty == 'pull':        add(fol, swoosh(1.5, 0.95, False), t, 0.28, 0.0)
    elif ty == 'endTone':     add(fol, panel_thud(0.85, 0.55), t, 0.32, 0.0)
    elif ty == 'label':       add(fol, label_tick(4800 + 250 * (len(e.get('id', '')) % 5), 0.85), t, 0.065, 0.45)

# Studio room tone bed (lifted subtly inside the hardware cavity Beats 7-8!)
tt_all = np.arange(N) / SR
bed = lp(np.cumsum(noise(N / SR)) * 0.002, 280)
bed -= np.convolve(bed, np.ones(4800) / 4800, 'same')
bed = norm(bed) * 0.45
hum = np.sin(2 * np.pi * 55 * tt_all) * 0.14 + np.sin(2 * np.pi * 110 * tt_all) * 0.05
inside = np.clip((tt_all - T['diveIn'] + 0.4) / 0.8, 0, 1) * np.clip((61.8 - tt_all) / 0.6, 0, 1)
bedmix = (bed * (0.018 + 0.026 * inside) + hum * 0.004 * inside)[:, None] * np.ones((1, 2), np.float32)

# ==================== 3. TWO REAL NEAR-SILENCES AT BOTH EXACT 0.600 s "..." PAUSES ====================
def gate(a, z, fade=0.09):
    g = np.ones(N, np.float32)
    i0, i1, f = int(a * SR), int(z * SR), int(fade * SR)
    g[i0:i1] = 0.0
    if f > 0:
        g[max(0, i0 - f):i0] *= np.linspace(1.0, 0.0, min(f, i0))
        g[i1:min(N, i1 + f)] *= np.linspace(0.0, 1.0, min(f, N - i1))
    return g[:, None]

# Gate music & pulse cleanly to ZERO across Pause #1 (28.040-28.640) and Pause #2 (74.015-74.615)!
sil = gate(T['sil1A'] + 0.02, T['sil1B'] - 0.01, 0.08) * gate(T['sil2A'] + 0.02, T['sil2B'] - 0.01, 0.08)
music *= sil
pulse *= sil

# ==================== 4. VOICE (en-US-BrianMultilingualNeural) & DUCKING ====================
voice = buf()
for v in VO:
    wav_path = os.path.join(HERE, 'voice/wav', v['id'] + '.wav')
    x, sr = sf.read(wav_path, dtype='float32')
    if x.ndim > 1:
        x = x.mean(1)
    if sr != SR:
        x = soxr.resample(x, sr, SR, quality='HQ')
    x = hp(x, 80)
    x = compress(x / (np.abs(x).max() + 1e-9) * 0.90, thr=0.22, ratio=3.0)
    add(voice, x, v['t'], 0.56, 0.0)

venv = np.abs(voice).mean(1)
venv = uniform_filter1d(maximum_filter1d(venv, int(0.24 * SR)), int(0.18 * SR))
duck = 1.0 - 0.56 * np.clip(venv / (venv.max() + 1e-9) * 4.0, 0.0, 1.0)

def rms(x): return float(np.sqrt(np.mean(x ** 2)) + 1e-12)

mus = music * 0.90 + pulse
for c in range(2):
    mus[:, c] = hp(mus[:, c], 46, 4)   # keep sub-bass 20-60 Hz lean per STYLE.md §7!
    fol[:, c] = hp(fol[:, c], 38, 2)
mus *= duck[:, None]

mix = voice * 1.0 + mus * 0.48 + fol * 0.88 + bedmix
for c in range(2):
    mix[:, c] = limit(mix[:, c], 0.92)

os.makedirs(os.path.join(HERE, 'out/stems'), exist_ok=True)
end = int(DUR * SR)
tail = int(0.85 * SR)
mix = mix[:end]
mix[-tail:] *= np.linspace(1.0, 0.0, tail)[:, None] ** 2

sf.write(os.path.join(HERE, 'out/mix.wav'), mix, SR, subtype='PCM_24')
for nm, x in [('voice', voice), ('music', mus * 0.48), ('foley', fol * 0.88)]:
    sf.write(os.path.join(HERE, f'out/stems/{nm}.wav'), x[:end], SR, subtype='PCM_24')

# Band-balance check (verify 20-60 Hz stays well below full band)
sub_band = lp(mix.mean(1), 60, 4)
sub_rel = 20 * np.log10(rms(sub_band) / rms(mix.mean(1)))
v_on = venv[:end] > venv.max() * 0.05
print(
    f"mix {DUR:.2f}s | voice rms {20*np.log10(rms(voice[:end][v_on])):.1f} dBFS | "
    f"music rms {20*np.log10(rms((mus*0.48)[:end])):.1f} dBFS | "
    f"foley rms {20*np.log10(rms((fol*0.88)[:end])):.1f} dBFS | "
    f"sub(20-60Hz) {sub_rel:+.1f} dB | peak {np.abs(mix).max():.2f}"
)
