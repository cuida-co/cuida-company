#!/usr/bin/env python3
"""Gera as capas de destaque do @big.mozi (1080x1920 PNG) e uma folha de conferência com o recorte redondo do Instagram.

Identidade da Mozi: campo vermelho #C91C1C ou branco (preto nunca é campo), símbolo coração com olho, uma palavra à mão (Biro Script, como imagem).
O nome do destaque aparece embaixo da capa no Instagram, então a capa leva só o símbolo e a palavra à mão.

Uso:  python3 tools/build-destaques.py /caminho/Biro_Script_reduced.ttf   e depois   node tools/render-destaques.js
Precisa de:  pip install fonttools   e   playwright (node, chromium)
"""
import os, re, sys
from biro import outline

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "social", "destaques")
RED, INK = "#C91C1C", "#0A0A0A"

# (arquivo, palavra à mão, campo). Alternam vermelho e branco. Editar aqui para mudar a lista.
DESTAQUES = [
    ("cuida",    "cuida",    "red"),
    ("ether",    "ether",    "white"),
    ("orbitas",  "órbitas",  "red"),
    ("laroia",   "larô.ia",  "white"),
    ("embalo",   "embalo",   "red"),
    ("edit-ai",  "edit ai",  "white"),
    ("kits",     "kits",     "red"),
    ("moziverso","moziverso","white"),
]

def symbol():
    s = open(os.path.join(HERE, "..", "assets", "simbolo.svg"), encoding="utf-8").read()
    vb = re.search(r'viewBox="([^"]+)"', s).group(1)
    inner = s[s.index(">") + 1: s.rindex("</svg>")]
    return vb, inner

def cover(font, word, field):
    bg, ink = (RED, "#fff") if field == "red" else ("#fff", RED)
    vb, inner = symbol()
    d, adv, _ = outline(font, word)
    # palavra: cabe em 600 px de largura e 210 px de altura de traço (o recorte redondo do Instagram tem ~1080 px de diâmetro)
    scale = min(600 / (adv + 240), 210 / 1150)
    w_px = (adv + 240) * scale; h_px = 1150 * scale
    sym_w = 500; sym_h = sym_w * 113.57 / 114.34
    gap = 44
    total = sym_h + gap + h_px
    top = 960 - total / 2
    sx, sy = 540 - sym_w / 2, top
    wx, wy = 540 - w_px / 2, top + sym_h + gap
    sym_vars = f"--sym-red:{'#fff' if field == 'red' else RED};--sym-black:{INK}"
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
<rect width="1080" height="1920" fill="{bg}"/>
<svg x="{sx:.1f}" y="{sy:.1f}" width="{sym_w}" height="{sym_h:.1f}" viewBox="{vb}" style="{sym_vars}">{inner}</svg>
<g transform="translate({wx + 110*scale:.1f},{wy + 780*scale:.1f}) scale({scale:.4f},{-scale:.4f})"><path fill="{ink}" d="{d}"/></g>
</svg>'''

def main(font):
    os.makedirs(OUT, exist_ok=True)
    for name, word, field in DESTAQUES:
        open(os.path.join(OUT, f"destaque-{name}.svg"), "w", encoding="utf-8").write(cover(font, word, field))
    print("SVGs em", os.path.abspath(OUT), "; agora: node tools/render-destaques.js")

if __name__ == "__main__":
    main(sys.argv[1])
