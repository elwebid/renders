"""Foley for Silicon Sagas Reel 01 — MSN Nudge: every on-screen action gets a sound; pitched sounds take their notes from the score's harmony.json,
camera whips get whooshes sized by the measured camera speed. Usage: sfx.py <events.json> <camspeed.json> <harmony.json> <out.wav>
The Nudge itself is Firman's own recording (audio/nudge-sfx.wav, trimmed from
~/workspace/user/files/nudge_2_n6sz.mp3): it replaces the synthesised buzz, and
plays at unity gain at every 'nudge' event — the hook click and the double-buzz."""
import sys, os, json, wave
import numpy as np
sys.path.insert(0, os.path.join(os.environ.get('LIB', '/home/hatch/workspace/bayesian-ep01/lemo-opuscar'), 'core/audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, whoosh, thump, click, step, add

ev = json.load(open(sys.argv[1]))['ev']; cam = json.load(open(sys.argv[2])); HAR = json.load(open(sys.argv[3]))
DUR = float(os.environ.get("DUR", 30.0)); N = int(DUR * SR); out = np.zeros((N, 2))
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def chord(t):
    b = max(0, min(len(HAR) - 1, int(t // 2))); return HAR[b]['notes']
def note(t, deg, octv=1):   # the deg-th chord tone at time t, octave-shifted
    ns = sorted(n % 12 + 60 for n in chord(t)); return ns[deg % len(ns)] + 12 * (octv + deg // len(ns))

def marimba(f, d=.7, v=1.0):
    tt = t_(d)
    x = np.sin(2 * np.pi * f * tt) * env_exp(d, .28) + .3 * np.sin(2 * np.pi * f * 3.93 * tt) * env_exp(d, .045) + .1 * np.sin(2 * np.pi * f * 9.2 * tt) * env_exp(d, .01)
    return norm(x + hp(noise(d), 3000) * env_exp(d, .002) * .25) * v
def bell(f, d=1.2, v=1.0):
    tt = t_(d); x = sum(a * np.sin(2 * np.pi * f * r * tt) * env_exp(d, tau) for r, a, tau in [(1, 1, .5), (2.01, .45, .3), (3.0, .25, .18), (4.2, .15, .1)])
    return norm(x) * v
def blip(f, d=.12, v=1.0):
    tt = t_(d); return norm(np.sin(2 * np.pi * f * tt) * env_exp(d, .025) * (1 - np.exp(-tt / .002))) * v
def poppy(f0=500, f1=1400, d=.16, v=1.0):
    tt = t_(d); f = f0 + (f1 - f0) * tt / d; return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .045)) * v
def rise(d, v=1.0, lo=300, hi=3000):
    tt = t_(d); n = noise(d); o = np.zeros_like(n)
    for i in range(0, len(n), 480):
        f = lo * (hi / lo) ** (i / len(n)); seg = bp(n[max(0, i - 2000):i + 480], f * .8, f * 1.25); o[i:i + 480] = seg[-len(o[i:i + 480]):]
    return norm(o) * (tt / d) ** 1.5 * v
def stampS(v=1.0):
    d = .5; tt = t_(d); return norm(lp(noise(d), 900) * env_exp(d, .03) + np.sin(2 * np.pi * 90 * tt) * env_exp(d, .07) + hp(noise(d), 3000) * env_exp(d, .006) * .6) * v
def swish(d=.3, v=1.0):
    return norm(bp(noise(d), 2000, 8000) * np.sin(np.pi * t_(d) / d) ** 2) * v
def _load_nudge():
    """Firman's recording of the MSN Nudge sound (audio/nudge-sfx.wav): 48 kHz mono,
    head silence trimmed so the buzz starts at sample 0, 10 ms fade at the tail.
    Played at unity gain — its own level (peak 0.349, RMS 0.086) sits in the mix
    where the old synthesised buzz sat (RMS 0.087-0.091); never normalised."""
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'nudge-sfx.wav')
    with wave.open(p, 'rb') as w:
        assert w.getframerate() == SR and w.getnchannels() == 1 and w.getsampwidth() == 2, 'nudge-sfx.wav must be 48 kHz mono 16-bit'
        return np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').astype(np.float32) / 32768.0
NUDGE = _load_nudge()
def logoffS(v=1.0):
    """the gentle retro log-off tone: two soft descending sine notes, E5 → B4"""
    o = np.zeros(int(.7 * SR))
    for k, (f, s0) in enumerate([(659.3, 0), (493.9, .22)]):
        d = .3; tt = t_(d)
        x = np.sin(2 * np.pi * f * tt) * env_exp(d, .09) * (1 - np.exp(-tt / .005))
        i = int(s0 * SR); o[i:i + len(x)] += x[:len(o) - i]
    return norm(o) * v

R = np.random.default_rng(5)
q16 = lambda t: round(t * 8) / 8
used = set()
def onslot(kind, t):
    k = (kind, round(t * 8))
    if k in used: return None
    used.add(k); return q16(t)
for e in sorted(ev, key=lambda e: e['t']):
    t, ty = e['t'], e['type']; pan = float(R.uniform(-.3, .3)); k = e.get('k', 0)
    if ty == 'nudge': add(out, NUDGE, t, 1, 0)
    elif ty == 'shake': add(out, thump(.3, 90), t, 1); add(out, swish(.2, .08), t, 1, pan)
    elif ty == 'dot':
        if (tq := onslot('dot', t)) is not None: add(out, blip(hz(note(tq, k % 4, 2)), .08, .045), tq, 1, -.4 + k * .1)
    elif ty == 'stamp': add(out, stampS(.8), t, 1); add(out, thump(.3, 80), t, 1)
    elif ty == 'fly': add(out, rise(.7, .06, 600, 2500), t, 1, .3); add(out, swish(.6, .07), t, 1, .3)
    elif ty == 'tap': add(out, click(1.0, .18), t, 1, .4)
    elif ty == 'chime': add(out, bell(hz(note(t, k % 5, 2)), .9, .14), t, 1, .3); add(out, bell(hz(note(t, (k + 2) % 5, 2)), .7, .08), t + .06, 1, .3)
    elif ty == 'badge': add(out, poppy(500, 1300, .1, .08), t, 1, .2); add(out, blip(hz(note(t, k % 3, 2)), .1, .06), q16(t), 1, .2)
    elif ty == 'flip': add(out, click(1.0, .12), t, 1, .2); add(out, blip(hz(note(t, 0, 1)), .1, .05), t + .05, 1, .2)
    elif ty == 'tick': add(out, click(1.2 + .02 * k, .09), t, 1, .2)
    elif ty == 'logoff': add(out, logoffS(.35), t, 1, 0)
    elif ty == 'hop': add(out, swish(.12, .05), t, 1, pan); add(out, blip(hz(note(q16(t), k % 3, 1)), .08, .06), q16(t), 1, pan)
    elif ty == 'land': add(out, thump(.3 * e.get('v', 1), 105), t, 1); add(out, step(.1 * e.get('v', 1)), t, 1, pan)
# camera whips: one whoosh per burst of fast motion, length and level from the measured speed
sp = np.array([c[1] + .25 * c[2] for c in cam]); ts = np.array([c[0] for c in cam]); i = 0
while i < len(sp):
    if sp[i] > .9:
        j = i
        while j < len(sp) and sp[j] > .5: j += 1
        a = max(0, i - 4); pk = sp[i:j].max(); d = max(.25, (j - a) / 30 + .1)
        add(out, whoosh(d, min(.7, .18 + pk * .14)), ts[a], 1, float(R.uniform(-.4, .4))); i = j + 3
    else: i += 1

out *= .9
peak = np.abs(out).max(); print('sfx peak', round(peak, 3))
if peak > .98: out *= .98 / peak
with wave.open(sys.argv[4], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(out, -1, 1) * 32767).astype('<i2').tobytes())
print('wrote', sys.argv[4])
