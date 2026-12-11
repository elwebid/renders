"""whisper word timings -> the moment each subtitle word appears (relative to the cue start).
python tools/words.py
Cues are defined in film.js (CUES); v2 is split into v2a (On..Newbury, shown in the
date shot) and v2b (and..words:, shown in the typing shot). Whisper splits/merges
words ("3rd"/"third", "Orbital"/"Orbitel") — words are merged by aligning letters,
as in the swiss-motion demo. The first word's time is clamped to 0 (asr_check's
added silence gives -0.6)."""
import json, os, re
D = os.path.dirname(os.path.abspath(__file__)) + '/..'
lines = json.load(open(f'{D}/lines.json')); words = json.load(open(f'{D}/voices/words.json'))
norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
ORD = {'first': '1st', 'second': '2nd', 'third': '3rd', 'fourth': '4th', 'fifth': '5th'}
ALIAS = {'orbitel': 'orbital'}   # near-homophone: Brian's "Orbitel" is heard as "Orbital" by Whisper (see VO-NOTES.md)

CUES = {
    'v1': ('v1', "The first text message was a Christmas card.", 0.200),
    'v2a': ('v2', "On the third of December, 1992, engineer Neil Papworth sat at a computer in Newbury", 2.533),
    'v2b': ('v2', "and typed in two words:", 7.9),
    'v3': ('v3', "It reached Richard Jarvis at the Christmas party.", 10.287),
    'v4': ('v4', "He read it on an Orbitel 901, a phone of more than two kilos that could not reply.", 12.847),
    'v5': ('v5', "Vodafone built texting as a better pager.", 17.747),
    'v6': ('v6', "Nobody guessed it would become how the world talks.", 20.277),
    'v7': ('v7', "A year later, Nokia added texting, with a beep for every message.", 22.795),
    'v8': ('v8', "What was the first text you ever sent, and who was it to?", 26.276),
}
# word index ranges into the whisper word list, per cue (v2 is split)
RANGES = {'v2a': (0, 15), 'v2b': (15, 20)}

out = {}
for cue_id, (line_id, text, cue_t) in CUES.items():
    sub = text.split()
    ws_all = words[line_id]
    line_t = next(L['t'] for L in lines if L['id'] == line_id)
    lo, hi = RANGES.get(cue_id, (0, len(ws_all)))
    ws = ws_all[lo:hi]
    res = []; j = 0
    for w in sub:
        target = norm(w)
        targets = {target, ORD.get(target, target), ALIAS.get(target, target)}
        acc = ''; t0 = None
        while j < len(ws) and acc not in targets:
            if t0 is None: t0 = max(0.0, ws[j][1])
            acc += norm(ws[j][0]); j += 1
        assert acc in targets, (cue_id, w, acc)
        abs_t = line_t + t0
        res.append(round(max(0.0, abs_t - cue_t), 3))
    out[cue_id] = res
json.dump(out, open(f'{D}/voices/words_rel.json', 'w'), indent=0)
print(json.dumps(out, indent=0))
