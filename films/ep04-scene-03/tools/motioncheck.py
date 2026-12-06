"""Scan final MP4 for one-frame black/NaN bloom tiles and measure motion continuity per second.
Usage: .venv/bin/python films/ep04-scene-03/tools/motioncheck.py films/ep04-scene-03/ep04-scene-03.mp4
"""
import sys, subprocess, numpy as np

f = sys.argv[1]
W, H = 480, 270
raw = subprocess.run(
    ['ffmpeg', '-v', 'error', '-i', f, '-vf', f'scale={W}:{H},format=gray', '-f', 'rawvideo', '-'],
    capture_output=True, check=True,
).stdout
fr = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.int16)

# Check central 16x9 tile grid at 480x270 (30x30px tiles) for one-frame black NaN blocks
tiles = fr[:, 15:255, 30:450].reshape(len(fr), 8, 30, 14, 30).max(axis=(2, 4))
bad = [i for i in range(1, len(tiles) - 1)
       if ((tiles[i] < 3) & (tiles[i - 1] > 20) & (tiles[i + 1] > 20)).any()]

d = np.abs(np.diff(fr, axis=0)).mean(axis=(1, 2))
fps = 24
per = [d[i * fps:(i + 1) * fps].mean() for i in range(len(d) // fps)]
jump = max(d[i] / max(0.25, np.median(d[max(0, i - 3):i + 4])) for i in range(len(d)))
print(f"frames {len(fr)} | black/NaN-block frames: {bad[:10] if bad else 'none'}")
print("motion/s:", " ".join(f"{x:.1f}" for x in per))
print(f"slowest {min(per):.2f} | fastest {max(per):.2f} | worst jump ratio {jump:.2f}")
sys.exit(1 if bad else 0)
