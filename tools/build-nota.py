#!/usr/bin/env python3
"""Gera assets/nota-abertura.svg: a nota manuscrita da abertura, em Biro Script, como IMAGEM (contornos das letras).

A fonte NÃO é distribuída com o site (a licença da ingoFonts não cobre web). Aqui só o desenho do texto vira imagem.
A versão "reduced" da fonte tem só A-Z e a-z, então o acento circunflexo e a vírgula são traços desenhados à mão neste script.

Uso:  python3 tools/build-nota.py /caminho/Biro_Script_reduced.ttf "passa o mouse, eu tô olhando" assets/nota-abertura.svg
Precisa de:  pip install fonttools
"""
import sys
from biro import outline

RED = "#C91C1C"

def build(font_path, text, out):
    d, x, _ = outline(font_path, text)
    asc, desc = 780, -370   # enquadramento justo medido no desenho
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-110 {-asc} {x+240:.0f} {asc-desc}">'
           f'<g transform="scale(1,-1)"><path fill="{RED}" d="{d}"/></g></svg>')
    open(out, "w", encoding="utf-8").write(svg)
    print(out, len(svg), "bytes")

if __name__ == "__main__":
    build(*sys.argv[1:4])
