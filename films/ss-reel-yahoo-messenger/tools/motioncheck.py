# Streaming picture check on final 1080x1920 30fps vertical film:
# detects blank/NaN-block frames, reports per-second motion, and measures Frame 0 vs final Frame loop MAD.
# usage: .venv/bin/python -I films/ss-reel-yahoo-messenger/tools/motioncheck.py <film.mp4>
import sys
import subprocess
import numpy as np

f = sys.argv[1]
W, H = 1080, 1920
frame_bytes = W * H
p = subprocess.Popen(
    ['ffmpeg', '-v', 'error', '-i', f, '-vf', 'format=gray', '-f', 'rawvideo', '-'],
    stdout=subprocess.PIPE
)

prev_tiles = None
prev2_tiles = None
prev_small = None
first_small = None
last_small = None
bad = []
diffs = []
idx = 0

while True:
    buf = p.stdout.read(frame_bytes)
    if len(buf) < frame_bytes:
        break
    a = np.frombuffer(buf, np.uint8).reshape(H, W)
    # 64x64 interior tile max (detects any one-frame NaN black square after bloom)
    tiles = a[64:1856, 64:1024].reshape(28, 64, 15, 64).max(axis=(1, 3))
    if prev_tiles is not None and prev2_tiles is not None:
        if ((prev_tiles < 3) & (prev2_tiles > 20) & (tiles > 20)).any():
            bad.append(idx - 1)
    prev2_tiles = prev_tiles
    prev_tiles = tiles

    small = a[::4, ::4].astype(np.int16)
    if first_small is None:
        first_small = small.copy()
    last_small = small
    if prev_small is not None:
        diffs.append(float(np.abs(small - prev_small).mean()))
    prev_small = small
    idx += 1

p.wait()
d = np.array(diffs, dtype=np.float64)
fps = 30
per = [d[i * fps:(i + 1) * fps].mean() for i in range(len(d) // fps)]
jump = max(d[i] / max(0.25, np.median(d[max(0, i - 3):i + 4])) for i in range(len(d))) if len(d) else 0.0
loop_mad = float(np.abs(last_small - first_small).mean()) if (first_small is not None and last_small is not None) else -1.0
print(f'frames {idx}  black/NaN-block frames: {bad[:10] if bad else "none"}')
print('motion per second: ' + ' '.join(f'{x:.1f}' for x in per))
print(f'slowest second {min(per):.2f}, fastest {max(per):.2f}, worst single-frame jump ratio {jump:.2f}, frame 0 vs last MAD {loop_mad:.2f}')
sys.exit(1 if bad else 0)
