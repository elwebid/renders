"""Mix: score + voice-over + pictogram foley -> mix.wav (-14 LUFS).
Foley: card hits, skin pops, count ticks, stop stamp, play ding.
All synthesised, no sampled recordings (no demo.mp3 audio)."""
import sys, os, json, subprocess, re
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '../../core/audio'))
import sfx
from sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, add

rng = np.random.default_rng(2001)
ev = json.load(open(os.path.join(HERE, 'events.json')))
DUR = ev['dur'] + .5
N = int(DUR * SR)

def key(v=1.0):
    d = .05; tt = t_(d); p = .92 + rng.random() * .16
    x = hp(noise(d), 3000) * env_exp(d, .001) * .8
    x += np.sin(2 * np.pi * 2400 * p * tt) * env_exp(d, .006) * .35
    return norm(x) * v
def enter(v=1.0):
    d = .16; tt = t_(d)
    x = hp(noise(d), 2000) * env_exp(d, .002) * .9
    x += np.sin(2 * np.pi * 180 * tt) * env_exp(d, .03) * .9
    x += np.sin(2 * np.pi * 1560 * tt) * env_exp(d, .02) * .3
    return norm(x) * v
def tick(n=0, v=1.0):
    # pitch by cell height: n 0..11 -> 660..1760 Hz sine blip
    f = 660 * (2 ** (n / 12 * 1.7)); d = .09; tt = t_(d)
    x = np.sin(2 * np.pi * f * tt) * np.minimum(1, tt / .004) * np.exp(-tt / .03)
    return norm(x) * v
def stamp(v=1.0):
    d = .3; tt = t_(d)
    return norm(np.sin(2 * np.pi * 82 * tt * (1 - .3 * tt)) * env_exp(d, .05)
                + bp(noise(d), 250, 1800) * env_exp(d, .012) * .8) * v
def ding(v=1.0):
    d = .5; tt = t_(d)
    x = (np.sin(2 * np.pi * 1568 * tt) + .4 * np.sin(2 * np.pi * 3136 * tt)) * np.exp(-tt / .12)
    return norm(x) * v
def slide(v=1.0, d=.2):
    tt = t_(d); return norm(bp(noise(d), 700, 5000) * np.sin(np.pi * tt / d) ** 1.5) * v

def pop(n=0, v=1.0):
    f = 520 * (2 ** (n / 12)); d = .12; tt = t_(d)
    x = np.sin(2 * np.pi * f * tt * (1 + 1.5 * np.exp(-tt / .02))) * np.exp(-tt / .035)
    return norm(x) * v
def hit(v=1.0):
    d = .22; tt = t_(d)
    x = np.sin(2 * np.pi * 120 * tt * (1 - .4 * tt)) * env_exp(d, .06)
    x += hp(noise(d), 2500) * env_exp(d, .004) * .5
    return norm(x) * v

def relay(v=1.0):
    d=.09; tt=t_(d)
    x=hp(noise(d),2500)*env_exp(d,.0015)*.9
    x+=np.sin(2*np.pi*320*tt)*env_exp(d,.012)*.8
    x+=np.sin(2*np.pi*1900*tt)*env_exp(d,.004)*.4
    return norm(x)*v
def buzz(v=1.0):
    d=.55; tt=t_(d)
    x=np.sign(np.sin(2*np.pi*120*tt))*.35+np.sin(2*np.pi*240*tt)*.25
    x=x*np.minimum(1,tt/.02)*np.exp(-tt/.35)
    return norm(lp(x,900))*v
def tape(v=1.0):
    d=.4; tt=t_(d)
    x=bp(noise(d),1200,7000)*(np.sin(np.pi*tt/d)**1.2)
    x+=hp(noise(d),4000)*env_exp(d,.01)*.6
    return norm(x)*v
def pencil(v=1.0):
    d=.6; tt=t_(d)
    x=bp(noise(d),2000,6000)*np.sin(np.pi*tt/d)**1.5
    return norm(x)*v

def chime(v=1.0):
    d=.7; tt=t_(d); x=np.zeros_like(tt)
    for f,dt in [(1174.7,0),(987.8,.22)]:
        m=tt>=dt; x[m]+=(np.sin(2*np.pi*f*(tt[m]-dt))+.35*np.sin(2*np.pi*f*2*(tt[m]-dt)))*np.exp(-(tt[m]-dt)/.16)
    return norm(x)*v
def coin(v=1.0):
    d=.45; tt=t_(d); x=np.zeros_like(tt)
    for f,dt in [(2093,0),(2637,.07)]:
        m=tt>=dt; x[m]+=np.sin(2*np.pi*f*(tt[m]-dt))*np.exp(-(tt[m]-dt)/.09)
    return norm(x)*v
def thud(v=1.0):
    d=.4; tt=t_(d)
    return norm(np.sin(2*np.pi*74*tt*(1-.35*tt))*env_exp(d,.07)+bp(noise(d),200,1400)*env_exp(d,.015)*.7)*v

FOLEY = {
    'hit': (lambda e: hit(), .34), 'pop': (lambda e: pop(e.get('n', 0)), .20),
    'tick': (lambda e: tick(e.get('n', 0)), .16), 'stamp': (lambda e: stamp(), .55),
    'ding': (lambda e: ding(), .18), 'key': (lambda e: key(), .22), 'slide': (lambda e: slide(), .12),
    'relay': (lambda e: relay(), .30), 'buzz': (lambda e: buzz(), .22),
    'tape': (lambda e: tape(), .34), 'pencil': (lambda e: pencil(), .20),
    'chime': (lambda e: chime(), .30), 'coin': (lambda e: coin(), .30), 'thud': (lambda e: thud(), .55),
}
fol = np.zeros((N, 2))
for e in ev['ev']:
    if e['type'] not in FOLEY: continue
    fn, gain = FOLEY[e['type']]; x = fn(e).astype(np.float64)
    add(fol, x, e['t'], gain * e.get('g', 1), pan=float(rng.uniform(-.25, .25)))

lines = json.load(open(os.path.join(HERE, 'lines.json')))
vo = np.zeros((N, 2)); vad = np.zeros(N)
for L in lines:
    y, sr = sf.read(os.path.join(HERE, 'voices', L['id'] + '.wav'))
    if y.ndim > 1: y = y.mean(1)
    y = resample_poly(y, SR, sr); y = hp(y, 90)
    y = sfx.compress(y / (np.abs(y).max() + 1e-9), thr=.3, ratio=3, att=.003, rel=.1)
    y = norm(y, .9)
    add(vo, y, L['t'], .72)
    s = int(L['t'] * SR); vad[s:s + len(y)] = 1
from scipy.ndimage import maximum_filter1d, uniform_filter1d
vad = maximum_filter1d(vad, size=int(.16 * SR)); vad = uniform_filter1d(vad, size=int(.25 * SR))
duck = 1 - .68 * vad

mus, msr = sf.read(os.path.join(HERE, 'music', 'score.wav'))
assert msr == SR, msr
mus = mus[:N] if len(mus) >= N else np.pad(mus, ((0, N - len(mus)), (0, 0)))
mus = mus * duck[:, None] * .80

mix = mus + vo + fol
for c in range(2): mix[:, c] = sfx.limit(mix[:, c], .95)
assert np.isfinite(mix).all()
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
for c in range(2): mix2[:, c] = sfx.limit(mix2[:, c], .87)
mix_path = os.path.join(HERE, 'mix.wav')
sf.write(mix_path, mix2, SR, subtype='FLOAT')
I1, TP1 = ebur128(mix_path)
print(f'mix raw: {I0:.2f} LUFS, TP {TP0} dBTP; gain {gain_db:+.2f} dB -> mix.wav: {I1:.2f} LUFS, TP {TP1} dBTP')
def db(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
print('peak %.2f dBFS' % (20 * np.log10(np.abs(mix2).max())))
for L in lines:
    s = int(L['t'] * SR); e = s + int(sf.info(os.path.join(HERE, 'voices', L['id'] + '.wav')).duration * SR)
    print(f"{L['id']:4s} voice {db(vo[s:e]):6.1f}  music {db(mus[s:e]):6.1f}  foley {db(fol[s:e]):6.1f}")
