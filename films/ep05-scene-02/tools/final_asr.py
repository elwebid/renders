#!/usr/bin/env python3
"""Final-mix speech verification: extract each narration line from the mastered MP4 and verify with faster-whisper."""
import json, os, re, subprocess, sys, tempfile, difflib

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
film = sys.argv[1]
model = sys.argv[sys.argv.index('--model') + 1] if '--model' in sys.argv else 'small.en'

from faster_whisper import WhisperModel
M = WhisperModel(model, device='cpu', compute_type='int8')

NW = {
    'zero': '0', 'one': '1', 'two': '2', 'three': '3', 'four': '4',
    'five': '5', 'six': '6', 'seven': '7', 'eight': '8', 'nine': '9',
    'ten': '10', 'twenty': '20', 'thirty': '30', 'forty': '40',
    'fifty': '50', 'sixty': '60', 'seventy': '70', 'eighty': '80',
    'ninety': '90', 'hundred': '100', 'thousand': '1000',
    'seventies': '1970s', 'us': 'us', 'ntsb': 'ntsb',
}
def norm(t):
    t = re.sub(r'(\d),(\d)', r'\1\2', t.lower())
    t = re.sub(r'\bu\.s\.', 'us', t)
    t = re.sub(r'[^a-z0-9 ]', ' ', t)
    return ''.join(NW.get(w, w) for w in t.split())

lines = {l['id']: l for l in json.load(open(os.path.join(HERE, 'voice', 'lines.json'), encoding='utf-8'))}
tl = json.load(open(os.path.join(HERE, 'timeline.json'), encoding='utf-8'))

os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
bad = 0
for item in tl['vo']:
    k = item['id']
    t0 = max(0.0, item['t0'] - 0.25)
    d = item['dur'] + 0.50
    tmp = tempfile.mktemp(suffix='.wav', dir=os.path.join(HERE, 'out'))
    subprocess.run([
        'ffmpeg', '-v', 'error', '-y', '-ss', f'{t0:.2f}', '-t', f'{d:.2f}',
        '-i', film, '-ac', '1', '-ar', '16000', tmp,
    ], check=True)
    segs, _ = M.transcribe(tmp, language='en')
    heard = ' '.join(s.text for s in segs)
    os.remove(tmp)
    want = lines[k].get('asr') or lines[k]['text']
    r = difflib.SequenceMatcher(None, norm(want), norm(heard)).ratio()
    ok = r >= 0.85
    bad += not ok
    print(f"{'OK ' if ok else 'BAD'} {k:4s} {r:.2f} | {want} -> {heard.strip()}")

print('final mix speech check:', 'OK' if not bad else f'{bad} lines below 0.85')
sys.exit(1 if bad else 0)
