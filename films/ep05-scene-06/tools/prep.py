"""Prepare all 10 archival textures & assets/tex/boxes.json for ep05-scene-06 (Archive Light Table).
Combines:
  - NTSB AIR-25-04 (rep1_cover.jpg, ex1_p060.jpg, plate_holes.png) from ep03-scene-04
  - NTSB MIR-25-36 (rep2_cover.jpg, ex2_p073.jpg) rendered at 240 DPI from ep04-scene-02/assets/raw/MIR2536.pdf
  - NTSB MIR-25-40 (rep3_cover.jpg, ex3_p018.jpg, plate_bridge.png) from ep02-scene-08
  - UK MAIB 22/2026 (rep4_cover.jpg reconstructed cover, ex4_loder.jpg from ep01-v2-scene-08)

Usage:
  films/ep04-scene-02/.venv/bin/python films/ep05-scene-06/tools/prep.py films/ep05-scene-06
"""
import sys, os, json, shutil
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import pymupdf

D = os.path.abspath(sys.argv[1])
LIB = os.path.abspath(os.path.join(D, '..', '..'))
TEX = os.path.join(D, 'assets', 'tex')
FONTS = os.path.join(D, 'fonts')
INSP = os.path.join(D, 'inspect')
os.makedirs(TEX, exist_ok=True)
os.makedirs(INSP, exist_ok=True)

DPI = 240
SCALE = DPI / 72.0
rng = np.random.default_rng(202606)


def blur2d(arr, radius):
    a = arr.astype(np.float32)
    mn, mx = float(a.min()), float(a.max())
    if mx - mn < 1e-8:
        return a
    u8 = np.clip((a - mn) / (mx - mn) * 255.0 + 0.5, 0, 255).astype(np.uint8)
    im = Image.fromarray(u8, mode='L').filter(ImageFilter.GaussianBlur(radius))
    return np.asarray(im, dtype=np.float32) / 255.0 * (mx - mn) + mn


def paper_tint_and_bevel(arr_rgb01):
    """Subtle warm-white bond paper stock tint + fine cellulose grain + 4px bevel edge."""
    paper_tint = np.array([0.966, 0.954, 0.932], dtype=np.float32)
    h, w, _ = arr_rgb01.shape
    coarse = blur2d(rng.normal(0, 1, (h // 4, w // 4)).astype(np.float32), 2.0)
    coarse = np.asarray(Image.fromarray(coarse).resize((w, h), Image.BILINEAR))
    coarse = (coarse / (coarse.std() + 1e-6)) * 0.0075
    fine = rng.normal(0, 0.0055, (h, w)).astype(np.float32)
    luma = 0.299 * arr_rgb01[..., 0] + 0.587 * arr_rgb01[..., 1] + 0.114 * arr_rgb01[..., 2]
    paper_w = np.clip((luma - 0.35) / 0.65, 0.0, 1.0)
    tinted = arr_rgb01 * (1.0 - paper_w[..., None] * (1.0 - paper_tint))
    tinted = np.clip(tinted + (coarse + fine)[..., None] * paper_w[..., None], 0.0, 1.0)
    edge = np.ones((h, w), dtype=np.float32)
    edge[:4, :] *= 0.92; edge[-4:, :] *= 0.92; edge[:, :4] *= 0.92; edge[:, -4:] *= 0.92
    edge[:2, :] *= 0.87; edge[-2:, :] *= 0.87; edge[:, :2] *= 0.87; edge[:, -2:] *= 0.87
    return np.clip(tinted * edge[..., None], 0.0, 1.0)


def render_pdf_page(doc, pdf_pno, out_name):
    page = doc[pdf_pno - 1]
    pix = page.get_pixmap(dpi=DPI, alpha=False)
    arr = np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width, 3).astype(np.float32) / 255.0
    out_arr = paper_tint_and_bevel(arr)
    Image.fromarray((out_arr * 255 + 0.5).astype(np.uint8), 'RGB').save(
        os.path.join(TEX, out_name), quality=92, subsampling=0
    )
    return page, pix.width, pix.height


def find_box(page, query, pad=(10, 6, 10, 6), idx=0):
    rects = page.search_for(query)
    assert len(rects) > idx, f'Query not found on page {page.number+1}: {query!r} (found {len(rects)})'
    r = rects[idx]
    return [
        round(r.x0 * SCALE - pad[0], 1),
        round(r.y0 * SCALE - pad[1], 1),
        round(r.x1 * SCALE + pad[2], 1),
        round(r.y1 * SCALE + pad[3], 1),
    ]


def union_box(page, queries, pad=(12, 8, 12, 8), idx=0):
    boxes = []
    for q in queries:
        rects = page.search_for(q)
        assert len(rects) > 0, f'Query not found on page {page.number+1}: {q!r}'
        # pick first match or idx if provided
        r = rects[idx] if idx < len(rects) else rects[0]
        boxes.append([r.x0 * SCALE, r.y0 * SCALE, r.x1 * SCALE, r.y1 * SCALE])
    return [
        round(min(b[0] for b in boxes) - pad[0], 1),
        round(min(b[1] for b in boxes) - pad[1], 1),
        round(max(b[2] for b in boxes) + pad[2], 1),
        round(max(b[3] for b in boxes) + pad[3], 1),
    ]


def make_plate_rgba(pil_rgb, notch_corner='tl', pad=18):
    """Pack a crisp 4x5 glass/film emulsion mask with rounded rebate and sheet-film notch into alpha."""
    w, h = pil_rgb.size
    mask = Image.new('L', (w, h), 0)
    md = ImageDraw.Draw(mask)
    md.rounded_rectangle([pad, pad, w - pad, h - pad], radius=10, fill=255)
    if notch_corner == 'tr':
        md.ellipse([w - pad - 48, pad - 12, w - pad - 22, pad + 14], fill=0)
    elif notch_corner == 'tl':
        md.ellipse([pad + 22, pad - 12, pad + 48, pad + 14], fill=0)
    mask = mask.filter(ImageFilter.GaussianBlur(1.5))
    rgba = np.zeros((h, w, 4), dtype=np.uint8)
    rgba[..., :3] = np.asarray(pil_rgb, dtype=np.uint8)
    rgba[..., 3] = np.asarray(mask, dtype=np.uint8)
    return Image.fromarray(rgba, 'RGBA')


def load_font(name, size):
    p = os.path.join(FONTS, name)
    return ImageFont.truetype(p, size)


def draw_rule(d, x0, y0, x1, y1, col=(24, 28, 34), w=2):
    d.line([(x0, y0), (x1, y1)], fill=col, width=w)


def text_box(d, xy, txt, font, fill=(22, 25, 30)):
    d.text(xy, txt, font=font, fill=fill)
    bb = d.textbbox(xy, txt, font=font)
    return [round(bb[0], 1), round(bb[1], 1), round(bb[2], 1), round(bb[3], 1)]


meta = {}

# ---------------- 1. NTSB AIR-25-04 (reused verified textures & boxes from ep03-scene-04) ----------------
ep3_tex = os.path.join(LIB, 'films', 'ep03-scene-04', 'assets', 'tex')
shutil.copy2(os.path.join(ep3_tex, 'p001.jpg'), os.path.join(TEX, 'rep1_cover.jpg'))
shutil.copy2(os.path.join(ep3_tex, 'p060.jpg'), os.path.join(TEX, 'ex1_p060.jpg'))
shutil.copy2(os.path.join(ep3_tex, 'plate_holes.png'), os.path.join(TEX, 'plate_holes.png'))
ep3_b = json.load(open(os.path.join(ep3_tex, 'boxes.json')))
meta['rep1_cover'] = ep3_b['p001']
meta['ex1_p060'] = {
    'size': ep3_b['p060']['size'],
    'noRecord': ep3_b['p060']['noRecord'],
    'noRecordLine1': ep3_b['p060']['noRecordLine1'],
    'noRecordLine2': ep3_b['p060']['noRecordLine2'],
    'damagedRivets': ep3_b['p060']['damagedRivets'],
}
meta['plate_holes'] = ep3_b['plate_holes']

# ---------------- 2. NTSB MIR-25-36 (rendered directly from official PDF at 240 DPI) ----------------
mir36_pdf = os.path.join(LIB, 'films', 'ep04-scene-02', 'assets', 'raw', 'MIR2536.pdf')
assert os.path.exists(mir36_pdf), f'Missing {mir36_pdf}'
doc36 = pymupdf.open(mir36_pdf)

p1_36, w1, h1 = render_pdf_page(doc36, 1, 'rep2_cover.jpg')
meta['rep2_cover'] = {
    'size': [w1, h1],
    'title': union_box(p1_36, ['Hull Failure and Implosion of Submersible', 'Titan']),
    'reportId': find_box(p1_36, 'MIR-25-36'),
    'date': find_box(p1_36, 'October 2, 2025'),
    'inadequate': find_box(p1_36, 'inadequate engineering process'),
    'flawedRtm': union_box(p1_36, ['flawed analysis of Titan', 'strain gage and acoustic emission']),
}

p73_36, w73, h73 = render_pdf_page(doc36, 73, 'ex2_p073.jpg')
# Finding 1 (delaminations from voids between co-bonded layers)
f1_r1 = find_box(p73_36, 'delaminations that formed from voids', pad=(10, 6, 10, 6))
f1_r2 = find_box(p73_36, 'five co-bonded layers', pad=(10, 6, 10, 6))
f1_box = [min(f1_r1[0], f1_r2[0]), min(f1_r1[1], f1_r2[1]), max(f1_r1[2], f1_r2[2]), max(f1_r1[3], f1_r2[3])]
# Finding 5 (untested cycle life evaluation)
f5_r1 = find_box(p73_36, 'did not perform adequate testing, including cycle life', pad=(10, 6, 10, 6))
f5_r2 = find_box(p73_36, 'unaware of its actual', pad=(10, 6, 10, 6))
f5_box = [min(f5_r1[0], f5_r2[0]), min(f5_r1[1], f5_r2[1]), max(f5_r1[2], f5_r2[2]), max(f5_r1[3], f5_r2[3])]
# Finding 6 (flawed RTM analysis)
f6_r1 = find_box(p73_36, 'strain gage and acoustic emission (real-time monitoring system) data was flawed', pad=(10, 6, 10, 6)) if p73_36.search_for('strain gage and acoustic emission (real-time monitoring system) data was flawed') else find_box(p73_36, 'real-time monitoring system) data was flawed', pad=(10, 6, 10, 6))
f6_r2 = find_box(p73_36, 'immediately removed from service.', pad=(10, 6, 10, 6))
f6_box = [min(f6_r1[0], f6_r2[0]), min(f6_r1[1], f6_r2[1]), max(f6_r1[2], f6_r2[2]), max(f6_r1[3], f6_r2[3])]
# Clean single-line sub-boxes for crisp tight underlines
f5_line1 = find_box(p73_36, 'Because OceanGate did not perform adequate testing, including cycle life', pad=(8, 4, 8, 4))
f5_line2 = find_box(p73_36, 'evaluation, of the Titan pressure vessel, the company was unaware of its actual', pad=(8, 4, 8, 4))
f5_line3 = find_box(p73_36, 'implications of how certain operational changes, including storage condition', pad=(8, 4, 8, 4))
meta['ex2_p073'] = {
    'size': [w73, h73],
    'f1': f1_box,
    'f5': f5_box,
    'f5Line1': f5_line1,
    'f5Line2': f5_line2,
    'f5Line3': f5_line3,
    'f6': f6_box,
}

# ---------------- 3. NTSB MIR-25-40 (reused verified textures & boxes from ep02-scene-08) ----------------
ep2_tex = os.path.join(LIB, 'films', 'ep02-scene-08', 'assets', 'tex')
shutil.copy2(os.path.join(ep2_tex, 'p001.jpg'), os.path.join(TEX, 'rep3_cover.jpg'))
shutil.copy2(os.path.join(ep2_tex, 'p018.jpg'), os.path.join(TEX, 'ex3_p018.jpg'))
bridge_im = Image.open(os.path.join(ep2_tex, 'bridge_pos.jpg')).convert('RGB')
make_plate_rgba(bridge_im, notch_corner='tl', pad=18).save(os.path.join(TEX, 'plate_bridge.png'))
ep2_b = json.load(open(os.path.join(ep2_tex, 'boxes.json')))
meta['rep3_cover'] = ep2_b['p001']
meta['ex3_p018'] = ep2_b['p018']
meta['plate_bridge'] = ep2_b['bridge']

# ---------------- 4. UK MAIB Report No. 22/2026 (reconstructed portrait cover + ex4_loder quote sheet) ----------------
ep1_tex = os.path.join(LIB, 'films', 'ep01-v2-scene-08', 'assets', 'tex')
shutil.copy2(os.path.join(ep1_tex, 'doc5_maib.jpg'), os.path.join(TEX, 'ex4_loder.jpg'))
ep1_l = json.load(open(os.path.join(ep1_tex, 'layout.json')))
meta['ex4_loder'] = ep1_l['doc5']

# Reconstruct portrait cover matching exact 2040x2640 proportions of NTSB covers
CW, CH = 2040, 2640
base = np.ones((CH, CW, 3), dtype=np.float32) * np.array([0.968, 0.960, 0.946], dtype=np.float32)
base = paper_tint_and_bevel(base)
im4 = Image.fromarray((base * 255 + 0.5).astype(np.uint8), 'RGB')
d4 = ImageDraw.Draw(im4)

# Crisp dark-navy UK maritime institutional masthead echoing real MAIB cover hierarchy
NAVY = (21, 41, 66)
INK = (22, 25, 30)
SUB = (72, 78, 88)
MUT = (112, 118, 128)
BAND = (224, 228, 234)

d4.rectangle([0, 0, CW, 244], fill=NAVY)
d4.rectangle([0, 244, CW, 254], fill=(142, 152, 166))
d4.rectangle([0, 254, CW, 376], fill=BAND)

f_m28 = load_font('IBMPlexMono-Medium.ttf', 28)
f_m30 = load_font('IBMPlexMono-Regular.ttf', 30)
f_m34 = load_font('IBMPlexMono-Medium.ttf', 34)
f_m40 = load_font('IBMPlexMono-Bold.ttf', 40)
f_m22 = load_font('IBMPlexMono-Regular.ttf', 22)
f_s38 = load_font('IBMPlexSans-VF.ttf', 38)
f_s42 = load_font('IBMPlexSans-VF.ttf', 42)
f_s48 = load_font('IBMPlexSans-VF.ttf', 48)
f_sr92 = load_font('SourceSerif4-VF.ttf', 92)
f_sr84 = load_font('SourceSerif4-VF.ttf', 84)

# Top masthead typography
d4.text((220, 72), 'MARINE ACCIDENT INVESTIGATION BRANCH', font=f_m34, fill=(246, 247, 249))
d4.text((220, 126), 'UNITED KINGDOM  ·  DEPARTMENT FOR TRANSPORT', font=f_m28, fill=(192, 204, 218))
# Minimal geometric anchor emblem mark inside circle (pure typographic/vector, no trademark)
d4.ellipse([96, 68, 186, 158], outline=(230, 236, 244), width=4)
d4.line([(141, 88), (141, 140)], fill=(230, 236, 244), width=4)
d4.line([(121, 104), (161, 104)], fill=(230, 236, 244), width=4)
d4.arc([114, 106, 168, 144], start=10, end=170, fill=(230, 236, 244), width=4)

b4_date = text_box(d4, (220, 294), 'November 19, 2026', font=f_s42, fill=(32, 36, 44))
b4_id = text_box(d4, (1176, 294), 'Report No. 22/2026', font=f_m40, fill=NAVY)
draw_rule(d4, 220, 376, CW - 220, 376, (160, 168, 178), 2)

# Cover title block
b4_t1 = text_box(d4, (220, 488), 'Loss of the Sailing Yacht', font=f_sr84, fill=NAVY)
b4_t2 = text_box(d4, (220, 594), 'Bayesian', font=f_sr92, fill=NAVY)
d4.text((220, 728), 'Off Porticello, Sicily', font=f_s48, fill=INK)
d4.text((220, 792), '19 August 2024', font=f_s48, fill=INK)

draw_rule(d4, 220, 888, CW - 220, 888, (180, 184, 190), 2)

# Abstract summary block (strictly verified facts only)
d4.text((220, 940), 'Investigation Summary (Reconstructed Index Sheet)', font=f_m30, fill=NAVY)
lines_abs = [
    'This summary sheet compiles verified findings from UK Marine Accident',
    'Investigation Branch Report No. 22/2026 (incorporating University of',
    'Southampton Wolfson Unit Report 2980mp-ms Rev 9, March 2026) regarding',
    'the knockdown and sinking of the 56 m sailing yacht Bayesian at anchor.',
]
yy = 1004
for ln in lines_abs:
    d4.text((220, yy), ln, font=f_s38, fill=INK)
    yy += 56

d4.text((220, 1272), 'KEY VERIFIED SAFETY ISSUES IDENTIFIED:', font=f_m30, fill=INK)
bullets = [
    ('•', 'Unassessed operating state: approved booklet evaluated sailing trim', 'only (AVS 84.3°–92.3°), never sitting at anchor with sails down.'),
    ('•', 'Hidden stability cliff: at anchor with centreboard raised, vanishing', 'stability dropped to 73° under a > 63 knot beam gust.'),
    ('•', 'Missing operational limit: no wind-speed red line for the anchored', 'condition was printed inside the vessel’s approved stability booklet.'),
    ('•', 'Warning & survival gaps: no localized convective downburst forecast', 'warning preceded the squall; zero liferafts auto-inflated.'),
]
yy = 1344
b4_b1 = None
for idx_b, (dot, l1, l2) in enumerate(bullets):
    d4.text((246, yy), dot, font=f_s38, fill=NAVY)
    bb1 = text_box(d4, (296, yy), l1, font=f_s38, fill=INK)
    d4.text((296, yy + 50), l2, font=f_s38, fill=SUB)
    if idx_b == 0:
        b4_b1 = bb1
    yy += 132

# Quote strip near bottom
draw_rule(d4, 220, 1938, CW - 220, 1938, (180, 184, 190), 2)
d4.text((220, 1984), '“Bayesian had a vulnerability to high winds that was not recognised,', font=f_sr84 if False else load_font('SourceSerif4-VF.ttf', 44), fill=INK)
d4.text((220, 2046), 'because the yacht had never been assessed at anchor with her sails down.”', font=load_font('SourceSerif4-VF.ttf', 44), fill=INK)
d4.text((220, 2128), '— ROB LODER, CHIEF INSPECTOR OF MARINE ACCIDENTS, UK MAIB', font=f_m28, fill=SUB)

# Clean provenance footer
draw_rule(d4, 220, 2418, CW - 220, 2418, INK, 3)
d4.text((220, 2448), 'ARCHIVAL RECONSTRUCTION  ·  VERIFIED FINDINGS: UK MAIB REPORT NO. 22/2026', font=f_m22, fill=MUT)
d4.text((220, 2484), 'WOLFSON UNIT REPORT 2980mp-ms REV 9 (MARCH 2026)  ·  PORTICELLO, SICILY', font=f_m22, fill=MUT)

im4.save(os.path.join(TEX, 'rep4_cover.jpg'), quality=92, subsampling=0)
meta['rep4_cover'] = {
    'size': [CW, CH],
    'title': [b4_t1[0], b4_t1[1], b4_t2[2], b4_t2[3]],
    'reportId': b4_id,
    'date': b4_date,
    'unassessedBullet': b4_b1,
}

# Save boxes.json
with open(os.path.join(TEX, 'boxes.json'), 'w') as f:
    json.dump(meta, f, indent=2)

# Save diagnostic images for visual check
diag = Image.open(os.path.join(TEX, 'ex2_p073.jpg')).copy()
dd = ImageDraw.Draw(diag)
for key, col in [('f1', (232, 74, 26)), ('f5', (232, 74, 26)), ('f5Line1', (20, 90, 220)), ('f6', (40, 140, 60))]:
    dd.rectangle(meta['ex2_p073'][key], outline=col, width=5)
diag.resize((1020, 1320), Image.LANCZOS).save(os.path.join(INSP, 'rep2_p073_boxes.jpg'), quality=88)

Image.open(os.path.join(TEX, 'rep4_cover.jpg')).resize((1020, 1320), Image.LANCZOS).save(
    os.path.join(INSP, 'rep4_cover.jpg'), quality=88
)

print('Prepared 10 archival textures & assets/tex/boxes.json:')
for k, v in meta.items():
    print(f'  {k:14s} size={v["size"]}')
