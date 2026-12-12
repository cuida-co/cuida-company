"""Desenha texto em Biro Script como contorno (imagem), sem distribuir a fonte.
A versão "reduced" da fonte só tem A-Z e a-z: acento circunflexo, agudo, ponto e vírgula são traços desenhados aqui, no mesmo peso.
Coordenadas em unidades da fonte (1000 por em), y para cima."""
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

def _ell(cx, cy, rx, ry):
    k = 0.5523
    return (f"M{cx-rx:.0f} {cy:.0f}C{cx-rx:.0f} {cy+ry*k:.0f} {cx-rx*k:.0f} {cy+ry:.0f} {cx:.0f} {cy+ry:.0f}"
            f"C{cx+rx*k:.0f} {cy+ry:.0f} {cx+rx:.0f} {cy+ry*k:.0f} {cx+rx:.0f} {cy:.0f}"
            f"C{cx+rx:.0f} {cy-ry*k:.0f} {cx+rx*k:.0f} {cy-ry:.0f} {cx:.0f} {cy-ry:.0f}"
            f"C{cx-rx*k:.0f} {cy-ry:.0f} {cx-rx:.0f} {cy-ry*k:.0f} {cx-rx:.0f} {cy:.0f}Z")

def outline(font_path, text):
    """Retorna (d, advance, bounds): caminho SVG em unidades da fonte (y para cima), largura total e (xmin, ymin, xmax, ymax)."""
    f = TTFont(font_path); gs = f.getGlyphSet(); cm = f.getBestCmap(); upem = f["head"].unitsPerEm
    bp = BoundsPen(gs); gs[cm[ord("o")]].draw(bp); ox0, _, ox1, xh = bp.bounds
    x, parts = 0.0, []
    for ch in text:
        if ch == " ":
            x += upem * 0.28; continue
        if ch == ",":
            w = upem * 0.10
            parts.append(f"M{x+w*0.9:.0f} 0C{x+w*1.6:.0f} 40 {x+w*1.3:.0f} -70 {x+w*0.2:.0f} -150L{x-w*0.2:.0f} -120C{x+w*0.4:.0f} -60 {x+w*0.3:.0f} -20 {x+w*0.1:.0f} 50Z")
            x += upem * 0.2; continue
        if ch == ".":
            parts.append(_ell(x + 60, 45, 52, 46)); x += upem * 0.2; continue
        base = {"ô": "o", "ó": "o", "é": "e", "á": "a", "í": "i", "ú": "u", "ã": "a", "ç": "c"}.get(ch, ch)
        gname = cm[ord(base)]
        pen = SVGPathPen(gs, ntos=lambda v: str(round(v))); gs[gname].draw(TransformPen(pen, (1, 0, 0, 1, x, 0)))
        parts.append(pen.getCommands())
        cx = x + (ox0 + ox1) / 2; y0 = xh + 70
        if ch == "ô":
            parts.append(f"M{cx-95:.0f} {y0:.0f}L{cx-5:.0f} {y0+120:.0f}L{cx+24:.0f} {y0+95:.0f}L{cx-45:.0f} {y0-10:.0f}Z")
            parts.append(f"M{cx+5:.0f} {y0+120:.0f}L{cx+95:.0f} {y0:.0f}L{cx+55:.0f} {y0-10:.0f}L{cx-24:.0f} {y0+95:.0f}Z")
        elif ch in "óéáíú":
            parts.append(f"M{cx-30:.0f} {y0:.0f}L{cx+75:.0f} {y0+135:.0f}L{cx+30:.0f} {y0+145:.0f}L{cx-60:.0f} {y0+25:.0f}Z")
        x += gs[gname].width
    return " ".join(parts), x, (0, -370, x, 780)
