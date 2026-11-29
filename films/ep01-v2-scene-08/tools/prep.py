"""Prepare real archival plate + backlit forensic technical document textures for ep01-v2-scene-08.
Outputs assets/tex/*.jpg, *.png and assets/tex/layout.json (exact texture-px boxes for lit lines & GZ grid).
Usage: python -I tools/prep.py <film_dir>"""
import sys, os, json
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

D = sys.argv[1]
RAW = os.path.join(D, 'assets', 'raw')
TEX = os.path.join(D, 'assets', 'tex')
FONTS = os.path.join(D, 'fonts')
os.makedirs(TEX, exist_ok=True)

rng = np.random.default_rng(202603)

def load_font(name, size):
    p = os.path.join(FONTS, name)
    if os.path.exists(p):
        return ImageFont.truetype(p, size)
    for fallback in ('IBMPlexMono-Regular.ttf', 'IBMPlexSans-VF.ttf'):
        fp = os.path.join(FONTS, fallback)
        if os.path.exists(fp):
            return ImageFont.truetype(fp, size)
    return ImageFont.load_default()

def paper_base(w, h, tone=(244, 242, 236), seed=1, vellum=False):
    r = np.random.default_rng(seed)
    # Subtle multi-scale paper fiber / translucent vellum grain (no vintage sepia!)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    nx = x / w - 0.5
    ny = y / h - 0.5
    edge = np.clip(1.0 - 0.045 * (nx * nx * 4.0 + ny * ny * 4.0), 0.90, 1.0)
    low = r.normal(0, 1.0, (h // 16 + 2, w // 16 + 2)).astype(np.float32)
    low = np.array(Image.fromarray(low).resize((w, h), Image.BICUBIC))
    fine = r.normal(0, 1.0, (h, w)).astype(np.float32)
    grain = low * (1.8 if vellum else 2.6) + fine * (1.4 if vellum else 2.2)
    arr = np.zeros((h, w, 3), np.float32)
    for c in range(3):
        arr[:, :, c] = tone[c] * edge + grain
    # Subtle realistic edge border line (backlit sheet cut edge)
    arr[0:3, :, :] *= 0.86
    arr[-3:, :, :] *= 0.86
    arr[:, 0:3, :] *= 0.86
    arr[:, -3:, :] *= 0.86
    if not vellum:
        # Very faint horizontal fold crease across middle of paper
        fy = int(h * 0.52)
        arr[fy - 2:fy + 2, :, :] -= np.array([[[4.0, 4.0, 4.5]]])
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGB')

def draw_rule(d, x0, y0, x1, y1, col=(34, 38, 44), w=2):
    d.line([(x0, y0), (x1, y1)], fill=col, width=w)

def text_box(d, xy, txt, font, fill=(24, 27, 32)):
    d.text(xy, txt, font=font, fill=fill)
    bb = d.textbbox(xy, txt, font=font)
    return [int(bb[0]), int(bb[1]), int(bb[2]), int(bb[3])]

LAYOUT = {}

# ---------------- 1. Real NASA Terra MODIS Tyrrhenian Sea Glass Plate Negative ----------------
modis_path = os.path.join(RAW, 'tyrrhenian_modis.jpg')
im_raw = Image.open(modis_path).convert('RGB')
# Crop cleanly to northern Sicily / Porticello / Tyrrhenian Sea (natural coastlines only)
mw, mh = im_raw.size
# The MODIS Tyrrhenian image (typically ~2000x2400) has northern Sicily in the lower-central region
crop = im_raw.crop((int(mw * 0.14), int(mh * 0.34), int(mw * 0.90), int(mh * 0.86)))
crop = crop.resize((2000, 1440), Image.LANCZOS)
# Convert to crisp silver-gelatin positive luminance (shader converts positive <-> negative)
lum = np.array(crop, dtype=np.float32)
gray = 0.28 * lum[:, :, 0] + 0.54 * lum[:, :, 1] + 0.18 * lum[:, :, 2]
p2, p98 = np.percentile(gray, [2, 98.5])
gray = np.clip((gray - p2) / max(1.0, p98 - p2), 0, 1)
gray = np.power(gray, 0.92) * 255.0
Image.fromarray(gray.astype(np.uint8), 'L').save(os.path.join(TEX, 'p1_sea.jpg'), quality=93)

# Emulsion mask: crisp glass plate with subtle authentic chamfered/chipped corner and edge rebate
mask = np.ones((1440, 2000), np.float32) * 255.0
yy, xx = np.mgrid[0:1440, 0:2000]
border = 22
mask[(xx < border) | (xx >= 2000 - border) | (yy < border) | (yy >= 1440 - border)] = 0.0
# Authentic subtle broken glass corner on top-right
corner_dist = (xx - 1935) + (68 - yy)
mask[corner_dist > 34] = 0.0
m_img = Image.fromarray(mask.astype(np.uint8), 'L').filter(ImageFilter.GaussianBlur(1.5))
m_img.save(os.path.join(TEX, 'p1_sea_mask.png'))
LAYOUT['p1'] = {'size': [2000, 1440]}

# ---------------- 2. DOC-01: Early Inquiry & Press Dossier Slip ----------------
W1, H1 = 1600, 1180
im1 = paper_base(W1, H1, tone=(245, 243, 237), seed=101)
d1 = ImageDraw.Draw(im1)
f_m22 = load_font('IBMPlexMono-Regular.ttf', 22)
f_m26 = load_font('IBMPlexMono-Medium.ttf', 26)
f_m30 = load_font('IBMPlexMono-Bold.ttf', 30)
f_s28 = load_font('IBMPlexSans-VF.ttf', 28)
f_s34 = load_font('IBMPlexSans-VF.ttf', 34)
f_s42 = load_font('IBMPlexSans-VF.ttf', 42)
f_sr46 = load_font('SourceSerif4-VF.ttf', 46)
f_m18 = load_font('IBMPlexMono-Regular.ttf', 18)

INK = (22, 25, 30)
SUB = (76, 82, 92)
MUT = (118, 124, 134)

d1.text((96, 80), 'ARCHIVE FILE 01  ·  POST-CASUALTY INQUIRY RECORD', font=f_m22, fill=SUB)
d1.text((1260, 80), 'REF: MAIB-22/2026', font=f_m22, fill=SUB)
draw_rule(d1, 96, 120, W1 - 96, 120, INK, 3)

d1.text((96, 152), 'EARLY DEBATE & INVESTIGATION SCOPE', font=f_sr46, fill=INK)
d1.text((96, 218), 'Sinking of sailing yacht Bayesian  ·  Off Porticello, Sicily  ·  19 August 2024', font=f_m22, fill=SUB)
draw_rule(d1, 96, 266, W1 - 96, 266, (170, 174, 180), 1)

d1.text((96, 308), '01  PUBLIC & BUILDER CLAIMS (MONTHS FOLLOWING LOSS)', font=f_m26, fill=SUB)
b_build1 = text_box(d1, (96, 358), 'Builders insisted the yacht was safe if operated properly,', font=f_s42, fill=INK)
b_build2 = text_box(d1, (96, 418), 'pointing initial scrutiny toward vessel handling on board.', font=f_s34, fill=SUB)

draw_rule(d1, 96, 496, W1 - 96, 496, (195, 198, 204), 1)
d1.text((96, 534), '02  LOCAL JUDICIAL SCRUTINY', font=f_m26, fill=SUB)
b_pros1 = text_box(d1, (96, 584), 'Local prosecutors examined the crew for possible error,', font=f_s42, fill=INK)
b_pros2 = text_box(d1, (96, 644), 'focusing early debate on human actions during the squall.', font=f_s34, fill=SUB)

draw_rule(d1, 96, 732, W1 - 96, 732, INK, 2)
d1.text((96, 770), '03  TECHNICAL INVESTIGATION MANDATE', font=f_m26, fill=INK)
b_maib = text_box(d1, (96, 822), 'UK MAIB commissioned the Wolfson Unit, University of Southampton', font=f_s34, fill=INK)
d1.text((96, 878), 'Independent naval-architecture reconstruction of vessel stability & wind heeling.', font=f_m22, fill=SUB)

# Stamp box on right
d1.rectangle([1070, 960, 1504, 1044], outline=(60, 66, 74), width=2)
d1.text((1094, 976), 'FORWARDED TO HYDRODYNAMICS', font=f_m22, fill=(52, 58, 66))
d1.text((1094, 1006), 'SEE REPORT 2980mp-ms REV 9', font=f_m18, fill=SUB)

draw_rule(d1, 96, 1084, W1 - 96, 1084, (185, 188, 194), 1)
d1.text((96, 1104), 'ARCHIVAL RECONSTRUCTION  ·  VERIFIED SOURCE: UK MAIB REPORT NO. 22/2026', font=f_m18, fill=MUT)

im1.save(os.path.join(TEX, 'doc1_inquiry.jpg'), quality=94)
LAYOUT['doc1'] = {'size': [W1, H1], 'builder': b_build1, 'pros': b_pros1, 'maib': b_maib}

# ---------------- 3. DOC-02: University of Southampton Wolfson Unit Technical Report ----------------
W2, H2 = 1650, 2150
im2 = paper_base(W2, H2, tone=(247, 246, 242), seed=202)
d2 = ImageDraw.Draw(im2)
f_m24 = load_font('IBMPlexMono-Regular.ttf', 24)
f_m28 = load_font('IBMPlexMono-Medium.ttf', 28)
f_m36 = load_font('IBMPlexMono-Bold.ttf', 36)
f_m48 = load_font('IBMPlexMono-Bold.ttf', 48)
f_s32 = load_font('IBMPlexSans-VF.ttf', 32)
f_s40 = load_font('IBMPlexSans-VF.ttf', 40)
f_sr54 = load_font('SourceSerif4-VF.ttf', 54)
f_sr64 = load_font('SourceSerif4-VF.ttf', 64)

# Crisp engineering cover border
d2.rectangle([74, 74, W2 - 74, H2 - 74], outline=(40, 44, 52), width=3)
d2.rectangle([86, 86, W2 - 86, H2 - 86], outline=(165, 170, 178), width=1)

# Institution header
d2.text((134, 134), 'FACULTY OF ENGINEERING AND PHYSICAL SCIENCES', font=f_m22, fill=SUB)
b_uof = text_box(d2, (134, 176), 'UNIVERSITY OF SOUTHAMPTON', font=f_sr54, fill=INK)
b_wulf = text_box(d2, (134, 252), 'WOLFSON UNIT FOR MARINE TECHNOLOGY', font=f_m36, fill=INK)
d2.text((134, 302), 'AND INDUSTRIAL AERODYNAMICS', font=f_m28, fill=SUB)
draw_rule(d2, 134, 366, W2 - 134, 366, INK, 4)

# Report number block
d2.text((134, 412), 'TECHNICAL INVESTIGATION REPORT', font=f_m24, fill=SUB)
b_rep = text_box(d2, (134, 458), 'REPORT 2980mp-ms  ·  REV 9', font=f_m48, fill=INK)
b_date = text_box(d2, (134, 534), 'ISSUE DATE: MARCH 2026', font=f_m30, fill=SUB)

draw_rule(d2, 134, 608, W2 - 134, 608, (175, 180, 186), 2)

# Subject block
d2.text((134, 650), 'INVESTIGATION SUBJECT', font=f_m22, fill=MUT)
b_subj = text_box(d2, (134, 694), 'Stability & Wind-Heeling Physics', font=f_sr64, fill=INK)
d2.text((134, 774), 'Reconstruction — Sailing Yacht Bayesian', font=f_sr54, fill=INK)

# Metadata grid
y_meta = 890
rows_meta = [
    ('COMMISSIONED BY', 'UK Marine Accident Investigation Branch (MAIB)'),
    ('PARENT REPORT',   'UK MAIB Report No. 22/2026'),
    ('DOCUMENT REF',    '2980mp-ms · Revision 9 (March 2026)'),
    ('ANALYSIS SCOPE',  'Intact Statical Stability (GZ) & Beam-Wind Heeling'),
    ('CASES EVALUATED', 'Certified Sailing Condition vs. At-Anchor Condition'),
]
for idx, (k, v) in enumerate(rows_meta):
    ry = y_meta + idx * 82
    draw_rule(d2, 134, ry, W2 - 134, ry, (200, 204, 210), 1)
    d2.text((146, ry + 22), k, font=f_m22, fill=SUB)
    d2.text((490, ry + 20), v, font=f_s32, fill=INK)
draw_rule(d2, 134, y_meta + len(rows_meta) * 82, W2 - 134, y_meta + len(rows_meta) * 82, INK, 2)

# Executive note block
d2.text((134, 1360), 'ABSTRACT OF TECHNICAL MANDATE', font=f_m24, fill=SUB)
b_abs1 = text_box(d2, (134, 1412), 'Rebuild exact hydrostatics, righting-lever (GZ) curves,', font=f_s40, fill=INK)
b_abs2 = text_box(d2, (134, 1468), 'and aerodynamic beam-gust heeling moments across both', font=f_s40, fill=INK)
b_abs3 = text_box(d2, (134, 1524), 'certified under-sail and unassessed at-anchor conditions.', font=f_s40, fill=INK)

# Technical stamp & drafting registration marks
d2.rectangle([134, 1650, 740, 1810], outline=(62, 68, 76), width=2)
d2.text((164, 1676), 'HYDROSTATICS & AERODYNAMICS', font=f_m24, fill=INK)
d2.text((164, 1716), 'UNIVERSITY OF SOUTHAMPTON', font=f_m22, fill=SUB)
d2.text((164, 1754), 'REF: 2980mp-ms  REV 9  ·  03/2026', font=f_m22, fill=SUB)

# Small decorative reference diagram box (clean drafting schematic frame)
d2.rectangle([900, 1650, W2 - 134, 1890], outline=(150, 156, 164), width=1)
d2.text((926, 1670), 'APPENDED STABILITY PLOT', font=f_m18, fill=MUT)
d2.text((926, 1702), 'GZ CURVE SHEET · PLATE 04', font=f_m22, fill=INK)
for gx in range(930, W2 - 150, 48):
    draw_rule(d2, gx, 1744, gx, 1866, (218, 222, 226), 1)
for gy in range(1744, 1870, 30):
    draw_rule(d2, 930, gy, W2 - 158, gy, (218, 222, 226), 1)
draw_rule(d2, 930, 1834, W2 - 158, 1834, (90, 96, 104), 2)

draw_rule(d2, 134, 1978, W2 - 134, 1978, (185, 188, 194), 1)
d2.text((134, 2004), 'ARCHIVAL RECONSTRUCTION  ·  SOURCE: UK MAIB REPORT NO. 22/2026 (WOLFSON REPORT 2980mp-ms REV 9)', font=f_m18, fill=MUT)

im2.save(os.path.join(TEX, 'doc2_wolfson.jpg'), quality=94)
LAYOUT['doc2'] = {'size': [W2, H2], 'uof': b_uof, 'wolf': b_wulf, 'rep': b_rep, 'date': b_date, 'abs1': b_abs1}

# ---------------- 4. DOC-03: Approved Stability Information Booklet Excerpt ----------------
W3, H3 = 1800, 1400
im3 = paper_base(W3, H3, tone=(244, 241, 234), seed=303)
d3 = ImageDraw.Draw(im3)

d3.text((100, 82), 'CERTIFIED VESSEL DOCUMENTATION  ·  EXCERPT', font=f_m22, fill=SUB)
d3.text((1320, 82), 'BAYESIAN  ·  INTACT STABILITY', font=f_m22, fill=SUB)
draw_rule(d3, 100, 122, W3 - 100, 122, INK, 3)

d3.text((100, 150), 'APPROVED STABILITY INFORMATION BOOKLET', font=f_sr46, fill=INK)
d3.text((100, 214), 'Assessed Operating Conditions & Angle of Vanishing Stability (AVS) under Certification Rules', font=f_m22, fill=SUB)

# Table header
y_th = 290
d3.rectangle([100, y_th, W3 - 100, y_th + 66], fill=(230, 228, 222), outline=INK, width=2)
d3.text((126, y_th + 18), 'CONDITION', font=f_m24, fill=INK)
d3.text((540, y_th + 18), 'RIG & APPENDAGE STATE', font=f_m24, fill=INK)
d3.text((1110, y_th + 18), 'VANISHING STABILITY (AVS)', font=f_m24, fill=INK)
d3.text((1515, y_th + 18), 'STATUS', font=f_m24, fill=INK)

# Row 1: Under Sail, Centreboard Down -> 84.3° - 92.3°
y_r1 = y_th + 66
d3.rectangle([100, y_r1, W3 - 100, y_r1 + 220], outline=(110, 116, 124), width=2)
d3.text((126, y_r1 + 36), 'CASE A  ·  UNDER SAIL', font=f_m28, fill=INK)
d3.text((126, y_r1 + 84), 'Certified Sailing Trim', font=f_s28, fill=SUB)
b_sail = text_box(d3, (540, y_r1 + 40), 'Under sail, centreboard DOWN', font=f_s34, fill=INK)
d3.text((540, y_r1 + 96), 'Assessed per certification rules', font=f_m22, fill=SUB)
b_avs = text_box(d3, (1110, y_r1 + 36), '84.3° – 92.3°', font=f_m48, fill=INK)
d3.text((1110, y_r1 + 104), 'Approved statutory range', font=f_m22, fill=SUB)
d3.rectangle([1510, y_r1 + 44, 1672, y_r1 + 96], outline=(56, 62, 70), width=2)
d3.text((1528, y_r1 + 56), 'APPROVED', font=f_m22, fill=INK)

# Row 2: At Anchor / Motoring, Sails Furled, Centreboard Raised -> NOT ASSESSED
y_r2 = y_r1 + 220
d3.rectangle([100, y_r2, W3 - 100, y_r2 + 270], fill=(238, 236, 230), outline=INK, width=2)
d3.text((126, y_r2 + 42), 'CASE B  ·  AT ANCHOR', font=f_m28, fill=INK)
d3.text((126, y_r2 + 90), 'or Motoring in Open Water', font=f_s28, fill=SUB)
b_anch = text_box(d3, (540, y_r2 + 44), 'Sails furled, centreboard RAISED', font=f_s34, fill=INK)
d3.text((540, y_r2 + 102), 'Bare mast & rigging exposed to beam wind', font=f_m22, fill=SUB)
b_na = text_box(d3, (1110, y_r2 + 44), 'NOT ASSESSED', font=f_m36, fill=(44, 48, 54))
d3.text((1110, y_r2 + 104), 'No stability curve or', font=f_m22, fill=SUB)
d3.text((1110, y_r2 + 138), 'wind limit printed.', font=f_m22, fill=SUB)
d3.rectangle([1510, y_r2 + 46, 1672, y_r2 + 98], outline=(100, 104, 110), width=2)
d3.text((1532, y_r2 + 58), 'OMITTED', font=f_m22, fill=SUB)

# Diagonal subtle pencil drafting hatch inside omitted cell
for hx in range(1110, 1480, 32):
    draw_rule(d3, hx, y_r2 + 188, hx + 22, y_r2 + 236, (196, 198, 202), 1)

# Explanatory regulatory note below table
y_n3 = y_r2 + 314
draw_rule(d3, 100, y_n3, W3 - 100, y_n3, (170, 174, 180), 1)
d3.text((100, y_n3 + 28), 'CERTIFICATION RULE GAP IDENTIFIED BY UK MAIB:', font=f_m24, fill=INK)
b_gap = text_box(d3, (100, y_n3 + 72), 'Approved booklet never modeled sitting at anchor with sails down and centreboard raised.', font=f_s34, fill=INK)
d3.text((100, y_n3 + 132), 'Crew had no printed wind-speed limit or reduced vanishing-stability curve for the anchored condition.', font=f_m22, fill=SUB)

draw_rule(d3, 100, 1296, W3 - 100, 1296, (185, 188, 194), 1)
d3.text((100, 1318), 'ARCHIVAL RECONSTRUCTION  ·  VERIFIED SOURCE: UK MAIB REPORT NO. 22/2026', font=f_m18, fill=MUT)

im3.save(os.path.join(TEX, 'doc3_booklet.jpg'), quality=94)
LAYOUT['doc3'] = {
    'size': [W3, H3],
    'sail': b_sail,
    'avs': b_avs,
    'avsCenter': [int((b_avs[0] + b_avs[2]) / 2), int((b_avs[1] + b_avs[3]) / 2)],
    'anch': b_anch,
    'na': b_na,
    'gap': b_gap,
}

# ---------------- 5. DOC-04: Translucent Vellum GZ Statical Stability Curve Plate ----------------
W4, H4 = 2400, 1560
# Cool translucent drafting vellum / mylar sheet that transmits the light table glow
im4 = paper_base(W4, H4, tone=(242, 246, 249), seed=404, vellum=True)
d4 = ImageDraw.Draw(im4)

# Outer technical drafting border + registration crosshairs
d4.rectangle([58, 58, W4 - 58, H4 - 58], outline=(38, 44, 52), width=3)
d4.rectangle([70, 70, W4 - 70, H4 - 70], outline=(156, 166, 176), width=1)
for cx, cy in [(94, 94), (W4 - 94, 94), (94, H4 - 94), (W4 - 94, H4 - 94)]:
    draw_rule(d4, cx - 16, cy, cx + 16, cy, (90, 98, 108), 2)
    draw_rule(d4, cx, cy - 16, cx, cy + 16, (90, 98, 108), 2)

# Header bar on vellum sheet
d4.text((126, 98), 'UNIVERSITY OF SOUTHAMPTON  ·  WOLFSON UNIT  ·  REPORT 2980mp-ms REV 9 (MARCH 2026)', font=f_m24, fill=SUB)
d4.text((126, 138), 'STATICAL STABILITY CURVE (GZ)  —  INTACT STABILITY COMPARISON', font=f_m36, fill=INK)
d4.text((1780, 102), 'PLATE 04  ·  BACKLIT VELLUM', font=f_m22, fill=SUB)
d4.text((1780, 138), 'SCHEMATIC GZ PROFILE', font=f_m22, fill=MUT)
draw_rule(d4, 126, 198, W4 - 126, 198, INK, 2)

# Coordinate plot rectangle inside DOC-04 texture px!
# Heel angle 0° to 100° horizontally; GZ from -0.45 (capsize) to +1.25 (normalized righting lever) vertically.
PX0, PY0, PX1, PY1 = 230, 270, 1840, 1260
# Zero GZ line (y where GZ = 0)
GZ_MIN, GZ_MAX = -0.45, 1.25
def gz_y(v):
    return int(round(PY1 - (v - GZ_MIN) / (GZ_MAX - GZ_MIN) * (PY1 - PY0)))
def deg_x(deg):
    return int(round(PX0 + (deg / 100.0) * (PX1 - PX0)))

Y_ZERO = gz_y(0.0)

# Fine millimeter-like drafting grid
for deg in range(0, 101, 2):
    gx = deg_x(deg)
    col = (196, 206, 214) if deg % 10 == 0 else (222, 229, 235)
    w_line = 2 if deg % 10 == 0 else 1
    draw_rule(d4, gx, PY0, gx, PY1, col, w_line)

for step_i in range(-4, 13):
    v = step_i * 0.1
    if v < GZ_MIN - 1e-4 or v > GZ_MAX + 1e-4:
        continue
    gy = gz_y(v)
    col = (196, 206, 214) if step_i % 2 == 0 else (224, 230, 236)
    draw_rule(d4, PX0, gy, PX1, gy, col, 2 if step_i % 2 == 0 else 1)

# Subtle cool shading in negative GZ capsize region below Y_ZERO
d4.rectangle([PX0, Y_ZERO + 1, PX1, PY1], fill=(231, 234, 239))
for hx in range(PX0, PX1, 36):
    draw_rule(d4, hx, Y_ZERO + 8, hx - 26, PY1 - 8, (214, 219, 226), 1)

# Plot border and strong GZ = 0 datum line + left Y-axis
d4.rectangle([PX0, PY0, PX1, PY1], outline=(52, 58, 66), width=2)
draw_rule(d4, PX0, Y_ZERO, PX1, Y_ZERO, INK, 4)
draw_rule(d4, PX0, PY0, PX0, PY1, INK, 4)

# X-axis degree ticks & labels (0° to 100°)
for deg in range(0, 101, 10):
    gx = deg_x(deg)
    draw_rule(d4, gx, PY1, gx, PY1 + 14, INK, 2)
    draw_rule(d4, gx, Y_ZERO - 6, gx, Y_ZERO + 6, INK, 2)
    lbl = f'{deg}°'
    bb = d4.textbbox((0, 0), lbl, font=f_m24)
    tw = bb[2] - bb[0]
    d4.text((gx - tw // 2, PY1 + 22), lbl, font=f_m24, fill=INK)
d4.text((PX0 + (PX1 - PX0) // 2 - 175, PY1 + 66), 'HEEL ANGLE  (DEGREES)', font=f_m26, fill=INK)

# Y-axis labels
d4.text((100, PY0 + 18), '+GZ', font=f_m28, fill=INK)
d4.text((92, PY0 + 54), 'RIGHTING', font=f_m18, fill=SUB)
d4.text((98, PY0 + 78), 'LEVER', font=f_m18, fill=SUB)
d4.text((112, Y_ZERO - 16), '0.0', font=f_m24, fill=INK)
d4.text((100, Y_ZERO + 50), '−GZ', font=f_m28, fill=(84, 90, 98))
d4.text((92, Y_ZERO + 86), 'CAPSIZE', font=f_m18, fill=(84, 90, 98))
d4.text((98, Y_ZERO + 110), 'ZONE', font=f_m18, fill=(84, 90, 98))

# Right-hand instrument bay on the vellum plate (hull cross-section frame + title block)
BX0, BY0, BX1, BY1 = 1884, 270, W4 - 110, 880
d4.rectangle([BX0, BY0, BX1, BY1], outline=(80, 88, 98), width=2)
d4.text((BX0 + 22, BY0 + 18), 'VESSEL SECTION', font=f_m22, fill=INK)
d4.text((BX0 + 22, BY0 + 48), 'SCHEMATIC HEEL', font=f_m18, fill=SUB)
draw_rule(d4, BX0, BY0 + 82, BX1, BY0 + 82, (165, 172, 180), 1)
# Sea horizon datum line inside hull bay
HULL_CX = (BX0 + BX1) // 2
HULL_CY = BY0 + 380
draw_rule(d4, BX0 + 20, HULL_CY, BX1 - 20, HULL_CY, (165, 176, 186), 2)

# Lower-right engineering title block on vellum
TBX0, TBY0, TBX1, TBY1 = 1884, 920, W4 - 110, 1260
d4.rectangle([TBX0, TBY0, TBX1, TBY1], outline=INK, width=2)
d4.text((TBX0 + 22, TBY0 + 20), 'KEY VERIFIED FIGURES', font=f_m22, fill=INK)
draw_rule(d4, TBX0, TBY0 + 58, TBX1, TBY0 + 58, (150, 158, 166), 1)
d4.text((TBX0 + 22, TBY0 + 76), 'APPROVED BOOKLET', font=f_m18, fill=SUB)
d4.text((TBX0 + 22, TBY0 + 102), 'Under sail · CB down', font=f_m18, fill=MUT)
d4.text((TBX0 + 22, TBY0 + 128), 'AVS: 84.3° – 92.3°', font=f_m26, fill=INK)
draw_rule(d4, TBX0, TBY0 + 174, TBX1, TBY0 + 174, (175, 182, 188), 1)
d4.text((TBX0 + 22, TBY0 + 190), 'WOLFSON PROBABLE LOSS', font=f_m18, fill=SUB)
d4.text((TBX0 + 22, TBY0 + 216), 'At anchor · CB raised', font=f_m18, fill=MUT)
d4.text((TBX0 + 22, TBY0 + 242), 'AVS: 73° · > 63 KT', font=f_m26, fill=INK)
d4.text((TBX0 + 22, TBY0 + 294), 'UK MAIB REPORT 22/2026', font=f_m18, fill=MUT)

# Footer note on vellum
draw_rule(d4, 150, 1410, W4 - 150, 1410, (175, 182, 190), 1)
d4.text((150, 1428), 'SCHEMATIC GZ CURVE PROFILE ANCHORED TO VERIFIED AVS BOUNDARIES (84.3°–92.3° CERTIFIED vs 73° AT ANCHOR · BEAM GUST > 63 KNOTS)', font=f_m18, fill=SUB)
d4.text((150, 1460), 'SOURCE: UK MAIB REPORT NO. 22/2026  ·  UNIVERSITY OF SOUTHAMPTON WOLFSON UNIT REPORT 2980mp-ms REV 9 (MARCH 2026)', font=f_m18, fill=MUT)

im4.save(os.path.join(TEX, 'doc4_gzplate.jpg'), quality=94)
LAYOUT['doc4'] = {
    'size': [W4, H4],
    'plot': [PX0, PY0, PX1, PY1],
    'yZero': Y_ZERO,
    'gzMin': GZ_MIN,
    'gzMax': GZ_MAX,
    'hullCenter': [HULL_CX, HULL_CY],
    'hullBox': [BX0, BY0, BX1, BY1],
}

# ---------------- 6. DOC-05: UK MAIB Report No. 22/2026 — Chief Inspector Rob Loder ----------------
W5, H5 = 1800, 1340
im5 = paper_base(W5, H5, tone=(246, 244, 239), seed=505)
d5 = ImageDraw.Draw(im5)
f_sr44 = load_font('SourceSerif4-VF.ttf', 44)
f_sr50 = load_font('SourceSerif4-VF.ttf', 50)

d5.text((110, 86), 'MARINE ACCIDENT INVESTIGATION BRANCH  ·  UNITED KINGDOM', font=f_m22, fill=SUB)
d5.text((1350, 86), 'REPORT NO. 22/2026', font=f_m24, fill=INK)
draw_rule(d5, 110, 128, W5 - 110, 128, INK, 4)

d5.text((110, 162), 'CHIEF INSPECTOR’S CONCLUSION', font=f_m30, fill=SUB)
d5.text((110, 206), 'Statement of Chief Inspector of Marine Accidents Rob Loder', font=f_s32, fill=INK)
draw_rule(d5, 110, 266, W5 - 110, 266, (175, 180, 186), 1)

# Large authoritative verbatim quotation (3 cleanly spaced lines for sequential lighting!)
d5.text((110, 326), 'VERBATIM EXTRACT  ·  MAIB REPORT NO. 22/2026', font=f_m22, fill=MUT)
b_q1 = text_box(d5, (110, 392), '“Bayesian had a vulnerability to high winds', font=f_sr50, fill=INK)
b_q2 = text_box(d5, (110, 476), 'that was not recognised, because the yacht', font=f_sr50, fill=INK)
b_q3 = text_box(d5, (110, 560), 'had never been assessed at anchor with her sails down.”', font=f_sr50, fill=INK)

d5.text((110, 658), '— ROB LODER, CHIEF INSPECTOR OF MARINE ACCIDENTS, UK MAIB', font=f_m24, fill=SUB)

draw_rule(d5, 110, 738, W5 - 110, 738, INK, 2)

# Findings summary table at bottom of sheet
d5.text((110, 774), 'SUMMARY OF STABILITY DISCREPANCY', font=f_m24, fill=INK)
d5.text((110, 826), 'Approved Stability Booklet (under sail, centreboard down):', font=f_s32, fill=SUB)
d5.text((1120, 826), 'AVS 84.3° – 92.3°', font=f_m30, fill=INK)
d5.text((110, 886), 'Wolfson Unit Probable Loss (at anchor, centreboard raised):', font=f_s32, fill=SUB)
d5.text((1120, 886), 'AVS 73°  ·  > 63 KT', font=f_m30, fill=INK)
d5.text((110, 946), 'Operational Wind-Limit Red Line in Approved Booklet:', font=f_s32, fill=SUB)
b_none = text_box(d5, (1120, 946), 'NEVER PRINTED', font=f_m30, fill=INK)

draw_rule(d5, 110, 1218, W5 - 110, 1218, (185, 188, 194), 1)
d5.text((110, 1244), 'ARCHIVAL RECONSTRUCTION  ·  VERBATIM QUOTATION & VERIFIED FINDINGS: UK MAIB REPORT NO. 22/2026', font=f_m18, fill=MUT)

im5.save(os.path.join(TEX, 'doc5_maib.jpg'), quality=94)
LAYOUT['doc5'] = {'size': [W5, H5], 'q1': b_q1, 'q2': b_q2, 'q3': b_q3, 'none': b_none}

with open(os.path.join(TEX, 'layout.json'), 'w') as f:
    json.dump(LAYOUT, f, indent=2)
print('textures & layout.json ready:', list(LAYOUT.keys()))
