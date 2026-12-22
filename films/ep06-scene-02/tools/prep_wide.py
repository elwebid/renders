"""Turn wide western Lake Erie raw tiles into backdrop assets matching prep.py's datum and bright daytime grade.

Writes assets/wide_height.bin, assets/wide_water.png, assets/wide_albedo.jpg, assets/wide_meta.json.
usage (library root): .venv/bin/python -I films/ep06-scene-02/tools/prep_wide.py films/ep06-scene-02
"""
import sys, os, json, math
import numpy as np
from PIL import Image
from scipy import ndimage

D = sys.argv[1]
RAW = os.path.join(D, 'out', 'raw')
OUT = os.path.join(D, 'assets')
Image.MAX_IMAGE_PIXELS = None
m = json.load(open(os.path.join(RAW, 'wbbox.json')))
W, S, E, N = m['bbox']
fine = json.load(open(os.path.join(OUT, 'meta.json')))
LAKE_SURF = fine['lake_surf_m']


def merc(lon, lat, z):
    n = 2 ** z * 256
    return (lon + 180.0) / 360.0 * n, (1.0 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2.0 * n


s2m = m['s2']
z = s2m['z']
x0, y0 = merc(W, N, z)
x1, y1 = merc(E, S, z)
img = Image.open(os.path.join(RAW, f'ws2_z{z}.jpg')).convert('RGB')
img = img.crop((int(x0 - s2m['tx0'] * 256), int(y0 - s2m['ty0'] * 256), int(x1 - s2m['tx0'] * 256), int(y1 - s2m['ty0'] * 256)))
IW, IH = img.size
km_px = fine['km_px'] * 2 ** (fine['z'] - z)

tm = m['terrain']
zt = tm['z']
tx0, ty0 = merc(W, N, zt)
tx1, ty1 = merc(E, S, zt)
t = np.asarray(Image.open(os.path.join(RAW, f'wterrain_z{zt}.png')).convert('RGB'), np.float64)
h = t[..., 0] * 256.0 + t[..., 1] + t[..., 2] / 256.0 - 32768.0
ys = (np.arange(IH) + 0.5) / IH * (ty1 - ty0) + ty0 - tm['ty0'] * 256 - 0.5
xs = (np.arange(IW) + 0.5) / IW * (tx1 - tx0) + tx0 - tm['tx0'] * 256 - 0.5
X, Y = np.meshgrid(xs, ys)
hi = ndimage.map_coordinates(h, [Y, X], order=3, mode='nearest').astype(np.float32)
h_rel = hi - LAKE_SURF

a = np.asarray(img, np.float32) / 255.0
r, g, b = a[..., 0], a[..., 1], a[..., 2]
lum = 0.3 * r + 0.59 * g + 0.11 * b
water_raw = ((h_rel <= 1.2) & (lum < 0.42)) | ((h_rel < 4.0) & (g > r + 0.025) & (b > r + 0.015) & (lum < 0.36))
water_raw = ndimage.binary_opening(water_raw, iterations=1)
water_raw = ndimage.binary_closing(water_raw, iterations=2)
lab, _ = ndimage.label(water_raw)
east_labels = np.unique(lab[:, -20:])
east_labels = east_labels[east_labels > 0]
water = np.isin(lab, east_labels)
# Keep Lake St. Clair (north-east edge) if present
ne_labels = np.unique(lab[:40, -140:])
ne_labels = ne_labels[ne_labels > 0]
water = water | np.isin(lab, ne_labels)
land = ~water
print(f'wide water fraction: {water.mean():.3f}')

dist_land_km = ndimage.distance_transform_edt(water).astype(np.float32) * km_px
depth_m = 1.0 + 4.5 * (1.0 - np.exp(-dist_land_km / 2.2)) + 3.5 * np.clip(dist_land_km / 18.0, 0.0, 1.0)
hl = np.where(land, np.maximum(h_rel, 1.0), -depth_m)

lin = a ** 2.2
L = lin.copy()
l = (L * [0.2126, 0.7152, 0.0722]).sum(-1, keepdims=True)
L = l + (L - l) * 0.88
L = L * np.array([1.14, 1.08, 0.94])
L = np.clip(L * 1.18, 0.0, 1.0)
L = L ** 0.94 * 1.04

dep = np.clip(-hl, 0.0, 10.5)
teal_hi = np.array([0.025, 0.195, 0.255])
teal_mid = np.array([0.015, 0.125, 0.195])
deep_e = np.array([0.008, 0.068, 0.128])
dd1 = np.clip((dep - 1.2) / 4.2, 0.0, 1.0)[..., None]
dd2 = np.clip((dep - 5.2) / 4.0, 0.0, 1.0)[..., None]
sea = teal_hi * (1.0 - dd1) + teal_mid * dd1
sea = sea * (1.0 - dd2 * 0.72) + deep_e * (dd2 * 0.72)
s2sea = lin * np.array([0.55, 0.95, 1.10])
sea = 0.78 * sea + 0.22 * s2sea

wm = ndimage.gaussian_filter(water.astype(np.float32), 0.8)[..., None]
alb = L * (1.0 - wm) + sea * wm
alb8 = (np.clip(alb, 0.0, 1.0) ** (1.0 / 2.2) * 255.0 + 0.5).astype(np.uint8)
alb_im = Image.fromarray(alb8)
scale_max = max(IW, IH)
if scale_max > 2048:
    rw = round(IW * 2048 / scale_max)
    rh = round(IH * 2048 / scale_max)
    alb_im = alb_im.resize((rw, rh), Image.LANCZOS)
else:
    rw, rh = IW, IH
alb_im.save(os.path.join(OUT, 'wide_albedo.jpg'), quality=90)
Image.fromarray((wm[..., 0] * 255).astype(np.uint8)).resize((rw // 2, rh // 2), Image.LANCZOS).save(os.path.join(OUT, 'wide_water.png'))

hmax_dim = 384
GW = round(IW * hmax_dim / max(IW, IH))
GH = round(IH * hmax_dim / max(IW, IH))
hg = np.asarray(Image.fromarray(hl).resize((GW, GH), Image.BILINEAR), np.float32)
hg.astype('<f4').tofile(os.path.join(OUT, 'wide_height.bin'))

meta = {
    'GW': GW, 'GH': GH, 'IW': IW, 'IH': IH, 'RW': rw, 'RH': rh,
    'bbox': [W, S, E, N], 'z': z,
    'merc': [x0, y0, x1, y1], 'km_px': km_px,
    'width_km': IW * km_px, 'height_km': IH * km_px,
}
json.dump(meta, open(os.path.join(OUT, 'wide_meta.json'), 'w'), indent=1)
print('wide_meta:', meta)
