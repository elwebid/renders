"""Mix: score + voice-over + shutter clicks / ruler + capacity ticks / bend whoosh /
overflow blips (from events.json) + whoosh/pop/thud/chime cues -> mix.wav,
exactly 30.0 s, mastered -14 LUFS. Voice ~10 dB over music, ~6.5 dB
over foley (measured and printed below)."""
import sys, os, json, subprocess, re
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '../..'))
sys.path.insert(0, ROOT)
from core.audio import sfx
from core.audio.sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, add

rng = np.random.default_rng(2003)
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

# ---------------- material ticks from landing events ----------------
def tick_s(pitch=1.0, bright=True):
    d = .07; x = t_(d)
    parts = [(3400, .5, .010), (5200, .3, .007), (1900, .35, .016)] if bright else [(1500, .5, .02), (2400, .3, .012), (800, .3, .025)]
    y = hp(noise(d), 3000 if bright else 1500) * env_exp(d, .0015) * .7
    y = y + sum(a * np.sin(2 * np.pi * f * pitch * x) * env_exp(d, tau) for f, a, tau in parts)
    return norm(y)
def whoosh_s(d=.8, v=1.0):
    return norm(lp(bp(noise(d), 500, 4200), 3000) * np.sin(np.pi * t_(d) / d) ** 1.4) * v
def pop_s(n=0, v=1.0):
    f = 560 * (2 ** (n / 12)); d = .12; x = t_(d)
    return norm(np.sin(2 * np.pi * f * x * (1 + 1.4 * np.exp(-x / .02))) * np.exp(-x / .035)) * v
def thud_s(v=1.0):
    d = .35; x = t_(d)
    return norm(np.sin(2 * np.pi * 76 * x * (1 - .3 * x)) * env_exp(d, .06)
                + bp(noise(d), 250, 1600) * env_exp(d, .014) * .8) * v
def chime_s(v=1.0):
    d = .8; x = t_(d); y = np.zeros_like(x)
    for f, dt in [(1174.7, 0), (1568, .12), (2093, .24)]:
        m = x >= dt; y[m] += (np.sin(2 * np.pi * f * (x[m] - dt)) + .3 * np.sin(2 * np.pi * f * 2 * (x[m] - dt))) * np.exp(-(x[m] - dt) / .18)
    return norm(y) * v
def ding_s(v=1.0):
    d = .5; x = t_(d)
    return norm((np.sin(2 * np.pi * 1568 * x) + .4 * np.sin(2 * np.pi * 3136 * x)) * np.exp(-x / .12)) * v
def puck_s(v=1.0):
    d = .6; x = t_(d)
    return norm(np.sin(2 * np.pi * 92 * x) * env_exp(d, .09)
                + .5 * np.sin(2 * np.pi * 2637 * x) * env_exp(d, .2)
                + .3 * np.sin(2 * np.pi * 3951 * x) * env_exp(d, .14)) * v


def click_s(n=0, v=1.0):
    # one physical key: short plastic snap, pitch steps with n
    d = .09; x = t_(d); f = 2100 * (2 ** (n / 24))
    y = hp(noise(d), 2600) * env_exp(d, .004) * .9
    y = y + .55 * np.sin(2 * np.pi * f * x) * env_exp(d, .012)
    y = y + .3 * np.sin(2 * np.pi * f * .52 * x) * env_exp(d, .02)
    return norm(y) * v
def blip_s(v=1.0):
    # LED blip: single soft electronic note
    d = .22; x = t_(d)
    y = np.sin(2 * np.pi * 1568 * x) * env_exp(d, .05)
    y[:int(.005*SR)] *= np.linspace(0, 1, int(.005*SR))
    return norm(y) * v
def ping_s(v=1.0):
    # BBM ping: two-note message chime
    d = .55; x = t_(d); y = np.zeros_like(x)
    for f, dt in [(1318.5, 0), (1760, .09)]:
        m = x >= dt
        y[m] += (np.sin(2 * np.pi * f * (x[m] - dt)) + .3 * np.sin(2 * np.pi * f * 2 * (x[m] - dt))) * np.exp(-(x[m] - dt) / .14)
    return norm(y) * v

fol = np.zeros((N, 2))
ntick = 0
for e in EV:
    if e['type'] in ('tick', 'tok'):
        ntick += 1
        snd = tick_s(float(rng.uniform(.85, 1.2)), e['type'] == 'tick')
        add(fol, snd.astype(np.float64), e['t'], .10 if e['type'] == 'tick' else .07, pan=float(e.get('pan', 0)) * .7)
print('material ticks:', ntick)
nclick = 0
for e in EV:
    if e['type'] == 'click':
        nclick += 1
        add(fol, click_s(int(e.get('n', 0))).astype(np.float64), e['t'], .085,
            pan=float(rng.uniform(-.35, .35)))
print('key clicks:', nclick)
CUE_FX = {'whoosh': (lambda: whoosh_s(.85), .10), 'pop': (lambda: pop_s(4), .18),
          'thud': (lambda: thud_s(), .5), 'chime': (lambda: chime_s(), .24),
          'ding': (lambda: ding_s(), .15), 'land': (lambda: puck_s(), .42),
          'loop': (lambda: chime_s(), .12), 'blip': (lambda: blip_s(), .10),
          'ping': (lambda: ping_s(), .16)}
for e in EV:
    if e['type'] in CUE_FX:
        fn, gain = CUE_FX[e['type']]
        add(fol, fn().astype(np.float64), e['t'], gain, pan=float(rng.uniform(-.2, .2)))
fol *= 1.15 * (1 - 0.35 * duck)[:, None]  # voice ~6.5 dB over foley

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
      f"voice vs foley {20*np.log10(rms(vo[spk])*vg/rms(fol[spk].mean(1))):.1f} dB")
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
