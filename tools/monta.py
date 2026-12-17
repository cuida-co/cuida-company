#!/usr/bin/env python3
"""Cola os blocos compartilhados (tools/vitrine.html, convite.html, rodape.html) nas páginas
e espalha o e-mail definido em js/contato.js. Rodar na raiz do site: python3 tools/monta.py"""
import re, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
email = re.search(r'EMAIL = "([^"]+)"', (R/"js/contato.js").read_text()).group(1)
PAGS = ["index.html", "kits/index.html", "plataformas/index.html", "edita-core-basic/index.html", "edita-core-pro/index.html", "alternativo/index.html", "clientes/index.html", "sobre/index.html", "quiz/index.html", "ajeita-meu-insta/index.html", "kit-core/index.html", "contato/index.html"]
def troca_email(t):
    return re.sub(r'[\w.+-]+@(?:gmail\.com|cuidacompany\.com\.br)', email, t)
for p in PAGS:
    f = R/p; t = f.read_text()
    for b in ("vitrine", "convite", "rodape"):
        bloco = (R/f"tools/{b}.html").read_text()
        t = re.sub(rf"(<!-- {b}:inicio[^>]*-->\n).*?([ ]*<!-- {b}:fim -->)", lambda m: m[1] + bloco + m[2], t, flags=re.S)
    f.write_text(troca_email(t))
f = R/"llms.txt"; f.write_text(troca_email(f.read_text()))
print("ok:", email)
