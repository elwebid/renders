"""Prepare all real public-domain NTSB AIR-25-04 archival textures, masks, 2.5D Row 26 cabin layers,
and exact PyMuPDF text bounding boxes for ep03-scene-04 (Archive Light Table).
Usage: films/ep02-scene-02/.venv/bin/python films/ep03-scene-04/tools/prep.py films/ep03-scene-04
"""
import sys, os, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import pymupdf

D = os.path.abspath(sys.argv[1])
RAW = os.path.join(D, 'assets', 'raw')
OUT = os.path.join(D, 'assets', 'tex')
INSP = os.path.join(D, 'inspect')
os.makedirs(RAW, exist_ok=True)
os.makedirs(OUT, exist_ok=True)
os.makedirs(INSP, exist_ok=True)

PDF_PATH = os.path.join(RAW, 'AIR2504.pdf')
assert os.path.exists(PDF_PATH), f'Missing {PDF_PATH}'

doc = pymupdf.open(PDF_PATH)
DPI = 240
SCALE = DPI / 72.0
rng = np.random.default_rng(2504)


def blur2d(arr, radius):
    a = arr.astype(np.float32)
    mn, mx = float(a.min()), float(a.max())
    if mx - mn < 1e-8:
        return a
    u8 = np.clip((a - mn) / (mx - mn) * 255.0 + 0.5, 0, 255).astype(np.uint8)
    im = Image.fromarray(u8, mode='L').filter(ImageFilter.GaussianBlur(radius))
    return np.asarray(im, dtype=np.float32) / 255.0 * (mx - mn) + mn


def dilate_mask(mask_bool, iters=10):
    im = Image.fromarray((mask_bool.astype(np.uint8) * 255), mode='L')
    im = im.filter(ImageFilter.MaxFilter(2 * iters + 1))
    return np.asarray(im) > 127


def render_archival_page(pdf_pno, out_name, crop_frac=(0.0, 0.0, 1.0, 1.0)):
    """Render an official NTSB AIR-25-04 page at 240 DPI on natural warm bond paper (no vintage sepia)."""
    page = doc[pdf_pno - 1]
    pix = page.get_pixmap(dpi=DPI, alpha=False)
    arr = np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width, 3).astype(np.float32) / 255.0

    # Subtle warm-white bond paper stock tint & fine cellulose texture so sheets read against cool #F7F9FB glass
    paper_tint = np.array([0.966, 0.954, 0.932], dtype=np.float32)
    h, w, _ = arr.shape
    coarse = blur2d(rng.normal(0, 1, (h // 4, w // 4)).astype(np.float32), 2.0)
    coarse = np.asarray(Image.fromarray(coarse).resize((w, h), Image.BILINEAR))
    coarse = (coarse / (coarse.std() + 1e-6)) * 0.0075
    fine = rng.normal(0, 0.0055, (h, w)).astype(np.float32)
    luma = 0.299 * arr[..., 0] + 0.587 * arr[..., 1] + 0.114 * arr[..., 2]
    paper_w = np.clip((luma - 0.35) / 0.65, 0.0, 1.0)
    tinted = arr * (1.0 - paper_w[..., None] * (1.0 - paper_tint))
    tinted = np.clip(tinted + (coarse + fine)[..., None] * paper_w[..., None], 0.0, 1.0)

    x0 = int(round(w * crop_frac[0]))
    y0 = int(round(h * crop_frac[1]))
    x1 = int(round(w * crop_frac[2]))
    y1 = int(round(h * crop_frac[3]))
    cropped = tinted[y0:y1, x0:x1]

    # Crisp 2px physical paper edge bevel so sheet borders read cleanly on the backlit table
    ch, cw, _ = cropped.shape
    edge = np.ones((ch, cw), dtype=np.float32)
    edge[:4, :] *= 0.92; edge[-4:, :] *= 0.92; edge[:, :4] *= 0.92; edge[:, -4:] *= 0.92
    edge[:2, :] *= 0.87; edge[-2:, :] *= 0.87; edge[:, :2] *= 0.87; edge[:, -2:] *= 0.87
    cropped = np.clip(cropped * edge[..., None], 0.0, 1.0)

    Image.fromarray((cropped * 255 + 0.5).astype(np.uint8), 'RGB').save(
        os.path.join(OUT, out_name), quality=91, subsampling=0
    )
    return page, (x0, y0, cw, ch)


def find_box(page, query, off_x, off_y, pad=(10, 6, 10, 6), idx=0):
    rects = page.search_for(query)
    assert len(rects) > idx, f'Query not found on page {page.number+1}: {query!r} (found {len(rects)})'
    r = rects[idx]
    return [
        round(r.x0 * SCALE - off_x - pad[0], 1),
        round(r.y0 * SCALE - off_y - pad[1], 1),
        round(r.x1 * SCALE - off_x + pad[2], 1),
        round(r.y1 * SCALE - off_y + pad[3], 1),
    ]


def union_box(page, queries, off_x, off_y, pad=(12, 8, 12, 8)):
    boxes = [find_box(page, q, off_x, off_y, pad=(0, 0, 0, 0)) for q in queries]
    return [
        round(min(b[0] for b in boxes) - pad[0], 1),
        round(min(b[1] for b in boxes) - pad[1], 1),
        round(max(b[2] for b in boxes) + pad[2], 1),
        round(max(b[3] for b in boxes) + pad[3], 1),
    ]


def make_plate_rgba(pil_rgb, notch_corner='tr', pad=16):
    """Pack a crisp glass/film emulsion mask (with subtle rounded rebate & 4x5 film notch) into alpha."""
    w, h = pil_rgb.size
    mask = Image.new('L', (w, h), 0)
    md = ImageDraw.Draw(mask)
    md.rounded_rectangle([pad, pad, w - pad, h - pad], radius=10, fill=255)
    # Subtle 4x5 archival sheet-film code notch in the rebate edge
    if notch_corner == 'tr':
        md.ellipse([w - pad - 48, pad - 12, w - pad - 22, pad + 14], fill=0)
    elif notch_corner == 'tl':
        md.ellipse([pad + 22, pad - 12, pad + 48, pad + 14], fill=0)
    mask = mask.filter(ImageFilter.GaussianBlur(1.5))
    rgba = np.zeros((h, w, 4), dtype=np.uint8)
    rgba[..., :3] = np.asarray(pil_rgb, dtype=np.uint8)
    rgba[..., 3] = np.asarray(mask, dtype=np.uint8)
    return Image.fromarray(rgba, 'RGBA')


def pushpull_rgb(arr, known):
    """Pyramid smooth membrane fill for 2.5D parallax background behind cut-out foreground."""
    out = arr.copy()
    for ch in range(3):
        val = arr[..., ch].astype(np.float64)
        def rec(v, k):
            if min(v.shape) < 4 or k.all():
                f = v.copy()
                if not k.all():
                    f[~k] = v[k].mean() if k.any() else 0.15
                return f
            h, w = v.shape
            h2, w2 = (h + 1) // 2, (w + 1) // 2
            pv = np.zeros((h2 * 2, w2 * 2), np.float64)
            pk = np.zeros((h2 * 2, w2 * 2), np.float64)
            pv[:h, :w] = v * k
            pk[:h, :w] = k
            sv = pv.reshape(h2, 2, w2, 2).sum((1, 3))
            sk = pk.reshape(h2, 2, w2, 2).sum((1, 3))
            cv = np.where(sk > 0, sv / np.maximum(sk, 1e-9), 0.0)
            ck = sk > 0
            coarse = rec(cv, ck)
            up = np.asarray(Image.fromarray(coarse.astype(np.float32)).resize((w2 * 2, h2 * 2), Image.BILINEAR))[:h, :w]
            r = v.copy()
            r[~k] = up[~k]
            return r
        out[..., ch] = rec(val, known).astype(np.float32)
    return out


meta = {}

# ---- 10 real archival document pages from NTSB AIR-25-04 ----

# p001: Official Cover (PDF p. 1)
p001, (ox, oy, cw, ch) = render_archival_page(1, 'p001.jpg')
meta['p001'] = {
    'size': [cw, ch],
    'title': union_box(p001, ['In-Flight Separation of Left Mid Exit Door', 'Boeing 737-9, N704AL'], ox, oy),
    'date': find_box(p001, 'January 5, 2024', ox, oy),
    'reportId': find_box(p001, 'Aviation Investigation Report AIR-25-04', ox, oy),
}

# p055: §1.11.2 Spirit AeroSystems & Renton Assembly Line (PDF p. 55 / report p. 41)
p055, (ox, oy, cw, ch) = render_archival_page(55, 'p055.jpg')
meta['p055'] = {
    'size': [cw, ch],
    'rentonHead': find_box(p055, '1.11.2.1', ox, oy),
    'rentonLine': union_box(p055, ['Final assembly of Boeing 737', 'Renton, Washington, facility.'], ox, oy),
    'spiritArrive': union_box(p055, ['shipped to', 'Boeing on August 20, 2023, and arrived at Boeing', 'on August 31, 2023.'], ox, oy),
    'spiritBolts': union_box(p055, ['final closure of the left MED plug on July 28, 2023', 'two upper guide track bolts and two vertical'], ox, oy),
}

# p056: Figure 16 Boeing 737 Renton Flow Days 1-10 (PDF p. 56 / report p. 42)
p056, (ox, oy, cw, ch) = render_archival_page(56, 'p056.jpg')
meta['p056'] = {
    'size': [cw, ch],
    'fig16Cap': union_box(p056, ['Figure 16. Flow days for Boeing 737 production line.'], ox, oy),
    'enters': [round(cw * 0.530, 1), round(ch * 0.245, 1)],
    'flow1': [round(cw * 0.450, 1), round(ch * 0.285, 1)],
    'flow6': [round(cw * 0.440, 1), round(ch * 0.415, 1)],
    'flow10': [round(cw * 0.618, 1), round(ch * 0.340, 1)],
    'row10': [round(cw * 0.205, 1), round(ch * 0.793, 1), round(cw * 0.702, 1), round(ch * 0.825, 1)],
}

# p031: Figure 6 Conceptual Diagram of MED Plug in Open Position (PDF p. 31 / report p. 17)
p031, (ox, oy, cw, ch) = render_archival_page(31, 'p031.jpg')
# Locate exact Figure 6 image bbox on page 31 so bolt pins map 1:1 to the diagram
f6_rect = p031.get_image_rects(p031.get_images(full=True)[0][0])[0]
fx0, fy0, fx1, fy1 = f6_rect.x0 * SCALE - ox, f6_rect.y0 * SCALE - oy, f6_rect.x1 * SCALE - ox, f6_rect.y1 * SCALE - oy
fw, fh = fx1 - fx0, fy1 - fy0
meta['p031'] = {
    'size': [cw, ch],
    'figRect': [round(fx0, 1), round(fy0, 1), round(fx1, 1), round(fy1, 1)],
    'fig6Cap': find_box(p031, 'Figure 6. Conceptual diagram of MED plug in open position.', ox, oy),
    # Verified against inspect/grid_fig6.jpg:
    'upperFwd': [round(fx0 + fw * 0.543, 1), round(fy0 + fh * 0.240, 1)],
    'upperAft': [round(fx0 + fw * 0.108, 1), round(fy0 + fh * 0.240, 1)],
    'lowerFwd': [round(fx0 + fw * 0.452, 1), round(fy0 + fh * 0.818, 1)],
    'lowerAft': [round(fx0 + fw * 0.198, 1), round(fy0 + fh * 0.818, 1)],
    'openPlugC': [round(fx0 + fw * 0.330, 1), round(fy0 + fh * 0.520, 1)],
}

# p059: §1.11.2.1.1 BPI "Perform Part or Assembly Removal" & Mandatory QA Sign-Off (PDF p. 59 / report p. 45)
p059, (ox, oy, cw, ch) = render_archival_page(59, 'p059.jpg')
meta['p059'] = {
    'size': [cw, ch],
    'openBolts': union_box(p059, ['Boeing personnel needed to open the left MED plug, which inherently involved', 'removing the four bolts'], ox, oy),
    'reqRecord': union_box(p059, ['opening the MED plug met the criteria for', 'activities that required the initiation of a removal record.'], ox, oy),
    'cmesBullet': union_box(p059, ['Make certain that there was a record in CMES that a previously accepted', 'installation was disturbed.'], ox, oy),
    'qaSignoff': union_box(p059, ['Removal records ensured that any previously applied quality assurance', 'final quality assurance signoff.'], ox, oy),
}

# p060: §1.11.2.1.1/2 "No removal record... identified in CMES" (TOP) + NCR/NCO "Damaged Rivets" (LOWER) (PDF p. 60 / report p. 46)
p060, (ox, oy, cw, ch) = render_archival_page(60, 'p060.jpg')
meta['p060'] = {
    'size': [cw, ch],
    'noRecord': union_box(p060, ['No removal record for opening the left MED plug was identified in CMES, and', 'had been created.'], ox, oy),
    'noRecordLine1': find_box(p060, 'No removal record for opening the left MED plug was identified in CMES, and', ox, oy),
    'noRecordLine2': union_box(p060, ['search of all other available record sources identified no evidence that one', 'had been created.'], ox, oy),
    'damagedRivets': union_box(p060, ['Damaged Rivets', 'five discrepant rivets in the forward edge of the fuselage frame for the left MED plug.'], ox, oy),
    'rivetsHead': find_box(p060, 'Damaged Rivets', ox, oy),
}

# p063: Figure 17 NTSB Official Sept 18-19 Timeline (PDF p. 63 / report p. 49)
p063, (ox, oy, cw, ch) = render_archival_page(63, 'p063.jpg')
f17_rect = p063.get_image_rects(p063.get_images(full=True)[0][0])[0]
t0x, t0y, t1x, t1y = f17_rect.x0 * SCALE - ox, f17_rect.y0 * SCALE - oy, f17_rect.x1 * SCALE - ox, f17_rect.y1 * SCALE - oy
tw, th = t1x - t0x, t1y - t0y
meta['p063'] = {
    'size': [cw, ch],
    'figRect': [round(t0x, 1), round(t0y, 1), round(t1x, 1), round(t1y, 1)],
    'fig17Cap': find_box(p063, 'Figure 17. Timeline showing the periods for which evidence indicated the left MED plug was', ox, oy),
    'barY': round(t0y + th * 0.155, 1),
    'ptClosed1': [round(t0x + tw * 0.080, 1), round(t0y + th * 0.820, 1)],
    'ptOpen': [round(t0x + tw * 0.508, 1), round(t0y + th * 0.820, 1)],
    'ptClosed2': [round(t0x + tw * 0.922, 1), round(t0y + th * 0.820, 1)],
}

# p011: Executive Summary p. xi (PDF p. 11) — Closed without bolts & zero QA inspection
p011, (ox, oy, cw, ch) = render_archival_page(11, 'p011.jpg')
meta['p011'] = {
    'size': [cw, ch],
    'noGen': union_box(p011, ['However, we found that no', 'removal record was generated.'], ox, oy),
    'closedZeroQA': union_box(p011, ['The left MED plug was subsequently closed without', 'no quality assurance inspection of', 'the plug closure was performed.'], ox, oy),
}

# p066: §1.11.2.1.3 Interior Sidewalls Completed September 19, 2023 (PDF p. 66 / report p. 52)
p066, (ox, oy, cw, ch) = render_archival_page(66, 'p066.jpg')
meta['p066'] = {
    'size': [cw, ch],
    'sidewallHead': find_box(p066, '1.11.2.1.3', ox, oy),
    'sidewallDone': union_box(p066, ['Interior Sidewalls', 'completed on September 19, 2023, while the accident airplane was at flow day 10.'], ox, oy),
}

# p124: §2.6.3.1 Cockpit Voice Recorder Overwritten ("Second Blind Spot") (PDF p. 124 / report p. 110)
p124, (ox, oy, cw, ch) = render_archival_page(124, 'p124.jpg')
meta['p124'] = {
    'size': [cw, ch],
    'cvrHead': union_box(p124, ['2.6.3', 'Benefits of Cockpit Voice Recorder Data for Supporting'], ox, oy),
    'cvrOverwritten': union_box(p124, ['By the time maintenance personnel responded to the airplane to pull', 'audio for the', 'accident flight had been overwritten.'], ox, oy),
}

# ---- 3 Real NTSB Public-Domain Silver-Gelatin Glass Negative Photographic Plates ----

# A. Figure 13 (PDF p. 44): NTSB Macro Lab Photograph of Empty Vertical Movement Arrestor Bolt Holes
p44 = doc[43]
raw_h = doc.extract_image(p44.get_images(full=True)[0][0])['image']
open(os.path.join(RAW, 'air2504_fig13_holes.jpg'), 'wb').write(raw_h)
im_h = Image.open(os.path.join(RAW, 'air2504_fig13_holes.jpg')).convert('RGB')
HW, HH = im_h.size[0] * 2, im_h.size[1] * 2
im_h2 = im_h.resize((HW, HH), Image.LANCZOS)
make_plate_rgba(im_h2, notch_corner='tr', pad=22).save(os.path.join(OUT, 'plate_holes.png'))
meta['plate_holes'] = {
    'size': [HW, HH],
    # Verified on inspect/grid_holes.jpg:
    'holeLTop': [round(HW * 0.240, 1), round(HH * 0.415, 1)],
    'holeLBot': [round(HW * 0.262, 1), round(HH * 0.778, 1)],
    'holeRTop': [round(HW * 0.752, 1), round(HH * 0.415, 1)],
    'holeRBot': [round(HW * 0.736, 1), round(HH * 0.778, 1)],
}

# B. Figure 10 (PDF p. 41): NTSB Lab Photograph of Recovered Left MED Plug (contextual glass plate on table)
p41 = doc[40]
raw_pl = doc.extract_image(p41.get_images(full=True)[0][0])['image']
open(os.path.join(RAW, 'air2504_fig10_plug.jpg'), 'wb').write(raw_pl)
im_pl = Image.open(os.path.join(RAW, 'air2504_fig10_plug.jpg')).convert('RGB')
make_plate_rgba(im_pl, notch_corner='tl', pad=14).save(os.path.join(OUT, 'plate_plug.png'))
meta['plate_plug'] = {'size': list(im_pl.size)}

# C. Figure 1 (PDF p. 21): NTSB Photograph of Row 26 Cabin Interior & Sidewall (2.5D Layered Photograph Space!)
p21 = doc[20]
raw_c = doc.extract_image(p21.get_images(full=True)[0][0])['image']
open(os.path.join(RAW, 'air2504_fig01_cabin.jpg'), 'wb').write(raw_c)
im_c = Image.open(os.path.join(RAW, 'air2504_fig01_cabin.jpg')).convert('RGB')
CW, CH = im_c.size[0] * 2, im_c.size[1] * 2
im_c2 = im_c.resize((CW, CH), Image.LANCZOS)
make_plate_rgba(im_c2, notch_corner='tr', pad=22).save(os.path.join(OUT, 'plate_cabin.png'))

# Foreground 2.5D cutout mask for Figure 1 (Seat 25A & foreground Row 24/25 seatbacks separating cleanly from Row 26 opening & cabin wall)
fg_mask = Image.new('L', (CW, CH), 0)
fd = ImageDraw.Draw(fg_mask)
def poly(pts):
    fd.polygon([(x * CW, y * CH) for x, y in pts], fill=255)

# Foreground bottom-left dark seatback (Row 24/25 foreground cushion)
poly([
    (0.000, 0.720), (0.075, 0.648), (0.165, 0.568), (0.242, 0.562),
    (0.308, 0.618), (0.365, 0.740), (0.432, 0.999), (0.000, 0.999),
])
# Foreground Seat 25B/25A dark leather seatback, headrest, and armrest
poly([
    (0.302, 0.568), (0.296, 0.430), (0.318, 0.360), (0.376, 0.292),
    (0.434, 0.258), (0.466, 0.266), (0.494, 0.345), (0.502, 0.432),
    (0.535, 0.578), (0.578, 0.752), (0.742, 0.770), (0.756, 0.816),
    (0.715, 0.836), (0.612, 0.838), (0.618, 0.892), (0.775, 0.910),
    (0.835, 0.999), (0.418, 0.999), (0.348, 0.735),
])

fg_soft = np.asarray(fg_mask.filter(ImageFilter.GaussianBlur(5.0)), dtype=np.float32) / 255.0
fg_rgba = np.zeros((CH, CW, 4), dtype=np.uint8)
fg_rgba[..., :3] = np.asarray(im_c2, dtype=np.uint8)
fg_rgba[..., 3] = np.clip(fg_soft * 255 + 0.5, 0, 255).astype(np.uint8)
Image.fromarray(fg_rgba, 'RGBA').save(os.path.join(OUT, 'cabin_fg.png'))

# Push-pull fill background behind foreground seats so 2.5D parallax dolly shows zero tear!
c_arr = np.asarray(im_c2, dtype=np.float32) / 255.0
hole = dilate_mask(fg_soft > 0.14, iters=12)
bg_filled = pushpull_rgb(c_arr, ~hole)
bg_blur = np.stack([blur2d(bg_filled[..., c], 6.0) for c in range(3)], axis=-1)
g_c = rng.normal(0, 0.010, (CH, CW, 1)).astype(np.float32)
fill_w = blur2d(hole.astype(np.float32), 5.0)[..., None]
bg_final = np.clip(c_arr * (1.0 - fill_w) + (bg_blur + g_c) * fill_w, 0.0, 1.0)
Image.fromarray((bg_final * 255 + 0.5).astype(np.uint8), 'RGB').save(
    os.path.join(OUT, 'cabin_bg.jpg'), quality=92, subsampling=0
)

meta['plate_cabin'] = {
    'size': [CW, CH],
    'horizon': round(CH * 0.34),
    # Row 26 MED plug opening bounds inside Figure 1 (behind Seat 26A & Seat 25A)
    'opening': [round(CW * 0.215, 1), round(CH * 0.095, 1), round(CW * 0.545, 1), round(CH * 0.585, 1)],
    # 4 empty bolt locations along the forward/aft frame edges of the Row 26 opening (schematic pins over real photo)
    'boltUL': [round(CW * 0.245, 1), round(CH * 0.175, 1)],
    'boltUR': [round(CW * 0.505, 1), round(CH * 0.165, 1)],
    'boltLL': [round(CW * 0.268, 1), round(CH * 0.515, 1)],
    'boltLR': [round(CW * 0.518, 1), round(CH * 0.495, 1)],
    'insulation': [round(CW * 0.595, 1), round(CH * 0.310, 1)],
    'sidewallRef': [round(CW * 0.790, 1), round(CH * 0.280, 1)],
}

json.dump(meta, open(os.path.join(OUT, 'boxes.json'), 'w'), indent=2)

# Diagnostic check image for Figure 1 pins & FG mask contour
diag = im_c2.copy()
dd = ImageDraw.Draw(diag)
op = meta['plate_cabin']['opening']
dd.rectangle(op, outline=(217, 43, 33), width=4)
for nm in ('boltUL', 'boltUR', 'boltLL', 'boltLR'):
    pt = meta['plate_cabin'][nm]
    dd.ellipse([pt[0]-18, pt[1]-18, pt[0]+18, pt[1]+18], outline=(217, 43, 33), width=5)
diag.save(os.path.join(INSP, 'cabin_pins_diag.jpg'), quality=88)

print('Prepared all 13 NTSB AIR-25-04 archival textures & boxes.json:')
for k, v in meta.items():
    print(f'  {k:12s} size={v["size"]}')
