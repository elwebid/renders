"""Bake crisp late-afternoon WNW sun shadows (~24 deg elevation) for western Lake Erie meshes.

Matches EX = 14.0 vertical exaggeration used in index.html (coastal plain rises gently above Lake Erie).
Writes assets/shadow.png and assets/wide_shadow.png.
usage (library root): .venv/bin/python -I films/ep06-scene-02/tools/bake.py films/ep06-scene-02
"""
import sys, os, json, math
import numpy as np
from PIL import Image
from scipy import ndimage

D = sys.argv[1]
A = os.path.join(D, 'assets')
EX = 14.0
SUN = np.array([-160.0, 74.0, -45.0])  # WNW late-afternoon August sun, ~24 deg elevation
hor = math.hypot(SUN[0], SUN[2])
TAN = SUN[1] / hor
dx, dz = SUN[0] / hor, SUN[2] / hor


def bake(hfile, mfile, out, up=2, reach=18.0):
    m = json.load(open(os.path.join(A, mfile)))
    GW, GH = m['GW'], m['GH']
    h = np.fromfile(os.path.join(A, hfile), '<f4').reshape(GH, GW)
    y = np.maximum(h, 0.0) / 1000.0 * EX
    if up > 1:
        y = ndimage.zoom(y, up, order=1)
    H, Wd = y.shape
    kx = m['width_km'] / (Wd - 1)
    kz = m['height_km'] / (H - 1)
    step = min(kx, kz) * 0.8
    R, C = np.mgrid[0:H, 0:Wd].astype(np.float32)
    occ = np.zeros_like(y)
    d = step
    while d < reach:
        rr = R + dz * d / kz
        cc = C + dx * d / kx
        hs = ndimage.map_coordinates(y, [rr, cc], order=1, mode='nearest')
        ray = y + d * TAN
        occ = np.maximum(occ, (hs - ray) / (0.015 + d * 0.04))
        d += step * (1.0 + d / 20.0)
    lit = np.clip(1.0 - occ * 0.65, 0.35, 1.0)  # keep daytime shadows airy & readable!
    lit = lit * lit * (3.0 - 2.0 * lit)
    Image.fromarray((lit * 255 + 0.5).astype(np.uint8)).save(os.path.join(A, out))
    print(out, Wd, H, 'min_lit:', round(float(lit.min()), 3), 'shadowed(<0.8):', round(float((lit < 0.8).mean()), 4))


bake('height.bin', 'meta.json', 'shadow.png', up=2, reach=12.0)
bake('wide_height.bin', 'wide_meta.json', 'wide_shadow.png', up=2, reach=36.0)
