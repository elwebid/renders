"""Generate subtitles_en.srt from timeline.json (exact match to burned-in captions)."""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
FILM = os.path.abspath(os.path.join(HERE, '..'))
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(FILM, '..', '..'))
sys.path.insert(0, LIB)

tl = json.load(open(os.path.join(FILM, 'timeline.json')))
out_path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(FILM, 'subtitles_en.srt')

def fmt(sec):
    ms = int(round(sec * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f'{h:02d}:{m:02d}:{s:02d},{ms:03d}'

lines = []
for i, cue in enumerate(tl['subs'], 1):
    lines.append(f'{i}\n{fmt(cue["t0"])} --> {fmt(cue["t1"])}\n{cue["text"]}\n')

with open(out_path, 'w', encoding='utf-8') as f:
    f.write('\n'.join(lines))
print(f'wrote {out_path} ({len(tl["subs"])} cues)')
