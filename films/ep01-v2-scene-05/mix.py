"""Score, procedural foley, ambience beds, and narration mix for
The Unforecast Downburst (ep01-v2-scene-05) -> out/mix.wav (+ out/stems/*.wav).

Tempo: 75 BPM (beat = 0.80 s, bar = 3.20 s), 70.0 s. Key: D Dorian / D minor -> unresolved D-A open fifth.
Instruments (all CC0 1.0): upright piano, cellos, violas, violins, violins_trem, contrabass,
timpani (VSCO 2 CE); vibraphone_bowed, sus_cymbal (VCSL); glass harp (FreePats).
Usage: python mix.py [out_wav]"""
import sys, os, json
import numpy as np, soundfile as sf, soxr
from scipy.signal import butter, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, add, noise, bp, lp, hp, env_exp, t_, norm, compress, clack, whoosh, thump, brown, limit

TL = json.load(open(os.path.join(HERE, 'out', 'timeline.json')))
HIT, BEAT, DUR = TL['hit'], TL['beat'], TL['dur']
N = int((DUR + 0.5) * SR)
S.seed(29)
rng = np.random.default_rng(17)
st = lambda: np.zeros((N, 2), np.float32)
music, foley, beds, voice = st(), st(), st(), st()
b = lambda n: n * BEAT

def seg(t, a, c):
    return np.clip((t - a) / max(1e-6, c - a), 0.0, 1.0)

tt = np.arange(N) / SR

# ---------------- ORIGINAL SCORE (75 BPM, D Dorian / D minor) ----------------
EV = []
def P(t, pitch, dur, vel, pan=0.0, inst='upright', gain=1.0, **kw):
    if kw:
        EV.append(dict(t=t, inst=inst, pitch=pitch, dur=dur, vel=vel, pan=pan, gain=gain, **kw))
    else:
        EV.append((t, inst, pitch, dur, vel, pan, gain))

CH = {
    'Dm9':    ['D3', 'A3', 'E4', 'F4'],
    'Bbmaj7': ['Bb2', 'F3', 'A3', 'D4'],
    'Csus2':  ['C3', 'G3', 'D4', 'G4'],
    'Am7':    ['A2', 'E3', 'G3', 'C4'],
    'Gm7':    ['G2', 'D3', 'F3', 'Bb3'],
    'A7sus4': ['A2', 'E3', 'G3', 'D4'],
}
arp_ord = [0, 2, 1, 3, 2, 1, 0, 2]

def arp(t0, ch, bars=1.0, vel=0.36, pan=-0.12, step=0.5, gain=1.0):
    steps = int(round(bars * 4 / step))
    for i in range(steps):
        n = CH[ch][arp_ord[i % 8]]
        v = vel * (1.08 if i % 4 == 0 else 0.90)
        P(t0 + i * b(step), n, b(step) * 1.85, v, pan + 0.12 * ((i % 2) * 2 - 1), gain=gain)

# A. Opening (Porticello calm sea under loupe) + Dive 1 (MetArea III Bulletin)
P(0.0, 'D5', 3.4, 0.36, 0.18, 'vibraphone_bowed', 0.72, attack=0.35, release=0.9)
P(0.0, 'A4', 3.2, 0.30, -0.22, 'upright', 0.85)
P(b(3), 'D4', 2.4, 0.34, 0.08, 'upright', 0.88)

# Calm broken chords across bulletin audit (beats 6 .. 22)
for t0, ch in [(b(6), 'Dm9'), (b(10), 'Bbmaj7'), (b(14), 'Csus2'), (b(18), 'Am7')]:
    arp(t0, ch, 1.0, vel=0.35, pan=-0.10)

# Subtle cello/viola warmth under Beaufort force 3-5 reading + glass chime
P(HIT['lineWind'], 'D3', b(6.5), 0.38, -0.26, 'cellos', 0.78, attack=0.9, release=0.6)
P(HIT['lineWind'], 'A3', b(6.5), 0.32, 0.24, 'violas', 0.68, attack=1.1, release=0.6)
P(HIT['pullCast'], 'A5', 2.2, 0.44, 0.25, 'glass', 0.75)

# B. Lipari Sea Sector & MAIB Analysis Slip (beats 24 .. 42) — uneasy shift to Gm7 -> Dm -> A7sus4
for t0, ch in [(b(24), 'Dm9'), (b(28), 'Gm7'), (b(32), 'Bbmaj7'), (b(36), 'A7sus4')]:
    arp(t0, ch, 1.0, vel=0.31, pan=0.08, step=1.0)

P(HIT['sectorOn'], 'D5', 2.4, 0.38, -0.25, 'glass', 0.62)
P(HIT['maibAcc'], 'F3', b(8), 0.34, -0.28, 'cellos', 0.75, attack=1.0, release=0.5)
P(HIT['maibAcc'], 'C4', b(8), 0.28, 0.28, 'violas', 0.65, attack=1.2, release=0.5)

# Darkening on "What they did not — and practically could not — pinpoint was a localized convective downburst"
P(HIT['maibDown'], 'G2', b(4), 0.42, -0.25, 'cellos', 0.85, attack=0.4, release=0.4)
P(HIT['maibDown'], 'D3', b(4), 0.36, 0.22, 'violas', 0.75, attack=0.5, release=0.4)
P(HIT['ringDown'], 'E5', 2.0, 0.46, 0.28, 'glass', 0.78)

# Silence 1: 34.40 -> 36.00 s (gated cleanly below)

# C. Hurricane Scale Contrast & Develop/Push into NOAA Marine Downburst (36.00 -> 41.20 s)
P(HIT['hurrHold'], 'D3', 2.8, 0.34, -0.15, 'upright', 0.85)
P(HIT['hurrHold'], 'A3', 2.6, 0.30, 0.15, 'upright', 0.80)
P(HIT['hurrHold'], 'F4', 2.4, 0.28, 0.05, 'vibraphone_bowed', 0.70, attack=0.4, release=0.6)

# Rising tension through develop front & push (38.80 -> 41.15 s)
Tdev = HIT['develop']
for pitch, inst, pan, v in [
    ('D3', 'cellos', -0.35, 0.36),
    ('A3', 'violas', -0.15, 0.34),
    ('F4', 'violins', 0.25, 0.30),
    ('A4', 'violins', 0.40, 0.26),
]:
    P(Tdev, pitch, HIT['enter'] - Tdev, v, pan, inst, 0.90, attack=1.4, release=0.08)
P(Tdev, 'A5', 2.4, 0.44, 0.28, 'vibraphone_bowed', 0.78, attack=0.3, release=0.3)
for i, n in enumerate(['D4', 'E4', 'F4', 'A4', 'D5']):
    P(HIT['dive2'] + i * b(0.4), n, b(0.9), 0.32 + 0.04 * i, 0.14 * ((i % 2) * 2 - 1), 'upright', 0.90)

# D. SIGNATURE DOWNBURST PHOTOGRAPH SPACE (41.20 -> 52.80 s)
E = HIT['enter']
for p in ['D2', 'A2', 'D3', 'F3', 'A3', 'D4']:
    P(E, p, 3.6, 0.56, 0.0, 'upright', 0.92)
for pitch, inst, pan, v in [
    ('D2', 'contrabass', 0.0,  0.46),
    ('D3', 'cellos',    -0.34, 0.48),
    ('A3', 'violas',    -0.16, 0.44),
    ('F4', 'violins_trem', 0.26, 0.38),
    ('A4', 'violins_trem', 0.42, 0.34),
]:
    P(E, pitch, HIT['rise2'] - E, v, pan, inst, 0.85, attack=0.12, release=0.9)
P(E, 'D6', 2.8, 0.46, 0.22, 'glass', 0.70)
P(E, 'hit', None, 0.30, 0.0, 'sus_cymbal', 0.45)

# Pulsing forensic eighth-note upright ostinato across the 3 downburst physics stages
ost = ['D3', 'A3', 'E4', 'F4', 'A3', 'D4', 'E4', 'A3']
for i in range(26):
    t_n = E + b(1) + i * b(0.5)
    if t_n >= HIT['rise2'] - 0.3:
        break
    v = 0.29 + 0.06 * (1 if t_n >= HIT['vecJet'] else 0)
    P(t_n, ost[i % 8], b(0.85), v, 0.18 * ((i % 2) * 2 - 1), 'upright', 0.88)

# Stage accents: impact (44.40 s) & outflow jet (46.00 s)
P(HIT['vecImpact'], 'D3', 1.8, 0.46, 0.0, 'timpani', 0.55)
P(HIT['vecJet'], 'A5', 2.2, 0.48, -0.24, 'glass', 0.72)
P(HIT['vecJet'], 'D2', 3.4, 0.48, 0.0, 'contrabass', 0.82, attack=0.08, release=0.7)

# Silence 2: 55.20 -> 56.80 s (gated cleanly below)

# E. VERDICT ("NONE ISSUED", 58.80 s) & CLOSING ARCHIVE INDEX (63.20 -> 70.00 s)
V = HIT['verdict']
for p in ['D2', 'D3', 'A3']:
    P(V, p, 3.6, 0.62, 0.0, 'upright', 0.95)
P(V, 'D2', 3.4, 0.48, 0.0, 'contrabass', 0.85, attack=0.05, release=0.9)
P(V, 'D3', 2.4, 0.46, 0.0, 'timpani', 0.52)
P(V, 'D6', 2.8, 0.52, 0.28, 'glass', 0.82)

# Unresolved closing motif over Archive Index & Source Card (hollow D-A open fifth)
for i, n in enumerate(['A4', 'F4', 'E4', 'D4']):
    P(HIT['index'] + i * b(1.0), n, b(2.0), 0.32 - 0.02 * i, 0.16 * ((i % 2) * 2 - 1), 'upright', 0.88)

EC = HIT['endCard']
for p in ['D3', 'A3', 'D4', 'A4']:
    P(EC, p, 4.8, 0.40, 0.0, 'upright', 0.86)
for pitch, inst, pan, v in [
    ('D3', 'cellos', -0.30, 0.36),
    ('A3', 'violas', -0.10, 0.32),
    ('D4', 'violins', 0.22, 0.28),
    ('A4', 'violins', 0.36, 0.24),
]:
    P(EC, pitch, 4.4, v, pan, inst, 0.82, attack=0.35, release=1.2)
P(EC, 'A5', 4.5, 0.42, -0.20, 'vibraphone_bowed', 0.72, attack=0.3, release=1.0)

mus = S.render(EV, dur=DUR + 0.5, master=False)
mus = mus[:N] if len(mus) >= N else np.pad(mus, ((0, N - len(mus)), (0, 0)))
mus = S.room(mus, size=0.52, mix=0.22)

# Clean acoustic gates for Silence 1 (34.40-36.00) and Silence 2 (55.20-56.80)
gate = np.ones(N, dtype=np.float32)
for a, c in [(HIT['hush1'], HIT['hurrHold'] - 0.02), (HIT['hush2'], HIT['verdict'] - 0.02)]:
    gate *= 1.0 - (seg(tt, a, a + 0.14) * (1.0 - seg(tt, c, c + 0.01)))
# Also clean fade-out over the final 0.7 s as the light table dims
gate *= 1.0 - seg(tt, DUR - 0.75, DUR)
music += (mus * gate[:, None]).astype(np.float32)

# ---------------- PROCEDURAL FOLEY ----------------
def glass_tap(v=1.0, pitch=1.0):
    d = 0.5
    x = clack(1.6 * pitch, v)
    x = np.pad(x, (0, int(d * SR) - len(x)))
    ring_ = sum(a * np.sin(2 * np.pi * f * pitch * t_(d)) * env_exp(d, tau)
                for f, a, tau in [(3150, 0.25, 0.09), (5230, 0.15, 0.05), (1870, 0.12, 0.12)])
    return norm(x * 0.8 + ring_ * 0.5) * v

def paper(d=0.45, v=1.0):
    x = bp(noise(d), 1800, 7000) * np.sin(np.pi * np.linspace(0, 1, int(round(d * SR)))) ** 1.5
    return norm(x) * v

def tick(v=1.0):
    d = 0.05
    x = bp(noise(d), 2500, 9000) * env_exp(d, 0.003) + np.sin(2 * np.pi * 2200 * t_(d)) * env_exp(d, 0.006) * 0.4
    return norm(x) * v

def pen(d=0.32, v=1.0):
    x = bp(noise(d), 2400, 6500) * (1 + 0.45 * np.sin(2 * np.pi * 39 * t_(d))) * np.sin(np.pi * np.linspace(0, 1, int(round(d * SR)))) ** 0.6
    return norm(x) * v

def relay_click(v=1.0):
    d = 0.08
    x = hp(noise(d), 900) * env_exp(d, 0.005) + np.sin(2 * np.pi * 780 * t_(d)) * env_exp(d, 0.009) * 0.5
    return norm(x) * v

def swell(d=0.95, v=1.0):
    x = lp(noise(d), 950) * np.linspace(0, 1, int(round(d * SR))) ** 2
    return norm(x) * v

# Loupe drops & lifts
for k in ('drop1', 'drop2'):
    add(foley, glass_tap(1.0), HIT[k] - 0.02, 0.62, 0.08)
for k in ('lift0', 'lift1', 'lift2'):
    add(foley, glass_tap(0.55, 1.18), HIT[k], 0.28, -0.10)
    add(foley, whoosh(0.42, 0.55), HIT[k], 0.24, -0.18)

# Paper sweeps on every lit bulletin / MAIB line & glides
for k in ('lineSea', 'lineStorm', 'lineWind', 'maibAcc', 'maibDown'):
    add(foley, paper(0.95, 0.8), HIT[k], 0.22, 0.22)
for t0 in (3.2, 18.4, 34.8, 54.6, 62.6):
    add(foley, paper(0.75, 0.65), t0, 0.18, -0.25)

# Lens dives, optical develop front, and push riser into NOAA downburst
add(foley, whoosh(0.9, 0.65), HIT['dive1'], 0.30, 0.0)
add(foley, swell(1.0, 0.90), HIT['develop'] - 0.04, 0.38, 0.0)
rd = HIT['enter'] - HIT['dive2']
ns = noise(rd)
ramp = np.linspace(0, 1, len(ns))
riser = (bp(ns, 380, 2200) * 0.62 + hp(ns, 2200) * 0.38) * ramp ** 2.1
add(foley, (norm(riser) * 0.88).astype(np.float32), HIT['dive2'], 0.48, 0.0)

# Reading / annotation ticks
for k in ('pullCast', 'sectorOn', 'ringDown', 'hurrHold'):
    add(foley, glass_tap(0.55, 1.35), HIT[k], 0.26, 0.26)

# Convective downburst physical foley (plunge -> water impact -> tight horizontal outflow jet)
plunge_d = 2.6
plunge_s = lp(brown(plunge_d), 520) * np.sin(np.pi * np.linspace(0, 1, int(round(plunge_d * SR)))) ** 0.8
add(foley, norm(plunge_s) * 0.72, HIT['vecPlunge'], 0.44, -0.10)

imp_thump = thump(0.55, 0.95)
imp_splash = bp(noise(1.1), 700, 3800) * env_exp(1.1, 0.28)
add(foley, norm(imp_thump), HIT['vecImpact'] - 0.02, 0.56, 0.0)
add(foley, norm(imp_splash), HIT['vecImpact'], 0.38, 0.08)

jet_d = 4.2
jet_env = np.linspace(0, 1, int(round(jet_d * SR)))
jet_shape = np.minimum(jet_env / 0.15, 1.0) * np.exp(-np.maximum(0.0, jet_env - 0.2) * 1.4)
jet_s = (bp(noise(jet_d), 350, 2600) * 0.65 + lp(brown(jet_d), 420) * 0.35) * jet_shape
add(foley, norm(jet_s) * 0.85, HIT['vecJet'], 0.46, 0.0)

# Verdict pen stroke + crisp desk stamp thump on NONE ISSUED (58.80 s)
add(foley, pen(0.32, 1.0), HIT['verdict'] - 0.04, 0.42, -0.15)
add(foley, thump(0.38, 0.85), HIT['verdict'], 0.44, 0.05)

# Archive index row ticks & ballast relay click on table dim
for i in range(5):
    add(foley, tick(0.65), HIT['index'] + 0.18 + i * 0.14 + 0.44, 0.22, 0.30)
add(foley, tick(0.80), HIT['index'] + 1.55, 0.26, 0.32)
add(foley, relay_click(0.75), HIT['dimTable'], 0.34, -0.20)

# ---------------- AMBIENCE BEDS (Ballast hum <-> Marine storm air J-cut / L-cut) ----------------
# 100 Hz light-table ballast hum + harmonics + subtle fluorescent diffuser air
hum = sum(a * np.sin(2 * np.pi * f * tt + p)
          for f, a, p in [(100, 0.50, 0), (200, 0.34, 1.0), (300, 0.18, 2.0), (400, 0.10, 3.0), (1200, 0.025, 0.5)])
hum = hum * (1.0 + 0.08 * np.sin(2 * np.pi * 0.65 * tt)) + bp(noise(DUR + 0.5)[:N], 3000, 8000) * 0.045
table_on = (1.0 - 0.72 * seg(tt, HIT['dimTable'], DUR)) * (1.0 - seg(tt, DUR - 0.35, DUR))

# J-cut: marine storm wind enters 0.8 s BEFORE full photo entry (40.40 s); L-cut lingers to 53.80 s
inside = seg(tt, HIT['enter'] - 0.8, HIT['enter'] + 0.25) * (1.0 - seg(tt, HIT['rise2'] + 0.1, HIT['rise2'] + 1.1))
hum_env = table_on * (1.0 - 0.86 * inside)
beds[:, 0] += (hum * hum_env * 0.052).astype(np.float32)
beds[:, 1] += (hum * hum_env * 0.052).astype(np.float32)

# Marine convective wind, rain shaft hiss, and open Mediterranean sea surf inside PLATE-04
wind = lp(brown(DUR + 0.5)[:N], 680) * (0.62 + 0.38 * np.sin(2 * np.pi * 0.21 * tt + 0.8) ** 2)
rain_air = bp(noise(DUR + 0.5)[:N], 900, 4200) * (0.55 + 0.45 * np.sin(2 * np.pi * 0.14 * tt) ** 2)
jet_boost = 1.0 + 0.55 * seg(tt, HIT['vecJet'], HIT['vecJet'] + 1.2)
wb = (norm(wind) * 0.65 + norm(rain_air) * 0.35) * inside * jet_boost
beds[:, 0] += (wb * 0.17).astype(np.float32)
beds[:, 1] += (np.roll(wb, 1050) * 0.17).astype(np.float32)

# ---------------- VOICE (en-US-BrianMultilingualNeural) ----------------
for v in TL['voice']:
    x, sr = sf.read(os.path.join(HERE, 'voice', 'out', v['id'] + '.wav'), dtype='float32')
    if x.ndim > 1:
        x = x.mean(1)
    x = soxr.resample(x, sr, SR)
    x = compress(x / max(1e-6, float(np.abs(x).max())) * 0.90, thr=0.22, ratio=3.0)
    x = hp(x, 70)
    add(voice, x.astype(np.float32), v['t'], 1.0, 0.0)

# ---------------- MIX & MASTERING HEADROOM ----------------
def rms(x):
    return float(np.sqrt(np.mean(x ** 2)) + 1e-12)

vo = voice.mean(1)
win = int(0.28 * SR)
cs = np.cumsum(np.pad((np.abs(vo) > 0.018).astype(np.float64), (win // 2, win - win // 2)))
env = (cs[win:] - cs[:-win]) / win
env = np.clip(env * 3.0, 0.0, 1.0)
duck = 1.0 - 0.46 * env

vr = rms(voice[np.abs(voice).max(1) > 0.01])
mr = rms(music[np.abs(music).max(1) > 0.005])
fr = rms(foley[np.abs(foley).max(1) > 0.008])
br = rms(beds[np.abs(beds).max(1) > 0.002])

music *= (vr / mr) * 10 ** (-11.0 / 20.0)
music *= duck[:, None].astype(np.float32)
foley *= (vr / max(fr, 1e-6)) * 10 ** (-9.5 / 20.0)
beds  *= (vr / max(br, 1e-6)) * 10 ** (-22.0 / 20.0)

# High-pass non-voice buses at 38 Hz to keep sub-bass clean
hpf = butter(4, 38, 'high', fs=SR, output='sos')
for x in (music, foley, beds):
    x[:] = sosfilt(hpf, x, axis=0)

mix = music + foley + beds + voice

# Peak-to-RMS tame (~11.5 dB) so mux.sh two-pass loudnorm hits -14.0 LUFS cleanly under -1.0 dBTP
pk0 = float(np.abs(mix).max())
mix_rms = rms(mix)
ceil = min(pk0, mix_rms * 10 ** (11.5 / 20.0))
mix = np.stack([limit(mix[:, 0], ceil), limit(mix[:, 1], ceil)], axis=1).astype(np.float32)
peak = float(np.abs(mix).max())
mix *= 0.89 / peak

out_wav = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'out', 'mix.wav')
os.makedirs(os.path.join(HERE, 'out', 'stems'), exist_ok=True)
for nm, x in (('music', music), ('foley', foley), ('beds', beds), ('voice', voice)):
    sf.write(os.path.join(HERE, 'out', 'stems', nm + '.wav'), (x / peak * 0.89).astype(np.float32), SR)
sf.write(out_wav, mix.astype(np.float32), SR)

used_insts = sorted({e[1] if isinstance(e, tuple) else e['inst'] for e in EV})
print(f'mix written: {out_wav} ({len(mix)/SR:.2f} s, limiter {20*np.log10(ceil/pk0):.1f} dB, peak {peak:.3f})')
print('--- SAMPLE CREDITS ---')
print('\n'.join(S.credits(used_insts)))
