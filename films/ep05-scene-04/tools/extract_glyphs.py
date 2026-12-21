"""Extract static vector contours for STIX Two Text glyphs used in beam-traced titles,
text-into-geometry morphs, and top-left mathematical formulas for ep05-scene-04.
Run from $LIB: .venv/bin/python films/ep05-scene-04/tools/extract_glyphs.py
"""
import json
import os
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.recordingPen import RecordingPen

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTS_DIR = os.path.join(HERE, 'fonts')
OUT_PATH = os.path.join(HERE, 'src', 'glyphs.json')


def quad_pts(p0, p1, p2, steps=7):
    pts = []
    for i in range(1, steps + 1):
        t = i / steps
        u = 1.0 - t
        pts.append([
            round(u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], 2),
            round(u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1], 2),
        ])
    return pts


def cubic_pts(p0, p1, p2, p3, steps=8):
    pts = []
    for i in range(1, steps + 1):
        t = i / steps
        u = 1.0 - t
        pts.append([
            round(u ** 3 * p0[0] + 3 * u ** 2 * t * p1[0] + 3 * u * t ** 2 * p2[0] + t ** 3 * p3[0], 2),
            round(u ** 3 * p0[1] + 3 * u ** 2 * t * p1[1] + 3 * u * t ** 2 * p2[1] + t ** 3 * p3[1], 2),
        ])
    return pts


def flatten_glyph(glyph_set, glyph_name):
    pen = RecordingPen()
    glyph_set[glyph_name].draw(pen)
    contours = []
    cur = []
    pos = (0.0, 0.0)
    for op, args in pen.value:
        if op == 'moveTo':
            if cur:
                contours.append(cur)
            pos = args[0]
            cur = [[round(pos[0], 2), round(pos[1], 2)]]
        elif op == 'lineTo':
            pos = args[0]
            cur.append([round(pos[0], 2), round(pos[1], 2)])
        elif op == 'qCurveTo':
            pts = list(args)
            if pts[-1] is None:
                pts[-1] = pts[0]
            for i in range(len(pts) - 1):
                c1 = pts[i]
                if i + 1 < len(pts) - 1:
                    nxt = pts[i + 1]
                    on = ((c1[0] + nxt[0]) * 0.5, (c1[1] + nxt[1]) * 0.5)
                else:
                    on = pts[i + 1]
                cur.extend(quad_pts(pos, c1, on, steps=7))
                pos = on
        elif op == 'curveTo':
            c1, c2, p3 = args
            cur.extend(cubic_pts(pos, c1, c2, p3, steps=8))
            pos = p3
        elif op in ('closePath', 'endPath'):
            if cur:
                if op == 'closePath' and cur[0] != cur[-1]:
                    cur.append(cur[0])
                if len(cur) >= 2:
                    contours.append(cur)
                cur = []
    if cur and len(cur) >= 2:
        contours.append(cur)
    return contours


def extract_face(font_path, chars):
    vf = TTFont(font_path)
    inst = instantiateVariableFont(vf, {'wght': 400}, updateFontNames=False)
    upm = int(inst['head'].unitsPerEm)
    cmap = inst.getBestCmap()
    gset = inst.getGlyphSet()
    hmtx = inst['hmtx']
    out = {'upm': upm, 'glyphs': {}}
    for ch in chars:
        cp = ord(ch)
        if cp not in cmap:
            raise ValueError(f'Missing codepoint U+{cp:04X} ({ch!r}) in {font_path}')
        gname = cmap[cp]
        adv = float(hmtx[gname][0])
        contours = flatten_glyph(gset, gname) if ch != ' ' else []
        out['glyphs'][ch] = {'adv': adv, 'contours': contours}
    return out


def main():
    # Opening title: "The Broken " (roman) + "Feedback Loop" (italic)
    # Closing title: "How do engineers " (roman) + "break this cycle?" (italic)
    # Formulas:
    #   V1: e(t) = r(t) − H(s)·y(t)   and   H(s) = 0
    #   V2: ε(d) = ε0 + k·d + Δεnl(d)
    #   V3: Δt = tMAN − tAUTO = 48 s
    #   V4: vgust(t) > 63 kt · ALERT = 0
    #   V5: TCVR = 2 h < TNTSB = 25 h
    #   V6: smono(t) = Σ mi(t) + nalarm(t)
    roman_chars = sorted(set(
        'TheBrokenHowdgingrs ()=+−·<>0123456789ΔΣ'
        'ALERTCVRNSBMAUOskth'
    ))
    italic_chars = sorted(set(
        'FeedbackLopbrthiscyl? '
        'edtrHyεknlTvgustmiano'
    ))
    data = {
        'roman': extract_face(os.path.join(FONTS_DIR, 'STIXTwoText.ttf'), roman_chars),
        'italic': extract_face(os.path.join(FONTS_DIR, 'STIXTwoText-Italic.ttf'), italic_chars),
    }
    for fam, fdata in data.items():
        for ch, g in fdata['glyphs'].items():
            if ch != ' ' and not g['contours']:
                raise RuntimeError(f'Empty contour for {fam} {ch!r}')
    with open(OUT_PATH, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    print(f'wrote {OUT_PATH}: roman={len(roman_chars)} italic={len(italic_chars)} ({os.path.getsize(OUT_PATH)//1024} KB)')


if __name__ == '__main__':
    main()
