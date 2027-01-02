"""Mix: score + voice-over + material ticks (from events.json landings)
+ whoosh/pop/thud/chime/puck cues -> mix.wav, exactly 30.0 s, mastered -14 LUFS."""
import sys, os, json, subprocess, re
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '../..'))
if not os.path.isdir(os.path.join(ROOT, 'core')):
    ROOT = os.path.expanduser('~/workspace/bayesian-ep01/lemo-opuscar')
sys.path.insert(0, ROOT)
from core.audio import sfx
from core.audio.sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, add

rng = np.random.default_rng(4607)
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


def chirp_s(v=1.0):
    # pleasant two-tone modem-ish chirp, soft
    d = .45; x = t_(d); y = np.zeros_like(x)
    for f, dt in [(1046.5, 0), (1568, .14), (2093, .28)]:
        m = x >= dt; y[m] += np.sin(2 * np.pi * f * (x[m] - dt)) * np.exp(-(x[m] - dt) / .07)
    return norm(lp(y, 4200)) * v

def dtmf_s(n=0, v=1.0):
    # touch-tone pair, tasteful and short
    rows=[697,770,852,941]; cols=[1209,1336,1477]
    f1=rows[n%4]; f2=cols[(n//2)%3]; d=.16; x=t_(d)
    y=(np.sin(2*np.pi*f1*x)+np.sin(2*np.pi*f2*x))*np.sin(np.pi*x/d)**.7
    return norm(lp(y,3400))*v
def handshake_s(v=1.0):
    # modem negotiation: answer tone, chirps, scrambled-data hiss, soft
    d=1.15; x=t_(d); y=np.zeros_like(x)
    m=x<.28; y[m]+=np.sin(2*np.pi*2100*x[m])*np.sin(np.pi*x[m]/.28)*.5
    for f,dt,dd in [(1200,.30,.14),(1800,.46,.12),(2400,.60,.12),(1600,.74,.16)]:
        mm=(x>=dt)&(x<dt+dd)
        y[mm]+=np.sin(2*np.pi*f*(x[mm]-dt))*np.sin(np.pi*(x[mm]-dt)/dd)*.55
    hiss=bp(noise(d),900,3400)*np.clip((x-.55)/.25,0,1)*np.exp(-np.maximum(x-.85,0)/.14)*.5
    return norm(lp(y+hiss,3800))*v
def busy_s(v=1.0):
    d=.7; x=t_(d)
    gate=((x%0.35)<0.18).astype(float)
    gate=np.convolve(gate,np.ones(int(.008*SR))/int(.008*SR),'same')
    y=(np.sin(2*np.pi*480*x)+np.sin(2*np.pi*620*x))*gate
    return norm(lp(y,2000))*v
def drop_s(v=1.0):
    d=.5; x=t_(d)
    y=hp(noise(d),2000)*env_exp(d,.008)*.9
    y=y+np.sin(2*np.pi*(900-1400*x)*x)*np.exp(-x/.09)*.6
    return norm(lp(y,5000))*v


fol = np.zeros((N, 2))
ntick = 0
for e in EV:
    if e['type'] in ('tick', 'tok'):
        ntick += 1
        snd = tick_s(float(rng.uniform(.85, 1.2)), e['type'] == 'tick')
        add(fol, snd.astype(np.float64), e['t'], .10 if e['type'] == 'tick' else .07, pan=float(e.get('pan', 0)) * .7)
print('material ticks:', ntick)
def shutter_s(v=1.0):
    # two mechanical clicks: mirror slap + curtain
    d = .22; x = t_(d); y = np.zeros_like(x)
    for dt, f in [(0, 2400), (.07, 1700)]:
        mm = x >= dt
        y[mm] += (hp(noise(d), 2500)[:len(x)-int(dt*SR)] * env_exp(d - dt, .006) * .8
                  + np.sin(2*np.pi*f*(x[mm]-dt)) * env_exp(d-dt, .012) * .6)
    return norm(lp(y, 7000)) * v
def eject_s(v=1.0):
    # motor whirr pushing the print out
    d = .75; x = t_(d)
    y = bp(noise(d), 700, 2600) * np.sin(np.pi * x / d) ** 1.2
    y = y + .35 * np.sin(2*np.pi*(150+90*x/d)*x) * np.sin(np.pi*x/d)
    return norm(lp(y, 3800)) * v
def peel_s(v=1.0):
    d = .9; x = t_(d)
    y = hp(noise(d), 3500) * (x/d) * np.exp(-x/.45)
    return norm(y) * v
def stamp_s(v=1.0):
    y = thud_s().copy(); y[:int(.3*SR)] += hp(noise(.3), 1800) * env_exp(.3, .01) * .7
    return norm(y) * v
def shake_s(v=1.0):
    d = .8; x = t_(d)
    y = bp(noise(d), 900, 3400) * np.abs(np.sin(2*np.pi*7*x)) * np.exp(-x/.5)
    return norm(y) * v

def click_s(v=1.0):
    # mouse click: short bright snap + soft body
    d=.09; x=t_(d)
    y=hp(noise(d),2500)*env_exp(d,.004)*.9+np.sin(2*np.pi*2100*x)*env_exp(d,.008)*.5
    return norm(lp(y,6500))*v
def charge_s(v=1.0):
    # flash capacitor whine rising, soft
    d = 1.5; x = t_(d)
    f = 700 + 1900 * (x / d) ** 1.5
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = np.sin(ph) * np.sin(np.pi * x / d) ** .8
    return norm(lp(y, 5200)) * v
def flash_s(v=1.0):
    d = .3; x = t_(d)
    y = hp(noise(d), 3000) * env_exp(d, .02) + .6 * np.sin(2*np.pi*3200*x) * env_exp(d, .05)
    return norm(lp(y, 8000)) * v
CUE_FX = {'charge': (lambda e: charge_s(), .10), 'flash': (lambda e: flash_s(), .22), 'click': (lambda e: click_s(), .30), 'whoosh': (lambda e: whoosh_s(.85), .10), 'pop': (lambda e: pop_s(4), .18),
          'thud': (lambda e: thud_s(), .42), 'chime': (lambda e: chime_s(), .24),
          'ding': (lambda e: ding_s(), .15), 'land': (lambda e: puck_s(), .42),
          'loop': (lambda e: chime_s(), .12),
          'shutter': (lambda e: shutter_s(), .30), 'eject': (lambda e: eject_s(), .16),
          'peel': (lambda e: peel_s(), .14), 'stamp': (lambda e: stamp_s(), .45),
          'shake': (lambda e: shake_s(), .12),
          'chirp': (lambda e: chirp_s(), .09), 'dtmf': (lambda e: dtmf_s(int(e.get('n',0))), .065),
          'handshake': (lambda e: handshake_s(), .045), 'busy': (lambda e: busy_s(), .045),
          'drop': (lambda e: drop_s(), .22)}
for e in EV:
    if e['type'] in CUE_FX:
        fn, gain = CUE_FX[e['type']]
        add(fol, fn(e).astype(np.float64), e['t'], gain, pan=float(rng.uniform(-.2, .2)))
fol *= (1 - 0.35 * duck)[:, None]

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
for c in range(2): mix2[:, c] = sfx.limit(mix2[:, c], .76)
sf.write(mix_path, mix2, SR, subtype='FLOAT')
I2, TP2 = ebur128(mix_path)
mix2 = (mix2 * 10 ** ((-14.0 - I2) / 20)).astype(np.float32)
for c in range(2): mix2[:, c] = sfx.limit(mix2[:, c], .78)
sf.write(mix_path, mix2, SR, subtype='FLOAT')
I1, TP1 = ebur128(mix_path)
print(f'mix raw: {I0:.2f} LUFS, TP {TP0} dBTP; gain {gain_db:+.2f} dB -> mix.wav: {I1:.2f} LUFS, TP {TP1} dBTP, {len(mix2)/SR:.3f}s')
print('peak %.2f dBFS' % (20 * np.log10(np.abs(mix2).max())))
