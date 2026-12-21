#!/usr/bin/env python3
"""Single-source timeline generator for ep05-scene-02 (90.0 s, 24 fps, 90 BPM F minor).
Reads voice/dur.json and voice/words.json, outputs timeline.json and subtitles_en.srt.
Enforces exact 0.600 s pause between v09a ("...") and v09b.
"""
import json, os

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DUR = json.load(open(os.path.join(HERE, 'voice', 'dur.json'), encoding='utf-8'))

END = 90.0
FPS = 24
BPM = 90.0
BEAT = 60.0 / BPM      # 0.666667 s
BAR = 4.0 * BEAT       # 2.666667 s

V09A_T0 = 74.60
V09A_END = round(V09A_T0 + DUR['v09a'], 3)
V09B_T0 = round(V09A_END + 0.600, 3)  # EXACT 0.600 s pause at "..."

VO_START = {
    'v01':  0.40,
    'v02':  9.40,
    'v03':  12.20,
    'v04':  19.40,
    'v05':  33.40,
    'v06':  39.20,
    'v07':  53.10,
    'v08':  59.80,
    'v09a': V09A_T0,
    'v09b': V09B_T0,
}

# Exact visual beat windows (all 5–8 s, zero overview slide, cycling PAPER MODEL vs REAL WORLD)
BEATS = {
    'b1':  [0.00,  6.00],  # FLAW 01 immediate entry: Bayesian cutaway sweep
    'b2':  [6.00, 12.00],  # PAPER -> REAL gap teaser
    'b3':  [12.00, 19.00], # Bayesian PAPER MODEL: under sail, 84-92 deg
    'b4':  [19.00, 23.80], # Bayesian REAL WORLD: anchored, sails down, centerboard up + magnifier
    'b5':  [23.80, 32.20], # Bayesian REAL WORLD: 237-ft bare mast, 73 deg cliff >63 kt beam gust
    'b6':  [32.20, 39.00], # Titan PAPER MODEL: sealed cylinder + 1/3-scale ghost
    'b7':  [39.00, 45.50], # Titan REAL WORLD: 5 autoclave cures lift, 0 full-scale cycles
    'b8':  [45.50, 52.50], # Titan REAL WORLD: magnifier winter storage + rough towing crack
    'b9':  [52.50, 59.50], # Key Bridge PAPER MODEL: iris open, 1970s ship, 200 ft setback
    'b10': [59.50, 65.00], # Key Bridge REAL WORLD: 984-ft MV Dali drifts 200 ft into Pier 17
    'b11': [65.00, 73.50], # 68 pre-1996 US bridges matrix (01 -> 68 sequential flag)
    'b12': [73.50, V09B_T0], # Triad synthesis + exact 0.600 s dead silence on "..."
    'b13': [V09B_T0, 83.80], # FLAW 02: hides inside the hardware itself
    'b14': [83.80, 90.00],   # Engineering title block (6.2 s hold)
}

SUBS = [
    {'id': 's01a', 'vo_id': 'v01',  't0': 0.40,  't1': 4.95,  'en': 'Flaw number one: certifying how a machine behaves on paper'},
    {'id': 's01b', 'vo_id': 'v01',  't0': 5.00,  't1': 8.45,  'en': 'while ignoring how it actually operates in reality.'},
    {'id': 's02',  'vo_id': 'v02',  't0': 9.40,  't1': 11.40, 'en': 'Look at Bayesian.'},
    {'id': 's03',  'vo_id': 'v03',  't0': 12.20, 't1': 15.95, 'en': 'Her stability booklet modeled her under sail—'},
    {'id': 's04a', 'vo_id': 'v04',  't0': 19.40, 't1': 23.05, 'en': 'never sitting at anchor with her sails furled and centerboard raised,'},
    {'id': 's04b', 'vo_id': 'v04',  't0': 23.10, 't1': 27.60, 'en': 'where her 237-foot bare mast dropped her stability cliff'},
    {'id': 's04c', 'vo_id': 'v04',  't0': 27.65, 't1': 31.55, 'en': 'to 73 degrees in a 63-knot beam gust.'},
    {'id': 's05',  'vo_id': 'v05',  't0': 33.40, 't1': 36.10, 'en': 'Titan had the same blind spot:'},
    {'id': 's06a', 'vo_id': 'v06',  't0': 39.20, 't1': 43.30, 'en': 'zero full-scale cycle testing across five autoclave cures,'},
    {'id': 's06b', 'vo_id': 'v06',  't0': 43.35, 't1': 45.95, 'en': 'winter storage, and rough towing.'},
    {'id': 's07',  'vo_id': 'v07',  't0': 53.10, 't1': 58.95, 'en': "And Baltimore's Key Bridge passed inspections against 1970s assumptions—"},
    {'id': 's08a', 'vo_id': 'v08',  't0': 59.80, 't1': 64.65, 'en': 'not a 984-foot mega-ship drifting 200 feet off-channel,'},
    {'id': 's08b', 'vo_id': 'v08',  't0': 64.70, 't1': 70.95, 'en': 'forcing the NTSB to flag 68 other pre-1996 US bridges.'},
    {'id': 's09a', 'vo_id': 'v09a', 't0': V09A_T0, 't1': V09B_T0, 'en': 'Testing the wrong scenario is dangerous enough...'},
    {'id': 's09b', 'vo_id': 'v09b', 't0': V09B_T0, 't1': round(V09B_T0 + DUR['v09b'] + 0.85, 3), 'en': 'but Flaw number two hides inside the hardware itself.'},
]

vo_list = []
for vid, t0 in VO_START.items():
    assert vid in DUR, f'missing {vid} in dur.json'
    t1 = round(t0 + DUR[vid], 3)
    vo_list.append({'id': vid, 't0': t0, 'dur': DUR[vid], 't1': t1})

for i in range(len(vo_list) - 1):
    gap = vo_list[i + 1]['t0'] - vo_list[i]['t1']
    assert gap >= 0.599, f"VO gap too short between {vo_list[i]['id']} and {vo_list[i+1]['id']}: {gap:.3f}s"

# Assert exact 0.600 s pause at "..."
pause_ellipsis = VO_START['v09b'] - (VO_START['v09a'] + DUR['v09a'])
assert abs(pause_ellipsis - 0.600) < 0.002, f'Expected 0.600s pause at "...", got {pause_ellipsis:.3f}s'

vo_map = {v['id']: v for v in vo_list}
last_sub_for_vo = {}
for i, s in enumerate(SUBS):
    dur_sub = s['t1'] - s['t0']
    assert dur_sub >= 1.8, f"sub {s['id']} too short: {dur_sub:.2f}s"
    if i > 0:
        assert s['t0'] >= SUBS[i - 1]['t1'] - 1e-6, f"sub overlap: {SUBS[i-1]['id']} -> {s['id']}"
    last_sub_for_vo[s['vo_id']] = s

for vid, v in vo_map.items():
    hold = last_sub_for_vo[vid]['t1'] - v['t1']
    assert hold >= 0.599, f"final sub for {vid} ends too soon after speech ({hold:.3f}s < 0.6s)"

tl = {
    'end': END,
    'fps': FPS,
    'bpm': BPM,
    'beat': round(BEAT, 6),
    'bar': round(BAR, 6),
    'pause_ellipsis': round(pause_ellipsis, 3),
    'beats': BEATS,
    'vo': vo_list,
    'subs': SUBS,
}
json.dump(tl, open(os.path.join(HERE, 'timeline.json'), 'w', encoding='utf-8'), indent=2)

def srt_ts(sec):
    ms = int(round(sec * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f'{h:02d}:{m:02d}:{s:02d},{ms:03d}'

with open(os.path.join(HERE, 'subtitles_en.srt'), 'w', encoding='utf-8') as f:
    for idx, s in enumerate(SUBS, 1):
        f.write(f"{idx}\n{srt_ts(s['t0'])} --> {srt_ts(s['t1'])}\n{s['en']}\n\n")

print(f'timeline.json + subtitles_en.srt written: {len(vo_list)} VO clips, {len(SUBS)} cues, end={END}s, "..." pause={pause_ellipsis:.3f}s')
for v in vo_list:
    print(f"  {v['id']:4s}: {v['t0']:6.3f} -> {v['t1']:6.3f} (dur {v['dur']:.3f}s)")
