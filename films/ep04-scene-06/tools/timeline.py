#!/usr/bin/env python3
"""Single-source timeline generator for ep04-scene-06 (75.0 s, 24 fps).
Reads voice/dur.json and voice/words.json, outputs timeline.json and subtitles_en.srt.
"""
import json, os

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DUR = json.load(open(os.path.join(HERE, 'voice', 'dur.json'), encoding='utf-8'))

END = 75.0
FPS = 24
BPM = 88.0
BEAT = 60.0 / BPM      # 0.681818 s
BAR = 4.0 * BEAT       # 2.727273 s

# Exact narration utterance start times (seconds)
VO_START = {
    'v01':  7.40,   # ends ~16.288 s
    'v02':  21.20,  # ends ~28.668 s
    'v03':  42.00,  # ends ~50.366 s
    'v04a': 51.10,  # ends ~56.631 s
    'v04b': 58.25,  # ends ~62.640 s (1.619 s dramatic Near-Silence #2 pause on "...")
    'v05':  63.60,  # ends ~70.299 s
}

# Burned-in + SRT English subtitle cues (every cue >= 1.8 s, final cue per utterance >= speech_end + 0.6 s)
SUBS = [
    {
        'id': 's01a', 'vo_id': 'v01', 't0': 7.40, 't1': 11.40,
        'en': 'After Dive 82, investigators found the pressure vessel',
    },
    {
        'id': 's01b', 'vo_id': 'v01', 't0': 11.44, 't1': 16.95,
        'en': 'sustained additional damage of unknown origin, eroding what strength remained.',
    },
    {
        'id': 's02a', 'vo_id': 'v02', 't0': 21.20, 't1': 25.85,
        'en': 'By Dive 88, the cylinder was no longer acting like a single five-inch wall—',
    },
    {
        'id': 's02b', 'vo_id': 'v02', 't0': 25.90, 't1': 29.35,
        'en': 'it was acting like separated, thinner shells.',
    },
    {
        'id': 's03a', 'vo_id': 'v03', 't0': 42.00, 't1': 47.36,
        'en': 'At 3,346 meters, 4,800 pounds per square inch',
    },
    {
        'id': 's03b', 'vo_id': 'v03', 't0': 47.40, 't1': 51.02,
        'en': 'squeezed every square inch of that weakened composite.',
    },
    {
        'id': 's04a', 'vo_id': 'v04a', 't0': 51.10, 't1': 57.30,
        'en': "When a delaminated cylinder hits its buckling threshold under that load, it doesn't leak...",
    },
    {
        'id': 's04b', 'vo_id': 'v04b', 't0': 58.25, 't1': 63.30,
        'en': 'it suffers an instantaneous local buckling collapse in milliseconds.',
    },
    {
        'id': 's05a', 'vo_id': 'v05', 't0': 63.60, 't1': 66.90,
        'en': 'So how was an unclassed, untested submersible',
    },
    {
        'id': 's05b', 'vo_id': 'v05', 't0': 66.95, 't1': 70.95,
        'en': 'legally allowed to carry paying passengers to the Titanic?',
    },
]

# Sanity validation
vo_list = []
for vid, t0 in VO_START.items():
    assert vid in DUR, f'missing {vid} in dur.json'
    t1 = round(t0 + DUR[vid], 3)
    vo_list.append({'id': vid, 't0': t0, 'dur': DUR[vid], 't1': t1})

for i in range(len(vo_list) - 1):
    gap = vo_list[i + 1]['t0'] - vo_list[i]['t1']
    assert gap >= 0.6, f"VO gap too short between {vo_list[i]['id']} and {vo_list[i+1]['id']}: {gap:.3f}s"

vo_map = {v['id']: v for v in vo_list}
last_sub_for_vo = {}
for i, s in enumerate(SUBS):
    dur_sub = s['t1'] - s['t0']
    assert dur_sub >= 1.8, f"sub {s['id']} too short: {dur_sub:.2f}s"
    if i > 0:
        assert s['t0'] >= SUBS[i - 1]['t1'] - 1e-6, f"sub overlap: {SUBS[i-1]['id']} -> {s['id']}"
    last_sub_for_vo[s['vo_id']] = s

for vid, v in vo_map.items():
    last_s = last_sub_for_vo[vid]
    hold = last_s['t1'] - v['t1']
    assert hold >= 0.6, f"final sub for {vid} ends too soon after speech ({hold:.3f}s < 0.6s)"

tl = {
    'end': END,
    'fps': FPS,
    'bpm': BPM,
    'beat': round(BEAT, 6),
    'bar': round(BAR, 6),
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

print(f'timeline.json + subtitles_en.srt written: {len(vo_list)} VO clips, {len(SUBS)} cues, end = {END}s')
for v in vo_list:
    print(f"  {v['id']:4s}: {v['t0']:6.2f} -> {v['t1']:6.3f} (dur {v['dur']:.3f}s)")
