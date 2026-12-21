#!/usr/bin/env python3
"""Master scene & timeline generator for ep05-scene-01 (45.000 s, 1920x1080, 24 fps).
Engineering Briefing Board — Four Closed Reports, Three Shared Flaws.

Generates:
  - scenes/film.json   (deterministic board world, camera path, blueprint plate, elements, events, subs)
  - audio/cues.json    (single-line English subtitle cues for subtitles_en.srt)

All visual hit events lock strictly to a 128 BPM grid (beat B = 0.46875 s; 16th = 0.1171875 s;
24 bars = 45.0000 s) and verified en-US-BrianMultilingualNeural durations in audio/vo/dur.json.
"""
import json, math, os

HERE = os.path.dirname(os.path.abspath(__file__))
FILM = os.path.dirname(HERE)
OBJ = os.path.join(FILM, 'kit', 'objects')
VO = json.load(open(os.path.join(FILM, 'audio', 'vo', 'dur.json')))
meta = lambda i: json.load(open(os.path.join(OBJ, i + '.json')))

# ================================================================= 1. GRID & TIMELINE (128 BPM, 24 bars = 45.000 s)
BPM = 128
B = 60.0 / BPM                 # 0.46875 s per beat (bar = 1.875 s, 16th = 0.1171875 s)
bt = lambda n: round(n * B, 4)
DUR = 45.000

# Voiceover placements (exact measured Brian +10% durations in audio/vo/dur.json)
# Retention rule: start narration at 0.200 s, exact 0.600 s pause at "..."
T_V01 = 0.200
T_V02 = round(T_V01 + VO['v01'] + 0.600, 4)    # 0.200 + 9.115 + 0.600 = 9.915 s
VO_T = {
    'v01': T_V01,     # 0.200 ->  9.315 s
    'v02': T_V02,     # 9.915 -> 15.889 s (ends cleanly before Silence #1 at 15.9375 s!)
    'v03': 17.050,    # 17.050 -> 23.015 s
    'v04': 23.900,    # 23.900 -> 29.954 s (ends cleanly before Silence #2 at 31.8750 s!)
    'v05': 33.400,    # 33.400 -> 38.399 s
}

# Visual beats (all locked to 128 BPM 16th-note grid = 0.1171875 s)
T_HOOK      = bt(0.5)          #  0.2344 s: 4 crimson fault lines snap into Central Red Warning Node
T_LOCK      = bt(20.0)         #  9.3750 s: unified 4-line convergence shockwave at "..." pause

# Upper-Center Synthesis Bay
T_RULER     = bt(22.0)         # 10.3125 s: brushed steel ruler drops horizontally
T_ERASE     = bt(26.0)         # 12.1875 s: felt eraser wipes ISOLATED ACCIDENTS to 8% ghost (L-cut)
T_STRK_N    = bt(27.0)         # 12.6563 s: red strike slashes NOTHING IN COMMON
T_RAIL      = bt(27.5)         # 12.8906 s: graphite synthesis rail draws
T_MAGS      = [bt(28.0), bt(29.0), bt(30.0)]   # 13.1250, 13.5938, 14.0625 s (3 countable magnets!)
T_STAMP_3F  = bt(31.0)         # 14.5313 s: red stamp 3 SHARED FLAWS slams ("exact same three reasons")

# Silence #1 (0.9375 s pure room tone)
T_SIL1      = [bt(34.0), bt(36.0)]             # 15.9375 -> 16.8750 s

# Horizontal Blue Timeline Datum & 4 Report Bays
T_TL_ZIP    = bt(36.0)         # 16.8750 s: first sound after Silence #1! Blue JUN 2025 -> NOV 2026 zips

# Pair 1: Bay 1 (AIR-25-04) & Bay 2 (MIR-25-36)
T_B1_LAND1  = bt(40.0)         # 18.7500 s: asa1282_cabin
T_B1_LAND2  = bt(41.0)         # 19.2188 s: asa1282_plug
T_B2_LAND1  = bt(44.0)         # 20.6250 s: hull_cutout
T_B2_LAND2  = bt(46.0)         # 21.5625 s: cf_debris
T_B1_STAMP  = bt(45.0)         # 21.0938 s: CLOSED (AIR-25-04)
T_B2_STAMP  = bt(49.0)         # 22.9688 s: CLOSED (MIR-25-36)

# Pair 2: Bay 3 (MIR-25-40) & Bay 4 (MAIB 22/2026) — preceded by J-cut ship horn
T_J_HORN    = bt(56.0)         # 26.2500 s: J-cut distant ship horn / channel swell
T_B3_LAND1  = bt(59.0)         # 27.6563 s: wreck_print
T_B3_LAND2  = bt(60.0)         # 28.1250 s: keybridge
T_B4_LAND1  = bt(61.0)         # 28.5938 s: superyacht_cutout
T_B4_LAND2  = bt(62.0)         # 29.0625 s: print_downburst
T_B3_STAMP  = bt(62.0)         # 29.0625 s: CLOSED (MIR-25-40)
T_B4_STAMP  = bt(64.0)         # 30.0000 s: CLOSED (MAIB 22/2026)

# Silence #2 (1.4063 s pure room tone)
T_SIL2      = [bt(68.0), bt(71.0)]             # 31.8750 -> 33.2813 s

# Flaw 01 Return
T_STAMP_F01 = bt(71.0)         # 33.2813 s: first sound after Silence #2! FLAW 01 PRE-DELIVERY
T_RING_01   = bt(72.0)         # 33.7500 s: hand-drawn red ring circles magnet 01

# Signature Whole-Wall Reveal
T_REVEAL    = bt(80.0)         # 37.5000 s: diagonal pull-back to complete 6,400 x 3,600 wall
T_LEADER    = bt(81.5)         # 38.2031 s: converging leader into verdict
T_VERDICT1  = bt(82.0)         # 38.4375 s: "4" (red)
T_VERDICT2  = bt(82.5)         # 38.6719 s: "REPORTS"
T_VERDICT3  = bt(83.5)         # 39.1406 s: "3" (red)
T_VERDICT4  = bt(84.0)         # 39.3750 s: "SHARED FLAWS"

# ================================================================= 2. WORLD GEOMETRY (6400 x 3600)
BW, BH = 6400, 3600
RIGHT_ZONE = [4360, 0, BW, 1540]     # Top-right reveal bay: strictly 0.0% in frame before T_REVEAL!

E, EV = [], []
def el(**k):
    E.append(k)
    return k

def ev(t, type, **k):
    EV.append(dict(t=round(t, 4), type=type, **k))
    return t


class Cam:
    def __init__(s, x, y, z, roll=0):
        s.base = dict(x=x, y=y, z=z, roll=roll)
        s.cur = dict(x=x, y=y, lz=math.log(z), roll=roll)
        s.moves = []
        s.shakes = []

    def to(s, t, d, x=None, y=None, z=None, roll=None, a=2, b=2):
        m = dict(t=round(t, 4), d=round(d, 4), a=a, b=b)
        if x is not None:
            m['dx'] = round(x - s.cur['x'], 2)
            s.cur['x'] = x
        if y is not None:
            m['dy'] = round(y - s.cur['y'], 2)
            s.cur['y'] = y
        if z is not None:
            m['dl'] = round(math.log(z) - s.cur['lz'], 6)
            s.cur['lz'] = math.log(z)
        if roll is not None:
            m['dr'] = round(roll - s.cur['roll'], 4)
            s.cur['roll'] = roll
        s.moves.append(m)
        return t + d

    def shake(s, t, amp=6, f=9, k=7, dir=(0, 1), roll=0):
        s.shakes.append(dict(t=round(t, 4), amp=amp, f=f, k=k, dir=list(dir), roll=roll))

    def json(s):
        return dict(x=s.base['x'], y=s.base['y'], z=s.base['z'], roll=s.base['roll'],
                    moves=s.moves, shakes=s.shakes)


# Helper: pin 2 magnets near top edge of a photo print
def pin_pair(prefix, cx, cy, w, h, land_t, r=19, color='graphite'):
    for j, fx in enumerate((-0.38, 0.38)):
        pt_t = round(land_t + bt(0.5) + bt(0.25) * j, 4)
        el(type='magnet', id=f'{prefix}_m{j}',
           xy=[round(cx + fx * w, 1), round(cy - h / 2 + 22, 1)],
           r=r, color=color, z=19,
           arrive=dict(t=round(pt_t - 0.05, 4), kind='snap', d=0.25, lift=65))
        ev(pt_t, 'pin', v=0.58)


# ================================================================= 3. TOP-LEFT BAY: 2x2 CYAN WIREFRAME BLUEPRINT PLATE
# Pinned plate matching thumbnail exactly on Frame 1 (t = 0.000 s)!
# Spoken quadrant pulse times locked to exact Whisper word timestamps in v01 (start = 0.200 s):
#   superyacht (0.44) -> 0.64 s | cargo ship (2.84) -> 3.04 s | Boeing 737 (4.66) -> 4.86 s | submersible (7.08) -> 7.28 s
BP_X, BP_Y, BP_W, BP_H = 1180, 740, 2060, 1158
BP_PULSES = [
    dict(q=0, t=round(T_V01 + 0.44, 3)),   # Bayesian
    dict(q=1, t=round(T_V01 + 2.84, 3)),   # Dali / Key Bridge
    dict(q=2, t=round(T_V01 + 4.66, 3)),   # Flight 1282
    dict(q=3, t=round(T_V01 + 7.08, 3)),   # Titan
]
el(type='blueprint', id='bp_plate', xy=[BP_X, BP_Y], w=BP_W, h=BP_H, z=9, rot=0,
   snapT=T_HOOK, lockT=T_LOCK, pulses=BP_PULSES)
for j, (mx, my, mc) in enumerate([
    (BP_X - BP_W / 2 + 32, BP_Y - BP_H / 2 + 32, 'graphite'),
    (BP_X + BP_W / 2 - 32, BP_Y - BP_H / 2 + 32, 'red'),
    (BP_X - BP_W / 2 + 32, BP_Y + BP_H / 2 - 32, 'graphite'),
    (BP_X + BP_W / 2 - 32, BP_Y + BP_H / 2 - 32, 'graphite'),
]):
    el(type='magnet', id=f'bp_m{j}', xy=[round(mx, 1), round(my, 1)], r=22, color=mc, z=18)

ev(0.0, 'fault_zip', d=T_HOOK, v=1.0)
ev(T_HOOK, 'hook', v=1.0)
ev(T_HOOK, 'fault_lock', v=1.0)
for p in BP_PULSES:
    ev(p['t'], 'bp_pulse', q=p['q'], v=0.8)
ev(T_LOCK, 'bp_converge', v=1.0)


# ================================================================= 4. UPPER-CENTER SYNTHESIS BAY (x = 2400..4260)
# Brushed steel ruler separating upper bays from the 4-report chronological timeline
el(type='ruler', id='ruler_datum', **{'from': [200, 1495], 'to': [4240, 1495]}, xy=[0, 0], w=80, z=9, inset=80,
   arrive=dict(t=round(T_RULER - 0.28 * 0.95, 4), kind='drop', d=0.28, lift=320, spin=0.8, land=0.95))
ev(T_RULER, 'ruler', v=1.0)

# Rejected theory wiped to 8% ghost by felt eraser (native move: Erase to a ghost!)
el(type='ink', kind='write', id='w_isolated', text='ISOLATED ACCIDENTS', xy=[2470, 355], size=74, color='graphite',
   t=9.35, d=0.68, erase=dict(t=T_ERASE, d=0.72, ghost=0.08))
ev(9.35, 'ink', d=0.68, kind='write', v=0.75)
ev(T_ERASE, 'erase', d=0.72, v=0.95)

# NOTHING IN COMMON tag slashed red
el(type='tag', id='tag_nothing', text='NOTHING IN COMMON', xy=[2535, 515], size=56, rot=-0.8, magnetColor='graphite',
   arrive=dict(t=bt(22.75), kind='swing', d=0.65, amp=9),
   strike=dict(t=T_STRK_N, d=0.28, color='red'))
ev(bt(22.75), 'tag', v=0.75)
ev(T_STRK_N, 'strike', v=1.0)

# Synthesis rail & 3 countable flaw magnets (01 = red, 02 & 03 open cliffhanger slots!)
el(type='ink', kind='line', id='synth_rail', points=[[2520, 815], [4120, 815]], lw=11, color='graphite',
   t=T_RAIL, d=0.55, ea=1.5, eb=2.4)
ev(T_RAIL, 'ink', d=0.55, kind='line', v=0.75)

for k in range(3):
    rx = 2780 + k * 540
    mt = T_MAGS[k]
    el(type='magnet', id=f'flaw_m{k}', xy=[rx, 815], r=30, color='red' if k == 0 else 'graphite', z=18,
       arrive=dict(t=round(mt - 0.05, 4), kind='snap', d=0.26, lift=80))
    ev(mt, 'pier', n=k)
    el(type='ink', kind='write', id=f'flaw_n{k}', text=f'0{k+1}', xy=[rx, 712], size=68,
       color='red' if k == 0 else 'blue', align='center', t=round(mt + 0.04, 4), d=0.28)
    el(type='ink', kind='write', id=f'flaw_l{k}', text=f'REASON 0{k+1}', xy=[rx, 948], size=54,
       color='graphite', align='center', t=round(mt + 0.16, 4), d=0.45)
    ev(mt + 0.08, 'ink', d=0.45, kind='write', v=0.72)

# Red rubber stamp: 3 SHARED FLAWS
el(type='stamp', id='stamp_3flaws', text='3 SHARED\nFLAWS', xy=[3865, 425], size=64, rot=-4.5, t=T_STAMP_3F, seed=29)
ev(T_STAMP_3F, 'stamp', v=1.0)

# Beat 6 return (after Silence #2): red ring on 01 + SHIPYARD & FACTORY + FLAW 01 PRE-DELIVERY stamp
el(type='ink', kind='ring', id='ring_01', c=[2780, 815], r=[68, 56], lw=10, color='red', t=T_RING_01, d=0.65)
ev(T_RING_01, 'ink', d=0.65, kind='line', v=0.88)
el(type='ink', kind='write', id='w_f01_a', text='SHIPYARD & FACTORY', xy=[2510, 1085], size=66, color='blue',
   t=bt(74.0), d=0.78)
el(type='ink', kind='write', id='w_f01_b', text='BEFORE DELIVERY', xy=[2510, 1175], size=54, color='graphite',
   t=bt(75.75), d=0.62)
ev(bt(74.0), 'ink', d=0.78, kind='write', v=0.82)
ev(bt(75.75), 'ink', d=0.62, kind='write', v=0.75)

el(type='stamp', id='stamp_f01', text='FLAW 01\nPRE-DELIVERY', xy=[3845, 1110], size=56, rot=-4.0, t=T_STAMP_F01, seed=61)
ev(T_STAMP_F01, 'stamp', v=1.0)


# ================================================================= 5. HORIZONTAL TIMELINE & 4 REPORT BAYS (y = 1630..3210)
# Blue timeline dimension arrow JUN 2025 -> NOV 2026
el(type='ink', kind='dim', id='timeline_dim', **{'from': [220, 1630], 'to': [6180, 1630]},
   lw=11, color='blue', t=T_TL_ZIP, d=bt(3.0), ea=1.4, eb=2.5)
ev(T_TL_ZIP, 'dimzip', d=bt(3.0), v=1.0)
ev(T_TL_ZIP + bt(3.0), 'arrow', v=1.0)

# Vertical dashed blue projection dividers partitioning the 4 chronological bays
for idx, dx in enumerate((1670, 3190, 4710)):
    el(type='ink', kind='line', id=f'bay_div{idx}', points=[[dx, 1630], [dx, 3260]],
       lw=7, color='blue', alpha=0.68, dash=[24, 18], t=round(T_TL_ZIP + 0.25 + idx * 0.22, 4), d=0.75)
for k in range(6):
    ev(T_TL_ZIP + 0.25 + k * bt(0.5), 'tick', v=0.48 - k * 0.03)

# --- BAY 1 (180..1640): NTSB AIR-25-04 · JUN 2025 (Flight 1282)
el(type='tag', id='tag_b1', text='NTSB AIR-25-04', xy=[265, 1805], size=54, rot=-0.7, magnetColor='graphite',
   arrive=dict(t=bt(38.0), kind='swing', d=0.68, amp=9))
ev(bt(38.0), 'tag', v=0.8)
el(type='ink', kind='write', id='b1_date', text='JUN 2025', xy=[1185, 1825], size=62, color='blue', t=bt(39.0), d=0.52)
ev(bt(39.0), 'ink', d=0.52, kind='write', v=0.72)

m_c = meta('asa1282_cabin'); cw, ch = 640, 640 * m_c['h'] / m_c['w']
el(type='print', id='asa1282_cabin', src='asa1282_cabin', xy=[565, 2235], w=cw, z=9, rot=-1.2,
   arrive=dict(t=round(T_B1_LAND1 - 0.36 * 0.82, 4), kind='drop', d=0.36, lift=230, spin=1.2, land=0.82))
ev(T_B1_LAND1, 'land', size='mid', v=0.88)
pin_pair('b1c', 565, 2235, cw, ch, T_B1_LAND1)

m_p = meta('asa1282_plug'); pw, ph = 600, 600 * m_p['h'] / m_p['w']
el(type='print', id='asa1282_plug', src='asa1282_plug', xy=[1255, 2270], w=pw, z=9, rot=1.1,
   arrive=dict(t=round(T_B1_LAND2 - 0.36 * 0.82, 4), kind='drop', d=0.36, lift=230, spin=-1.1, land=0.82))
ev(T_B1_LAND2, 'land', size='mid', v=0.88)
pin_pair('b1p', 1255, 2270, pw, ph, T_B1_LAND2)

el(type='ink', kind='write', id='b1_t1', text='FLIGHT 1282 · 737-9', xy=[235, 2730], size=60, color='graphite', t=bt(42.0), d=0.65)
el(type='ink', kind='write', id='b1_t2', text='4 MISSING BOLTS', xy=[235, 2845], size=56, color='blue', t=bt(43.25), d=0.58)
ev(bt(42.0), 'ink', d=0.65, kind='write', v=0.72)
el(type='stamp', id='stamp_b1', text='CLOSED', xy=[1325, 2990], size=62, rot=-5.0, t=T_B1_STAMP, seed=11)
ev(T_B1_STAMP, 'stamp', v=0.92)

# --- BAY 2 (1700..3160): NTSB MIR-25-36 · OCT 2025 (OceanGate Titan)
el(type='tag', id='tag_b2', text='NTSB MIR-25-36', xy=[1785, 1805], size=54, rot=0.6, magnetColor='graphite',
   arrive=dict(t=bt(42.0), kind='swing', d=0.68, amp=9))
ev(bt(42.0), 'tag', v=0.8)
el(type='ink', kind='write', id='b2_date', text='OCT 2025', xy=[2710, 1825], size=62, color='blue', t=bt(43.0), d=0.52)
ev(bt(43.0), 'ink', d=0.52, kind='write', v=0.72)

m_h = meta('hull_cutout'); hw, hh = 470, 470 * m_h['h'] / m_h['w']
el(type='print', id='hull_cutout', src='hull_cutout', xy=[2035, 2260], w=hw, z=9, rot=-0.8,
   arrive=dict(t=round(T_B2_LAND1 - 0.36 * 0.82, 4), kind='drop', d=0.36, lift=230, spin=1.0, land=0.82))
ev(T_B2_LAND1, 'land', size='mid', v=0.88)
for j, (mx, my, mc) in enumerate([(2052, 2022, 'graphite'), (2048, 2498, 'red')]):
    pt_t = round(T_B2_LAND1 + bt(0.5) + bt(0.25) * j, 4)
    el(type='magnet', id=f'b2h_m{j}', xy=[mx, my], r=18, color=mc, z=19,
       arrive=dict(t=round(pt_t - 0.05, 4), kind='snap', d=0.25, lift=65))
    ev(pt_t, 'pin', v=0.58)

m_cf = meta('cf_debris'); fw, fh = 670, 670 * m_cf['h'] / m_cf['w']
el(type='print', id='cf_debris', src='cf_debris', xy=[2745, 2235], w=fw, z=9, rot=1.2,
   arrive=dict(t=round(T_B2_LAND2 - 0.36 * 0.82, 4), kind='drop', d=0.36, lift=230, spin=-1.2, land=0.82))
ev(T_B2_LAND2, 'land', size='mid', v=0.88)
pin_pair('b2c', 2745, 2235, fw, fh, T_B2_LAND2)

el(type='ink', kind='write', id='b2_t1', text='OCEANGATE TITAN', xy=[1765, 2730], size=60, color='graphite', t=bt(46.75), d=0.62)
el(type='ink', kind='write', id='b2_t2', text='COMPOSITE HULL', xy=[1765, 2845], size=56, color='blue', t=bt(47.75), d=0.58)
ev(bt(46.75), 'ink', d=0.62, kind='write', v=0.72)
el(type='stamp', id='stamp_b2', text='CLOSED', xy=[2845, 2990], size=62, rot=-4.5, t=T_B2_STAMP, seed=23)
ev(T_B2_STAMP, 'stamp', v=0.92)

# --- J-cut ship horn preceding glide into maritime Bays 3 & 4
ev(T_J_HORN, 'ship_horn', d=2.8, v=0.72)

# --- BAY 3 (3220..4680): NTSB MIR-25-40 · NOV 2025 (MV Dali / Key Bridge)
el(type='tag', id='tag_b3', text='NTSB MIR-25-40', xy=[3305, 1805], size=54, rot=-0.6, magnetColor='graphite',
   arrive=dict(t=bt(57.0), kind='swing', d=0.68, amp=9))
ev(bt(57.0), 'tag', v=0.8)
el(type='ink', kind='write', id='b3_date', text='NOV 2025', xy=[4230, 1825], size=62, color='blue', t=bt(58.0), d=0.50)
ev(bt(58.0), 'ink', d=0.50, kind='write', v=0.72)

m_w = meta('wreck_print'); ww, wh = 650, 650 * m_w['h'] / m_w['w']
el(type='print', id='wreck_print', src='wreck_print', xy=[3640, 2175], w=ww, z=9, rot=-1.0,
   arrive=dict(t=round(T_B3_LAND1 - 0.36 * 0.82, 4), kind='drop', d=0.36, lift=230, spin=1.1, land=0.82))
ev(T_B3_LAND1, 'land', size='mid', v=0.88)
pin_pair('b3w', 3640, 2175, ww, wh, T_B3_LAND1)

m_k = meta('keybridge'); kw, kh = 1320, 1320 * m_k['h'] / m_k['w']
el(type='print', id='keybridge', src='keybridge', xy=[3950, 2565], w=kw, z=9, rot=0.0,
   arrive=dict(t=round(T_B3_LAND2 - 0.36 * 0.82, 4), kind='drop', d=0.36, lift=220, spin=0.5, land=0.82))
ev(T_B3_LAND2, 'land', size='mid', v=0.86)
for j, (mx, my) in enumerate([(3420, 2582), (4480, 2582)]):
    pt_t = round(T_B3_LAND2 + bt(0.5) + bt(0.25) * j, 4)
    el(type='magnet', id=f'b3k_m{j}', xy=[mx, my], r=14, color='graphite', z=19,
       arrive=dict(t=round(pt_t - 0.05, 4), kind='snap', d=0.25, lift=65))
    ev(pt_t, 'pin', v=0.58)

el(type='ink', kind='write', id='b3_t1', text='DALI · KEY BRIDGE', xy=[3285, 2785], size=60, color='graphite', t=bt(60.5), d=0.60)
el(type='ink', kind='write', id='b3_t2', text='984-FT CARGO SHIP', xy=[3285, 2895], size=56, color='blue', t=bt(61.5), d=0.58)
ev(bt(60.5), 'ink', d=0.60, kind='write', v=0.72)
el(type='stamp', id='stamp_b3', text='CLOSED', xy=[4365, 3005], size=62, rot=-5.0, t=T_B3_STAMP, seed=31)
ev(T_B3_STAMP, 'stamp', v=0.92)

# --- BAY 4 (4740..6200): UK MAIB 22/2026 · NOV 2026 (Superyacht Bayesian)
el(type='tag', id='tag_b4', text='UK MAIB 22/2026', xy=[4825, 1805], size=52, rot=0.6, magnetColor='graphite',
   arrive=dict(t=bt(59.0), kind='swing', d=0.68, amp=9))
ev(bt(59.0), 'tag', v=0.8)
el(type='ink', kind='write', id='b4_date', text='NOV 2026', xy=[5760, 1825], size=62, color='blue', t=bt(60.0), d=0.50)
ev(bt(60.0), 'ink', d=0.50, kind='write', v=0.72)

m_sy = meta('superyacht_cutout'); syw, syh = 430, 430 * m_sy['h'] / m_sy['w']
el(type='print', id='superyacht_cutout', src='superyacht_cutout', xy=[5095, 2245], w=syw, z=9, rot=-0.5,
   arrive=dict(t=round(T_B4_LAND1 - 0.36 * 0.82, 4), kind='drop', d=0.36, lift=230, spin=0.9, land=0.82))
ev(T_B4_LAND1, 'land', size='mid', v=0.88)
for j, (mx, my) in enumerate([(4995, 2498), (5215, 2498)]):
    pt_t = round(T_B4_LAND1 + bt(0.5) + bt(0.25) * j, 4)
    el(type='magnet', id=f'b4s_m{j}', xy=[mx, my], r=16, color='graphite', z=19,
       arrive=dict(t=round(pt_t - 0.05, 4), kind='snap', d=0.25, lift=65))
    ev(pt_t, 'pin', v=0.58)

m_db = meta('print_downburst'); dbw, dbh = 660, 660 * m_db['h'] / m_db['w']
el(type='print', id='print_downburst', src='print_downburst', xy=[5780, 2215], w=dbw, z=9, rot=1.1,
   arrive=dict(t=round(T_B4_LAND2 - 0.36 * 0.82, 4), kind='drop', d=0.36, lift=230, spin=-1.1, land=0.82))
ev(T_B4_LAND2, 'land', size='mid', v=0.88)
pin_pair('b4d', 5780, 2215, dbw, dbh, T_B4_LAND2)

el(type='ink', kind='write', id='b4_t1', text='BAYESIAN · 56 M', xy=[4810, 2730], size=60, color='graphite', t=bt(62.5), d=0.58)
el(type='ink', kind='write', id='b4_t2', text='SAILING SUPERYACHT', xy=[4810, 2845], size=56, color='blue', t=bt(63.25), d=0.55)
ev(bt(62.5), 'ink', d=0.58, kind='write', v=0.72)
el(type='stamp', id='stamp_b4', text='CLOSED', xy=[5885, 3005], size=62, rot=-4.0, t=T_B4_STAMP, seed=43)
ev(T_B4_STAMP, 'stamp', v=0.92)


# ================================================================= 6. TOP-RIGHT REVEAL BAY (RIGHT_ZONE = 4360..6400, 0..1540)
# 0.0% in frame before T_REVEAL = 37.500 s!
m_w1 = meta('wire1_print'); w1w, w1h = 520, 520 * m_w1['h'] / m_w1['w']
el(type='print', id='wire1_print', src='wire1_print', xy=[4875, 315], w=w1w, z=6, rot=-1.6, shadow=0.85)
for j, fx in enumerate((-0.38, 0.38)):
    el(type='magnet', id=f'w1_m{j}', xy=[round(4875 + fx * w1w, 1), round(315 - w1h / 2 + 20, 1)], r=17, color='graphite', z=14)

m_ae = meta('aft_endcap'); aew, aeh = 500, 500 * m_ae['h'] / m_ae['w']
el(type='print', id='aft_endcap', src='aft_endcap', xy=[5695, 315], w=aew, z=6, rot=1.5, shadow=0.85)
for j, fx in enumerate((-0.38, 0.38)):
    el(type='magnet', id=f'ae_m{j}', xy=[round(5695 + fx * aew, 1), round(315 - aeh / 2 + 20, 1)], r=17, color='graphite', z=14)

# Converging red leader from the 3-flaw rail into the poster verdict
el(type='ink', kind='line', id='leader_rev', points=[[4120, 815], [4430, 815], [4430, 835], [4560, 835]],
   lw=12, color='red', arrow=True, t=T_LEADER, d=bt(1.0), ea=1.5, eb=2.4)
ev(T_LEADER, 'ink', d=bt(1.0), kind='line', v=0.8)
ev(T_LEADER + bt(1.0), 'arrow', v=0.92)

# Poster Verdict (readable >= 20 px on final whole wall!)
el(type='ink', kind='write', id='w_v4', text='4', xy=[4600, 800], size=198, color='red', t=T_VERDICT1, d=0.28)
el(type='ink', kind='write', id='w_vrep', text='REPORTS', xy=[4765, 790], size=144, color='graphite', t=T_VERDICT2, d=0.72)
el(type='ink', kind='write', id='w_v3', text='3', xy=[4600, 975], size=172, color='red', t=T_VERDICT3, d=0.28)
el(type='ink', kind='write', id='w_vflaw', text='SHARED FLAWS', xy=[4750, 965], size=116, color='graphite', t=T_VERDICT4, d=0.82)
el(type='ink', kind='write', id='w_vsub', text='FLAW 01: SHIPYARD & FACTORY', xy=[4600, 1082], size=62, color='blue', t=round(T_VERDICT4 + 0.45, 4), d=0.82)
ev(T_VERDICT1, 'ink', d=0.28, kind='write', v=1.0)
ev(T_VERDICT3, 'ink', d=0.28, kind='write', v=1.0)

# Clean pinned Title Card (ZERO library or model sign-off!)
el(type='card', id='title_card', xy=[5395, 1320], w=1770, h=295, rot=-0.4, z=8, magnetR=20,
   magnets=[[-825, -118, 'red'], [825, -118, 'graphite']],
   lines=[
       dict(text='FOUR CLOSED REPORTS', font='sc', weight=900, size=76, x=56, y=-18, color='graphite', track=2),
       dict(rule=True, x=56, y=12, w=240, h=8, color='red'),
       dict(text='JUNE 2025 – NOVEMBER 2026', font='mono', weight=600, size=42, x=56, y=76, color='graphite', pass_=True),
       dict(text='AIR-25-04 · MIR-25-36 · MIR-25-40 · MAIB 22/2026', font='mono', weight=500, size=35, x=56, y=124, color='grey', pass_=True),
   ])

# Attribution Credits Card (fades in cleanly during reveal along lower margin below Bay 1)
CL = dict(font='mono', weight=500, size=28, color='graphite', pass_=True)
el(type='card', id='credits_card', xy=[1180, 3425], w=1860, h=190, rot=0.3, z=7, magnetR=15,
   magnets=[[-892, -62, 'blue'], [892, -62, 'graphite']],
   arrive=dict(t=round(T_REVEAL + 1.85, 4), kind='fade', d=0.45),
   lines=[
       dict(text='CREDITS · PUBLIC DOMAIN, CC BY & OFL', font='mono', weight=600, size=30, x=82, y=-44, color='blue', pass_=True),
       dict(CL, text='Photos: NTSB · USACE · USCG · NOAA (PD) · R. Saldaña (CC BY 2.0) · ArnoWinter (CC BY 3.0)', x=82, y=6),
       dict(CL, text='Audio: VSCO 2 CE · VCSL · FreePats · MuldjordKit (CC BY 4.0) · Sources: MAIB & NTSB', x=82, y=52, color='grey'),
   ])


# ================================================================= 7. CAMERA PATH (0 cuts, C2 smooth beta ease)
# Frame 1 opens IN MOTION tight over 2x2 cyan wireframe blueprint plate (fills 16:9 viewport!)
c = Cam(BP_X, BP_Y, 0.945, roll=-0.6)
c.to(0.00, 1.35, z=0.905, roll=0.0, a=1.5, b=2.8)          # gentle settle as crimson lines snap locked
c.shake(T_HOOK, amp=4.8, f=10.5, k=7.5, dir=(0, 1), roll=0.015)
c.to(1.50, 5.80, z=0.892, a=2.0, b=2.0)                     # alive drifting hold through v01 & 4 pulses
c.shake(T_LOCK, amp=4.2, f=9.5, k=7.2, dir=(0, 1), roll=0.012)

# Pull off blueprint right onto Upper-Center Synthesis Bay (stay strictly left of RIGHT_ZONE = 4360!)
# x=3180, z=0.82 -> width = 2341 -> x0=2009, x1=4350 < 4360; height = 1317 -> y0=176, y1=1493 (substrip y=1295)
J_SYNTH_BOX = [2420, 220, 4240, 1255]
J_SYNTH_X, J_SYNTH_Y, J_SYNTH_Z = 3180, 835, 0.82
c.to(7.80, 2.35, x=J_SYNTH_X, y=J_SYNTH_Y, z=J_SYNTH_Z / 1.015, a=2.0, b=2.6)
c.to(10.15, 6.00, z=J_SYNTH_Z, a=2.0, b=2.0)                # held synthesis Judgement Frame + Silence #1
c.shake(T_STAMP_3F, amp=6.0, f=9.0, k=6.8, dir=(0, 1), roll=0.018)

# Crane down-left to ride blue timeline datum & settle into Pair 1 Judgement Frame (Bays 1 & 2)
# pair1: x=1670, y=2595, z=0.565 -> x: -29..3369, y: 1639..3551 (substrip y=3264)
J1_BOX = [180, 1680, 3160, 3210]
J1_X, J1_Y, J1_Z = 1670, 2595, 0.565
c.to(16.65, 1.55, x=1780, y=2240, z=0.61, a=1.8, b=2.6)
c.to(18.20, 1.65, x=J1_X, y=J1_Y, z=J1_Z / 1.012, a=2.0, b=2.6)
c.to(19.85, 6.55, z=J1_Z, a=2.0, b=2.0)                     # held Pair 1 (AIR-25-04 & MIR-25-36)
c.shake(T_B1_STAMP, amp=4.5, f=9.5, k=7.5, dir=(0, 1))
c.shake(T_B2_STAMP, amp=4.5, f=9.5, k=7.5, dir=(0, 1))

# Horizontal glide right (J-cut ship horn at 26.25 s) into Pair 2 Judgement Frame (Bays 3 & 4)
# pair2: x=4710, y=2595, z=0.565 -> y0=1639 > 1540 (0.0% RIGHT_ZONE!)
J2_BOX = [3220, 1680, 6200, 3210]
J2_X, J2_Y, J2_Z = 4710, 2595, 0.565
c.to(26.40, 1.55, x=J2_X, y=J2_Y, z=J2_Z / 1.01, a=1.8, b=2.6)
c.to(27.95, 3.90, z=J2_Z, a=2.0, b=2.0)                     # held Pair 2 (MIR-25-40 & MAIB 22/2026)
c.shake(T_B3_STAMP, amp=4.5, f=9.5, k=7.5, dir=(0, 1))
c.shake(T_B4_STAMP, amp=4.5, f=9.5, k=7.5, dir=(0, 1))

# Staggered left-first climb back to Synthesis Bay during Silence #2 (0.0% RIGHT_ZONE leak!)
# Move x left & zoom in FIRST (31.875 -> 32.775) so x1 < 4360 BEFORE y climbs across 1540!
c.to(T_SIL2[0], 0.90, x=3180, z=0.835, a=1.8, b=2.6)
c.to(T_SIL2[0] + 0.42, 0.98, y=835, a=2.0, b=2.4)
c.shake(T_STAMP_F01, amp=6.5, f=8.8, k=6.5, dir=(0, 1), roll=0.020)
c.to(34.30, T_REVEAL - 34.30, z=0.855, a=2.0, b=2.0)

# SIGNATURE SHOT: Single smooth diagonal pull-back to complete 6,400 x 3,600 briefing wall!
WALL = dict(x=BW / 2, y=BH / 2 + 45, z=0.2795)
c.to(T_REVEAL, 2.75, x=WALL['x'], y=WALL['y'], roll=0.0, a=1.5, b=3.0)
c.to(T_REVEAL, 2.95, z=WALL['z'], a=1.4, b=3.2)
c.to(T_REVEAL + 3.20, DUR - (T_REVEAL + 3.20), z=0.2855, a=1.6, b=1.4)

ev(T_REVEAL, 'reveal', v=1.0)
for wt, wv in ((7.85, 0.50), (16.65, 0.48), (26.40, 0.48), (T_SIL2[0], 0.52), (T_REVEAL + 0.04, 0.68)):
    ev(wt, 'whoosh', v=wv)

JUDGE = {
    'synth_flaws':      dict(box=J_SYNTH_BOX, x=J_SYNTH_X, y=J_SYNTH_Y, z=J_SYNTH_Z, t0=10.30, t1=16.50),
    'pair1_air_titan':  dict(box=J1_BOX, x=J1_X, y=J1_Y, z=J1_Z, t0=19.90, t1=26.35),
    'pair2_dali_bayes': dict(box=J2_BOX, x=J2_X, y=J2_Y, z=J2_Z, t0=28.00, t1=31.85),
}

MB = [
    dict(t0=0.0, t1=0.60, n=6),
    dict(t0=7.80, t1=9.90, n=6),
    dict(t0=T_RULER - 0.30, t1=T_RULER + 0.06, n=6),
    dict(t0=T_B1_LAND1 - 0.36, t1=T_B1_LAND2 + 0.05, n=6),
    dict(t0=T_B2_LAND1 - 0.36, t1=T_B2_LAND2 + 0.05, n=6),
    dict(t0=T_B3_LAND1 - 0.36, t1=T_B4_LAND2 + 0.05, n=6),
    dict(t0=T_REVEAL, t1=T_REVEAL + 3.0, n=6),
]

SHADE = [
    dict(t0=11.0, t1=15.0, x0=2350, x1=4200, w=450, amt=0.055, ang=-16),
    dict(t0=T_REVEAL + 2.2, t1=DUR - 0.4, x0=-1600, x1=BW + 1100, w=1250, amt=0.14, ang=-16),
]


# ================================================================= 8. VOICEOVER & SINGLE-LINE SUBTITLES
for vid, vt in VO_T.items():
    ev(vt, 'vo', id=vid)

# Single-line English cues split at exact Whisper word boundaries (< 1,500 px safe width,
# holding >= max(1.8 s, speech + 0.6 s), zero overlaps)
SUB_SPEC = [
    # v01 (0.200 -> 9.315): gap after "737," (5.52 -> 6.46)
    (0.200,  6.420, 5.520, "A luxury superyacht, a 984-foot cargo ship, a brand-new Boeing 737,"),
    (6.440,  9.895, 2.400, "and a deep-sea submersible should have nothing in common..."),
    # v02 (9.915 -> 15.889): gap after "side," (3.12 -> 3.58)
    (9.915,  13.650, 3.120, "yet when you lay their four newly closed safety reports side by side,"),
    (13.665, 16.600, 2.120, "they all failed for the exact same three reasons."),
    # v03 (17.050 -> 23.015): single crisp cue
    (17.050, 23.620, 5.640, "Between June 2025 and November 2026, four landmark investigations closed:"),
    # v04 (23.900 -> 29.954): gap after "Titan," (2.52 -> 3.14)
    (23.900, 27.025, 2.520, "Flight 1282, OceanGate Titan,"),
    (27.040, 30.650, 2.700, "Baltimore's Key Bridge, and the superyacht Bayesian."),
    # v05 (33.400 -> 38.399): split after "starts" (1.64)
    (33.400, 35.650, 1.640, "And the first repeating flaw starts"),
    (35.665, 39.400, 3.080, "before any of these machines even left the shipyard or factory."),
]

subs = [dict(t0=round(a, 3), t1=round(b, 3), en=txt, speech=round(sp, 3)) for (a, b, sp, txt) in SUB_SPEC]
for a_, b_ in zip(subs, subs[1:]):
    if a_['t1'] > b_['t0'] - 0.01:
        print('WARNING subtitle overlap:', a_['en'], '->', b_['en'], a_['t1'], b_['t0'])

scene = dict(
    dur=DUR, reveal=T_REVEAL, shade=SHADE,
    board=dict(w=BW, h=BH, seed=53, texScale=0.42, ghosts=115),
    hand=1.0, sheen=0.075,
    light=dict(x=-1800, y=-2400, r=17000, min=0.80),
    tray=[
        dict(kind='marker', color='graphite', x=1320, rot=-2.0),
        dict(kind='marker', color='blue', x=1740, rot=1.6),
        dict(kind='marker', color='red', x=2120, rot=-1.1),
        dict(kind='eraser', x=4380, rot=0.5),
        dict(kind='marker', color='graphite', x=5160, rot=2.4),
    ],
    cam=c.json(), mb=MB, elements=E, ev=sorted(EV, key=lambda e: e['t']), subs=subs,
    cues=dict(
        bpm=BPM, beat=B,
        hook=T_HOOK, lock=T_LOCK,
        ruler=T_RULER, erase=T_ERASE, strike_n=T_STRK_N, rail=T_RAIL,
        mags=T_MAGS, stamp_3f=T_STAMP_3F,
        sil1=T_SIL1, tl_zip=T_TL_ZIP,
        pair1=dict(b1_l1=T_B1_LAND1, b1_l2=T_B1_LAND2, b2_l1=T_B2_LAND1, b2_l2=T_B2_LAND2, b1_st=T_B1_STAMP, b2_st=T_B2_STAMP),
        j_horn=T_J_HORN,
        pair2=dict(b3_l1=T_B3_LAND1, b3_l2=T_B3_LAND2, b4_l1=T_B4_LAND1, b4_l2=T_B4_LAND2, b3_st=T_B3_STAMP, b4_st=T_B4_STAMP),
        sil2=T_SIL2, stamp_f01=T_STAMP_F01, ring_01=T_RING_01,
        reveal=T_REVEAL, leader=T_LEADER,
        verdict=[T_VERDICT1, T_VERDICT2, T_VERDICT3, T_VERDICT4],
        vo=VO_T,
    ),
    judge=JUDGE, right_zone=RIGHT_ZONE,
)

json.dump(scene, open(os.path.join(HERE, 'film.json'), 'w'), ensure_ascii=False, indent=1)
json.dump([dict(t0=s['t0'], t1=s['t1'], text=s['en']) for s in subs],
          open(os.path.join(FILM, 'audio', 'cues.json'), 'w'), ensure_ascii=False, indent=1)
print(f'scenes/film.json: {DUR}s · {len(E)} elements · {len(EV)} events · {len(subs)} English cues')
