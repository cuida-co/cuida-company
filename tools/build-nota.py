#!/usr/bin/env python3
"""Gera assets/nota-abertura.svg: a nota manuscrita da abertura, em Biro Script, como IMAGEM (contornos das letras).

A fonte NÃO é distribuída com o site (a licença da ingoFonts não cobre web). Aqui só o desenho do texto vira imagem.
A versão "reduced" da fonte tem só A-Z e a-z, então o acento circunflexo e a vírgula são traços desenhados à mão neste script.

Uso:  python3 tools/build-nota.py /caminho/Biro_Script_reduced.ttf "passa o mouse, eu tô olhando" assets/nota-abertura.svg
Precisa de:  pip install fonttools
"""
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

RED = "#C91C1C"

def build(font_path, text, out):
    f = TTFont(font_path); gs = f.getGlyphSet(); cm = f.getBestCmap(); upem = f["head"].unitsPerEm
    SPACE = upem * 0.28
    x = 0.0; parts = []
    xh = None
    # altura de x e largura típica do traço, medidas no "o"
    bp = BoundsPen(gs); gs[cm[ord("o")]].draw(bp); ox0, oy0, ox1, oy1 = bp.bounds; xh = oy1
    for ch in text:
        if ch == " ":
            x += SPACE; continue
        if ch == ",":
            # vírgula: gota inclinada, pesada como o traço da fonte
            w = upem * 0.10
            parts.append(f"M{x+w*0.9:.0f} {-0:.0f} C{x+w*1.6:.0f} {40:.0f} {x+w*1.3:.0f} {-70:.0f} {x+w*0.2:.0f} {-150:.0f} L{x-w*0.2:.0f} {-120:.0f} C{x+w*0.4:.0f} {-60:.0f} {x+w*0.3:.0f} {-20:.0f} {x+w*0.1:.0f} {50:.0f} Z")
            x += upem * 0.2; continue
        base = {"ô": "o"}.get(ch, ch)
        gname = cm[ord(base)]
        pen = SVGPathPen(gs, ntos=lambda v: str(round(v))); tp = TransformPen(pen, (1, 0, 0, 1, x, 0)); gs[gname].draw(tp)
        parts.append(pen.getCommands())
        if ch == "ô":
            # circunflexo: dois traços curtos em ^ acima do o
            cx = x + (ox0 + ox1) / 2; y0 = xh + 70; t = 40
            parts.append(f"M{cx-95:.0f} {y0:.0f} L{cx-5:.0f} {y0+120:.0f} L{cx+t*0.6:.0f} {y0+95:.0f} L{cx-45:.0f} {y0-10:.0f} Z")
            parts.append(f"M{cx+5:.0f} {y0+120:.0f} L{cx+95:.0f} {y0:.0f} L{cx+55:.0f} {y0-10:.0f} L{cx-t*0.6:.0f} {y0+95:.0f} Z")
        x += gs[gname].width
    d = " ".join(parts)
    # enquadramento justo, medido no desenho: sobe ~780 unidades acima da linha de base e desce ~370 (descendente do p)
    asc, desc = 780, -370
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-110 {-asc} {x+240:.0f} {asc-desc}">'
           f'<g transform="scale(1,-1)"><path fill="{RED}" d="{d}"/></g></svg>')
    open(out, "w", encoding="utf-8").write(svg)
    print(out, len(svg), "bytes")

if __name__ == "__main__":
    build(*sys.argv[1:4])
