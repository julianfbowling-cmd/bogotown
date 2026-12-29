#!/usr/bin/env python3
"""Torres de apartamentos que el catastro da como oficina, y todos los lados con aire de las torres sueltas -> dist/cedritosTorres.js

  python3 source/cedritos/torres.py celdas.txt

celdas.txt: celdas de la zona separadas por espacio. El uso se miró en la imagen aérea y en el mapa abierto (conjuntos residenciales con
nombre): en Cedritos y Contador todo lo que pasa de ocho pisos es vivienda, menos lo que va en OFICINA.
"""
import gzip, json, math, re, sys
from pathlib import Path
D = Path(__file__).resolve().parents[2] / 'dist'
OFICINA = {2217780790, 2218808844, 2218808846, 2218780207}  # torre de la 140 con 11, clínica y universidad El Bosque, Belaire
# Torres con huella de lote entero: el edificio ocupa sólo esta parte.
HUELLA = {2216334858: [[-1545, -3663], [-1527, -3669], [-1517, -3637], [-1534.5, -3631.5]]}


def leer(id):
    for c in ('urbana/', '', 'norte/'):
        f = D / 'ciudad' / c / (id + '.bin')
        if f.exists(): return json.loads(gzip.decompress(f.read_bytes()))


def dentro(r, x, z):
    s = False; j = len(r) - 1
    for i in range(len(r)):
        (a, b), (c, e) = r[i], r[j]
        if (b > z) != (e > z) and x < (c - a) * (z - b) / (e - b) + a: s = not s
        j = i
    return s


def main():
    vivienda, frentes = {}, {}
    celdas = open(sys.argv[1]).read().split(); fotos = set()
    for f in D.glob('*.js'):  # los que ya dibuja otro módulo no se tocan
        if not re.match(r'casasIndice|cedritos', f.name): fotos |= {int(i) for i in re.findall(r'\b2\d{9}\b', f.read_text())}
    for c in celdas:
        f = D / 'edificios' / (c + '.bin')
        if f.exists(): o = json.loads(gzip.decompress(f.read_bytes())); fotos |= {int(i) for i in (o.get('edificios') or o.get('fachadas') or {})}
    for c in celdas:
        d = leer(c)
        if not d: continue
        P = [(e, [[a / 10 for a in p] for p in e[3]]) for e in d[1]]
        for e, r in P:
            if e[0] in fotos or e[1] < 8 or e[0] in OFICINA: continue
            if e[2] == 2: vivienda.setdefault(c, []).append(e[0])
            r = HUELLA.get(e[0], r); s = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, r[1:] + r[:1])); l = []
            for i, a in enumerate(r):
                b = r[(i + 1) % len(r)]; L = math.hypot(b[0] - a[0], b[1] - a[1])
                if L < 3: continue
                k = 1 if s > 0 else -1; x, z = (a[0] + b[0]) / 2 + k * (b[1] - a[1]) / L * 2.6, (a[1] + b[1]) / 2 - k * (b[0] - a[0]) / L * 2.6
                if not any(o[0] is not e and o[0][1] >= e[1] - 3 and dentro(o[1], x, z) for o in P) and not dentro(r, x, z): l.append(i)
            if len(l) > len(e[4]): frentes[e[0]] = l
    t = '// Lo escribe source/cedritos/torres.py: torres de vivienda que el catastro da como oficina, lados con ventanas y huellas corregidas.\n'
    t += 'export const vivienda=' + json.dumps(vivienda, separators=(',', ':')) + '\nexport const lados=' + json.dumps(frentes, separators=(',', ':')) + '\nexport const huellas=' + json.dumps(HUELLA, separators=(',', ':')) + '\n'
    (D / 'cedritosTorres.js').write_text(t); print(sum(map(len, vivienda.values())), 'torres,', len(frentes), 'con más lados')


main()
