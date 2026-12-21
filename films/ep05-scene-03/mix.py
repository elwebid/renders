"""Episode 5, Scene 3 ("Flaw #2: The Unlogged Micro-Defect") — Original Score, Foley, Voice & Mix.
100 BPM (1 beat = 0.600 s exact — matching the 0.600 s "..." pause!, 1 bar = 2.400 s, 37.5 bars = 90.000 s).
Key: F minor (Fm9 -> Dbmaj7 -> Bbm9 -> C7sus4), unresolved dark tension at closing.
Instruments per styles/teardown/STYLE.md §7: marimba, vibraphone_bowed, glockenspiel, glass, electric_bass, claves, hihat.
Run from library root: .venv/bin/python films/ep05-scene-03/mix.py
"""
import os, sys, json
import numpy as np, soundfile as sf, soxr
from scipy.ndimage import uniform_filter1d, maximum_filter1d

HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(HERE, '../..'))
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, add, noise, lp, hp, bp, env_exp, t_, norm, compress, limit

S.seed(503)
EVJ = json.load(open(os.path.join(HERE, 'events.json'), encoding='utf-8'))
TL  = json.load(open(os.path.join(HERE, 'timeline.json'), encoding='utf-8'))
DUR = float(TL['dur'])
EV  = EVJ['ev']
T   = TL['T']
VO  = TL['vo']
BPM = float(TL['bpm'])
BEAT = 60.0 / BPM   # 0.600 s
BAR  = 4.0 * BEAT   # 2.400 s
N = int((DUR + 2.0) * SR)

def buf(): return np.zeros((N, 2), np.float32)
def b(bar, beat=0.0): return (bar - 1) * BAR + beat * BEAT
def up(p, n): return S.name(S.midi(p) + 12 * n)

# ==================== 1. ORIGINAL SCORE (100 BPM · F MINOR) ====================
CH = [
    ['F3', 'G3', 'G#3', 'C4', 'D#4'],    # Fm9
    ['C#3', 'F3', 'G#3', 'C4', 'D#4'],   # Dbmaj7
    ['A#2', 'C3', 'C#3', 'F3', 'G#3'],   # Bbm9
    ['C3', 'F3', 'G3', 'A#3', 'C4'],     # C7sus4
]
ROOT = ['F2', 'C#2', 'A#1', 'C2']
ev = []
kick_t = []

for bar in range(1, 39):
    t0 = b(bar)
    if t0 >= DUR:
        break
    c = CH[(bar - 1) % 4]
    r = ROOT[(bar - 1) % 4]

    # Bars 1-3 (0 -> 7.2 s): Studio triad sweep
    if 1 <= bar <= 3:
        for i in range(8):
            tt = t0 + i * BEAT / 2
            ev.append((tt, 'marimba', up(c[[0, 2, 4, 2, 3, 1, 2, 0][i]], 1), 0.36, 0.30 + 0.08 * (i % 2 == 0), -0.28 + 0.56 * (i % 2), 1.3))
        if bar % 2 == 1:
            ev.append((t0, 'vibraphone_bowed', up(c[2], 1), BAR * 1.85, 0.34, 0.15, 0.72))

    # Bars 4-8 (7.2 -> 19.2 s): Station 1 (Dali) precision 16ths
    elif 4 <= bar <= 8:
        for i in range(16):
            tt = t0 + i * BEAT / 4
            pat = [0, 2, 3, 4, 2, 1, 3, 2][i % 8]
            ev.append((tt, 'marimba', up(c[pat], 1 + (i % 8 == 3)), 0.25, 0.38 + 0.14 * (i % 4 == 0), [-0.34, 0.34][i % 2], 0.88))
            if i % 2 == 0:
                ev.append((tt, 'hihat', 'closed', None, 0.20 + 0.08 * (i % 4 == 0), -0.28, 0.25))
        for k in (0, 2): kick_t.append((t0 + k * BEAT, 0.80))
        for k in (0, 1.5, 2.5, 3.0): ev.append((t0 + k * BEAT, 'electric_bass', r, BEAT * 0.82, 0.64, 0.0, 0.96))
        for k in (1, 3): ev.append((t0 + k * BEAT, 'claves', None, None, 0.42, 0.22, 0.40))

    # Bars 9-16 (19.2 -> 38.4 s): Station 2 (Flight 1282) syncopated tension
    elif 9 <= bar <= 16:
        for i in range(16):
            tt = t0 + i * BEAT / 4
            if tt >= T['sil1A'] - 0.05: break
            pat = [0, 2, 4, 2, 1, 3, 2, 4][i % 8]
            ev.append((tt, 'marimba', up(c[pat], 1), 0.23, 0.36 + 0.16 * (i % 4 == 0), [-0.32, 0.32][i % 2], 0.90))
            if i % 4 == 0 or i % 4 == 2:
                ev.append((tt, 'hihat', 'closed', None, 0.24, -0.24, 0.28))
        for k in (0, 2):
            if t0 + k * BEAT < T['sil1A'] - 0.05: kick_t.append((t0 + k * BEAT, 0.88))
        for k in (0, 1.5, 2.0, 3.0, 3.5):
            if t0 + k * BEAT < T['sil1A'] - 0.05: ev.append((t0 + k * BEAT, 'electric_bass', r, BEAT * 0.78, 0.70, 0.0, 1.02))
        for k in (1, 3):
            if t0 + k * BEAT < T['sil1A'] - 0.05: ev.append((t0 + k * BEAT, 'claves', None, None, 0.44, 0.22, 0.42))

    # Bars 17-21 (38.4 -> 50.4 s): Blowout impact & Titan approach
    elif 17 <= bar <= 21:
        if t0 >= T['fBlowout'] + 0.1:
            for j, p in enumerate([c[0], c[2], c[3]]):
                ev.append((t0 + j * 0.05, 'vibraphone_bowed', up(p, 1), BAR * 0.98, 0.40, -0.35 + 0.35 * j, 0.76))
            for k in (0, 2): ev.append((t0 + k * BEAT, 'electric_bass', r, BEAT * 1.4, 0.62, 0.0, 0.95))
            for k, idx in [(0.5, 4), (2.5, 2)]: ev.append((t0 + k * BEAT, 'glass', up(c[idx], 2), 1.4, 0.36, 0.2, 0.48))

    # Bars 22-26 (50.4 -> 62.4 s): Titan Layer 1/2 voids, dust & build to buckling
    elif 22 <= bar <= 26:
        for j, p in enumerate([c[0], c[2], c[4]]):
            ev.append((t0 + j * 0.05, 'vibraphone_bowed', up(p, 1), BAR * 1.0, 0.40, -0.4 + 0.4 * j, 0.78))
        for k in range(8):
            tt = t0 + k * BEAT / 2
            ev.append((tt, 'hihat', 'pedal', None, 0.18 + 0.08 * (k % 2 == 0), 0.30, 0.22))
        if bar >= 24:
            for k in (0, 2): kick_t.append((t0 + k * BEAT, 0.74))
            for k in (0, 1.5, 2.5): ev.append((t0 + k * BEAT, 'electric_bass', r, BEAT * 0.85, 0.68, 0.0, 0.98))

    # Bars 27-30 (62.4 -> 72.0 s): Buckling tail & crane pull-back (gated at Near-Silence #2!)
    elif 27 <= bar <= 30:
        if t0 < T['sil2A'] - 0.1:
            for j, p in enumerate([c[0], c[2], c[3]]):
                ev.append((t0 + j * 0.06, 'vibraphone_bowed', up(p, 1), min(BAR, T['sil2A'] - t0), 0.42, -0.35 + 0.35 * j, 0.82))
            ev.append((t0, 'electric_bass', r, min(BAR * 0.9, T['sil2A'] - t0), 0.62, 0.0, 0.90))

    # Bars 31-38 (72.0 -> 90.0 s): Margin exhausted + fractured warning rings -> unresolved F-minor / C7sus4!
    elif bar >= 31 and t0 >= T['sil2B'] - 0.02:
        if bar <= 35:
            for i in range(8):
                tt = t0 + i * BEAT / 2
                ev.append((tt, 'marimba', up(c[[0, 3, 2, 4, 1, 2, 3, 0][i]], 1), 0.34, 0.32 + 0.1 * (i % 2 == 0), -0.3 + 0.6 * (i % 2), 0.92))
            ev.append((t0, 'electric_bass', r, BEAT * 1.8, 0.64, 0.0, 0.94))
            kick_t.append((t0, 0.72))
        elif bar == 36:
            # Final unresolved C7sus4 / Fm9 suspension holding cleanly through 90.0 s!
            for j, p in enumerate(['F3', 'C4', 'G4', 'G#4']):
                ev.append((t0 + j * 0.08, 'vibraphone_bowed', p, 6.2, 0.44, -0.4 + 0.26 * j, 0.85))
            ev.append((t0, 'electric_bass', 'F2', 5.6, 0.68, 0.0, 0.92))
            for dt, p, pan in [(0.4, 'C6', -0.25), (1.8, 'G#5', 0.25), (3.2, 'G5', 0.0)]:
                ev.append((t0 + dt, 'glass', p, 2.8, 0.36, pan, 0.48))

# Event-synced impacts & chimes
kick_t.append((T['fBlowout'], 1.25))
kick_t.append((T['tBuckleSnap'], 1.30))
for e in EV:
    t, ty = e['t'], e['type']
    if ty == 'boltOut': ev.append((t, 'glockenspiel', ['F5', 'G5', 'G#5', 'C6'][e['n'] % 4], 1.4, 0.42, e.get('pan', 0), 0.45))
    elif ty == 'dive80': ev.append((t, 'glass', 'C6', 2.0, 0.46, 0.1, 0.56))
    elif ty == 'scanFault': ev.append((t, 'glockenspiel', 'G5', 2.2, 0.48, 0.0, 0.52))

music = S.render([e for e in ev if e[0] < DUR], dur=N / SR, master=False)
music = np.asarray(music, np.float32)
if len(music) < N: music = np.pad(music, ((0, N - len(music)), (0, 0)))
music = music[:N]

def synth_kick(v=1.0):
    d = 0.42; tt = t_(d); f = 52 + 88 * np.exp(-tt / 0.032)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return norm(np.sin(ph) * env_exp(d, 0.14) + np.sin(2 * ph) * 0.24 * env_exp(d, 0.045) + hp(noise(d), 3200) * env_exp(d, 0.0025) * 0.22) * v

pulse = buf()
for t, v in kick_t: add(pulse, synth_kick(v), t, 0.50)

# ==================== 2. MATERIAL-MATCHED PROCEDURAL FOLEY ====================
fol = buf()

def metal_ring(f=2150, v=1.0, d=0.75):
    tt = t_(d)
    x = sum(a * np.sin(2 * np.pi * f * k * tt) * env_exp(d, tau) for k, a, tau in [(1, 1, .28), (2.74, .48, .15), (5.38, .24, .08)])
    return norm(x + hp(noise(d), 4600) * env_exp(d, 0.002) * 0.5) * v

def heavy_thud(v=1.0, d=0.5):
    tt = t_(d)
    return norm(np.sin(2 * np.pi * 64 * tt * (1 - 0.25 * tt)) * env_exp(d, 0.10) + lp(noise(d), 420) * env_exp(d, 0.03) * 0.7) * v

def swoosh(d=0.65, v=1.0, rise=True):
    n = noise(d); out = np.zeros_like(n); tt = t_(d)
    for i in range(0, len(n), 480):
        hi = min(len(n), i + 480); u = i / len(n); u = u if rise else 1 - u
        f = 260 + 3200 * u ** 1.45
        out[i:hi] = bp(n[max(0, i - 2400):hi], f * 0.58, f * 1.42)[-(hi - i):]
    return norm(out * (np.sin(np.pi * tt / d) ** 1.4)) * v

def vib_buzz(d=3.2):
    tt = t_(d)
    x = (np.sin(2 * np.pi * 60 * tt) * 0.55 + np.sin(2 * np.pi * 120 * tt) * 0.30 + bp(noise(d), 600, 2600) * 0.25)
    e = np.clip(tt / 0.2, 0, 1) * np.clip((d - tt) / 0.15, 0, 1)
    return norm(x * e)

def spring_snap():
    d = 0.24; tt = t_(d)
    return norm(hp(noise(d), 2400) * env_exp(d, 0.006) + np.sin(2 * np.pi * 2900 * tt) * env_exp(d, 0.025) * 0.6 + np.sin(2 * np.pi * 210 * tt) * env_exp(d, 0.03) * 0.7)

def ratchet_tick(f=1850, v=1.0):
    d = 0.045; tt = t_(d)
    return norm(np.sin(2 * np.pi * f * tt) * env_exp(d, 0.005) + hp(noise(d), 3800) * env_exp(d, 0.002) * 0.65) * v

def blowout_blast(d=1.8):
    tt = t_(d)
    boom = np.sin(2 * np.pi * 55 * tt * np.exp(-tt * 1.8)) * env_exp(d, 0.28)
    rush = bp(noise(d), 300, 4800) * env_exp(d, 0.55) * np.clip(tt / 0.04, 0, 1)
    return norm(boom * 0.9 + rush * 0.85)

def dust_grit(d=0.22):
    tt = t_(d)
    return norm(bp(noise(d), 1400, 6800) * (np.sin(np.pi * tt / d) ** 1.3))

def buckle_snap(d=0.7):
    tt = t_(d)
    crack = hp(noise(d), 1800) * env_exp(d, 0.015) * 1.1
    sub = np.sin(2 * np.pi * 48 * tt * (1 - 0.3 * tt)) * env_exp(d, 0.22) * 1.0
    flex = bp(noise(d), 400, 1600) * env_exp(d, 0.14) * 0.6
    return norm(crack + sub + flex)

def tick(f=5200, v=1.0):
    d = 0.028; tt = t_(d)
    return norm(np.sin(2 * np.pi * f * tt) * env_exp(d, 0.0028) + hp(noise(d), 5800) * env_exp(d, 0.001) * 0.35) * v

def pen_hiss(d=0.5):
    tt = t_(d)
    return norm(bp(noise(d), 3200, 8800) * np.sin(np.pi * tt / d) ** 2)

def suck(d=0.95):
    tt = t_(d)
    return norm(lp(noise(d), 2200) * (tt / d) ** 2.6) * 0.6

for e in EV:
    t, ty = e['t'], e['type']
    if ty == 'sweep': add(fol, swoosh(1.5, 0.5, True), t, 0.14)
    elif ty == 'coverSlide': add(fol, swoosh(0.9, 0.7, True), t, 0.18, -0.2); add(fol, tick(3200, 0.8), t, 0.10, -0.2)
    elif ty == 'vibBuzz': add(fol, vib_buzz(3.4), t, 0.13, -0.3)
    elif ty == 'wireFree': add(fol, spring_snap(), t, 0.42, -0.25)
    elif ty == 'wallPeel': add(fol, swoosh(1.2, 0.85, True), t, 0.22, 0.0)
    elif ty == 'boltOut': add(fol, metal_ring(2100 + 260 * e['n'], 0.8, 0.55), t, 0.13, e.get('pan', 0))
    elif ty == 'ratchet': add(fol, ratchet_tick(1750 + 70 * e['n']), t, 0.16, 0.1)
    elif ty == 'suck': add(fol, suck(0.92), t, 0.20)
    elif ty == 'blowout': add(fol, blowout_blast(1.9), t, 0.58)
    elif ty == 'ringsSlide': add(fol, swoosh(1.1, 0.8, True), t, 0.20, 0.25); add(fol, metal_ring(1680, 0.7, 0.7), t, 0.12, 0.25)
    elif ty == 'cutPeel': add(fol, swoosh(1.2, 0.8, True), t, 0.20, 0.25)
    elif ty == 'dive80': add(fol, heavy_thud(0.9, 0.4), t, 0.36, 0.25); add(fol, buckle_snap(0.45), t, 0.32, 0.25)
    elif ty == 'dustGrind': add(fol, dust_grit(0.24), t, 0.16, e.get('pan', 0.2))
    elif ty == 'hydroIn': add(fol, swoosh(1.2, 0.7, False), t, 0.18, 0.2)
    elif ty == 'buckleSnap': add(fol, buckle_snap(0.75), t, 0.62, 0.2)
    elif ty == 'cranePull': add(fol, swoosh(1.8, 0.75, False), t, 0.18)
    elif ty == 'marginTick': add(fol, tick(3800 - 160 * e['n']), t, 0.08, -0.3 + 0.08 * e['n'])
    elif ty == 'scanPing': add(fol, tick(6400), t, 0.08, e.get('pan', 0))
    elif ty == 'scanFault': add(fol, metal_ring(1450, 0.75, 0.9), t, 0.16, 0.0); add(fol, heavy_thud(0.85, 0.45), t, 0.32, 0.0)
    elif ty == 'dim': add(fol, pen_hiss(0.5), t, 0.10, 0.2); add(fol, tick(6000), t + 0.5, 0.06, 0.2)
    elif ty == 'label': add(fol, tick(4800 + 220 * (len(e.get('id', '')) % 5)), t, 0.06, 0.4)

# Room tone bed
tt_all = np.arange(N) / SR
bed = lp(np.cumsum(noise(N / SR)) * 0.002, 260)
bed -= np.convolve(bed, np.ones(4800) / 4800, 'same')
bed = norm(bed) * 0.42
bedmix = (bed * 0.018)[:, None] * np.ones((1, 2), np.float32)

# ==================== 3. TWO HARD-GATED NEAR-SILENCES ====================
def gate(a, z, fade=0.08):
    g = np.ones(N, np.float32)
    i0, i1, f = int(a * SR), int(z * SR), int(fade * SR)
    g[i0:i1] = 0.0
    if f > 0:
        g[max(0, i0 - f):i0] *= np.linspace(1.0, 0.0, min(f, i0))
        g[i1:min(N, i1 + f)] *= np.linspace(0.0, 1.0, min(f, N - i1))
    return g[:, None]

sil = gate(T['sil1A'], T['sil1B'], 0.07) * gate(T['sil2A'], T['sil2B'], 0.06)
music *= sil
pulse *= sil

# ==================== 4. VOICE (en-US-BrianMultilingualNeural) & DUCKING ====================
voice = buf()
for v in VO:
    x, sr = sf.read(os.path.join(HERE, 'voice/wav', v['id'] + '.wav'), dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    if sr != SR: x = soxr.resample(x, sr, SR, quality='HQ')
    x = hp(x, 80)
    x = compress(x / (np.abs(x).max() + 1e-9) * 0.90, thr=0.22, ratio=3.0)
    add(voice, x, v['t'], 0.56, 0.0)

venv = np.abs(voice).mean(1)
venv = uniform_filter1d(maximum_filter1d(venv, int(0.24 * SR)), int(0.18 * SR))
duck = 1.0 - 0.56 * np.clip(venv / (venv.max() + 1e-9) * 4.0, 0.0, 1.0)

def rms(x): return float(np.sqrt(np.mean(x ** 2)) + 1e-12)
mus = music * 0.90 + pulse
for c in range(2):
    mus[:, c] = hp(mus[:, c], 46, 4)
    fol[:, c] = hp(fol[:, c], 38, 2)
mus *= duck[:, None]

mix = voice * 1.0 + mus * 0.46 + fol * 0.88 + bedmix
for c in range(2): mix[:, c] = limit(mix[:, c], 0.92)

os.makedirs(os.path.join(HERE, 'out/stems'), exist_ok=True)
end = int(DUR * SR); tail = int(0.85 * SR)
mix = mix[:end]; mix[-tail:] *= np.linspace(1.0, 0.0, tail)[:, None] ** 2
sf.write(os.path.join(HERE, 'out/mix.wav'), mix, SR, subtype='PCM_24')
for nm, x in [('voice', voice), ('music', mus * 0.46), ('foley', fol * 0.88)]:
    sf.write(os.path.join(HERE, f'out/stems/{nm}.wav'), x[:end], SR, subtype='PCM_24')

sub_band = lp(mix.mean(1), 60, 4)
sub_rel = 20 * np.log10(rms(sub_band) / rms(mix.mean(1)))
v_on = venv[:end] > venv.max() * 0.05
print(
    f"mix {DUR:.2f}s | voice rms {20*np.log10(rms(voice[:end][v_on])):.1f} dBFS | "
    f"music rms {20*np.log10(rms((mus*0.46)[:end])):.1f} dBFS | "
    f"foley rms {20*np.log10(rms((fol*0.88)[:end])):.1f} dBFS | "
    f"sub(20-60Hz) {sub_rel:+.1f} dB | peak {np.abs(mix).max():.2f}"
)
