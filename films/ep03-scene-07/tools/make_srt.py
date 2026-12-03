"""Generate subtitles_en.srt from cues.json using core/render/srt.py conventions."""
import json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
DEMO = os.path.abspath(os.path.join(HERE, '..'))
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(DEMO, '..', '..'))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(DEMO, 'subtitles_en.srt')

cues_path = os.path.join(DEMO, 'cues.json')
subprocess.run([sys.executable, os.path.join(LIB, 'core', 'render', 'srt.py'), cues_path, OUT], check=True)
print(f'wrote {OUT}')
