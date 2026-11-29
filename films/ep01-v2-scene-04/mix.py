"""Bare-Pole Stability: S/Y Bayesian (ep01-v2-scene-04) — Original Score, Material Foley, Voice & Mix.
80 BPM (4/4), A Dorian (Am9 - Fmaj7 - Dm9 - E7sus4), 25 bars = 75.00 s.
Follows styles/teardown/STYLE.md §7 strictly: tuned mallets (marimba, bowed vibraphone, glockenspiel, glass),
round electric bass, lean synth kick, dry claves, hi-hat, material-matched foley from events.json,
two true near-silences (13.50-15.00 s and 62.25-63.75 s), and en-US-BrianMultilingualNeural narration on top.
"""
import os, sys, json
import numpy as np
import soundfile as sf
import soxr
from scipy.ndimage import uniform_filter1d, maximum_filter1d

HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(HERE, '../..'))
sys.path.insert(0, LIB)

from core.audio import sampler as S
from core.audio.sfx import SR, add, noise, lp, hp, bp, env_exp, t_, norm, compress, limit

S.seed(2226)
EVJ = json.load(open(os.path.join(HERE, 'events.json'), encoding='utf-8'))
DUR = float(EVJ['dur'])
EV = EVJ['ev']
TL = json.load(open(os.path.join(HERE, 'timeline.json'), encoding='utf-8'))
T, VO, BPM = TL['T'], TL['VO'], TL['BPM']

BEAT = 60.0 / BPM   # 0.75 s
BAR = 4.0 * BEAT    # 3.00 s
N = int((DUR + 2.0) * SR)
rng = np.random.default_rng(42)

def buf(): return np.zeros((N, 2), np.float32)
def b(bar, beat=0.0): return (bar - 1) * BAR + beat * BEAT
def up(p, octs): return S.name(S.midi(p) + 12 * octs)

# ---------------- Score (80 BPM, A Dorian: Am9 -> Fmaj7 -> Dm9 -> E7sus4) ----------------
CH = [
    ['A2', 'C3', 'E3', 'G3', 'B3'],   # Am9
    ['F2', 'A2', 'C3', 'E3', 'G3'],   # Fmaj7
    ['D2', 'F2', 'A2', 'C3', 'E3'],   # Dm9
    ['E2', 'A2', 'B2', 'D3', 'E3'],   # E7sus4
]
ROOT = ['A1', 'F1', 'D2', 'E1']

ev = []       # (time, inst, pitch, dur, vel, pan, gain)
kick_t = []   # (time, vel)

for bar in range(1, 26):
    t0 = b(bar)
    c = CH[(bar - 1) % 4]
    r = ROOT[(bar - 1) % 4]

    # ACT I · Bars 1–5 (0.00–13.50 s): Sparse architectural marimba 8ths + warm bowed vibraphone
    if 1 <= bar <= 5:
        for i in range(8):
            t = t0 + i * BEAT / 2.0
            if t >= T['sil1Start'] - 0.05:
                break
            p = up(c[(i * 2) % 5], 1 + (i == 6))
            ev.append((t, 'marimba', p, 0.48, 0.30 + 0.08 * (i % 2 == 0), -0.28 + 0.56 * (i % 2), 1.35))
        if t0 < T['sil1Start'] - 0.4:
            ev.append((t0, 'vibraphone_bowed', up(c[2], 1), min(BAR * 0.96, T['sil1Start'] - t0), 0.36, 0.18, 0.85))
        if bar in (3, 4):
            ev.append((t0, 'electric_bass', r, BEAT * 2.4, 0.50, 0.0, 0.85))

    # ACT II · Bars 6–12 (15.00–36.00 s): Full Exploded-Axis Groove (marimba 16ths, bass, kick, claves, hi-hat)
    if 6 <= bar <= 12:
        pat = [0, 2, 4, 2, 1, 3, 4, 3]
        for i in range(16):
            t = t0 + i * BEAT / 4.0
            if t >= T['dive'] - 0.04:
                break
            p = up(c[pat[i % 8]], 1 + (i % 8 == 2))
            ev.append((t, 'marimba', p, 0.32, 0.38 + 0.18 * (i % 4 == 0), [-0.36, 0.36][i % 2], 0.85))
            ev.append((t, 'hihat', 'closed', None, 0.22 + 0.14 * (i % 2 == 0), -0.28, 0.30))
        for k in (0.0, 1.5, 2.0, 3.0, 3.5):
            if t0 + k * BEAT < T['dive'] - 0.05:
                ev.append((t0 + k * BEAT, 'electric_bass', r, BEAT * 0.92, 0.66, 0.0, 1.05))
        for k in (0.0, 2.0):
            if t0 + k * BEAT < T['dive'] - 0.05:
                kick_t.append((t0 + k * BEAT, 0.92))
        for k in (1.0, 3.0):
            if t0 + k * BEAT < T['dive'] - 0.05:
                ev.append((t0 + k * BEAT, 'claves', None, None, 0.45, 0.22, 0.48))
        # Subtle high crystalline shimmer once windage illuminates (bars 9–12)
        if bar >= 9:
            ev.append((t0 + BEAT * 0.5, 'glass', up(c[4], 2), 1.5, 0.30, 0.32, 0.42))

    # ACT III · Bars 13–18 (36.00–52.50 s): Inside Keel Trunk (sustained bowed vibraphone, glass, pedal hi-hat, sparse pulse)
    if 13 <= bar <= 18:
        for j, p in enumerate(c[1:4]):
            if t0 + j * 0.06 < T['pullOut'] - 0.15:
                ev.append((t0 + j * 0.06, 'vibraphone_bowed', up(p, 1), min(BAR * 1.04, T['pullOut'] - t0), 0.40, -0.38 + 0.38 * j, 0.72))
        for k in range(8):
            t = t0 + k * BEAT / 2.0
            if t < T['pullOut'] - 0.08:
                ev.append((t, 'hihat', 'pedal', None, 0.18, 0.34, 0.20))
        if t0 < T['pullOut'] - 0.2:
            kick_t.append((t0, 0.50))
        for k, idx in [(0.0, 4), (1.5, 2), (2.75, 3)]:
            t = t0 + k * BEAT
            if t < T['pullOut'] - 0.15:
                ev.append((t, 'glass', up(c[idx], 2 if idx < 3 else 1), 1.45, 0.34, 0.28 - 0.24 * k / 3.0, 0.48))

    # ACT IV Part A · Bars 18.5–21.75 (52.50–62.25 s): Reassembly & Dimensions (measured precision pulse thinning into Silence 2)
    if 18 <= bar <= 21:
        pat = [0, 2, 4, 2, 1, 3, 4, 3]
        for i in range(16):
            t = t0 + i * BEAT / 4.0
            if t < T['pullOut'] - 0.01 or t >= T['sil2Start'] - 0.04:
                continue
            p = up(c[pat[i % 8]], 1 + (i % 8 == 2))
            ev.append((t, 'marimba', p, 0.32, 0.38 + 0.16 * (i % 4 == 0), [-0.34, 0.34][i % 2], 0.85))
            ev.append((t, 'hihat', 'closed', None, 0.22 + 0.12 * (i % 2 == 0), -0.28, 0.28))
        for k in (0.0, 1.5, 2.0, 3.0):
            t = t0 + k * BEAT
            if T['pullOut'] <= t < T['sil2Start'] - 0.05:
                ev.append((t, 'electric_bass', r, BEAT * 0.95, 0.64, 0.0, 1.0))
        for k in (0.0, 2.0):
            t = t0 + k * BEAT
            if T['pullOut'] <= t < T['sil2Start'] - 0.05:
                kick_t.append((t, 0.85))
        for k in (1.0, 3.0):
            t = t0 + k * BEAT
            if T['pullOut'] <= t < T['sil2Start'] - 0.05:
                ev.append((t, 'claves', None, None, 0.44, 0.20, 0.45))

# ACT IV Part B · Untested Envelope & Closing Card (63.75–75.00 s): Unresolved forensic A-E open fifth
tf = T['finalTurn']
kick_t.append((tf, 0.85))
ev.append((tf, 'electric_bass', 'A1', 4.6, 0.62, 0.0, 0.95))
ev.append((tf, 'vibraphone_bowed', 'A3', 5.6, 0.42, -0.35, 0.80))
ev.append((tf + 0.08, 'vibraphone_bowed', 'E4', 5.5, 0.40, 0.35, 0.78))
ev.append((tf + 1.50, 'glass', 'B5', 2.4, 0.30, 0.25, 0.46))

tc = T['card']
ev.append((tc, 'electric_bass', 'A1', 4.4, 0.56, 0.0, 0.85))
ev.append((tc, 'vibraphone_bowed', 'A3', 4.8, 0.38, -0.30, 0.75))
ev.append((tc + 0.06, 'vibraphone_bowed', 'E4', 4.8, 0.36, 0.30, 0.72))
ev.append((tc + 0.95, 'glockenspiel', 'E6', 2.6, 0.34, 0.22, 0.40))
ev.append((tc + 2.25, 'glockenspiel', 'B5', 2.4, 0.28, -0.18, 0.36))

# Accent pings on key mechanical stops
for e in EV:
    if e['type'] == 'scaleReveal':
        ev.append((e['t'], 'glockenspiel', 'E5', 1.8, 0.34, 0.15, 0.42))
    elif e['type'] == 'stop':
        ev.append((e['t'], 'glockenspiel', 'A5', 2.0, 0.44, 0.15, 0.52))
    elif e['type'] == 'cbLock':
        ev.append((e['t'], 'glockenspiel', 'E6', 2.2, 0.48, 0.20, 0.56))

music = S.render([e for e in ev if e[0] < DUR], dur=N / SR, master=False)
music = np.asarray(music, np.float32)
if len(music) < N:
    music = np.pad(music, ((0, N - len(music)), (0, 0)))
music = music[:N]

def synth_kick(v=1.0):
    d = 0.42; tt = t_(d)
    f = 56.0 + 88.0 * np.exp(-tt / 0.032)
    ph = 2.0 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) * env_exp(d, 0.14) + np.sin(2.0 * ph) * 0.26 * env_exp(d, 0.045) + hp(noise(d), 3200) * env_exp(d, 0.003) * 0.22
    return norm(x) * v

pulse = buf()
for tk, v in kick_t:
    add(pulse, synth_kick(v), tk, 0.48)

# ---------------- Material-Matched Procedural Foley (driven by window.EV) ----------------
fol = buf()

def alu_ring(f=1420, v=1.0, d=1.5):
    """Hollow 72.25 m aluminium mast: resonant metallic modes."""
    tt = t_(d)
    x = sum(a * np.sin(2 * np.pi * f * k * tt) * env_exp(d, tau)
            for k, a, tau in [(1.0, 1.0, 0.55), (2.71, 0.48, 0.30), (5.28, 0.22, 0.14), (8.6, 0.10, 0.07)])
    return norm(x + hp(noise(d), 4200) * env_exp(d, 0.003) * 0.45) * v

def steel_ping(f=2600, v=1.0, d=0.85):
    """Tensioned stainless standing rigging & spreaders."""
    tt = t_(d)
    x = sum(a * np.sin(2 * np.pi * f * k * tt) * env_exp(d, tau)
            for k, a, tau in [(1.0, 1.0, 0.32), (2.94, 0.45, 0.15), (5.8, 0.20, 0.08)])
    return norm(x + hp(noise(d), 5500) * env_exp(d, 0.0018) * 0.55) * v

def heavy_thud(f0=64.0, v=1.0, d=0.52):
    """Heavy hull / keel ballast mechanical seat."""
    tt = t_(d)
    x = np.sin(2 * np.pi * f0 * tt * (1.0 - 0.18 * tt)) * env_exp(d, 0.11) + lp(noise(d), 380) * env_exp(d, 0.03) * 0.65
    return norm(x) * v

def swoosh(d=0.65, v=1.0, rise=True):
    """Airy mechanical separation or camera dive swoosh."""
    n = noise(d); out = np.zeros_like(n); tt = t_(d)
    for i in range(0, len(n), 480):
        hi = min(len(n), i + 480)
        u = i / len(n)
        u = u if rise else (1.0 - u)
        f = 260.0 + 3200.0 * (u ** 1.55)
        seg_ = bp(n[max(0, i - 2400):hi], f * 0.6, f * 1.4)[-(hi - i):]
        out[i:hi] = seg_
    return norm(out * (np.sin(np.pi * tt / d) ** 1.5)) * v

def hydraulic_stroke(d=4.4, v=1.0):
    """Pressurized hydraulic centreboard retraction UP into hull trunk."""
    tt = t_(d)
    env = np.clip(tt / 0.35, 0, 1) * np.clip((d - tt) / 0.30, 0, 1)
    # Pressurized fluid hiss + smooth mechanical rail hum
    hiss = bp(noise(d), 950, 3400) * 0.45
    motor = (np.sin(2 * np.pi * (92.0 + 18.0 * tt / d) * tt) * 0.55 +
             np.sin(2 * np.pi * (184.0 + 36.0 * tt / d) * tt) * 0.28)
    rumble = lp(noise(d), 260) * 0.65
    return norm((hiss + motor * 0.35 + rumble) * env) * v

def lock_clank(v=1.0):
    """Heavy stainless locking pin engaging inside steel keel trunk."""
    d = 0.45; tt = t_(d)
    hit = heavy_thud(95.0, 1.0, d) * 0.75 + steel_ping(1850, 0.9, d) * 0.55 + bp(noise(d), 1400, 4800) * env_exp(d, 0.012) * 0.8
    return norm(hit) * v

def tick(v=1.0, f=5000):
    d = 0.03; tt = t_(d)
    return norm(np.sin(2 * np.pi * f * tt) * env_exp(d, 0.003) + hp(noise(d), 6000) * env_exp(d, 0.001) * 0.38) * v

def pen(v=1.0, d=0.55):
    """Fine-tip drafting pen hiss as perspective dimension lines draw."""
    tt = t_(d)
    return norm(bp(noise(d), 2800, 8800) * (np.sin(np.pi * tt / d) ** 2) * (1.0 + 0.28 * np.sin(2 * np.pi * 29 * tt))) * v

def suck(d=0.72):
    tt = t_(d)
    return norm(lp(noise(d), 2200) * ((tt / d) ** 3)) * 0.45

for e in EV:
    t, ty = e['t'], e['type']
    if ty == 'sweep':
        add(fol, swoosh(1.8, 0.35, True), t, 0.09, -0.15)
    elif ty == 'scaleReveal':
        add(fol, swoosh(1.4, 0.7, False), t - 0.15, 0.14, 0.1)
    elif ty == 'suck':
        add(fol, suck(0.72), t, 0.20)
    elif ty == 'explode':
        # First sound after Silence 1: authoritative aluminium mast + hull separation hit
        add(fol, heavy_thud(62.0, 1.15), t, 0.52)
        add(fol, alu_ring(920, 1.0, 1.9), t, 0.18, -0.25)
    elif ty == 'launch':
        L = e['layer']
        add(fol, swoosh(0.65, 1.0, True), t - 0.05, 0.16, 0.0)
        if L == 'rigging':
            add(fol, steel_ping(2850, 1.0, 0.9), t + 0.08, 0.14, 0.25)
        elif L == 'mast':
            add(fol, alu_ring(1320, 1.0, 1.3), t + 0.05, 0.14, -0.15)
        elif L == 'hull':
            add(fol, heavy_thud(70.0, 0.85), t, 0.24)
        elif L == 'trunk':
            add(fol, steel_ping(1680, 0.8, 0.7), t + 0.05, 0.10, 0.1)
    elif ty == 'windOn':
        add(fol, swoosh(1.4, 0.8, True), t - 0.2, 0.14, -0.3)
    elif ty == 'rigMacro':
        add(fol, swoosh(1.2, 0.7, True), t - 0.15, 0.15, 0.0)
    elif ty == 'gap':
        add(fol, swoosh(1.4, 0.9, True), t, 0.16, 0.0)
    elif ty == 'dive':
        add(fol, swoosh(1.8, 1.0, False), t - 0.35, 0.24, 0.0)   # J-cut dive swoosh
    elif ty == 'cbStart':
        add(fol, hydraulic_stroke(T['cbEnd'] - T['cbStart'], 1.0), t, 0.22, -0.1)
    elif ty == 'cbLock':
        add(fol, lock_clank(1.0), t, 0.36, 0.0)
    elif ty == 'pull':
        add(fol, swoosh(1.4, 1.0, False), t - 0.1, 0.24, 0.0)
        add(fol, heavy_thud(68.0, 0.75), t, 0.22)
    elif ty == 'land':
        L = e['layer']
        if L in ('centreboard', 'trunk'):
            add(fol, heavy_thud(72.0, 0.9), t, 0.30, 0.0)
        elif L in ('hull', 'superstructure'):
            add(fol, heavy_thud(84.0, 0.8), t, 0.28, -0.12 if L == 'hull' else 0.12)
        elif L == 'mast':
            add(fol, alu_ring(1260, 0.9, 1.1), t, 0.16, 0.0)
        elif L == 'rigging':
            add(fol, steel_ping(2750, 0.9, 0.8), t, 0.14, 0.18)
    elif ty == 'label':
        add(fol, tick(1.0, 4700 + 280 * (len(e.get('id', '')) % 5)), t, 0.065, 0.45)
    elif ty == 'dim':
        add(fol, pen(1.0, 0.55), t, 0.095, 0.25)
        add(fol, tick(1.0, 5900), t + 0.55, 0.055, 0.25)
    elif ty == 'finalTurn':
        # First sound after Silence 2: deep solemn aluminium resonance
        add(fol, heavy_thud(54.0, 0.95), t, 0.34)
        add(fol, alu_ring(680, 0.9, 2.2), t, 0.12, -0.2)
    elif ty == 'card':
        add(fol, heavy_thud(58.0, 0.7), t, 0.22)

# Quiet warm studio room tone bed (lifted gently inside the keel-trunk bay)
bed = lp(np.cumsum(noise(N / SR)) * 0.002, 280)
bed -= np.convolve(bed, np.ones(4800) / 4800, 'same')
bed = norm(bed) * 0.5
tt_all = np.arange(N) / SR
hum = np.sin(2 * np.pi * 50.0 * tt_all) * 0.14 + np.sin(2 * np.pi * 100.0 * tt_all) * 0.05
inside = np.clip((tt_all - T['dive'] + 0.5) / 0.8, 0, 1) * np.clip((T['pullOut'] - tt_all) / 0.6, 0, 1)
bedmix = (bed * (0.018 + 0.028 * inside) + hum * 0.004 * inside)[:, None] * np.ones((1, 2), np.float32)

# ---------------- Two True Near-Silences (room tone only) ----------------
def gate(a, z, fade=0.14):
    g = np.ones(N, np.float32)
    i0, i1, f = int(a * SR), int(z * SR), int(fade * SR)
    g[i0:i1] = 0.0
    if f > 0:
        g[max(0, i0 - f):i0] *= np.linspace(1.0, 0.0, min(f, i0))
        g[i1:min(N, i1 + f)] *= np.linspace(0.0, 1.0, min(f, N - i1))
    return g[:, None]

sil = gate(T['sil1Start'], T['explode'] - 0.02) * gate(T['sil2Start'], T['finalTurn'] - 0.02)
music *= sil
pulse *= sil

# ---------------- Voice (en-US-BrianMultilingualNeural, compressed & clearly on top) ----------------
voice = buf()
for v in VO:
    x, sr = sf.read(os.path.join(HERE, 'voice', v['id'] + '.wav'), dtype='float32')
    if x.ndim > 1:
        x = x.mean(1)
    if sr != SR:
        x = soxr.resample(x, sr, SR)
    x = hp(x, 80)
    x = compress(x / (np.abs(x).max() + 1e-9) * 0.90, thr=0.22, ratio=3.0)
    add(voice, x, v['t'], 0.52, 0.0)

venv = np.abs(voice).mean(1)
venv = uniform_filter1d(maximum_filter1d(venv, int(0.28 * SR)), int(0.22 * SR))
duck = 1.0 - 0.58 * np.clip(venv / (venv.max() + 1e-9) * 4.2, 0.0, 1.0)

def rms(x): return float(np.sqrt(np.mean(x ** 2)) + 1e-12)

mus = music * 0.90 + pulse
mus[:, 0] = hp(mus[:, 0], 48, 4)
mus[:, 1] = hp(mus[:, 1], 48, 4)
for c in range(2):
    fol[:, c] = hp(fol[:, c], 36, 2)
mus *= duck[:, None]

mix = voice * 1.0 + mus * 0.46 + fol * 0.88 + bedmix
for c in range(2):
    mix[:, c] = limit(mix[:, c], 0.92)

os.makedirs(os.path.join(HERE, 'out/stems'), exist_ok=True)
end = int(DUR * SR)
tail = int(0.65 * SR)
mix = mix[:end]
mix[-tail:] *= np.linspace(1.0, 0.0, tail)[:, None] ** 2

out_wav = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'out/mix.wav')
sf.write(out_wav, mix, SR, subtype='PCM_24')
for nm, x in [('voice', voice), ('music', mus * 0.46), ('foley', fol * 0.88)]:
    sf.write(os.path.join(HERE, f'out/stems/{nm}.wav'), x[:end], SR, subtype='PCM_24')

v_on = venv[:end] > venv.max() * 0.05
v_db = 20 * np.log10(rms(voice[:end][v_on]))
m_db = 20 * np.log10(rms((mus * 0.46)[:end]))
f_db = 20 * np.log10(rms((fol * 0.88)[:end]))
print(f'mix {DUR:.2f}s  voice {v_db:.1f} dBFS  music {m_db:.1f} dBFS (diff {v_db - m_db:+.1f} dB)  foley {f_db:.1f} dBFS  peak {np.abs(mix).max():.2f}')
