"""Original score, procedural mechanical foley, ambience, and narration mix for ep01-v2-scene-07 (65.0 s).

Style palette (STYLE.md §7): plucked & struck pitched percussion (marimba, vibraphone, harp, glockenspiel)
over cello/contrabass pizzicato and sustained low cello; tremolo strings strictly for mechanical tension.
Grid: 120 bpm, 4/4 (BEAT = 0.5 s, BAR = 2.0 s), D minor / Dorian.
Two real silences:
  1) 14.00 -> 15.00 s before the 73.0° vanishing-stability detent lock
  2) 50.60 -> 51.50 s before the jammed HRU auto-release non-activation

Usage (from library root):
  .venv/bin/python films/ep01-v2-scene-07/mix.py [out_wav]
"""
import json, os, sys
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly

LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, bp, lp, hp, add, compress, limit, click, t_, env_exp, whoosh, thump

HERE = os.path.dirname(os.path.abspath(__file__))
OUT_WAV = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'out', 'mix.wav')

D = json.load(open(os.path.join(HERE, 'events.json')))
FULL = float(D['dur'])
EV = D['ev']
N = int(round(FULL * SR))
tt = np.arange(N) / SR
rng = np.random.default_rng(73)

BEAT = 0.5
ev = lambda kind: [e for e in EV if e['type'] == kind]
one = lambda kind: ev(kind)[0]['t']

VOS = ev('vo')
SUBS = ev('sub')

# ───────────────────────── PROCEDURAL MECHANICAL FOLEY ─────────────────────────
def mech_tick(k, bright=1.0, body_f=2400):
    """Precision geared ratchet tick: 3 micro-clicks inside 12 ms."""
    d = 0.11; x0 = t_(d); p = (1.0 if k % 2 == 0 else 0.94) * bright
    out = np.zeros(len(x0))
    for off, a in [(0.0, 0.52), (0.005, 0.34), (0.011, 1.0)]:
        s = int(off * SR); n = len(x0) - s; x = x0[:n]
        tr = hp(rng.standard_normal(n), 2800) * np.exp(-x / 0.0008)
        res = sum(g * np.sin(2 * np.pi * f * p * x + rng.random() * 6) * np.exp(-x / tau)
                  for f, g, tau in [(body_f, 0.65, 0.009), (body_f * 1.62, 0.45, 0.006), (body_f * 2.35, 0.32, 0.004)])
        out[s:] += a * (tr * 0.55 + res)
    return out / (np.abs(out).max() + 1e-9)


def metal_swish(d, f0, f1, tink=True):
    """Thin metallic swish for a world-space section cut."""
    x0 = t_(d); n = rng.standard_normal(len(x0)); out = np.zeros(len(x0))
    for i in range(0, len(n), 480):
        hi = min(len(n), i + 480)
        f = f0 + (f1 - f0) * (i / len(n)) ** 1.25
        out[i:hi] = bp(n[max(0, i - 2000):hi], f * 0.8, f * 1.25)[-(hi - i):]
    env = np.minimum(1.0, x0 / 0.03) * np.exp(-np.maximum(0.0, x0 - 0.05) / (d * 0.42))
    x = out * env
    x /= (np.abs(x).max() + 1e-9)
    y = np.zeros(int((d + 0.55) * SR)); y[:len(x)] += x * 0.7
    if tink:
        tk = sum(g * np.sin(2 * np.pi * f * t_(0.5)) * env_exp(0.5, tau) for f, g, tau in [(4860, 0.45, 0.08), (7420, 0.25, 0.05)])
        s = int((d - 0.06) * SR); y[s:s + len(tk)] += tk * 0.32
    return y


def brass_clack(v=1.0, f=1.0):
    """Machined brass detent latch engagement: sharp metallic impulse + low structural body."""
    d = 0.28; x = t_(d)
    k = hp(rng.standard_normal(len(x)), 1600) * np.exp(-x / 0.0018)
    body = sum(g * np.sin(2 * np.pi * fr * f * x) * np.exp(-x / tau)
               for fr, g, tau in [(1780, 0.65, 0.032), (3240, 0.42, 0.018), (410, 0.72, 0.055), (145, 0.65, 0.08)])
    y = k * 0.85 + body
    return y / (np.abs(y).max() + 1e-9) * v


def jammed_click():
    """Dry, dead-stopped metallic jam click when HRU auto-release fails to trip."""
    d = 0.22; x = t_(d)
    imp1 = hp(rng.standard_normal(len(x)), 2200) * np.exp(-x / 0.0012)
    s2 = int(0.024 * SR)
    imp2 = np.zeros(len(x))
    imp2[s2:] = bp(rng.standard_normal(len(x) - s2), 900, 3200) * np.exp(-x[:len(x) - s2] / 0.004)
    ring = sum(g * np.sin(2 * np.pi * fr * x) * np.exp(-x / tau)
               for fr, g, tau in [(920, 0.6, 0.018), (1540, 0.4, 0.012), (240, 0.7, 0.03)])
    y = imp1 * 0.75 + imp2 * 0.9 + ring * 0.65
    return y / (np.abs(y).max() + 1e-9)


foley = np.zeros((N, 2))
for e in ev('cut'):
    if e['which'] == 'hull':
        add(foley, metal_swish(1.05, 850, 3800), e['t'], 0.16, e.get('pan', -0.2))
    else:
        add(foley, metal_swish(0.85, 1100, 4600), e['t'], 0.15, e.get('pan', 0.25))

for e in ev('tick'):
    add(foley, mech_tick(e['k'], 1.0, 2650), e['t'], 0.22, e.get('pan', -0.25))

for e in ev('slowtick'):
    add(foley, lp(mech_tick(e['k'], 0.86, 2200), 4800), e['t'], 0.26, e.get('pan', -0.15))

# Climax #1: 73.0° vanishing-stability detent lock right after Silence #1
T_LOCK73 = one('lock73')
add(foley, brass_clack(1.0, 0.96), T_LOCK73, 0.34, -0.1)
add(foley, thump(0.95, 68)[:int(0.45 * SR)], T_LOCK73 + 0.01, 0.20, 0.0)

# Gust stops instantaneously at 24.0 s: air-bleed release
add(foley, lp(whoosh(0.95, 0.85), 2400), one('winddrop'), 0.13, -0.2)

# Station 2: 50 m rack-and-pinion tooth clicks + seabed mechanical seat
for e in ev('racktick'):
    add(foley, mech_tick(e['k'], 0.82, 1850), e['t'], 0.19, e.get('pan', 0.15))

T_SEABED = one('seabed')
add(foley, brass_clack(0.9, 0.58), T_SEABED, 0.28, 0.0)
add(foley, thump(1.0, 56)[:int(0.65 * SR)], T_SEABED, 0.26, 0.0)

# Station 3: HRU vertical lift whoosh, jammed latch dead-stop after Silence #2, manual painter spool ratchet
T_EXPL = one('explode')
T_JAM = one('hrujam')
add(foley, lp(whoosh(1.25, 0.9), 3000), T_EXPL, 0.12, 0.15)
add(foley, jammed_click(), T_JAM, 0.32, 0.15)
add(foley, thump(0.85, 82)[:int(0.28 * SR)], T_JAM + 0.008, 0.14, 0.15)

for e in ev('spooltick'):
    add(foley, mech_tick(e['k'], 1.12, 3100), e['t'], 0.18, e.get('pan', 0.32))

for e in ev('label'):
    add(foley, hp(click(pitch=1.45, v=1.0), 2600), e['t'] + 0.14, 0.025, 0.0)

# Subtle ambience beds:
# 1) Technical drafting-room air (< 380 Hz), drops cleanly during both silences
room = lp(rng.standard_normal(N), 360, 2) * 0.0032
amb = np.stack([room, np.roll(room, 1831)], 1)
# 2) Subtle pressurized fluid-ingress texture during downflooding (30.8 -> 44.0 s)
flood_env = np.clip((tt - 30.8) / 0.8, 0, 1) * np.clip((44.2 - tt) / 0.6, 0, 1)
fl_noise = bp(rng.standard_normal(N), 340, 1350) * 0.011 * flood_env
amb += np.stack([fl_noise, np.roll(fl_noise, 997)], 1)

# Silence envelope (two real silences: 14.0 -> 15.0 s and 50.6 -> 51.5 s, plus clean ending fade)
sil = np.ones(N)
sil *= 1.0 - np.clip((tt - 13.75) / 0.25, 0, 1) * (tt < T_LOCK73)
sil *= 1.0 - np.clip((tt - 50.35) / 0.25, 0, 1) * (tt < T_JAM)
sil *= np.clip((FULL - tt) / 1.5, 0, 1) ** 1.4
amb *= sil[:, None]

# ───────────────────────── ORIGINAL SCORE (120 bpm, D minor / Dorian) ─────────────────────────
TONES = {
    'Dm':   (50, [62, 65, 69, 74]),
    'C':    (48, [60, 64, 67, 72]),
    'Bb':   (46, [58, 62, 65, 70]),
    'A7':   (45, [61, 64, 67, 69]),
    'Gm':   (43, [62, 67, 70, 74]),
    'Dm9':  (50, [62, 64, 65, 69, 74]),
}
CH = [
    (0.0, 'Dm'), (4.0, 'C'), (8.0, 'Bb'), (10.0, 'A7'),
    (12.0, 'Dm'), (15.0, 'Dm'), (18.0, 'Gm'), (21.5, 'Dm'),
    (25.5, 'Bb'), (29.5, 'Gm'), (33.5, 'C'), (37.5, 'Dm'),
    (40.0, 'Bb'), (42.0, 'A7'), (44.0, 'Dm'), (46.0, 'Gm'),
    (48.0, 'A7'), (51.5, 'Dm'), (54.8, 'C'), (57.5, 'Bb'),
    (60.0, 'Dm9'),
]
chord_at = lambda t: [c for s, c in CH if s <= t + 1e-6][-1]

score = []

def marimba_pulse(t0, t1, lv, step=BEAT / 2, oct_shift=0):
    pat = [0, 2, 1, 3, 0, 2, 1, 2]
    t, i = t0, 0
    while t < t1 - 1e-6:
        _, ns = TONES[chord_at(t)]
        p = ns[pat[i % 8]] + oct_shift
        score.append((t, 'marimba', p, 0.38, (0.24 + 0.06 * (i % 4 == 0)) * lv, -0.18 + 0.36 * (i % 2)))
        t += step; i += 1

def harp_arp(t0, t1, lv, step=BEAT):
    pat = [0, 1, 2, 3]
    t, i = t0, 0
    while t < t1 - 1e-6:
        _, ns = TONES[chord_at(t)]
        score.append((t, 'harp', ns[pat[i % 4]], 0.9, (0.28 + 0.04 * (i % 2 == 0)) * lv, 0.22))
        t += step; i += 1

def pizz_bass(t0, t1, lv, step=2 * BEAT):
    t = t0
    while t < t1 - 1e-6:
        root, _ = TONES[chord_at(t)]
        score.append((t, 'cellos_pizz', root, 0.75, 0.56 * lv, -0.06))
        t += step

# Section 1 (0.0 -> 10.5 s): Knockdown sweep — crisp marimba mechanical pulse + cello pizz + subtle tremolo surge
marimba_pulse(0.5, 10.0, 0.72, BEAT / 2)
pizz_bass(1.0, 10.0, 0.85, 2 * BEAT)
harp_arp(2.0, 9.5, 0.45, BEAT)
for p, lv in [(69, 0.22), (74, 0.18)]:
    score.append(dict(t=4.5, inst='violins_trem', pitch=p, dur=4.3, vel=lv, pan=0.15, attack=1.8, release=0.35))

# Section 2 (10.5 -> 21.5 s): 1/10 Slow motion into Silence #1 (14.0 -> 15.0 s), then 73° detent strike!
harp_arp(10.5, 13.7, 0.50, BEAT)
score.append(dict(t=10.5, inst='vibraphone', pitch=62, dur=3.2, vel=0.36, pan=-0.15))
score.append(dict(t=11.5, inst='vibraphone', pitch=69, dur=2.2, vel=0.30, pan=0.15))
# Exact strike on 73.0° vanishing stability lock (15.00 s)!
score.append((T_LOCK73 + 0.02, 'glockenspiel', 81, 2.2, 0.46, 0.10))
score.append((T_LOCK73 + 0.02, 'contrabass_pizz', 38, 1.8, 0.65, 0.0))
score.append((T_LOCK73 + 0.05, 'vibraphone', 65, 3.0, 0.40, -0.12))
harp_arp(16.0, 21.5, 0.52, BEAT)
pizz_bass(16.0, 21.5, 0.62, 2 * BEAT)

# Section 3 (21.5 -> 29.5 s): 73° comparison & zero-wind gravity proof (low cello pedal + restrained marimba)
score.append(dict(t=21.5, inst='cellos', pitch=50, dur=7.8, vel=0.26, pan=-0.10, attack=0.45, release=0.5))
score.append(dict(t=21.5, inst='vibraphone', pitch=62, dur=3.0, vel=0.36, pan=0.12))
score.append(dict(t=24.0, inst='vibraphone', pitch=61, dur=3.2, vel=0.34, pan=-0.12))
marimba_pulse(22.0, 29.0, 0.46, BEAT)
pizz_bass(22.0, 29.0, 0.55, 2 * BEAT)

# Section 4 & 5 (29.5 -> 45.5 s): Starboard downflooding & 50 m rack descent (descending harp & marimba)
marimba_pulse(30.0, 43.8, 0.68, BEAT / 2)
harp_arp(30.5, 43.8, 0.60, BEAT)
pizz_bass(30.0, 43.8, 0.78, 2 * BEAT)
# Descending vibraphone depth milestones (38.5 -> 44.0 s)
for idx, pitch in enumerate([69, 67, 65, 64, 62]):
    score.append((38.5 + idx * 1.1, 'vibraphone', pitch, 1.4, 0.34, 0.08))
# 50 m seabed landing at 44.00 s
score.append((T_SEABED, 'contrabass_pizz', 38, 2.0, 0.68, 0.0))
score.append((T_SEABED + 0.02, 'vibraphone', 50, 2.6, 0.42, -0.05))
score.append(dict(t=T_SEABED, inst='cellos', pitch=50, dur=2.2, vel=0.22, pan=0.0, attack=0.25))

# Section 6 (45.5 -> 59.5 s): HRU explode tension -> Silence #2 (50.6 -> 51.5 s) -> jammed latch -> manual painter resolution
harp_arp(45.5, 50.3, 0.52, BEAT)
pizz_bass(46.0, 50.0, 0.60, 2 * BEAT)
for p, lv in [(69, 0.26), (76, 0.22)]:
    score.append(dict(t=48.0, inst='violins_trem', pitch=p, dur=2.55, vel=lv, pan=0.12, attack=1.6, release=0.05))
# Dry stark strike on HRU failure at 51.50 s
score.append((T_JAM + 0.02, 'vibraphone', 61, 2.2, 0.40, 0.14))
score.append((T_JAM + 0.02, 'contrabass_pizz', 45, 1.4, 0.56, 0.0))
# Manual painter spool deployment (54.8 -> 59.5 s): steady human pulse returns
marimba_pulse(54.8, 59.5, 0.56, BEAT)
harp_arp(54.8, 59.5, 0.58, BEAT)
pizz_bass(55.0, 59.5, 0.65, 2 * BEAT)

# Section 7 (59.5 -> 65.0 s): Final open testbed & MAIB title block — D minor add9 ring-out
for i, p in enumerate([50, 57, 62, 64, 65, 69]):
    score.append((60.0 + i * 0.032, 'harp', p, 3.8, 0.50, -0.25 + i * 0.10))
score.append((60.0, 'vibraphone', 62, 4.2, 0.38, -0.10))
score.append((60.0, 'vibraphone', 69, 4.2, 0.34, 0.12))
score.append((60.02, 'glockenspiel', 86, 3.0, 0.32, 0.20))
score.append((60.0, 'contrabass_pizz', 38, 1.8, 0.58, 0.0))
score.append(dict(t=60.0, inst='cellos', pitch=50, dur=4.5, vel=0.25, pan=-0.08, attack=0.35, release=0.8))
score.append((62.5, 'harp', 50, 2.4, 0.35, -0.15))
score.append((62.5, 'vibraphone', 62, 2.4, 0.26, 0.10))

# Dye chimes (one pitched note panned to each subsystem as colour arrives)
DYE_NOTE = {
    'energy': ('vibraphone', 57),
    'inclin': ('glockenspiel', 74),
    'flood1': ('marimba', 69),
    'flood2': ('marimba', 67),
    'flood3': ('marimba', 62),
    'depthG': ('glockenspiel', 79),
    'hruCtrl': ('glockenspiel', 76),
    'hruPres': ('marimba', 65),
    'raftCO2': ('vibraphone', 64),
}
for e in ev('dye'):
    if e['g'] in DYE_NOTE:
        inst, p = DYE_NOTE[e['g']]
        score.append((e['t'], inst, p, 0.9, 0.42 if inst != 'glockenspiel' else 0.34, float(np.clip(e.get('pan', 0) * 0.6, -0.6, 0.6))))

S.seed(22)
music = S.render(score, dur=FULL + 3.0, master=False)[:N]
music = S.room(music, size=0.34, mix=0.16)
music *= sil[:, None]

# ───────────────────────── NARRATION & INTELLIGENT DUCKING ─────────────────────────
voice = np.zeros(N)
duck = np.zeros(N)
for v in VOS:
    x, sr = sf.read(os.path.join(HERE, 'voice', v['id'] + '.wav'))
    if x.ndim > 1:
        x = x.mean(1)
    x = resample_poly(x, SR, sr)
    x = hp(x, 80)
    x = compress(x / (np.abs(x).max() + 1e-9), thr=0.30, ratio=3.0)
    i0 = int(round(v['t'] * SR))
    i1 = min(N, i0 + len(x))
    voice[i0:i1] += x[:i1 - i0]
    a, b = v['t'] - 0.15, v['vEnd'] + 0.25
    duck = np.maximum(duck, np.clip(np.minimum((tt - a) / 0.15, (b - tt) / 0.30), 0, 1))

# Carve 300 Hz - 4 kHz and duck music under speech
mid = np.stack([bp(music[:, 0], 300, 4000), bp(music[:, 1], 300, 4000)], 1)
music_ducked = (music - mid * 0.45 * duck[:, None]) * (1.0 - 0.45 * duck)[:, None]

# Combine foley + ambience + music
mix = foley + amb + music_ducked * 0.52

# Balance voice ~10 dB above music by RMS inside speech windows
speech = np.abs(voice) > 1e-4
def rms(arr):
    return float(np.sqrt(np.mean(arr ** 2) + 1e-12))

m_rms = rms((music_ducked[speech].mean(1) * 0.52) + (foley[speech].mean(1) * 0.35))
v_rms = rms(voice[speech])
voice *= (m_rms * 10 ** (10.0 / 20.0)) / (v_rms + 1e-9)
voice = limit(voice, rms(voice[speech]) * 10 ** (8.5 / 20.0))
mix += np.stack([voice, voice], 1) * 0.98

# Gentle bus compression + transient limiting so mux.sh loudnorm hits -14 LUFS cleanly with TP <= -1.2 dBTP
mix = np.stack([compress(mix[:, 0], thr=0.42, ratio=2.0), compress(mix[:, 1], thr=0.42, ratio=2.0)], 1)
pk = float(np.abs(mix).max())
c = pk * 10 ** (-9.0 / 20.0)
mix = np.stack([limit(mix[:, 0], c), limit(mix[:, 1], c)], 1)
mix *= 0.65 / (float(np.abs(mix).max()) + 1e-9)

os.makedirs(os.path.dirname(OUT_WAV), exist_ok=True)
sf.write(OUT_WAV, mix.astype(np.float32), SR)

used = ['marimba', 'vibraphone', 'harp', 'glockenspiel', 'cellos_pizz', 'contrabass_pizz', 'cellos', 'violins_trem']
open(os.path.join(HERE, 'out', 'instruments.txt'), 'w').write('\n'.join(S.credits(used)) + '\n')

# Export clean single-language English subtitle cues for subtitles_en.srt
json.dump(
    [{'t0': s['t'], 't1': s['t1'], 'text': s['en']} for s in SUBS],
    open(os.path.join(HERE, 'out', 'cues.json'), 'w', encoding='utf-8'),
    ensure_ascii=False, indent=1,
)
print('mix ok:', mix.shape, 'peak:', round(float(np.abs(mix).max()), 3),
      'music_rms_dB:', round(20 * np.log10(m_rms + 1e-12), 1),
      'voice_rms_dB:', round(20 * np.log10(rms(voice[speech]) + 1e-12), 1))
