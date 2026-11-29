"""Build all archival light-table textures in assets/tex/ from real NASA/NOAA plates
and typographic archival reconstructions of UK MAIB Report No. 22/2026 facts.
Exports exact document line coordinates to assets/tex/layout.json so the WebGL2 shader
and 2D overlay align to the single pixel.

Usage: python -I tools/prep.py <film_dir>"""
import sys, os, json, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

D = sys.argv[1]
RAW = os.path.join(D, 'assets', 'raw')
TEX = os.path.join(D, 'assets', 'tex')
FONTS = os.path.join(D, 'fonts')
os.makedirs(TEX, exist_ok=True)


def make_emulsion_mask(w, h, seed=7, chip_corner=None):
    """Realistic dry-plate glass negative emulsion mask: slight organic glass-margin bevel,
    tiny film-holder corner notches, optional small chipped corner so backlit table shows through."""
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    margin_x = w * 0.022
    margin_y = h * 0.024
    # subtle organic edge wobble along the emulsion boundary
    t_x = np.linspace(0, 1, w)
    t_y = np.linspace(0, 1, h)
    wob_top = (np.sin(t_x * 37.0 + seed) * 2.5 + np.sin(t_x * 91.0) * 1.4)[None, :]
    wob_bot = (np.sin(t_x * 41.0 + seed * 2) * 2.5 + np.sin(t_x * 83.0) * 1.4)[None, :]
    wob_l = (np.sin(t_y * 33.0 + seed * 3) * 2.5 + np.sin(t_y * 79.0) * 1.4)[:, None]
    wob_r = (np.sin(t_y * 29.0 + seed * 4) * 2.5 + np.sin(t_y * 89.0) * 1.4)[:, None]

    dx = np.minimum(xx - (margin_x + wob_l), (w - margin_x + wob_r) - xx)
    dy = np.minimum(yy - (margin_y + wob_top), (h - margin_y + wob_bot) - yy)
    d = np.minimum(dx, dy)
    m = np.clip((d + 2.0) / 5.5, 0.0, 1.0)

    # subtle film-plate holder corner notches (classic archival plate corners)
    r_notch = min(w, h) * 0.028
    for cx, cy in ((0, 0), (w, 0), (0, h), (w, h)):
        dist = np.hypot(xx - cx, yy - cy)
        m *= np.clip((dist - r_notch * 0.72) / 6.0, 0.0, 1.0)

    if chip_corner == 'tr':
        # small authentic glass corner chip at top-right
        line = (w - xx) * 0.75 + yy
        m *= np.clip((line - min(w, h) * 0.085) / 4.0, 0.0, 1.0)
    elif chip_corner == 'bl':
        line = xx * 0.8 + (h - yy)
        m *= np.clip((line - min(w, h) * 0.075) / 4.0, 0.0, 1.0)

    # slight edge silvering variation
    edge = np.clip(1.0 - d / (min(w, h) * 0.025), 0.0, 1.0)
    grain = rng.normal(0.0, 0.04, (h, w)).astype(np.float32)
    m = np.clip(m - edge * np.maximum(0.0, grain), 0.0, 1.0)
    return Image.fromarray((m * 255).astype(np.uint8), mode='L')


def to_silver_plate(im, p_lo=1.5, p_hi=98.5, gamma=1.0, unsharp=True):
    """Convert real NASA/NOAA photograph into a clean, high-clarity archival silver-gelatin
    luminance positive (neutral tonal preservation; no vintage sepia)."""
    arr = np.asarray(im.convert('RGB'), dtype=np.float32) / 255.0
    # balanced luminance emphasizing cloud & coastline detail
    lum = 0.28 * arr[:, :, 0] + 0.56 * arr[:, :, 1] + 0.16 * arr[:, :, 2]
    lo, hi = np.percentile(lum, [p_lo, p_hi])
    lum = np.clip((lum - lo) / max(1e-4, hi - lo), 0.0, 1.0)
    if gamma != 1.0:
        lum = np.power(lum, gamma)
    out = Image.fromarray((lum * 255).astype(np.uint8), mode='L')
    if unsharp:
        out = out.filter(ImageFilter.UnsharpMask(radius=1.4, percent=75, threshold=2))
    return out


def paper_surface(w, h, base_rgb=(241, 238, 230), seed=13):
    """Generate authentic cool-neutral archival backlit bond paper with fine pulp fiber,
    subtle light-transmission mottling, and a delicate horizontal fold crease."""
    rng = np.random.default_rng(seed)
    # multi-scale low-frequency pulp transmission noise
    n_lo = rng.normal(0, 1, (h // 24 + 2, w // 24 + 2)).astype(np.float32)
    n_lo = np.asarray(Image.fromarray(((n_lo * 0.18 + 0.5).clip(0, 1) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC), dtype=np.float32) / 255.0 - 0.5
    n_md = rng.normal(0, 1, (h // 6 + 2, w // 6 + 2)).astype(np.float32)
    n_md = np.asarray(Image.fromarray(((n_md * 0.20 + 0.5).clip(0, 1) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC), dtype=np.float32) / 255.0 - 0.5
    n_hi = rng.normal(0, 0.015, (h, w)).astype(np.float32)

    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    # subtle edge deckle/vignette darkening
    ex = np.minimum(xx, w - 1 - xx) / (w * 0.04)
    ey = np.minimum(yy, h - 1 - yy) / (h * 0.04)
    edge = np.clip(np.minimum(ex, ey), 0.0, 1.0)
    edge_shade = 0.94 + 0.06 * edge

    # faint horizontal archive fold across mid-sheet
    fold_y = h * 0.525
    fold = -0.022 * np.exp(-((yy - fold_y) / 9.0) ** 2) + 0.014 * np.exp(-((yy - (fold_y + 11.0)) / 12.0) ** 2)

    tone = (1.0 + n_lo * 0.055 + n_md * 0.030 + n_hi + fold) * edge_shade
    rgb = np.stack([
        np.clip(base_rgb[0] * tone, 0, 255),
        np.clip(base_rgb[1] * tone, 0, 255),
        np.clip(base_rgb[2] * tone, 0, 255),
    ], axis=-1).astype(np.uint8)
    return Image.fromarray(rgb, mode='RGB')


def fnt(name, size):
    p = os.path.join(FONTS, name)
    return ImageFont.truetype(p, size)


def build_plates():
    layout = {}

    # ---------------- PLATE-01: NASA Terra MODIS Tyrrhenian & Lipari Sea ----------------
    # Crop tightly around Sicily + Lipari Sea / Aeolian Islands + Southern Tyrrhenian
    tyr = Image.open(os.path.join(RAW, 'tyrrhenian_modis.jpg'))
    crop_box = (1840, 1520, 4440, 3392)  # 2600 x 1872 px
    p1_crop = tyr.crop(crop_box)
    # Slightly lift land/sea separation so Sicily coast & Aeolian Islands read crisply on backlit glass
    p1_pos = to_silver_plate(p1_crop, p_lo=1.0, p_hi=98.0, gamma=0.92, unsharp=True)
    p1_pos.save(os.path.join(TEX, 'p1_lipari.jpg'), quality=94)
    make_emulsion_mask(2600, 1872, seed=11, chip_corner='tr').save(os.path.join(TEX, 'p1_lipari_mask.png'))
    layout['p1'] = {
        'size': [2600, 1872],
        'porticello': [2985 - 1840, 2468 - 1520],  # [1145, 948]
        'lipari': [3560 - 1840, 2295 - 1520],      # [1720, 775]
        'sector': [1020, 620, 1980, 1120],         # Lipari Sea basin box
    }
    print('p1_lipari built:', layout['p1']['size'], 'Porticello:', layout['p1']['porticello'])

    # ---------------- PLATE-03: NASA MODIS Hurricane Beryl (2024) ----------------
    hurr = Image.open(os.path.join(RAW, 'hurricane_modis.jpg'))
    # Center-crop around the spiral eye-wall cleanly at 2500x1815
    hw, hh = hurr.size  # 7513 x 5454
    p3_small = hurr.resize((2500, 1815), Image.LANCZOS)
    p3_pos = to_silver_plate(p3_small, p_lo=2.0, p_hi=99.2, gamma=1.02, unsharp=True)
    p3_pos.save(os.path.join(TEX, 'p3_hurr.jpg'), quality=93)
    make_emulsion_mask(2500, 1815, seed=23, chip_corner=None).save(os.path.join(TEX, 'p3_hurr_mask.png'))
    layout['p3'] = {'size': [2500, 1815], 'eye': [972, 995]}
    print('p3_hurr built:', layout['p3']['size'])

    # ---------------- PLATE-04: NOAA Photo Library WEA02191 Marine Downburst Rain Shaft ----------------
    noaa = Image.open(os.path.join(RAW, 'wea02191_noaa.jpg'))
    nw, nh = noaa.size  # 1784 x 1128
    # Preserve full tonal structure: dark thunderhead, distinct plunging vertical rain shaft, bright horizon & sea channels
    p4_pos = to_silver_plate(noaa, p_lo=0.8, p_hi=99.0, gamma=0.95, unsharp=True)
    p4_pos.save(os.path.join(TEX, 'p4_downburst.jpg'), quality=95)
    make_emulsion_mask(nw, nh, seed=37, chip_corner='bl').save(os.path.join(TEX, 'p4_downburst_mask.png'))
    layout['p4'] = {
        'size': [nw, nh],
        'horizon': 520,
        'shaft_top': [670, 355],
        'impact': [678, 795],
        'outflow_l': [205, 790],
        'outflow_r': [1335, 790],
    }
    print('p4_downburst built:', layout['p4']['size'])

    # ---------------- DOC-01: MetArea III / Lipari Sea Marine Weather Bulletin ----------------
    W1, H1 = 3400, 2380
    im1 = paper_surface(W1, H1, base_rgb=(242, 239, 232), seed=41)
    dr1 = ImageDraw.Draw(im1)
    INK_DK = (24, 27, 31)
    INK_MD = (58, 63, 70)
    INK_LT = (108, 114, 122)
    RULE = (172, 176, 180)
    RULE_DK = (62, 66, 72)

    # Archival binder punch holes on left margin (subtle backlit cutout feel)
    for py in (420, 1190, 1960):
        dr1.ellipse((96, py - 34, 164, py + 34), fill=(247, 249, 251), outline=(170, 174, 178), width=4)

    # Outer archival table border & registration ticks
    dr1.rectangle((230, 140, W1 - 150, H1 - 150), outline=RULE_DK, width=4)
    dr1.rectangle((246, 156, W1 - 166, H1 - 166), outline=RULE, width=2)

    f_hdr_sm = fnt('IBMPlexMono-Medium.ttf', 34)
    f_hdr_lg = fnt('IBMPlexMono-Bold.ttf', 62)
    f_sec = fnt('IBMPlexMono-Bold.ttf', 36)
    f_body = fnt('IBMPlexMono-Regular.ttf', 48)
    f_body_b = fnt('IBMPlexMono-Bold.ttf', 50)
    f_note = fnt('IBMPlexMono-Regular.ttf', 30)

    # Header block
    dr1.text((310, 210), 'METAREA III  /  CENTRAL MEDITERRANEAN MARINE METEOROLOGY', font=f_hdr_sm, fill=INK_MD)
    dr1.text((310, 266), 'MARINE WEATHER BULLETIN  ·  LIPARI SEA', font=f_hdr_lg, fill=INK_DK)
    dr1.text((2480, 210), 'RECORD REF: MAIB 22/2026', font=f_hdr_sm, fill=INK_MD)
    dr1.text((2480, 266), '18 AUG 2024 · PRE-MIDNIGHT', font=f_hdr_sm, fill=INK_DK)
    dr1.line([(310, 368), (W1 - 220, 368)], fill=RULE_DK, width=4)

    # Metadata grid row
    dr1.text((310, 412), 'SUB-AREA:', font=f_sec, fill=INK_LT)
    dr1.text((610, 412), 'LIPARI SEA  (COAST OFF PORTICELLO, SICILY)', font=f_sec, fill=INK_DK)
    dr1.text((310, 476), 'POSITION:', font=f_sec, fill=INK_LT)
    dr1.text((610, 476), '38°05.00\'N  ·  013°33.10\'E   |   0.5 NM SE PORTICELLO', font=f_sec, fill=INK_DK)
    dr1.text((310, 540), 'SOURCE:', font=f_sec, fill=INK_LT)
    dr1.text((610, 540), 'SUMMARY RECONSTRUCTION  ·  UK MAIB REPORT NO. 22/2026', font=f_sec, fill=INK_MD)
    dr1.line([(310, 618), (W1 - 220, 618)], fill=RULE, width=3)

    # Section 1: Forecast Parameters (the 3 lit lines in Dive 1!)
    dr1.text((310, 668), '01  GENERAL MARINE FORECAST  (VALID BEFORE MIDNIGHT, 18 AUG 2024)', font=f_sec, fill=INK_MD)

    def draw_entry(y, tag, val, bold=True):
        dr1.text((310, y), tag, font=f_body, fill=INK_MD)
        font_use = f_body_b if bold else f_body
        dr1.text((920, y), val, font=font_use, fill=INK_DK)
        tb = dr1.textbbox((310, y), tag, font=f_body)
        vb = dr1.textbbox((920, y), val, font=font_use)
        return [300, min(tb[1], vb[1]) - 12, vb[2] + 22, max(tb[3], vb[3]) + 14]

    box_sea = draw_entry(790, 'SEA STATE:', 'SMOOTH TO SLIGHT SEAS  (CALM OFF PORTICELLO)')
    dr1.line([(310, 898), (W1 - 220, 898)], fill=(205, 208, 210), width=2)
    box_storm = draw_entry(960, 'WEATHER:', 'GENERAL FORECAST OF THUNDERSTORMS')
    dr1.line([(310, 1068), (W1 - 220, 1068)], fill=(205, 208, 210), width=2)
    box_wind = draw_entry(1130, 'WIND:', 'MODERATE NW  ·  BEAUFORT FORCE 3–5  (GUSTS TO FORCE 6)')
    dr1.line([(310, 1244), (W1 - 220, 1244)], fill=RULE, width=3)

    # Section 2: Beaufort reference scale strip (subtle authentic reference on sheet)
    dr1.text((310, 1296), '02  METAREA III SYNOPTIC ASSESSMENT', font=f_sec, fill=INK_MD)
    dr1.text((310, 1372), 'PATTERN:', font=f_body, fill=INK_MD)
    dr1.text((920, 1372), 'BROADLY ACCURATE FOR GENERAL REGIONAL WEATHER PATTERN', font=f_body, fill=INK_DK)
    dr1.text((310, 1456), 'RESOLUTION:', font=f_body, fill=INK_MD)
    dr1.text((920, 1456), 'SYNOPTIC / SUB-AREA SCALE  (NO CONVECTIVE CELL PINPOINT)', font=f_body, fill=INK_DK)
    dr1.line([(310, 1572), (W1 - 220, 1572)], fill=RULE_DK, width=4)

    # Section 3: Severe Wind / Downburst Warning (the devastating verdict line!)
    dr1.text((310, 1626), '03  SEVERE WIND & CONVECTIVE DOWNBURST WARNING STATUS', font=f_sec, fill=INK_MD)
    box_warn = draw_entry(1740, 'LIPARI SEA:', 'DOWNBURST / SEVERE WIND WARNING  —  NONE ISSUED')
    dr1.text((920, 1836), 'NO SPECIFIC SEVERE WIND WARNING ISSUED FOR LIPARI SEA THAT NIGHT', font=f_hdr_sm, fill=INK_MD)

    # Bottom filing line & archival stamp box
    dr1.line([(310, 1986), (W1 - 220, 1986)], fill=RULE, width=2)
    dr1.text((310, 2032), 'ARCHIVE RECONSTRUCTION FROM VERIFIED METEOROLOGICAL FINDINGS  ·  UK MAIB REPORT NO. 22/2026 (PUBLISHED 19 NOV 2026)', font=f_note, fill=INK_LT)
    dr1.text((310, 2088), 'NOTE: NO UNVERIFIED BAROMETRIC OR ANEMOMETER READINGS INSERTED.', font=f_note, fill=INK_LT)

    # Subtle archival micro-noise over ink so type sits *inside* the paper fibers
    arr1 = np.asarray(im1, dtype=np.float32)
    rng1 = np.random.default_rng(77)
    arr1 = np.clip(arr1 + rng1.normal(0, 2.2, arr1.shape), 0, 255).astype(np.uint8)
    Image.fromarray(arr1).save(os.path.join(TEX, 'doc1_bulletin.jpg'), quality=94)

    layout['doc1'] = {
        'size': [W1, H1],
        'lineSea': box_sea,
        'lineStorm': box_storm,
        'lineWind': box_wind,
        'lineWarn': box_warn,
        'bfAnchor': [2080, 1162],      # right over "BEAUFORT FORCE 3–5"
        'noneAnchor': [2335, 1772],    # right over "NONE ISSUED"
        'warnCrop': [290, 1715, 2520, 1820],
        'windCrop': [290, 1108, 2680, 1218],
    }
    print('doc1_bulletin built:', layout['doc1']['size'])

    # ---------------- DOC-02: MAIB Meteorological Analysis Excerpt Slip ----------------
    W2, H2 = 2600, 1620
    im2 = paper_surface(W2, H2, base_rgb=(238, 236, 229), seed=59)
    dr2 = ImageDraw.Draw(im2)
    dr2.rectangle((120, 110, W2 - 120, H2 - 110), outline=RULE_DK, width=4)
    dr2.line([(170, 286), (W2 - 170, 286)], fill=RULE_DK, width=3)

    dr2.text((180, 152), 'UK MARINE ACCIDENT INVESTIGATION BRANCH', font=f_hdr_sm, fill=INK_MD)
    dr2.text((180, 202), 'REPORT NO. 22/2026  ·  METEOROLOGICAL ANALYSIS', font=fnt('IBMPlexMono-Bold.ttf', 48), fill=INK_DK)
    dr2.text((1930, 156), 'EXCERPT CARD 02', font=f_hdr_sm, fill=INK_LT)

    dr2.text((180, 344), 'FINDING A  —  REGIONAL FORECAST PERFORMANCE', font=f_sec, fill=INK_LT)
    t_a1 = '"Forecasts for MetArea III were broadly accurate'
    t_a2 = ' for the general weather pattern."'
    dr2.text((180, 418), t_a1, font=f_body_b, fill=INK_DK)
    dr2.text((180, 488), t_a2, font=f_body_b, fill=INK_DK)
    b_a1 = dr2.textbbox((180, 418), t_a1, font=f_body_b)
    b_a2 = dr2.textbbox((180, 488), t_a2, font=f_body_b)
    box_m1 = [170, b_a1[1] - 12, max(b_a1[2], b_a2[2]) + 20, b_a2[3] + 14]

    dr2.line([(180, 620), (W2 - 180, 620)], fill=RULE, width=2)
    dr2.text((180, 682), 'FINDING B  —  UNFORECAST CONVECTIVE PHENOMENON', font=f_sec, fill=INK_LT)
    t_b1 = '"Did not — and practically could not — pinpoint'
    t_b2 = ' a localized convective downburst."'
    dr2.text((180, 756), t_b1, font=f_body_b, fill=INK_DK)
    dr2.text((180, 826), t_b2, font=f_body_b, fill=INK_DK)
    b_b1 = dr2.textbbox((180, 756), t_b1, font=f_body_b)
    b_b2 = dr2.textbbox((180, 826), t_b2, font=f_body_b)
    box_m2 = [170, b_b1[1] - 12, max(b_b1[2], b_b2[2]) + 20, b_b2[3] + 14]

    dr2.line([(180, 962), (W2 - 180, 962)], fill=RULE, width=2)
    dr2.text((180, 1022), 'MECHANISM:', font=f_sec, fill=INK_MD)
    dr2.text((480, 1022), '1. Rain-cooled air plunges vertically from storm cell', font=f_hdr_sm, fill=INK_DK)
    dr2.text((480, 1084), '2. Strikes the sea surface directly below cell', font=f_hdr_sm, fill=INK_DK)
    dr2.text((480, 1146), '3. Explodes outward horizontally at hurricane speed', font=f_hdr_sm, fill=INK_DK)

    dr2.line([(180, 1280), (W2 - 180, 1280)], fill=RULE, width=2)
    dr2.text((180, 1326), 'SUMMARY EXCERPT RECONSTRUCTION  ·  UK MAIB REPORT NO. 22/2026  ·  LIPARI SEA / PORTICELLO', font=f_note, fill=INK_LT)

    arr2 = np.asarray(im2, dtype=np.float32)
    rng2 = np.random.default_rng(88)
    arr2 = np.clip(arr2 + rng2.normal(0, 2.2, arr2.shape), 0, 255).astype(np.uint8)
    Image.fromarray(arr2).save(os.path.join(TEX, 'doc2_maib.jpg'), quality=94)

    layout['doc2'] = {
        'size': [W2, H2],
        'lineAcc': box_m1,
        'lineDown': box_m2,
        'downAnchor': [920, 858],
    }
    print('doc2_maib built:', layout['doc2']['size'])

    with open(os.path.join(TEX, 'layout.json'), 'w') as f:
        json.dump(layout, f, indent=2)
    print('layout.json written')


if __name__ == '__main__':
    build_plates()
