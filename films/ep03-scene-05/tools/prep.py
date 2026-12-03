"""Prepare all real public-domain NTSB archival textures (AIR-25-04 + Docket DCA24MA063 Exhibit 12),
silver-gelatin negative plates, 2.5D L3Harris FA2100 CVR foreground/background layers,
and exact PyMuPDF text bounding boxes for ep03-scene-05 (Archive Light Table).
Usage: films/ep02-scene-02/.venv/bin/python films/ep03-scene-05/tools/prep.py films/ep03-scene-05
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

AIR_PATH = os.path.join(RAW, 'AIR2504.pdf')
CVR_PATH = os.path.join(RAW, 'DCA24MA063_CVR_FINAL.pdf')
assert os.path.exists(AIR_PATH), f'Missing {AIR_PATH}'
assert os.path.exists(CVR_PATH), f'Missing {CVR_PATH}'

air = pymupdf.open(AIR_PATH)
cvr = pymupdf.open(CVR_PATH)
DPI = 240
SCALE = DPI / 72.0
rng = np.random.default_rng(128205)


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


def render_archival_page(doc, pdf_pno, out_name):
    """Render official NTSB page at 240 DPI on natural warm-white bond stock (no vintage sepia)."""
    page = doc[pdf_pno - 1]
    pix = page.get_pixmap(dpi=DPI, alpha=False)
    arr = np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width, 3).astype(np.float32) / 255.0

    # Natural warm-white bond paper stock tint + fine cellulose grain so pages separate cleanly from #F7F9FB glass
    paper_tint = np.array([0.968, 0.956, 0.936], dtype=np.float32)
    h, w, _ = arr.shape
    coarse = blur2d(rng.normal(0, 1, (h // 4, w // 4)).astype(np.float32), 2.0)
    coarse = np.asarray(Image.fromarray(coarse).resize((w, h), Image.BILINEAR))
    coarse = (coarse / (coarse.std() + 1e-6)) * 0.007
    fine = rng.normal(0, 0.005, (h, w)).astype(np.float32)
    luma = 0.299 * arr[..., 0] + 0.587 * arr[..., 1] + 0.114 * arr[..., 2]
    paper_w = np.clip((luma - 0.35) / 0.65, 0.0, 1.0)
    tinted = arr * (1.0 - paper_w[..., None] * (1.0 - paper_tint))
    tinted = np.clip(tinted + (coarse + fine)[..., None] * paper_w[..., None], 0.0, 1.0)

    # Crisp physical 4px sheet bevel so edges read on backlit glass
    edge = np.ones((h, w), dtype=np.float32)
    edge[:4, :] *= 0.92; edge[-4:, :] *= 0.92; edge[:, :4] *= 0.92; edge[:, -4:] *= 0.92
    edge[:2, :] *= 0.87; edge[-2:, :] *= 0.87; edge[:, :2] *= 0.87; edge[:, -2:] *= 0.87
    tinted = np.clip(tinted * edge[..., None], 0.0, 1.0)

    Image.fromarray((tinted * 255 + 0.5).astype(np.uint8), 'RGB').save(
        os.path.join(OUT, out_name), quality=91, subsampling=0
    )
    return page, (w, h)


def find_box(page, query, pad=(10, 6, 10, 6), idx=0):
    rects = page.search_for(query)
    assert len(rects) > idx, f'Query not found on PDF p.{page.number+1}: {query!r} (found {len(rects)})'
    r = rects[idx]
    return [
        round(r.x0 * SCALE - pad[0], 1),
        round(r.y0 * SCALE - pad[1], 1),
        round(r.x1 * SCALE + pad[2], 1),
        round(r.y1 * SCALE + pad[3], 1),
    ]


def union_box(page, queries, pad=(12, 8, 12, 8)):
    boxes = [find_box(page, q, pad=(0, 0, 0, 0)) for q in queries]
    return [
        round(min(b[0] for b in boxes) - pad[0], 1),
        round(min(b[1] for b in boxes) - pad[1], 1),
        round(max(b[2] for b in boxes) + pad[2], 1),
        round(max(b[3] for b in boxes) + pad[3], 1),
    ]


def make_plate_rgba(pil_rgb, notch_corner='tr', pad=18):
    """Pack crisp sheet-film emulsion mask (rounded rebate + 4x5 film code notch) into alpha."""
    w, h = pil_rgb.size
    mask = Image.new('L', (w, h), 0)
    md = ImageDraw.Draw(mask)
    md.rounded_rectangle([pad, pad, w - pad, h - pad], radius=10, fill=255)
    if notch_corner == 'tr':
        md.ellipse([w - pad - 54, pad - 12, w - pad - 24, pad + 18], fill=0)
    elif notch_corner == 'tl':
        md.ellipse([pad + 24, pad - 12, pad + 54, pad + 18], fill=0)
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
                    f[~k] = v[k].mean() if k.any() else 0.65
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

# ---- 10 real archival pages (Exhibit 12 + AIR-25-04) ----

# 1. cvr_p01: Exhibit 12 Cover (Docket SA-543, Jan 5, 2024)
p, (w, h) = render_archival_page(cvr, 1, 'cvr_p01.jpg')
meta['cvr_p01'] = {
    'size': [w, h],
    'exhibitBox': union_box(p, ['SA-543', 'EXHIBIT', '12']),
    'titleBox': union_box(p, ['Cockpit Voice Recorder', 'Factual Report']),
}

# 2. cvr_p04: Exhibit 12 p. 3 — §C Federal Carriage Requirements (14 CFR Part 121, 2-hour loop)
p, (w, h) = render_archival_page(cvr, 4, 'cvr_p04.jpg')
meta['cvr_p04'] = {
    'size': [w, h],
    'cfrLine': union_box(p, ['Title 14 Code of', 'Federal Regulations (CFR) Part 121.']),
    'twoHrRule': union_box(p, ['required to be equipped with a cockpit voice recorder (CVR) that records, at', 'minimum, the last 2 hours of aircraft operation.']),
    'modelLine': union_box(p, ['L3Harris FA2100 CVR', '1173528']),
    'breakerRule': union_box(p, ['A CVR starts recording when the aircraft is powered on', 'circuit breaker after a less severe event.']),
}

# 3. cvr_p05: Exhibit 12 p. 4 — Fig. 1 + Table 1 (02:03:57) + Overwrite Metadata (18:31:29–20:35:26 PST)
p, (w, h) = render_archival_page(cvr, 5, 'cvr_p05.jpg')
meta['cvr_p05'] = {
    'size': [w, h],
    'tableDur': union_box(p, ['02:03:57', 'CAM']),
    'nonePertinent': union_box(p, ['none', 'of the audio was pertinent to the accident investigation.', 'overwritten or recorded over by subsequent events.']),
    'breakerNotPulled': union_box(p, ['circuit breaker had not been manually deactivated after the aircraft landed at', 'in time to preserve the accident flight recording.']),
    'metaTimes': union_box(p, ['started at 18:31:29', 'PST, which was about 1 hour and 20 minutes after the accident occurred', 'ended at 20:35:26 PST.']),
}

# 4. air_p038: AIR-25-04 §1.8.1 (CVR overwritten) + §1.8.2 (FDR 25 hours / 68.25h)
p, (w, h) = render_archival_page(air, 38, 'air_p038.jpg')
meta['air_p038'] = {
    'size': [w, h],
    'cvrOver': union_box(p, ['The recovered audio began at 1831:29', 'audio for the accident flight had been', 'overwritten.']),
    'fdr25': union_box(p, ['1.8.2 Flight Data Recorder', 'minimum of 25 hours of flight data', '68.25 hours of data']),
}

# 5. air_p127: AIR-25-04 §2.6.3.2 — A-18-30 & A-24-9 (Open—Unacceptable Response) + >20 cases
p, (w, h) = render_archival_page(air, 127, 'air_p127.jpg')
meta['air_p127'] = {
    'size': [w, h],
    'a1830': union_box(p, ['Require all newly manufactured airplanes', '(A-18-30)']),
    'a249': union_box(p, ['Require retrofit of all CVRs', '(A-24-9)']),
    'unacceptable': union_box(p, ['A-24-9. Accordingly, this recommendation is currently classified', 'Unacceptable Response.']),
    'moreThan20': union_box(p, ['more than', '20 of our investigations (including this investigation) have been negatively affected by', 'overwritten CVR data (see table 4).']),
}

# 6. air_p128: AIR-25-04 Table 4 — 22 Overwritten CVR Investigations since Oct 2018
p, (w, h) = render_archival_page(air, 128, 'air_p128.jpg')
meta['air_p128'] = {
    'size': [w, h],
    'tableBox': union_box(p, ['Date', 'Runway incursion (delayed notification)', '6/15/2019', 'Hard landing']),
    'dcaRow': union_box(p, ['1/5/2024', 'DCA24MA063', 'Portland, Oregon', 'Rapid depressurization']),
    'reitConclusion': union_box(p, ['CVRs with a 25-hour recording', 'capability are necessary because valuable information continues to be overwritten']),
}

# 7. air_p140: AIR-25-04 §4.2 — Reiterated Safety Recommendations A-18-30 & A-24-9 (Signed June 24, 2025)
p, (w, h) = render_archival_page(air, 140, 'air_p140.jpg')
meta['air_p140'] = {
    'size': [w, h],
    'secHead': find_box(p, '4.2 Previously Issued Recommendations Reiterated in This Report'),
    'recA1830': union_box(p, ['Require all newly manufactured airplanes that must have a cockpit voice', 'recorder (CVR) be fitted with a CVR capable of recording the last', '25 hours of audio. (A-18-30)']),
    'recA249': union_box(p, ['Require retrofit of all cockpit voice recorders (CVR) on all airplanes', 'required to carry both a CVR and a flight data recorder with a CVR', '25 hours of audio. (A-24-9)']),
    'boardSig': union_box(p, ['JENNIFER L. HOMENDY', 'Report Date: June 24, 2025']),
}

# 8. air_p108: AIR-25-04 §2.4.2 — Persistence of BPI Issues (11 revisions 2013–2023, 16 compliance issues)
p, (w, h) = render_archival_page(air, 108, 'air_p108.jpg')
meta['air_p108'] = {
    'size': [w, h],
    'revisions11': union_box(p, ['substantively revised it 11 times from', '2013 to 2023']),
    'issues16': union_box(p, ['16 regulatory compliance issues from 2018 to', '2023, consisting of 9 voluntary disclosures', '7 compliance actions']),
}

# 9. air_p080: AIR-25-04 Figure 19 — FAA Integrated Certificate Management (AIR-500 / AIR-582A Renton)
p, (w, h) = render_archival_page(air, 80, 'air_p080.jpg')
f19_rect = p.get_image_rects(p.get_images(full=True)[0][0])[0]
meta['air_p080'] = {
    'size': [w, h],
    'fig19Rect': [round(f19_rect.x0 * SCALE, 1), round(f19_rect.y0 * SCALE, 1), round(f19_rect.x1 * SCALE, 1), round(f19_rect.y1 * SCALE, 1)],
    'rentonBox': [
        round((f19_rect.x0 + (f19_rect.x1 - f19_rect.x0) * 0.085) * SCALE, 1),
        round((f19_rect.y0 + (f19_rect.y1 - f19_rect.y0) * 0.410) * SCALE, 1),
        round((f19_rect.x0 + (f19_rect.x1 - f19_rect.x0) * 0.475) * SCALE, 1),
        round((f19_rect.y0 + (f19_rect.y1 - f19_rect.y0) * 0.605) * SCALE, 1),
    ],
}

# 10. air_p136: AIR-25-04 §3.2 Probable Cause — Boeing & FAA Institutional Collapse
p, (w, h) = render_archival_page(air, 136, 'air_p136.jpg')
meta['air_p136'] = {
    'size': [w, h],
    'pcHead': find_box(p, '3.2 Probable Cause'),
    'boeingFail': union_box(p, ['failure to provide adequate training, guidance, and', 'oversight necessary to ensure that manufacturing personnel could consistently and', 'correctly comply with its parts removal process']),
    'faaSystemic': union_box(p, ['Contributing to the accident was the Federal Aviation Administration', 'compliance enforcement surveillance and audit planning activities', 'repetitive and systemic', 'nonconformance issues associated with its parts removal process.']),
}

# ---- 2 Real Photographic Silver-Gelatin Negative Plates ----

# A. plate_cvr: Exhibit 12 Figure 1 — Flight 1282's ACTUAL L3Harris FA2100 CVR (1431x549 -> 2862x1098)
raw_cvr = cvr.extract_image(cvr[4].get_images(full=True)[0][0])['image']
open(os.path.join(RAW, 'dca24ma063_cvr_fig1.jpg'), 'wb').write(raw_cvr)
im_cvr = Image.open(os.path.join(RAW, 'dca24ma063_cvr_fig1.jpg')).convert('RGB')
CW, CH = im_cvr.size[0] * 2, im_cvr.size[1] * 2
im_cvr2 = im_cvr.resize((CW, CH), Image.LANCZOS)
make_plate_rgba(im_cvr2, notch_corner='tr', pad=22).save(os.path.join(OUT, 'plate_cvr.png'))

# Foreground 2.5D cutout of the international-orange FA2100 CVR unit off the grey NTSB lab bench!
# Exact polygon hull hugging the chassis, CSMU cylinder, ULB beacon, and right electronics housing
# (verified via inspect/cvr_layers_diag.jpg), refined cleanly with color-difference edge matting!
arr_c = np.asarray(im_cvr2, dtype=np.float32) / 255.0
hull_im = Image.new('L', (CW, CH), 0)
hd = ImageDraw.Draw(hull_im)
def cpoly(pts):
    hd.polygon([(x * CW, y * CH) for x, y in pts], fill=255)

# Trace exact outer silhouette of L3Harris FA2100 unit (verified visually on cvr_fig1.jpeg)
cpoly([
    # Top of CSMU cylinder (center-left)
    (0.285, 0.165), (0.335, 0.095), (0.398, 0.078), (0.455, 0.098), (0.502, 0.162),
    (0.517, 0.255), (0.515, 0.398),
    # Mid deck over to right electronics block
    (0.625, 0.398), (0.648, 0.088), (0.658, 0.072), (0.798, 0.076), (0.818, 0.155),
    (0.878, 0.495), (0.865, 0.560), (0.796, 0.935),
    # Bottom front rail ("ENREGISTREUR DE VOL NE PAS OUVRIR")
    (0.205, 0.932), (0.195, 0.840), (0.190, 0.702),
    # Left ULB clamp + beacon
    (0.172, 0.695), (0.155, 0.520), (0.158, 0.435), (0.190, 0.418),
    (0.186, 0.280), (0.206, 0.125), (0.295, 0.132),
])
hull_arr = np.asarray(hull_im, dtype=np.float32) / 255.0

# Refine edge strictly against the cool neutral grey bench using saturation & luminance contrast
r_ch, g_ch, b_ch = arr_c[..., 0], arr_c[..., 1], arr_c[..., 2]
sat = np.maximum(np.maximum(r_ch, g_ch), b_ch) - np.minimum(np.minimum(r_ch, g_ch), b_ch)
orange_or_dark = (sat > 0.14) | (r_ch - b_ch > 0.12) | (0.299*r_ch + 0.587*g_ch + 0.114*b_ch < 0.34)
# Keep interior fully solid (eroded hull), use contrast mask only within outer 24px rim
inner_im = hull_im.filter(ImageFilter.MinFilter(37))
inner_arr = np.asarray(inner_im, dtype=np.float32) / 255.0
outer_im = hull_im.filter(ImageFilter.MaxFilter(19))
outer_arr = np.asarray(outer_im, dtype=np.float32) / 255.0
fg_bool = (inner_arr > 0.5) | ((outer_arr > 0.5) & orange_or_dark)
fg_soft = blur2d(fg_bool.astype(np.float32), 2.5)

fg_rgba = np.zeros((CH, CW, 4), dtype=np.uint8)
fg_rgba[..., :3] = np.asarray(im_cvr2, dtype=np.uint8)
fg_rgba[..., 3] = np.clip(fg_soft * 255 + 0.5, 0, 255).astype(np.uint8)
Image.fromarray(fg_rgba, 'RGBA').save(os.path.join(OUT, 'cvr_fg.png'))

# Push-pull fill background grey NTSB lab bench behind FA2100 unit so 2.5D parallax shows zero ghosting
hole = dilate_mask(fg_soft > 0.10, iters=16)
bg_filled = pushpull_rgb(arr_c, ~hole)
bg_blur = np.stack([blur2d(bg_filled[..., c], 8.0) for c in range(3)], axis=-1)
g_n = rng.normal(0, 0.008, (CH, CW, 1)).astype(np.float32)
fill_w = blur2d(hole.astype(np.float32), 6.0)[..., None]
bg_final = np.clip(arr_c * (1.0 - fill_w) + (bg_blur + g_n) * fill_w, 0.0, 1.0)
Image.fromarray((bg_final * 255 + 0.5).astype(np.uint8), 'RGB').save(
    os.path.join(OUT, 'cvr_bg.jpg'), quality=92, subsampling=0
)

meta['plate_cvr'] = {
    'size': [CW, CH],
    'horizon': round(CH * 0.18),
    # Key landmarks on the real FA2100 photo (texture px)
    'csmuCenter': [round(CW * 0.394, 1), round(CH * 0.288, 1)],
    'csmuRadius': round(CW * 0.106, 1),
    'dataPlate': [round(CW * 0.748, 1), round(CH * 0.278, 1)],
    'ulbBeacon': [round(CW * 0.228, 1), round(CH * 0.355, 1)],
    'chassisBottom': [round(CW * 0.500, 1), round(CH * 0.880, 1)],
}

# Diagnostic image to verify FA2100 cutout silhouette & landmarks
diag = im_cvr2.copy()
dd = ImageDraw.Draw(diag)
# Tint bench greenish-blue where fg_soft < 0.5 to verify edge accuracy
d_arr = np.asarray(diag, dtype=np.float32)
d_arr[fg_soft < 0.5] = d_arr[fg_soft < 0.5] * 0.55 + np.array([30, 110, 140]) * 0.45
diag = Image.fromarray(np.clip(d_arr, 0, 255).astype(np.uint8))
dd = ImageDraw.Draw(diag)
cx, cy = meta['plate_cvr']['csmuCenter']
cr = meta['plate_cvr']['csmuRadius']
dd.ellipse([cx - cr, cy - cr, cx + cr, cy + cr], outline=(255, 40, 40), width=5)
px, py = meta['plate_cvr']['dataPlate']
dd.ellipse([px - 18, py - 18, px + 18, py + 18], outline=(255, 255, 0), width=5)
diag.save(os.path.join(INSP, 'cvr_layers_diag.jpg'), quality=88)

# B. plate_cockpit: AIR-25-04 Figure 8 — Flight 1282 Cockpit (contextual glass negative on table)
raw_ck = air.extract_image(air[34].get_images(full=True)[0][0])['image']
open(os.path.join(RAW, 'air2504_fig08_cockpit.jpg'), 'wb').write(raw_ck)
im_ck = Image.open(os.path.join(RAW, 'air2504_fig08_cockpit.jpg')).convert('RGB')
make_plate_rgba(im_ck, notch_corner='tl', pad=16).save(os.path.join(OUT, 'plate_cockpit.png'))
meta['plate_cockpit'] = {'size': list(im_ck.size)}

json.dump(meta, open(os.path.join(OUT, 'boxes.json'), 'w'), indent=2)
print('Prepared all 12 NTSB archival exhibits + 2.5D FA2100 layers + boxes.json:')
for k, v in meta.items():
    print(f'  {k:14s} size={v["size"]}')
