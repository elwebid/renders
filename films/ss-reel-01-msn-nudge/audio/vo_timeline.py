"""Align 8 natural VO tracks + 11 Whisper-timed subtitle cues onto the exact 30.00 s clock.
Writes:
  - vo/timeline.json
  - src/vo.js
  - out/cues_srt.json
Usage: .venv/bin/python films/ss-reel-01-msn-nudge/audio/vo_timeline.py
"""
import json
import os
import re
import numpy as np
import soundfile as sf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LINES = json.load(open(os.path.join(ROOT, 'vo/lines.json'), encoding='utf-8'))
WORDS = json.load(open(os.path.join(ROOT, 'vo/words.json'), encoding='utf-8'))

DUR = 30.0
LEAD = 0.200
GAPS = [
    0.48,  # s01 -> s02 (ellipsis pause #1: 0.4s-0.6s)
    0.16,  # s02 -> s03 (glide into 1990s stack)
    0.12,  # s03 -> s04 (into "After school...")
    0.22,  # s04 -> s05 (whip into 2004 Nudge Era)
    0.38,  # s05 -> s06 (room for double-buzz + Online -> Appear Offline flip)
    0.50,  # s06 -> s07 (ellipsis pause #2: 0.4s-0.6s)
    0.26,  # s07 -> s08 (clear back to lone chat window)
]


def active_bounds(wav_path):
    y, sr = sf.read(wav_path)
    if y.ndim > 1:
        y = y.mean(axis=1)
    dur = len(y) / sr
    pk = float(np.abs(y).max())
    if pk < 1e-6:
        return 0.0, dur, dur
    nz = np.where(np.abs(y) > pk * 0.02)[0]
    if not len(nz):
        return 0.0, dur, dur
    return float(nz[0] / sr), float(nz[-1] / sr), float(dur)


def find_word_start(word_list, target, after_word=None, before_word=None):
    cleaned = [(re.sub(r'[^a-z0-9]', '', w.lower()), float(s), float(e)) for w, s, e in word_list]
    for i, (w, s, e) in enumerate(cleaned):
        if w != target:
            continue
        if after_word is not None:
            if i == 0 or cleaned[i - 1][0] != after_word:
                continue
        if before_word is not None:
            if i + 1 >= len(cleaned) or cleaned[i + 1][0] != before_word:
                continue
        return s
    raise RuntimeError(f'Could not find word {target!r} (after={after_word}, before={before_word}) in {cleaned}')


audio = []
speech_cursor = LEAD
for i, line in enumerate(LINES):
    lid = line['id']
    wav_path = os.path.join(ROOT, 'vo', f'{lid}.wav')
    lead_sil, act_end, wav_dur = active_bounds(wav_path)
    wav_t0 = speech_cursor - lead_sil
    speech_t0 = speech_cursor
    speech_t1 = wav_t0 + act_end
    audio.append({
        'id': lid,
        'wav_t0': round(wav_t0, 3),
        'speech_t0': round(speech_t0, 3),
        'speech_t1': round(speech_t1, 3),
        'dur': round(wav_dur, 3),
        'lead_sil': round(lead_sil, 3),
        'act_dur': round(act_end - lead_sil, 3),
    })
    if i < len(GAPS):
        speech_cursor = speech_t1 + GAPS[i]

by_id = {a['id']: a for a in audio}

# Split 3 compound sentences into crisp subtitle cues using Whisper word timestamps
split_s03 = by_id['s03']['wav_t0'] + find_word_start(WORDS['s03'], 'late')
split_s05 = by_id['s05']['wav_t0'] + find_word_start(WORDS['s05'], 'a', after_word='nudge')
split_s07 = by_id['s07']['wav_t0'] + find_word_start(WORDS['s07'], 'and', before_word='signed')

cues = [
    {'id': 'c01', 't0': by_id['s01']['speech_t0'], 't1': by_id['s01']['speech_t1'], 'text': 'One click...'},
    {'id': 'c02', 't0': by_id['s02']['speech_t0'], 't1': by_id['s02']['speech_t1'], 'text': "and your friend's entire screen shook."},
    {'id': 'c03', 't0': by_id['s03']['speech_t0'], 't1': round(split_s03 - 0.04, 3), 'text': 'On July 22, 1999, Microsoft launched MSN Messenger —'},
    {'id': 'c04', 't0': round(split_s03, 3), 't1': by_id['s03']['speech_t1'], 'text': 'late behind ICQ and AIM, but backed by Hotmail.'},
    {'id': 'c05', 't0': by_id['s04']['speech_t0'], 't1': by_id['s04']['speech_t1'], 'text': 'After school, it became the place where a generation lived.'},
    {'id': 'c06', 't0': by_id['s05']['speech_t0'], 't1': round(split_s05 - 0.04, 3), 'text': 'In 2004, Microsoft added the Nudge:'},
    {'id': 'c07', 't0': round(split_s05, 3), 't1': by_id['s05']['speech_t1'], 'text': 'a loud buzz that rattled your whole chat window.'},
    {'id': 'c08', 't0': by_id['s06']['speech_t0'], 't1': by_id['s06']['speech_t1'], 'text': 'By 2009, over 330 million people logged in every month...'},
    {'id': 'c09', 't0': by_id['s07']['speech_t0'], 't1': round(split_s07 - 0.04, 3), 'text': 'until Microsoft bought Skype for 8.5 billion dollars'},
    {'id': 'c10', 't0': round(split_s07, 3), 't1': by_id['s07']['speech_t1'], 'text': 'and signed Messenger out in 2013.'},
    {'id': 'c11', 't0': by_id['s08']['speech_t0'], 't1': by_id['s08']['speech_t1'], 'text': 'Be honest — what was your MSN display name?'},
]

# Ensure word-level Hotmail/2009/Skype markers align tightly with spoken words
t_hotmail = by_id['s03']['wav_t0'] + find_word_start(WORDS['s03'], 'hotmail')
t_2009 = by_id['s06']['wav_t0'] + find_word_start(WORDS['s06'], '2009')
t_skype = by_id['s07']['wav_t0'] + find_word_start(WORDS['s07'], 'skype')
t_2013 = by_id['s07']['wav_t0'] + find_word_start(WORDS['s07'], '2013')

s01, s02, s03, s04, s05, s06, s07, s08 = [by_id[f's0{i}'] for i in range(1, 9)]

beats = {
    'hookClick': 0.03,
    'hookTitleEnd': 3.62,
    'hookEnd': round(s02['speech_t1'] + 0.16, 3),
    'originStart': round(s03['speech_t0'] - 0.12, 3),
    'msnFocus': round(s03['speech_t0'] + 1.55, 3),
    'stamp1999': round(s03['speech_t0'] + 0.45, 3),
    'hotmailFly': round(t_hotmail - 0.85, 3),
    'hotmailDock': round(t_hotmail - 0.10, 3),
    'dotsStart': round(s04['speech_t0'] - 0.15, 3),
    'buddyPop': round(s04['speech_t0'] + 0.65, 3),
    'nudgeEraStart': round(s05['speech_t0'] - 0.22, 3),
    'badge2004': round(s05['speech_t0'] + 0.25, 3),
    'dblBuzz1': round(split_s05 + 0.10, 3),
    'dblBuzz2': round(split_s05 + 0.72, 3),
    'statusFlip': round(s05['speech_t1'] - 0.45, 3),
    'scaleStart': round(s06['speech_t0'] - 0.25, 3),
    'counterStart': round(t_2009 - 0.10, 3),
    'counterEnd': round(s06['speech_t1'] - 0.15, 3),
    'ellipsis1': [round(s01['speech_t1'], 3), round(s02['speech_t0'], 3)],
    'ellipsis2': [round(s06['speech_t1'], 3), round(s07['speech_t0'], 3)],
    'skypeDrop': round(t_skype - 0.35, 3),
    'skypeSlam': round(t_skype - 0.08, 3),
    'signedOut': round(split_s07 + 0.10, 3),
    'signedOutTone': round(t_2013 - 0.25, 3),
    'loopStart': round(s08['speech_t0'] - 0.55, 3),
    'loopTitleStart': round(s08['speech_t0'] - 0.35, 3),
    'voEnd': round(s08['speech_t1'], 3),
}

# Build .srt cues (held >= 1.8 s when gap allows without overlapping the next cue)
srt_cues = []
for i, c in enumerate(cues):
    nxt = cues[i + 1]['t0'] - 0.04 if i + 1 < len(cues) else DUR - 0.10
    end_t = min(nxt, max(c['t1'] + 0.30, c['t0'] + 1.80))
    srt_cues.append({'t0': round(c['t0'], 3), 't1': round(end_t, 3), 'text': c['text']})

os.makedirs(os.path.join(ROOT, 'out'), exist_ok=True)
json.dump({'dur': DUR, 'audio': audio, 'cues': cues, 'beats': beats}, open(os.path.join(ROOT, 'vo/timeline.json'), 'w', encoding='utf-8'), indent=2)
json.dump(srt_cues, open(os.path.join(ROOT, 'out/cues_srt.json'), 'w', encoding='utf-8'), indent=2)

js = (
    '// Voice-over clock and 11 Whisper-aligned cues (generated by audio/vo_timeline.py).\n'
    f'export const DUR = {DUR};\n'
    f'export const VO = {json.dumps(cues, ensure_ascii=False, indent=2)};\n'
    f'export const BEATS = {json.dumps(beats, ensure_ascii=False, indent=2)};\n'
)
open(os.path.join(ROOT, 'src/vo.js'), 'w', encoding='utf-8').write(js)

print(f'voEnd={beats["voEnd"]:.3f}s (hold={DUR - beats["voEnd"]:.3f}s)')
for a in audio:
    print(f"  {a['id']}  wav={a['wav_t0']:.3f}  speech={a['speech_t0']:.3f}..{a['speech_t1']:.3f} (act={a['act_dur']:.3f}s)")
print('BEATS:', json.dumps(beats))
