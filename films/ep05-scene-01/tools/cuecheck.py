#!/usr/bin/env python3
"""Beat-grid cue alignment checker for ep04-scene-07 (96 BPM, 16th-note grid = 0.15625 s)."""
import argparse, json, os, sys

ap = argparse.ArgumentParser()
ap.add_argument('--grid', type=float, default=None)
ap.add_argument('--tol', type=float, default=0.002)
a = ap.parse_args()

HERE = os.path.dirname(os.path.abspath(__file__))
FILM = os.path.dirname(HERE)
scene = json.load(open(os.path.join(FILM, 'scenes', 'film.json')))
BPM = scene['cues']['bpm']
STEP = a.grid if a.grid is not None else (60.0 / BPM / 4.0)
GRID_TYPES = {'hook', 'pier', 'stamp', 'ruler', 'land', 'pin', 'tag', 'strike', 'arrow', 'reveal'}
hits = [e for e in scene['ev'] if e['type'] in GRID_TYPES]
bad = 0
for e in hits:
    t = e['t']
    k = round(t / STEP)
    err_ms = abs(t - k * STEP) * 1000.0
    ok = err_ms <= a.tol * 1000.0
    if not ok:
        bad += 1
    print(f"{'OK ' if ok else 'BAD'} t={t:7.4f}s  {e['type']:8s}  err={err_ms:5.2f} ms")
print(f"cuecheck: {len(hits) - bad}/{len(hits)} hits locked to {BPM} BPM 16th-note grid ({STEP:.5f} s)")
sys.exit(1 if bad else 0)
