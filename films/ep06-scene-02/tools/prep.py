"""Turn western Lake Erie raw tiles into bright daytime 3D Map Explainer fine terrain assets.

Critical Lake Erie handling:
- Water surface sits at ~173.8 m ASL in AWS Terrain Tiles (NOT 0 m!). Subtract LAKE_SURF first.
- Summer Sentinel-2 cloudless 2016 water in western Lake Erie is greenish-teal (G > R, B > R).
- Keep only water components connected to the eastern open Lake Erie edge so inland farms stay land.
- Bathymetry: shoreline sloping to ~16 ft (4.88 m) plateau around WE08 + dredged 500 ft x 28 ft (8.53 m)
  Toledo Harbor Entrance Channel so depth contrast reads immediately on screen.

Writes assets/height.bin, assets/albedo.jpg, assets/water.png, assets/meta.json.
usage (library root): .venv/bin/python -I films/ep06-scene-02/tools/prep.py films/ep06-scene-02
"""
import sys, os, json, math
import numpy as np
from PIL import Image
from scipy import ndimage

D = sys.argv[1]
RAW = os.path.join(D, 'out', 'raw')
OUT = os.path.join(D, 'assets')
os.makedirs(OUT, exist_ok=True)
Image.MAX_IMAGE_PIXELS = None
m = json.load(open(os.path.join(RAW, 'bbox.json')))
W, S, E, N = m['bbox']


def merc(lon, lat, z):
    n = 2 ** z * 256
    return (lon + 180.0) / 360.0 * n, (1.0 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2.0 * n


# ---- imagery crop (z13 pixels) ----
s2m = m['s2']
z = s2m['z']
x0, y0 = merc(W, N, z)
x1, y1 = merc(E, S, z)
ox, oy = s2m['tx0'] * 256, s2m['ty0'] * 256
img = Image.open(os.path.join(RAW, f's2_z{z}.jpg')).convert('RGB')
box = (int(x0 - ox), int(y0 - oy), int(x1 - ox), int(y1 - oy))
img = img.crop(box)
IW, IH = img.size
print('raw fine image:', IW, IH)

latc = (S + N) / 2.0
km_px = 40075.016 * math.cos(math.radians(latc)) / (2 ** z * 256)

# ---- terrain crop at z12, upsampled to the image grid ----
tm = m['terrain']
zt = tm['z']
tx0, ty0 = merc(W, N, zt)
tx1, ty1 = merc(E, S, zt)
tox, toy = tm['tx0'] * 256, tm['ty0'] * 256
t = np.asarray(Image.open(os.path.join(RAW, f'terrain_z{zt}.png')).convert('RGB'), np.float64)
h = t[..., 0] * 256.0 + t[..., 1] + t[..., 2] / 256.0 - 32768.0
ys = (np.arange(IH) + 0.5) / IH * (ty1 - ty0) + ty0 - toy - 0.5
xs = (np.arange(IW) + 0.5) / IW * (tx1 - tx0) + tx0 - tox - 0.5
X, Y = np.meshgrid(xs, ys)
hi = ndimage.map_coordinates(h, [Y, X], order=3, mode='nearest').astype(np.float32)

# ---- Lake Erie surface datum (median of eastern open water lon > -83.30, lat in [41.76, 41.87]) ----
lons = np.linspace(W, E, IW)[None, :]
lats = np.linspace(N, S, IH)[:, None]
open_box = (lons > -83.30) & (lats > 41.76) & (lats < 41.87)
LAKE_SURF = float(np.median(hi[open_box]))
print(f'LAKE_SURF = {LAKE_SURF:.3f} m ASL (open water p10={np.percentile(hi[open_box],10):.2f}, p90={np.percentile(hi[open_box],90):.2f})')
h_rel = hi - LAKE_SURF

# ---- water mask: Lake Erie greenish-teal summer imagery + relative elevation ----
a = np.asarray(img, np.float32) / 255.0
r, g, b = a[..., 0], a[..., 1], a[..., 2]
lum = 0.3 * r + 0.59 * g + 0.11 * b
water_raw = ((h_rel <= 0.85) & (lum < 0.42)) | ((h_rel < 3.0) & (g > r + 0.03) & (b > r + 0.02) & (lum < 0.36))
water_raw = ndimage.binary_opening(water_raw, iterations=2)
water_raw = ndimage.binary_closing(water_raw, iterations=3)

# Keep only components touching the eastern Lake Erie boundary (plus large connected bays/harbors)
lab, n = ndimage.label(water_raw)
east_labels = np.unique(lab[:, -16:])
east_labels = east_labels[east_labels > 0]
water = np.isin(lab, east_labels)
# Also preserve Safe Harbor Toledo Beach / Bolles Harbor marinas if separated by a 1-2 px jetty
close_w = ndimage.binary_closing(water_raw, iterations=4)
lab2, _ = ndimage.label(close_w)
east_lab2 = np.unique(lab2[:, -16:])
east_lab2 = east_lab2[east_lab2 > 0]
keep_near = np.isin(lab2, east_lab2) & (h_rel < 2.2) & (g > r + 0.015) & (lum < 0.30)
water = water | keep_near
water = ndimage.binary_fill_holes(water)  # wait: avoid filling islands! Instead only fill tiny holes
# Undo island fills properly: re-mask land where clearly elevated & bright warm soil/trees
island_land = (h_rel > 1.8) & (r >= g - 0.01) & (lum > 0.22)
water = ndimage.binary_opening(water & ~island_land, iterations=1, border_value=1)
land = ~water
print(f'water fraction: {water.mean():.3f}')

# ---- bathymetry: realistic western Lake Erie ~16 ft (4.88 m) plateau + 28 ft (8.53 m) Toledo Harbor Channel ----
# Pad open eastern border so EDT never treats the frame edge as a shoreline
w_pad = np.pad(water, ((0, 0), (0, 200)), mode='edge')
dist_land_km = ndimage.distance_transform_edt(w_pad)[:, :-200].astype(np.float32) * km_px
# Shoreline drops gently from 0.8 m -> 4.88 m (16 ft) by ~2.5 km offshore, up to ~6.8 m far east
east_t = np.clip((lons - (-83.34)) / 0.26, 0.0, 1.0).astype(np.float32)
nat_depth = 0.8 + 4.08 * (1.0 - np.exp(-dist_land_km / 1.15)) + 1.8 * east_t * np.clip(dist_land_km / 3.0, 0.0, 1.0)
# Anchor WE08 region right around 16.0 ft (4.88 m)
def ll_to_px(lon, lat):
    mx, my = merc(lon, lat, z)
    return mx - x0, my - y0

CH_PTS = [
    (-83.465, 41.702),   # Maumee Bay approach
    (-83.3283, 41.7617), # Toledo Harbor Lighthouse
    (-83.1940, 41.8260), # Toledo Outer Light
    (-83.0200, 41.9080), # Extend cleanly beyond eastern frame edge
]
DW, DH = IW // 4, IH // 4
gx = (np.arange(DW) + 0.5) * 4.0
gy = (np.arange(DH) + 0.5) * 4.0
GX, GY = np.meshgrid(gx, gy)
dmin_px = np.full((DH, DW), 1e9, np.float32)
for i in range(len(CH_PTS) - 1):
    ax, ay = ll_to_px(*CH_PTS[i])
    bx, by = ll_to_px(*CH_PTS[i + 1])
    vx, vy = bx - ax, by - ay
    v2 = vx * vx + vy * vy + 1e-9
    tseg = np.clip(((GX - ax) * vx + (GY - ay) * vy) / v2, 0.0, 1.0)
    dmin_px = np.minimum(dmin_px, np.hypot(GX - (ax + tseg * vx), GY - (ay + tseg * vy)))

d_ch_km = np.asarray(Image.fromarray(dmin_px * km_px).resize((IW, IH), Image.BILINEAR), np.float32)
# 500 ft wide = 152.4 m (half-width 0.0762 km); slightly widened skirt for crisp visible bathymetric trench on map
ch_mask = np.clip((0.24 - d_ch_km) / 0.11, 0.0, 1.0)
ch_mask = ch_mask * ch_mask * (3.0 - 2.0 * ch_mask)
depth_m = np.maximum(nat_depth, nat_depth + (8.53 - nat_depth) * ch_mask)
hl = np.where(land, np.maximum(h_rel, 1.0), -depth_m)

# ---- BRIGHT HIGH-CONTRAST DAYTIME ALBEDO ----
lin = a ** 2.2
L = lin.copy()
l = (L * [0.2126, 0.7152, 0.0722]).sum(-1, keepdims=True)
L = l + (L - l) * 0.88                          # crisp daytime natural greens & warm farmland
L = L * np.array([1.14, 1.08, 0.94])            # warm late-afternoon sunlight lift
L = np.clip(L * 1.18, 0.0, 1.0)                 # brightly lit daytime exposure
L = L ** 0.94 * 1.04

# Daytime Lake Erie water: luminous cerulean-teal 16-ft plateau (#297888 / #1E5F74) vs deep navy 28-ft channel (#0C314A)
dep = np.clip(-hl, 0.0, 10.5)
teal_hi = np.array([0.025, 0.195, 0.255])       # bright shoreline/shallow #297888 linear approx
teal_mid = np.array([0.015, 0.125, 0.195])      # 16-ft basin plateau #1E5F74
navy_ch = np.array([0.004, 0.032, 0.072])       # 28-ft dredged channel #0C314A

dd_base = np.clip((dep - 1.2) / 4.2, 0.0, 1.0)[..., None]
sea_base = teal_hi * (1.0 - dd_base) + teal_mid * dd_base
# Keep a clean hint of real S2 lake texture (subtle sediment/current streaks)
s2sea = lin * np.array([0.55, 0.95, 1.10])
sea = 0.76 * sea_base + 0.24 * s2sea
# Crisp navy trench inside Toledo Harbor Channel
dd_ch = np.clip((dep - 5.4) / 2.8, 0.0, 1.0)[..., None]
sea = sea * (1.0 - dd_ch * 0.88) + navy_ch * (dd_ch * 0.88)
# Extra shallow turquoise lip right along the true shoreline (never frame edge)
shore_lip = (np.exp(-dist_land_km / 0.35) * np.clip((-83.12 - lons) / 0.04, 0.0, 1.0))[..., None]
sea = sea * (1.0 - shore_lip * 0.32) + np.array([0.045, 0.26, 0.29]) * (shore_lip * 0.32)

wm = ndimage.gaussian_filter(water.astype(np.float32), 1.2, mode='nearest')[..., None]
alb = L * (1.0 - wm) + sea * wm
alb8 = (np.clip(alb, 0.0, 1.0) ** (1.0 / 2.2) * 255.0 + 0.5).astype(np.uint8)

# Resize albedo to max 2048 px on long edge for fast WebGL uploads & compact sync
alb_im = Image.fromarray(alb8)
scale_max = max(IW, IH)
if scale_max > 2048:
    rw = round(IW * 2048 / scale_max)
    rh = round(IH * 2048 / scale_max)
    alb_im = alb_im.resize((rw, rh), Image.LANCZOS)
else:
    rw, rh = IW, IH
alb_im.save(os.path.join(OUT, 'albedo.jpg'), quality=92)
Image.fromarray((wm[..., 0] * 255).astype(np.uint8)).resize((rw // 2, rh // 2), Image.LANCZOS).save(os.path.join(OUT, 'water.png'))

# ---- height grid (~512 max dim) ----
hmax_dim = 512
GW = round(IW * hmax_dim / max(IW, IH))
GH = round(IH * hmax_dim / max(IW, IH))
hg = np.asarray(Image.fromarray(hl).resize((GW, GH), Image.BILINEAR), np.float32)
hg.astype('<f4').tofile(os.path.join(OUT, 'height.bin'))

meta = {
    'GW': GW, 'GH': GH, 'IW': IW, 'IH': IH, 'RW': rw, 'RH': rh,
    'bbox': [W, S, E, N], 'z': z,
    'merc': [x0, y0, x1, y1], 'km_px': km_px,
    'width_km': IW * km_px, 'height_km': IH * km_px,
    'lake_surf_m': LAKE_SURF,
    'hmax': float(hl.max()), 'hmin': float(hl.min()),
}
json.dump(meta, open(os.path.join(OUT, 'meta.json'), 'w'), indent=1)
print('meta:', meta)
