#!/usr/bin/env python3
"""Build timeline.json and subtitles_en.srt from voice/dur.json and voice/lines.json.

Total film duration: 38.00 s (912 frames at 24 fps).
Splits long sentences into crisp two-line YouTube Short captions synced to Whisper word timestamps.
"""
import json, os, sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DUR = json.load(open(os.path.join(HERE, 'voice', 'dur.json')))
LINES = {l['id']: l for l in json.load(open(os.path.join(HERE, 'voice', 'lines.json')))}

# Exact narration start times (whole-film seconds) totaling 38.00 s
STARTS = {
    'v01': 0.15,   # ends 5.43
    'v02': 5.75,   # ends 12.53
    'v03': 12.85,  # ends 22.00
    'v04': 22.55,  # ends 28.65  (after Near-Silence #1: 22.00-22.55)
    'v05': 29.15,  # ends 34.88  (after Near-Silence #2: 28.65-29.15)
    'v06': 35.25,  # ends 37.28  (CTA hold to 38.00)
}
END = 38.00

# Voice entries for mix.py
vo_list = []
for vid in ['v01', 'v02', 'v03', 'v04', 'v05', 'v06']:
    t0 = STARTS[vid]
    d = float(DUR[vid])
    vo_list.append({
        'id': vid,
        'vo': round(t0, 3),
        'dur': round(d, 3),
        'end': round(t0 + d, 3),
        'en': LINES[vid]['text'],
    })

# Crisp short-form captions (split on natural phrase boundaries using Whisper word timestamps)
captions = [
    (0.15, 2.70, "A viewer guessed the hull pushed this superyacht over—"),
    (2.70, 5.55, "but the bare mast alone caused half the tipping force."),
    (5.75, 8.20, "Even with zero sails up,"),
    (8.20, 12.68, "Bayesian's 237-ft aluminum mast stood as tall as a 20-story building."),
    (12.85, 16.00, "According to the UK MAIB's Wolfson Unit study,"),
    (16.00, 19.25, "that mast generated 50% of the total wind-heeling moment—"),
    (19.25, 22.15, "with the rigging and furled sails causing most of the rest."),
    (22.55, 25.85, "Because wind pushed so high up, it acted like a giant crowbar—"),
    (25.85, 28.80, "while the mast's shape even created aerodynamic lift."),
    (29.15, 31.80, "With her heavy centerboard raised at anchor,"),
    (31.80, 35.05, "she rolled past 73° in under 15 seconds."),
    (35.25, 37.85, "Watch the full breakdown linked below."),
]

subs = [{'t0': round(a, 3), 't1': round(b, 3), 'en': txt} for a, b, txt in captions]

tl = {'end': END, 'fps': 24, 'vo': vo_list, 'subs': subs}
with open(os.path.join(HERE, 'timeline.json'), 'w') as f:
    json.dump(tl, f, indent=2)

# Write SRT
def fmt_srt(t):
    ms = int(round(t * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"

with open(os.path.join(HERE, 'subtitles_en.srt'), 'w') as f:
    for i, c in enumerate(subs, 1):
        f.write(f"{i}\n{fmt_srt(c['t0'])} --> {fmt_srt(c['t1'])}\n{c['en']}\n\n")

print(f"timeline.json written: end={END}s, {len(vo_list)} voice lines, {len(subs)} caption cues")
for v in vo_list:
    print(f"  {v['id']}: {v['vo']:.2f} .. {v['end']:.2f} ({v['dur']:.2f}s)")
