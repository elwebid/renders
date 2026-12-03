"""Sound & Original Score for Episode 3, Scene 2: "Flight 1282: Nineteen Minutes" (75.0 s).
Reads timeline.json + events.json + voice/wav/*.wav -> writes out/mix.wav (48 kHz stereo).

Layers (following styles/dark-documentary/STYLE.md §7 & DIRECTOR.md §6):
  1. Ambience: ATC radar air -> rising turbofan climb -> explosive cockpit decompression roar (L-cut) ->
     high-altitude descent & cabin alt warning clearing at 39.20 s -> J-cut dusk runway wind ->
     J-cut nocturnal Portland cedar breeze -> austere forensic silence.
  2. Procedural Foley (frame-locked via events.json): PDX radial radar pings, scan-wipe air surges,
     42 Hz decompression blast + armored cockpit door slam, 18 MCP rotary knob clicks + detent lock,
     17:18:05 relief radial ping, Runway 28L main/nose gear touchdown thump & tire chirp, intact plug
     aluminum resonance, 4 forensic bore scan pips, 4 crimson ghost-bolt vanish clicks, final radial echo.
  3. Original Score (100 BPM = 0.60 s/beat, F minor, CC0 VSCO 2 CE + VCSL samples):
     contrabass, cellos, violins/violins_trem, bowed & struck vibraphone, harp, glockenspiel, timpani.
     Two real near-silences: Near-Silence #1 across exact 0.60 s ellipsis pause (59.07-59.67 s) and
     Near-Silence #2 before "They were never installed at all." (66.45-67.40 s).
     Ends on unresolved suspended F-G-C bowed vibraphone fading cleanly to 75.00 s.
  4. Narration (en-US-BrianMultilingualNeural): compressed, balanced ~10 dB above bed with
     smooth ducking + 300 Hz - 4 kHz vocal pocket dip.
"""
import json, os, sys
import numpy as np
import soundfile as sf
import soxr

LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, bp, lp, hp, limit, thump, noise, t_, compress

HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, 'timeline.json'), encoding='utf-8'))
EV_DATA = json.load(open(os.path.join(HERE, 'events.json'), encoding='utf-8'))
DUR = float(TL['dur'])
T = TL['T']
BEAT = float(TL['beat'])  # 0.60 s (100 BPM)
EV = EV_DATA['ev']

N = int(round(DUR * SR))
N_PAD = N + SR * 4
tt = np.arange(N_PAD) / SR
rng = np.random.default_rng(1282)
S.seed(1282)

ev = lambda kind: [e for e in EV if e['type'] == kind]


def st(x, pan=0.0):
    th = (np.clip(pan, -1.0, 1.0) + 1.0) * np.pi / 4.0
    return np.stack([x * np.cos(th), x * np.sin(th)], 1) * 1.414


def place(buf, x2, at, g=1.0):
    i = int(round(at * SR))
    if i >= len(buf) or i + len(x2) <= 0:
        return
    if i < 0:
        x2 = x2[-i:]
        i = 0
    n = min(len(x2), len(buf) - i)
    buf[i:i + n] += x2[:n] * g


def env_pts(pts):
    xs, ys = zip(*pts)
    return np.interp(tt, xs, ys)


amb = np.zeros((N_PAD, 2), dtype=np.float64)
fol = np.zeros((N_PAD, 2), dtype=np.float64)

# ================= 1. AMBIENCE LAYER =================
def wind_bed(seed, lo=70, hi=680):
    r = np.random.default_rng(seed)
    x = lp(hp(r.standard_normal(N_PAD), lo, 2), hi, 2)
    mod = lp(r.standard_normal(N_PAD), 0.35, 1)
    mod = (mod - mod.min()) / (mod.max() - mod.min() + 1e-9)
    x = x * (0.55 + 0.65 * mod ** 1.4)
    return x / (np.abs(x).max() + 1e-9)


wind_lo = np.stack([wind_bed(11, 55, 420), wind_bed(12, 55, 420)], 1)
wind_hi = np.stack([bp(np.random.default_rng(13).standard_normal(N_PAD), 750, 2900, 2),
                    bp(np.random.default_rng(14).standard_normal(N_PAD), 720, 2800, 2)], 1)
wind_hi /= np.abs(wind_hi).max() + 1e-9
hiss_air = np.stack([bp(np.random.default_rng(15).standard_normal(N_PAD), 2600, 7800, 2),
                     bp(np.random.default_rng(16).standard_normal(N_PAD), 2600, 7800, 2)], 1)
hiss_air /= np.abs(hiss_air).max() + 1e-9

# Subtle turbofan climb/approach turbine drone (124 Hz + 248 Hz + 372 Hz filtered softly)
fan_f = env_pts([(0, 118), (T['s2'], 128), (T['s3'], 136), (T['s4'], 126), (T['s6'], 102),
                 (T['s7'] - 0.3, 96), (T['touchdown'], 86), (T['touchdown'] + 0.8, 122), (T['s8'], 70), (DUR, 70)])
fan_ph = 2 * np.pi * np.cumsum(fan_f) / SR
fan_sig = (0.55 * np.sin(fan_ph) + 0.28 * np.sin(2 * fan_ph) + 0.14 * np.sin(3 * fan_ph))
fan_sig = hp(lp(fan_sig, 520, 2), 65, 2)
fan_env = env_pts([
    (0, 0.06), (T['s2'], 0.08), (T['s2'] + 0.5, 0.18), (T['s3'] - 0.1, 0.22),
    (T['s3'] + 0.2, 0.10), (T['s4'], 0.16), (T['s5'], 0.10), (T['s6'], 0.07),
    # J-cut approach spool 0.25 s ahead of S7 Runway 28L wipe!
    (T['s7'] - 0.30, 0.07), (T['s7'] + 0.4, 0.18), (T['touchdown'], 0.22),
    (T['touchdown'] + 0.6, 0.26), (T['s8'] - 0.4, 0.12), (T['s8'] + 0.1, 0.0), (DUR, 0.0),
])
amb += st(fan_sig, 0.0) * fan_env[:, None]

# Decompression cockpit roar & high-altitude slipstream (L-cuts 0.35 s across S3->S4 wipe!)
roar_env = env_pts([
    (0, 0.02), (T['s2'], 0.05), (T['s3'] - 0.05, 0.10),
    (T['blast'], 0.12), (T['blast'] + 0.18, 0.52), (T['s4'], 0.48),
    (T['s4'] + 0.35, 0.34), (T['s5'], 0.24), (T['s6'], 0.20),
    (T['warnClear'], 0.12), (T['s7'], 0.07), (T['touchdown'] + 0.5, 0.14),
    (T['s8'] - 0.25, 0.04), (T['s8'] + 0.1, 0.0), (DUR, 0.0),
])
amb += wind_lo * (roar_env * 0.45)[:, None]
amb += wind_hi * (roar_env * 0.19)[:, None]
amb += hiss_air * (roar_env * 0.075)[:, None]

# Cabin altitude warning horn (authentic subtle intermittent 920 Hz aviation alert pulse — STOPS DEAD at T.warnClear 39.20 s!)
warn_gate = ((tt % 0.60) < 0.22).astype(np.float64)
warn_gate = lp(warn_gate, 28, 1)
warn_tone = (np.sin(2 * np.pi * 920 * tt) + 0.28 * np.sin(2 * np.pi * 1840 * tt)) * warn_gate
warn_env = env_pts([
    (0, 0.0), (T['blast'] + 0.7, 0.0), (T['blast'] + 1.0, 0.026),
    (T['s4'], 0.015), (T['s5'], 0.024), (T['s6'], 0.020),
    (T['warnClear'] - 0.06, 0.020), (T['warnClear'], 0.0), (DUR, 0.0),
])
amb += st(bp(warn_tone, 650, 2600, 2), 0.25) * warn_env[:, None]

# Nocturnal Portland cedar breeze (J-cuts 0.30 s ahead of S8 backyard wipe, drops into Near-Silence #1 at 59.07-59.67 s!)
night_breeze = env_pts([
    (0, 0.0), (T['s8'] - 0.35, 0.0), (T['s8'] + 0.3, 0.09),
    (T['pauseStart'] - 0.15, 0.06), (T['pauseStart'] + 0.05, 0.014),  # Near-Silence #1!
    (T['pauseEnd'], 0.014), (T['s9'] + 0.3, 0.028),
    (T['silence2'] - 0.1, 0.024), (T['silence2'] + 0.1, 0.008),       # Near-Silence #2!
    (T['boltsVanish'], 0.018), (T['fadeEcho'], 0.020), (DUR, 0.0),
])
amb += wind_lo * (night_breeze * 0.45)[:, None]
amb += hiss_air * (night_breeze * 0.06)[:, None]


# ================= 2. PROCEDURAL FOLEY (EVENT-LOCKED) =================
def sonar(f, d=1.8, v=1.0, tau=0.22):
    x = t_(d)
    e = np.minimum(1.0, x / 0.004) * np.exp(-x / tau)
    s = np.sin(2 * np.pi * f * x) * e + 0.22 * np.sin(2 * np.pi * 2 * f * x) * e * np.exp(-x / 0.06)
    out = s.copy()
    for dl, a in [(0.22, 0.30), (0.44, 0.11)]:
        j = int(dl * SR)
        if j < len(s):
            out[j:] += s[:len(s) - j] * a
    return out * v


def surge(d=0.48, v=1.0, lo=1400, hi=6800):
    x = t_(d)
    e = np.minimum(1.0, x / 0.014) * (1.0 - x / d) ** 2.1
    return bp(noise(d), lo, hi, 2) * e * v


PING_FREQS = [698.46, 1046.50, 783.99, 1046.50, 880.00, 1046.50]  # F5, C6, G5, C6, A5, C6
for e in ev('radar_ping'):
    place(fol, st(surge(0.45, 0.7, 1600, 6200), e.get('pan', 0.0)), e['t'], 0.06)
    place(fol, st(sonar(PING_FREQS[e['k'] % len(PING_FREQS)], 1.6, 1.0, 0.19), e.get('pan', 0.0)), e['t'], 0.085)

for e in ev('wipe'):
    lo, hi = (900, 4800) if e.get('dir') == 'tb' else (1800, 7600)
    place(fol, st(surge(0.44, 1.0, lo, hi), 0.0), e['t'] - 0.16, 0.075)

for e in ev('alt_alert'):
    # Crisp twin-tone altitude warning pip at 14,830 ft
    for j, f in enumerate([1046.5, 1396.9]):
        x = t_(0.22)
        pip = np.sin(2 * np.pi * f * x) * np.minimum(1.0, x / 0.004) * np.exp(-x / 0.07)
        place(fol, st(pip, -0.2), e['t'] + j * 0.14, 0.075)

for e in ev('blast'):
    # Explosive decompression blast: deep 42 Hz sub-pressure boom + sudden broadband air burst
    place(fol, st(hp(thump(1.3, 42), 28), 0.0), e['t'], 0.42)
    x = t_(0.95)
    burst = bp(noise(0.95), 140, 4200, 2) * np.minimum(1.0, x / 0.008) * np.exp(-x / 0.26)
    place(fol, st(burst, 0.0), e['t'], 0.34)
    # Oxygen mask compartment release latch clicks right after blast
    for j in range(3):
        c = t_(0.05)
        ck = bp(noise(0.05), 2200, 7500, 2) * np.exp(-c / 0.006)
        place(fol, st(ck, 0.25 + 0.1 * j), e['t'] + 0.28 + j * 0.09, 0.065)

for e in ev('door_slam'):
    # Armored flight-deck door slamming violently into cockpit bulkhead stop
    place(fol, st(hp(thump(0.9, 58), 32), -0.35), e['t'], 0.32)
    c = t_(1.2)
    metal = sum(a * np.sin(2 * np.pi * ff * c) * np.exp(-c / tau)
                for ff, a, tau in [(210, 0.45, 0.30), (540, 0.32, 0.16), (1290, 0.20, 0.08), (2420, 0.10, 0.04)])
    cl = metal + bp(noise(1.2), 700, 4800, 2) * np.exp(-c / 0.016) * 0.75
    place(fol, st(cl, -0.35), e['t'], 0.18)
    # Recoil secondary bounce clank
    place(fol, st(cl * 0.45, -0.30), e['t'] + 0.19, 0.11)

for e in ev('peak_ping'):
    place(fol, st(sonar(1174.7, 2.2, 1.0, 0.28), 0.0), e['t'], 0.085)

for e in ev('mcp_click'):
    # Authentic crisp mechanical rotary detent click for Boeing 737 MCP ALTITUDE knob
    c = t_(0.032)
    tk = (bp(noise(0.032), 2000, 7800, 2) * np.exp(-c / 0.0038)
          + 0.35 * np.sin(2 * np.pi * (2400 + (e['k'] % 3) * 140) * c) * np.exp(-c / 0.0055))
    place(fol, st(tk, 0.05), e['t'], 0.095)

for e in ev('mcp_lock'):
    c = t_(0.12)
    lk = bp(noise(0.12), 1400, 5200, 2) * np.exp(-c / 0.008) + 0.5 * np.sin(2 * np.pi * 1046.5 * c) * np.exp(-c / 0.045)
    place(fol, st(lk, 0.0), e['t'], 0.12)

for e in ev('turn_ping'):
    place(fol, st(sonar(783.99, 2.0, 1.0, 0.26), -0.25), e['t'], 0.08)

for e in ev('warn_clear'):
    # Deep resonant relief radial sonar ping at 17:18:05 (9,050 ft / 10.48 psi)
    place(fol, st(sonar(349.23, 4.2, 1.0, 0.65), 0.0), e['t'], 0.12)
    place(fol, st(sonar(523.25, 3.6, 0.7, 0.50), 0.12), e['t'] + 0.04, 0.075)
    place(fol, st(surge(0.8, 0.8, 800, 4200), 0.0), e['t'], 0.06)

for e in ev('touchdown'):
    # Main-gear touchdown thump + rubber chirp on Runway 28L
    place(fol, st(hp(thump(1.0, 52), 30), 0.0), e['t'], 0.30)
    c = t_(0.35)
    f_ch = 2400 - 1100 * (c / 0.35)
    chirp = bp(noise(0.35), 1400, 4600, 2) * np.minimum(1.0, c / 0.008) * np.exp(-c / 0.085)
    chirp += 0.18 * np.sin(2 * np.pi * np.cumsum(f_ch) / SR) * np.exp(-c / 0.06)
    place(fol, st(chirp, -0.08), e['t'], 0.11)
    place(fol, st(sonar(349.23, 2.6, 0.7, 0.40), 0.0), e['t'] + 0.05, 0.065)

for e in ev('nose_gear'):
    place(fol, st(hp(thump(0.6, 68), 35), 0.05), e['t'], 0.16)

for e in ev('plug_ping'):
    # Hollow aluminum panel metallic ring when night search scan illuminates intact MED door plug
    x = t_(3.2)
    ring = sum(a * np.sin(2 * np.pi * ff * x) * np.exp(-x / tau)
               for ff, a, tau in [(349.23, 0.48, 1.3), (698.46 * 1.006, 0.32, 0.85), (1046.5 * 1.01, 0.18, 0.55), (1760.0, 0.09, 0.30)])
    place(fol, st(ring * np.minimum(1.0, x / 0.003), 0.2), e['t'], 0.11)

for e in ev('bore_pip'):
    # Crisp forensic inspection ticks across the unmarred paint witness rings
    x = t_(0.45)
    pip = np.sin(2 * np.pi * (1396.9 + e['k'] * 175) * x) * np.minimum(1.0, x / 0.003) * np.exp(-x / 0.10)
    ck = bp(noise(0.03), 2600, 7500, 2) * np.exp(-t_(0.03) / 0.004)
    place(fol, st(pip, e.get('pan', 0.0)), e['t'], 0.065)
    place(fol, st(ck, e.get('pan', 0.0)), e['t'], 0.055)

for e in ev('bolt_vanish'):
    # Stark hollow negative-tick as each crimson ghost bolt vanishes into an empty bore
    x = t_(0.35)
    f = 980 * np.exp(-x * 4.5) + 220
    van = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1.0, x / 0.003) * np.exp(-x / 0.085)
    place(fol, st(van, e.get('pan', 0.0)), e['t'], 0.085)

for e in ev('final_ping'):
    # Deep resonant closing forensic echo across the unbolted plug frame
    place(fol, st(sonar(174.61, 4.6, 1.0, 1.15), 0.0), e['t'], 0.13)
    place(fol, st(sonar(349.23, 4.2, 0.7, 0.85), 0.0), e['t'] + 0.03, 0.08)


# ================= 3. ORIGINAL SCORE (100 BPM, F MINOR, CC0 SAMPLES) =================
sc = []
add = lambda t, inst, pitch, dur, vel, pan=0.0, gain=0.25, **kw: sc.append(
    dict(t=t, inst=inst, pitch=pitch, dur=dur, vel=vel, pan=pan, gain=gain, **kw)
)

# --- Act I (0.0 - 12.4 s): Live PDX Radar Departure & Climb to 14,830 ft ---
add(0.10, 'contrabass', 'F2', 12.0, 0.46, 0.0, 0.28, attack=0.6)
add(0.60, 'cellos', 'C3', 7.0, 0.40, -0.25, 0.22, attack=1.0)
# Rhythmic muted vibraphone radar pulse (8th notes = 0.30 s, F minor motif)
for j in range(24):
    p = ['F4', 'C5', 'Ab4', 'C5', 'G4', 'C5', 'Ab4', 'Bb4'][j % 8]
    add(0.30 + j * (BEAT / 2), 'vibraphone', p, 0.38, 0.24 + 0.08 * (j % 4 == 0),
        0.28 * ((j % 2) * 2 - 1), 0.085)
# Climb tension (S2: 7.6 - 12.4 s)
add(T['s2'], 'cellos', 'F3', 2.4, 0.48, -0.2, 0.25, attack=0.6)
add(T['s2'] + 2.2, 'cellos', 'G3', 2.4, 0.52, 0.2, 0.27, attack=0.5)
add(T['warnPlug'], 'violins_trem', 'Ab5', 2.3, 0.35, 0.3, 0.075, attack=0.8)

# --- Act II (12.4 - 34.4 s): Decompression Blast, Peak 16,320 ft & MCP Dive ---
add(T['blast'], 'timpani', 'F2', 2.8, 0.92, 0.0, 0.52)
add(T['blast'] + 0.05, 'contrabass', 'F2', 6.2, 0.58, 0.0, 0.32, attack=0.15)
add(T['blast'] + 0.15, 'cellos', 'Gb2', 5.8, 0.55, -0.25, 0.28, attack=0.25)
add(T['blast'] + 0.20, 'violins_trem', 'Gb5', 5.8, 0.42, 0.35, 0.085, attack=0.35)
add(T['blast'] + 0.20, 'violins_trem', 'C6', 5.8, 0.38, -0.35, 0.075, attack=0.50)

# S4 + S5 (18.6 - 34.4 s): Urgent descending emergency ostinato (Db4 -> C4 -> Bb3 -> Ab3 -> G3)
add(T['s4'], 'contrabass', 'F2', 15.6, 0.50, 0.0, 0.28, attack=0.8)
add(T['s4'], 'cellos', 'Db3', 3.6, 0.48, -0.2, 0.26, attack=0.5)
add(T['peakHit'], 'timpani', 'C2', 2.2, 0.65, 0.0, 0.36)
add(T['peakHit'], 'cellos', 'C3', 3.8, 0.50, 0.2, 0.26, attack=0.4)
add(T['s5'], 'cellos', 'Bb2', 4.2, 0.50, -0.2, 0.26, attack=0.5)
add(T['s5'] + 4.0, 'cellos', 'Ab2', 4.6, 0.48, 0.2, 0.24, attack=0.6)
# Driving vibraphone pulse racing down to 10,000 ft
nb_dive = int((T['s6'] - T['s4']) / (BEAT / 2))
for j in range(nb_dive):
    p = ['Db5', 'C5', 'Ab4', 'F4', 'C5', 'Bb4', 'Ab4', 'G4'][j % 8]
    add(T['s4'] + j * (BEAT / 2), 'vibraphone', p, 0.35, 0.22 + 0.14 * (j / max(1, nb_dive)),
        0.30 * ((j % 2) * 2 - 1), 0.08 + 0.04 * (j / max(1, nb_dive)))

# --- Act III (34.4 - 53.6 s): Return Turn North, 17:18:05 Relief Bloom & Runway 28L Touchdown ---
add(T['s6'], 'contrabass', 'F2', 8.8, 0.44, 0.0, 0.25, attack=0.9)
add(T['s6'], 'vibraphone_bowed', 'C4', 4.6, 0.42, -0.3, 0.28, attack=0.9)
add(T['s6'] + 0.4, 'cellos', 'G3', 4.2, 0.42, 0.25, 0.22, attack=1.0)
# 17:18:05 PST Cabin Altitude Warning Clears (39.20 s): spacious calm F-C-G relief bloom!
wc = T['warnClear']
for p, pan, g_val in [('F4', -0.3, 0.36), ('C5', 0.0, 0.32), ('G4', 0.3, 0.30)]:
    add(wc, 'vibraphone_bowed', p, 4.4, 0.50, pan, g_val, attack=0.18)
for j, p in enumerate(['F4', 'C5', 'G5', 'C6']):
    add(wc + j * 0.08, 'harp', p, 3.0, 0.44, -0.35 + 0.23 * j, 0.17)
add(wc + 0.15, 'glockenspiel', 'C6', 2.4, 0.32, 0.2, 0.10)

# S7 Runway 28L Touchdown (43.2 - 53.6 s): grounded warm low strings settling safely
add(T['s7'], 'contrabass', 'F2', 9.6, 0.44, 0.0, 0.25, attack=1.0)
add(T['s7'], 'cellos', 'C3', 5.2, 0.42, -0.2, 0.22, attack=1.0)
add(T['touchdown'], 'timpani', 'F2', 2.4, 0.52, 0.0, 0.28)
add(T['touchdown'], 'cellos', 'Ab3', 4.6, 0.42, 0.2, 0.22, attack=0.5)
add(T['touchdown'] + 0.1, 'vibraphone_bowed', 'F4', 4.6, 0.40, -0.25, 0.24, attack=0.4)
add(T['touchdown'] + 0.15, 'glockenspiel', 'F6', 2.2, 0.26, 0.25, 0.09)

# --- Act IV (53.6 - 75.0 s): Nocturnal Backyard -> Near-Silence #1 -> Forensic Paint -> Near-Silence #2 -> Unresolved Paradox ---
# S8 Backyard (53.6 - 58.6 s): minimal solitary bowed vibraphone C4, STOPPING BEFORE 59.07 s for Near-Silence #1!
add(T['s8'] + 0.4, 'vibraphone_bowed', 'C4', 3.8, 0.36, -0.2, 0.22, attack=1.0, release=0.5)
add(T['plugReveal'], 'harp', 'F4', 2.4, 0.38, 0.25, 0.14)
# (58.8 - 59.7 s: TRUE NEAR-SILENCE #1 across the exact 0.60 s ellipsis pause at "backyard..."!)

# S9a Forensic Paint Inspection (59.7 - 66.2 s): stark cold contrabass + crystalline bore glockenspiel pings
add(T['s9'] + 0.1, 'contrabass', 'F2', 6.0, 0.42, 0.0, 0.25, attack=0.8, release=0.4)
for i, p in enumerate(['F6', 'C7', 'G6', 'Ab6']):
    add(60.6 + i * 1.15, 'glockenspiel', p, 1.6, 0.28, -0.35 + i * 0.23, 0.095)
add(62.2, 'vibraphone_bowed', 'G4', 3.6, 0.36, 0.25, 0.22, attack=0.8, release=0.4)
# (66.45 - 67.40 s: TRUE NEAR-SILENCE #2 right before "They were never installed at all."!)

# S9b Four Missing Bolts & Unresolved 153-Flight Paradox (67.4 - 75.0 s):
# Stark dark low impact on "never installed", then suspended unresolved F-G-C bowed vibraphone fading out cleanly
bv = T['boltsVanish']
add(bv, 'timpani', 'F2', 2.6, 0.58, 0.0, 0.30)
add(bv, 'contrabass', 'F2', 6.8, 0.48, 0.0, 0.28, attack=0.25, release=1.0)
add(bv + 0.2, 'cellos', 'C3', 6.2, 0.40, -0.25, 0.20, attack=0.8, release=1.0)
# Suspended open F-G-C chord (NO major third — hangs as an eerie unresolved mystery!)
add(T['pullBack'], 'vibraphone_bowed', 'F4', 4.3, 0.42, -0.30, 0.26, attack=0.7, release=1.1)
add(T['pullBack'] + 0.1, 'vibraphone_bowed', 'C5', 4.2, 0.40, 0.25, 0.24, attack=0.8, release=1.1)
add(T['pullBack'] + 0.2, 'vibraphone_bowed', 'G5', 4.0, 0.34, 0.05, 0.18, attack=1.0, release=1.1)
add(T['finalPing'] + 0.3, 'harp', 'G4', 3.4, 0.34, -0.2, 0.13)
add(T['finalPing'] + 1.1, 'glockenspiel', 'G6', 2.2, 0.24, 0.3, 0.075)

mus = S.render(sc, dur=N_PAD / SR, master=False)[:N_PAD]
mus = S.room(mus.astype(np.float32), size=0.72, mix=0.30).astype(np.float64)
# Gentle sub cleanup so bass stays clean on small speakers (TECHNIQUE.md §5)
mus = np.stack([hp(mus[:, 0], 34, 2), hp(mus[:, 1], 34, 2)], 1)


# ================= 4. NARRATION (en-US-BrianMultilingualNeural) =================
vo = np.zeros((N_PAD, 2), dtype=np.float64)
voenv = np.zeros(N_PAD, dtype=np.float64)

for e in ev('vo'):
    wav_path = os.path.join(HERE, 'voice', 'wav', f"{e['id']}.wav")
    x, sr = sf.read(wav_path)
    if x.ndim > 1:
        x = x.mean(1)
    if sr != SR:
        x = soxr.resample(x, sr, SR)
    x = hp(x, 82, 2)
    x = compress(x / (np.abs(x).max() + 1e-9) * 0.82, thr=0.18, ratio=3.0)
    place(vo, st(x, 0.0), e['t'], 1.0)
    i0 = int(round(e['t'] * SR))
    voenv[i0:min(N_PAD, i0 + len(x))] = 1.0

win = int(0.24 * SR)
voenv = np.convolve(voenv, np.ones(win) / win, 'same')


# ================= 5. BALANCE, DUCKING & VOCAL POCKET =================
def rms(x, mask=None):
    x = x.mean(1) if x.ndim > 1 else x
    if mask is not None:
        x = x[mask]
    return float(np.sqrt((x ** 2).mean() + 1e-12))


on = voenv[:N] > 0.5
bed = mus + 0.68 * amb

# Calibrate bed so voice sits ~10 dB above bed while speaking (TECHNIQUE.md §4)
target_bed_rms = rms(vo[:N], on) / (10 ** (10.0 / 20.0))
bed_scale = target_bed_rms / (rms(bed[:N], on) + 1e-9) * 1.55
bed = bed * bed_scale
fol = fol * bed_scale * 0.92

# Extra gentle lift during pure visual telemetry sequence (34.7 - 42.8 s) where no voice speaks
no_vo_swell = env_pts([(0, 1.0), (34.5, 1.0), (35.4, 1.25), (42.2, 1.25), (42.9, 1.0), (DUR, 1.0)])
bed *= no_vo_swell[:, None]

# Smooth voice ducking + 300 Hz - 4 kHz midrange pocket dip under narration
duck = 1.0 - 0.44 * voenv
mid_dip = np.stack([bp(bed[:, i], 300, 4000, 2) for i in range(2)], 1)
bed_ducked = (bed - (0.48 * voenv)[:, None] * mid_dip) * duck[:, None]

non_vo = bed_ducked + fol * (1.0 - 0.28 * voenv)[:, None]
non_vo = 0.88 * non_vo + 0.12 * S.room(non_vo.astype(np.float32), size=0.45, mix=1.0)
mix = non_vo + vo

# Trim cleanly to exact film duration (75.00 s) with gentle final tail fade
out = mix[:N].copy()
fade_n = int(1.35 * SR)
out[-fade_n:] *= (np.linspace(1.0, 0.0, fade_n) ** 1.8)[:, None]

# Safe headroom peak scale before mux.sh two-pass loudnorm (-14 LUFS)
out /= np.abs(out).max() + 1e-9
out *= 0.55
out = np.stack([limit(out[:, 0], 0.90), limit(out[:, 1], 0.90)], 1)

os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
out_wav = os.path.join(HERE, 'out', 'mix.wav')
sf.write(out_wav, out.astype(np.float32), SR)

vr = rms(vo[:N], on)
br = rms(bed_ducked[:N], on)
v_over_b = 20 * np.log10(vr / (br + 1e-12))

# Measure near-silences to verify both real quiet moments exist!
ns1 = 20 * np.log10(rms(out[int(59.10 * SR):int(59.62 * SR)]) + 1e-12)
ns2 = 20 * np.log10(rms(out[int(66.55 * SR):int(67.32 * SR)]) + 1e-12)
print(f"mix.wav {len(out)/SR:.2f} s · voice over bed: {v_over_b:.1f} dB · NS1={ns1:.1f} dBFS · NS2={ns2:.1f} dBFS")
