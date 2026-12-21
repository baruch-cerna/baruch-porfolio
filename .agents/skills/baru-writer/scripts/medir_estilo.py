#!/usr/bin/env python3
"""Mide rasgos de estilo de un texto. Uso: python medir_estilo.py texto.txt
   o: python medir_estilo.py muestras.md EXPOSITIVO"""
import re, sys, statistics as st

def medir(t):
    t = "\n".join(l for l in t.splitlines() if not l.startswith("#"))
    w = re.findall(r"[^\W\d_]+", t.lower())
    n = len(w)
    s = [x for x in re.split(r"(?<=[.?!])\s+", t.strip()) if re.search(r"\w", x)]
    ls = [len(re.findall(r"\w+", x)) for x in s]
    por1000 = lambda rx: round(1000 * len(re.findall(rx, t, re.I)) / n, 1)
    return {
        "palabras": n,
        "palabras_por_oracion_media": round(st.mean(ls), 1),
        "palabras_por_oracion_mediana": st.median(ls),
        "comas_por_oracion": round(t.count(",") / len(s), 2),
        "punto_y_coma": t.count(";"),
        "exclamaciones": t.count("!"),
        "palabras_de_8+_letras_%": round(100 * sum(len(x) >= 8 for x in w) / n, 1),
        "que_por1000": por1000(r"\bqu[eé]\b"),
        "se_por1000": por1000(r"\bse\b"),
        "mente_por1000": por1000(r"\b\w{3,}mente\b"),
        "nominalizaciones_por1000": por1000(r"\b\w{3,}(ción|ciones|sión|siones|dad|dades|miento|mientos)\b"),
        "conectores_propios_por1000": por1000(r"es decir|por lo tanto|así que|todo esto|en realidad|a pesar de|aunque|mientras|por ejemplo|en pocas palabras|se puede decir|es necesario|es importante"),
    }

if __name__ == "__main__":
    t = open(sys.argv[1], encoding="utf-8").read()
    if len(sys.argv) > 2:
        t = re.search(rf"## {sys.argv[2]}.*?\n(.*?)(?=\n## |\Z)", t, re.S).group(1)
    for k, v in medir(t).items():
        print(f"{k}: {v}")
