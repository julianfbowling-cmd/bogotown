#!/usr/bin/env python3
"""Reja y portería de los conjuntos de Cedritos -> source/predios/cerramientos/cedritos.json

  python3 source/cedritos/conjuntos.py conjuntos.json celdas.txt && node source/predios/cerramientos.mjs

conjuntos.json: respuesta de Overpass («out geom tags») con los landuse=residential de la zona. © colaboradores de OpenStreetMap, ODbL.
La reja va sólo donde el lindero da a la calle y queda aire: ni sobre el andén, ni pegada a un edificio (ahí ya hay antejardín), ni frente
a los locales, ni donde ya hay un cerramiento. La portería, donde entra una vía de servicio; si no hay, en el tramo más largo.
"""
import gzip, json, math, re, sys
from pathlib import Path
R = Path(__file__).resolve().parents[2]
D = R / 'dist'


def ju(lon, lat):
    n = (lat - 4.6771797) * 110585; e = (lon + 74.0526848) * 110954
    return -.4579 * n + .889 * e, -.889 * n - .4579 * e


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


def seg(x, z, a, b):
    u, v = b[0] - a[0], b[1] - a[1]; t = max(0, min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v or 1)))
    return math.hypot(x - a[0] - u * t, z - a[1] - v * t)


def area(r): return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, r[1:] + r[:1])) / 2


# Barrios privados de la ladera: ya traen su lindero y su portería en su propio módulo.
PROPIOS = ('Rincón de la Cañada', 'Bosque Residencial La Reserva', 'Bosques de la Cañada', 'Sierras del Moral', 'Montearroyo', 'Bosque del Marqués', 'Bosque de Medina')
M = 32
def malla(items, caja):
    g = {}
    for it in items:
        x0, z0, x1, z1 = caja(it)
        for i in range(math.floor(x0 / M), math.floor(x1 / M) + 1):
            for j in range(math.floor(z0 / M), math.floor(z1 / M) + 1): g.setdefault((i, j), []).append(it)
    return g


def main():
    celdas = open(sys.argv[2]).read().split(); vec = {f'{int(c.split("_")[0]) + a}_{int(c.split("_")[1]) + b}' for c in celdas for a in (-1, 0, 1) for b in (-1, 0, 1)}
    vias, casas = [], []
    for c in vec:
        d = leer(c)
        if not d: continue
        for w in d[0]:
            for a, b in zip(w[3], w[3][1:]): vias.append(([v / 10 for v in a], [v / 10 for v in b], w[0] / 100, w[2]))
        for e in d[1]: casas.append(([[a / 10 for a in p] for p in e[3]], e[0]))
    locales = {int(i) for i in re.findall(r'\n (\d+):', (D / 'cedritosComercioDatos.js').read_text())} | {int(i) for i in re.findall(r'\b(2\d{9}):', (D / 'cedritos.js').read_text())}
    # Cerramientos que ya hay, para no doblarlos.
    hay = []; propio = R / 'source/predios/cerramientos/cedritos.json'
    for f in (R / 'source/predios/cerramientos').glob('*.json'):
        if f == propio or f.name[0] == '_': continue
        for t in json.loads(f.read_text()).get('tramos', []): hay += [(a, b) for a, b in zip(t['puntos'], t['puntos'][1:])]
    V = malla(vias, lambda s: (min(s[0][0], s[1][0]) - 16, min(s[0][1], s[1][1]) - 16, max(s[0][0], s[1][0]) + 16, max(s[0][1], s[1][1]) + 16))
    K = malla(casas, lambda r: (min(p[0] for p in r[0]) - 13, min(p[1] for p in r[0]) - 13, max(p[0] for p in r[0]) + 13, max(p[1] for p in r[0]) + 13))
    H = malla(hay, lambda s: (min(s[0][0], s[1][0]) - 5, min(s[0][1], s[1][1]) - 5, max(s[0][0], s[1][0]) + 5, max(s[0][1], s[1][1]) + 5))
    en = lambda g, x, z: g.get((math.floor(x / M), math.floor(z / M)), [])
    pol = []
    for o in json.load(open(sys.argv[1]))['elements']:
        t = o.get('tags', {})
        if t.get('landuse') != 'residential' or 'geometry' not in o or not t.get('name') or t['name'] in PROPIOS: continue
        r = [ju(p['lon'], p['lat']) for p in o['geometry']]; r = r[:-1] if math.dist(r[0], r[-1]) < .5 else r
        if len(r) < 3 or not 900 < abs(area(r)) < 26000: continue
        pol.append((t['name'], r if area(r) > 0 else r[::-1]))
    tramos, porterias, vistos = [], [], []
    for nombre, r in pol:
        cx, cz = sum(p[0] for p in r) / len(r), sum(p[1] for p in r) / len(r)
        if f'{math.floor((cx + 128) / 256)}_{math.floor((cz + 243) / 256)}' not in celdas: continue
        ed = [c for c in casas if dentro(r, sum(p[0] for p in c[0]) / len(c[0]), sum(p[1] for p in c[0]) / len(c[0]))]
        if not ed: continue
        corridas = []; act = []
        P = []
        for a, b in zip(r, r[1:] + r[:1]):
            L = math.dist(a, b); n = max(1, round(L / 1.5)); u = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
            for k in range(n): P.append((a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, u, k == 0))
        for x, z, (ux, uz), esq in P + P[:1]:
            # Con área positiva el interior queda hacia (-uz, ux); el lindero se corre medio metro adentro.
            x, z = x - uz * .5, z + ux * .5; calle = [(seg(x, z, a, b) - w, n) for a, b, w, n in en(V, x, z)]
            firme = [h for h, n in calle if n != 'Vía de servicio']; ok = bool(firme) and 2.9 < min(firme) < 13 and f'{math.floor((x + 128) / 256)}_{math.floor((z + 243) / 256)}' in celdas
            if ok:  # hacia afuera se llega a la calle sin pasar por otro edificio
                ok = any(seg(x + uz * d, z - ux * d, a, b) < w for d in (4, 7, 10, 13) for a, b, w, n in en(V, x, z) if n != 'Vía de servicio')
            if ok:
                for c, id in en(K, x, z):
                    h = 0 if dentro(c, x, z) else min(seg(x, z, p, q) for p, q in zip(c, c[1:] + c[:1]))
                    if h < (11 if id in locales else 5.6): ok = False; break
            if ok and any(seg(x, z, a, b) < 4 for a, b in en(H, x, z)): ok = False
            if ok and any(math.hypot(x - p[0], z - p[1]) < 2.5 for p in vistos): ok = False
            if ok: act.append((x, z, esq))
            elif act: corridas.append(act); act = []
        if act: corridas.append(act)
        if len(corridas) > 1 and math.dist(corridas[0][0][:2], corridas[-1][-1][:2]) < 2.5: corridas[0] = corridas.pop() + corridas[0]
        mios = []
        for c in corridas:
            if len(c) < 6: continue
            q = [c[0][:2]]
            for i in range(1, len(c) - 1):
                a, b = q[-1], c[i + 1][:2]
                if seg(*c[i][:2], a, b) > .35: q.append(c[i][:2])
            q.append(c[-1][:2]); mios.append(q); vistos += [p[:2] for p in c]
        if not mios: continue
        h = sum(map(ord, nombre)); color = ['#26292a', '#26292a', '#e4e2da', '#2f4a3c'][h % 4]; zoc = ['#a5563b', '#a5563b', '#b3aea3'][h % 3]
        for q in mios: tramos.append({'tipo': 'reja-zocalo', 'nombre': nombre, 'puntos': [[round(v, 2) for v in p] for p in q], 'alto': 2.2 + h % 3 * .15, 'color': color, 'zocalo': zoc, 'altoZocalo': [.5, .7, .4][h % 3], 'ligero': True, 'dentro': [round(cx, 1), round(cz, 1)], **({'seto': {'alto': 1.7, 'fondo': .6}} if h % 5 == 0 else {})})
        # Portería: cruce de una vía de servicio con la reja, o el medio del tramo más largo.
        cruce = None
        for q in mios:
            for a, b in zip(q, q[1:]):
                for c, d, w, n in en(V, *a):
                    if n != 'Vía de servicio': continue
                    u, v = (b[0] - a[0], b[1] - a[1]), (d[0] - c[0], d[1] - c[1]); det = u[0] * v[1] - u[1] * v[0]
                    if abs(det) < 1e-6: continue
                    s = ((c[0] - a[0]) * v[1] - (c[1] - a[1]) * v[0]) / det; t = ((c[0] - a[0]) * u[1] - (c[1] - a[1]) * u[0]) / det
                    if 0 <= s <= 1 and 0 <= t <= 1: cruce = (a[0] + u[0] * s, a[1] + u[1] * s, 'talanquera')
        if not cruce and abs(area(r)) > 1500:
            L, a, b = max(((math.dist(a, b), a, b) for q in mios for a, b in zip(q, q[1:])), key=lambda k: k[0])
            if L > 13: cruce = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 'porton')
        if cruce: porterias.append({'nombre': nombre, 'x': round(cruce[0], 2), 'z': round(cruce[1], 2), 'ancho': 5.4, 'tipo': cruce[2], 'color': color, 'caseta': True, 'abierta': True, 'colorPilar': zoc, 'colorCaseta': ['#a5563b', '#d8cfb8', '#b0705a'][h % 3]})
    o = {'predio': 'Conjuntos de Cedritos', 'fuente': 'Contornos de OpenStreetMap (ODbL).', 'dentro': [-300, -5000], 'tramos': tramos, 'porterias': porterias}
    propio.write_text(json.dumps(o, ensure_ascii=False, indent=0) + '\n')
    print(len(pol), 'conjuntos,', len(tramos), 'tramos,', round(sum(math.dist(a, b) for t in tramos for a, b in zip(t['puntos'], t['puntos'][1:]))), 'm,', len(porterias), 'porterías')


main()
