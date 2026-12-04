"""Align 7 natural VO tracks + 10 Whisper-timed subtitle cues onto the exact 30.00 s clock.
Writes:
  - vo/timeline.json
  - src/vo.js
  - out/cues_srt.json
Usage: .venv/bin/python films/ss-reel-yahoo-messenger/audio/vo_timeline.py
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
    0.42,  # s01 -> s02 (near-silence #1 post-BUZZ before 1998 launch card)
    0.14,  # s02 -> s03 (glide into smiley buddy list & statuses)
    0.36,  # s03 -> s04 (crane rise into Beat 3 cascade & 6B+ counter)
    0.34,  # s04 -> s05 (whip to Beat 4 teen chat stack)
    0.52,  # s05 -> s06 (ellipsis pause #2: 0.4s-0.6s before oil-trader 180° flip!)
    0.52,  # s06 -> s07 (warm sign-out fade & sweep back to lone chat window)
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
split_s02 = by_id['s02']['wav_t0'] + find_word_start(WORDS['s02'], 'turned')
split_s04 = by_id['s04']['wav_t0'] + find_word_start(WORDS['s04'], 'peaking')
split_s06 = by_id['s06']['wav_t0'] + find_word_start(WORDS['s06'], 'until')

cues = [
    {'id': 'c01', 't0': by_id['s01']['speech_t0'], 't1': by_id['s01']['speech_t1'], 'text': 'One shortcut — Control-G — and your whole screen shouted BUZZ.'},
    {'id': 'c02', 't0': by_id['s02']['speech_t0'], 't1': round(split_s02 - 0.04, 3), 'text': 'Launched on March 9, 1998, Yahoo Messenger'},
    {'id': 'c03', 't0': round(split_s02, 3), 't1': by_id['s02']['speech_t1'], 'text': 'turned your Yahoo ID into a 2000s hangout:'},
    {'id': 'c04', 't0': by_id['s03']['speech_t0'], 't1': by_id['s03']['speech_t1'], 'text': 'custom statuses, loud buzzes, and crowded chat rooms.'},
    {'id': 'c05', 't0': by_id['s04']['speech_t0'], 't1': round(split_s04 - 0.04, 3), 'text': 'By 2001, it carried over six billion messages a month,'},
    {'id': 'c06', 't0': round(split_s04, 3), 't1': by_id['s04']['speech_t1'], 'text': 'peaking at 122 million users.'},
    {'id': 'c07', 't0': by_id['s05']['speech_t0'], 't1': by_id['s05']['speech_t1'], 'text': 'Even after teens left...'},
    {'id': 'c08', 't0': by_id['s06']['speech_t0'], 't1': round(split_s06 - 0.04, 3), 'text': 'global oil traders still closed energy deals on it'},
    {'id': 'c09', 't0': round(split_s06, 3), 't1': by_id['s06']['speech_t1'], 'text': 'until it shut down on July 17, 2018.'},
    {'id': 'c10', 't0': by_id['s07']['speech_t0'], 't1': by_id['s07']['speech_t1'], 'text': 'Who was the first person you ever buzzed?'},
]

# Extract exact word-aligned beat markers from Whisper timestamps
t_buzz1 = by_id['s01']['wav_t0'] + find_word_start(WORDS['s01'], 'buzz')
t_yahoo_id = by_id['s02']['wav_t0'] + find_word_start(WORDS['s02'], 'id')
t_loud_buzz = by_id['s03']['wav_t0'] + find_word_start(WORDS['s03'], 'buzzes')
t_chat_rooms = by_id['s03']['wav_t0'] + find_word_start(WORDS['s03'], 'chat')
t_six = by_id['s04']['wav_t0'] + find_word_start(WORDS['s04'], '6')
t_peaking = split_s04
t_oil = by_id['s06']['wav_t0'] + find_word_start(WORDS['s06'], 'oil')
t_shut = by_id['s06']['wav_t0'] + find_word_start(WORDS['s06'], 'shut')
t_july = by_id['s06']['wav_t0'] + find_word_start(WORDS['s06'], 'july')

s01, s02, s03, s04, s05, s06, s07 = [by_id[f's0{i}'] for i in range(1, 8)]

beats = {
    'hookClick': 0.03,
    'buzzWord': round(t_buzz1, 3),
    'hookTitleEnd': round(s01['speech_t1'] + 0.05, 3),
    'silence1': [round(s01['speech_t1'], 3), round(s02['speech_t0'], 3)],
    'launchStart': round(s02['speech_t0'] - 0.15, 3),
    'stamp1998': round(s02['speech_t0'] + 0.12, 3),
    'yahooId': round(t_yahoo_id, 3),
    'buddyFocus': round(split_s02 - 0.25, 3),
    'statusesStart': round(s03['speech_t0'] - 0.15, 3),
    'loudBuzz': round(t_loud_buzz, 3),
    'chatRooms': round(t_chat_rooms, 3),
    'scaleStart': round(s04['speech_t0'] - 0.30, 3),
    'sixBillion': round(t_six, 3),
    'peak122': round(t_peaking, 3),
    'teensStart': round(s05['speech_t0'] - 0.25, 3),
    'ellipsis': [round(s05['speech_t1'], 3), round(s06['speech_t0'], 3)],
    'oilFlip': round(s06['speech_t0'] - 0.06, 3),
    'oilWord': round(t_oil, 3),
    'shutDown': round(split_s06 - 0.10, 3),
    'july2018': round(t_july, 3),
    'signoutTone': round(t_shut, 3),
    'loopStart': round(s07['speech_t0'] - 0.60, 3),
    'loopTitleStart': round(s07['speech_t0'] - 0.45, 3),
    'voEnd': round(s07['speech_t1'], 3),
}

# Build .srt cues (held >= 1.8 s when gap allows without overlapping the next cue)
srt_cues = []
for i, c in enumerate(cues):
    nxt = cues[i + 1]['t0'] - 0.04 if i + 1 < len(cues) else DUR - 0.12
    end_t = min(nxt, max(c['t1'] + 0.30, c['t0'] + 1.80))
    srt_cues.append({'t0': round(c['t0'], 3), 't1': round(end_t, 3), 'text': c['text']})

os.makedirs(os.path.join(ROOT, 'out'), exist_ok=True)
json.dump({'dur': DUR, 'audio': audio, 'cues': cues, 'beats': beats}, open(os.path.join(ROOT, 'vo/timeline.json'), 'w', encoding='utf-8'), indent=2)
json.dump(srt_cues, open(os.path.join(ROOT, 'out/cues_srt.json'), 'w', encoding='utf-8'), indent=2)

js = (
    '// Voice-over clock and 10 Whisper-aligned cues (generated by audio/vo_timeline.py).\n'
    f'export const DUR = {DUR};\n'
    f'export const VO = {json.dumps(cues, ensure_ascii=False, indent=2)};\n'
    f'export const BEATS = {json.dumps(beats, ensure_ascii=False, indent=2)};\n'
)
open(os.path.join(ROOT, 'src/vo.js'), 'w', encoding='utf-8').write(js)

print(f'voEnd={beats["voEnd"]:.3f}s (hold={DUR - beats["voEnd"]:.3f}s)')
for a in audio:
    print(f"  {a['id']}  wav={a['wav_t0']:.3f}  speech={a['speech_t0']:.3f}..{a['speech_t1']:.3f} (act={a['act_dur']:.3f}s)")
print('BEATS:', json.dumps(beats))
