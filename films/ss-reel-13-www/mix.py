"""Mix: score + voice-over + sketchnote pen foley (from events.json strokes)
+ whoosh/pop/stamp/chime cues -> mix.wav, exactly 30.0 s, mastered -14 LUFS.
Pen foley follows the demo recipe: band-passed scratch, level from stroke
activity, pan from stroke position, pens step back under the voice."""
import sys, os, json, subprocess, re
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '../..'))
sys.path.insert(0, ROOT)
from core.audio import sfx
from core.audio.sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, add

rng = np.random.default_rng(1989)
ev = json.load(open(os.path.join(HERE, 'events.json')))
DUR = 30.0; N = int(DUR * SR); EV = ev['ev']
tt = np.arange(N) / SR

def smooth(x, sec):
    k = max(1, int(sec * SR)); return np.convolve(x, np.ones(k) / k, 'same')

# ---------------- voice (short fades: clean tails, no clicks/buzz) ----------------
lines = json.load(open(os.path.join(HERE, 'lines.json')))
vo = np.zeros(N); vmask = np.zeros(N)
for L in lines:
    y, sr = sf.read(os.path.join(HERE, 'voices', L['id'] + '.wav'))
    if y.ndim > 1: y = y.mean(1)
    y = resample_poly(y, SR, sr); y = hp(y, 90)
    f = int(0.008 * SR)
    y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
    i = int(L['t'] * SR); n = min(len(y), N - i)
    vo[i:i + n] += y[:n]; vmask[i:i + n] = 1
vo = sfx.compress(vo / (np.abs(vo).max() + 1e-9) * 0.9, thr=.25, ratio=3, att=.003, rel=.1)
duck = smooth(np.maximum(vmask, np.roll(vmask, int(0.12 * SR))), 0.15)
duck = np.clip(duck, 0, 1)

# ---------------- pen foley from strokes ----------------
def activity(kind):
    a = np.zeros(N); pw = np.zeros(N)
    for e in EV:
        if e['type'] != kind: continue
        i0 = int(e['t'] * SR); i1 = min(N, int((e['t'] + max(e['d'], 0.03)) * SR))
        if i1 <= i0: continue
        n = i1 - i0; env = np.ones(n); r = min(n // 3, int(0.012 * SR))
        if r > 0: env[:r] = np.linspace(0, 1, r); env[-r:] = np.linspace(1, 0, r)
        a[i0:i1] += env; pw[i0:i1] += env * e.get('pan', 0)
    pan = np.where(a > 1e-6, pw / np.maximum(a, 1e-6), 0)
    return smooth(1 - np.exp(-a * 0.9), 0.02), smooth(pan, 0.02)

def scratch_noise(lo, hi, grain_hz, depth, seed):
    r = np.random.default_rng(seed); x = bp(r.standard_normal(N), lo, hi, 2)
    g = lp(np.abs(r.standard_normal(N)), grain_hz, 1); g = g / (np.percentile(g, 95) + 1e-9)
    return x * ((1 - depth) + depth * g)

def wobble(rate, seed):
    r = np.random.default_rng(seed)
    ph = np.cumsum(rate * (1 + 0.35 * lp(r.standard_normal(N), 3, 1) * 8) / SR) * 2 * np.pi
    return 0.55 + 0.45 * np.abs(np.sin(ph))

def pan_st(x, pan):
    th = (pan + 1) * np.pi / 4; return np.stack([x * np.cos(th), x * np.sin(th)], 1)

fol = np.zeros((N, 2))
for kind, (lo, hi, gh, dep, rate, pw, g, sd) in {
        'pen': (2400, 6500, 900, 0.85, 6, 1.0, 0.13, 1),
        'write': (2000, 6000, 700, 0.9, 11, 1.5, 0.16, 3),
        'marker': (700, 3200, 300, 0.6, 14, 2.0, 0.13, 5)}.items():
    lv, pn = activity(kind)
    fol += pan_st(scratch_noise(lo, hi, gh, dep, sd) * wobble(rate, sd + 1) ** pw * lv, pn * 0.6) * g
fol *= (1 - 0.5 * duck)[:, None]

# ---------------- cues: paper whoosh, date pop, stamp, chime, ding ----------------
def whoosh_s(d=.8, v=1.0):
    return norm(lp(bp(noise(d), 500, 4200), 3000) * np.sin(np.pi * t_(d) / d) ** 1.4) * v
def pop_s(n=0, v=1.0):
    f = 560 * (2 ** (n / 12)); d = .12; x = t_(d)
    return norm(np.sin(2 * np.pi * f * x * (1 + 1.4 * np.exp(-x / .02))) * np.exp(-x / .035)) * v
def stamp_s(v=1.0):
    d = .3; x = t_(d)
    return norm(np.sin(2 * np.pi * 84 * x * (1 - .3 * x)) * env_exp(d, .05)
                + bp(noise(d), 250, 1800) * env_exp(d, .012) * .8) * v
def chime_s(v=1.0):
    d = .8; x = t_(d); y = np.zeros_like(x)
    for f, dt in [(1174.7, 0), (1568, .12), (2093, .24)]:
        m = x >= dt; y[m] += (np.sin(2 * np.pi * f * (x[m] - dt)) + .3 * np.sin(2 * np.pi * f * 2 * (x[m] - dt))) * np.exp(-(x[m] - dt) / .18)
    return norm(y) * v
def ding_s(v=1.0):
    d = .5; x = t_(d)
    return norm((np.sin(2 * np.pi * 1568 * x) + .4 * np.sin(2 * np.pi * 3136 * x)) * np.exp(-x / .12)) * v

CUE_FX = {'whoosh': (lambda: whoosh_s(.85), .16), 'pop': (lambda: pop_s(4), .20),
          'stamp': (lambda: stamp_s(), .5), 'chime': (lambda: chime_s(), .26),
          'ding': (lambda: ding_s(), .16), 'loop': (lambda: chime_s(), .12)}
for e in EV:
    if e['type'] in CUE_FX:
        fn, gain = CUE_FX[e['type']]
        add(fol, fn().astype(np.float64), e['t'], gain, pan=float(rng.uniform(-.2, .2)))

# ---------------- music: duck + voice-band dip ----------------
mus, msr = sf.read(os.path.join(HERE, 'music', 'score.wav'))
assert msr == SR, msr
mus = mus[:N] if len(mus) >= N else np.pad(mus, ((0, N - len(mus)), (0, 0)))
mus = mus - 0.37 * np.stack([bp(mus[:, 0], 300, 4000), bp(mus[:, 1], 300, 4000)], 1)
mus = mus * (1 - 0.45 * duck)[:, None] * 0.95
mus *= np.clip((DUR - tt) / 0.9, 0, 1)[:, None]          # resolve into the loop

spk = vmask > 0
rms = lambda x: float(np.sqrt(np.mean(np.square(x)) + 1e-12))
vg = (rms(mus[spk].mean(1)) * 10 ** (10 / 20)) / rms(vo[spk])
mix = fol + mus + np.stack([vo * vg, vo * vg], 1)
print(f"voice vs music {20*np.log10(rms(vo[spk])*vg/rms(mus[spk].mean(1))):.1f} dB, "
      f"voice vs pens {20*np.log10(rms(vo[spk])*vg/rms(fol[spk].mean(1))):.1f} dB")
for c in range(2): mix[:, c] = sfx.limit(mix[:, c], .95)
mix *= np.clip((DUR - tt) / 0.25, 0, 1)[:, None]
assert np.isfinite(mix).all() and len(mix) == N
raw_path = os.path.join(HERE, 'mix_raw.wav')
sf.write(raw_path, mix.astype(np.float32), SR, subtype='FLOAT')

def ebur128(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', 'ebur128=peak=true:framelog=quiet',
                        '-f', 'null', '-'], capture_output=True, text=True)
    m = re.search(r'Summary:\s*\n\s*Integrated loudness:\s*\n\s*I:\s*(-?[\d.]+) LUFS', r.stderr)
    tp = re.search(r'True [Pp]eak:\s*\n\s*Peak:\s*(-?[\d.]+) dB', r.stderr)
    if not m: raise RuntimeError('ebur128 parse failed:\n' + r.stderr[-800:])
    return float(m.group(1)), float(tp.group(1)) if tp else None

I0, TP0 = ebur128(raw_path)
gain_db = -14.0 - I0
mix2 = (mix * 10 ** (gain_db / 20)).astype(np.float32)
mix_path = os.path.join(HERE, 'mix.wav')
for c in range(2): mix2[:, c] = sfx.limit(mix2[:, c], .84)
sf.write(mix_path, mix2, SR, subtype='FLOAT')
I2, TP2 = ebur128(mix_path)
mix2 = (mix2 * 10 ** ((-14.0 - I2) / 20)).astype(np.float32)
for c in range(2): mix2[:, c] = sfx.limit(mix2[:, c], .87)
sf.write(mix_path, mix2, SR, subtype='FLOAT')
I1, TP1 = ebur128(mix_path)
print(f'mix raw: {I0:.2f} LUFS, TP {TP0} dBTP; gain {gain_db:+.2f} dB -> mix.wav: {I1:.2f} LUFS, TP {TP1} dBTP, {len(mix2)/SR:.3f}s')
print('peak %.2f dBFS' % (20 * np.log10(np.abs(mix2).max())))
