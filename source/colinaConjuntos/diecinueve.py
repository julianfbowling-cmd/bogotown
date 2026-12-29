#!/usr/bin/env python3
"""Qué local lleva cada predio de la Avenida Carrera 19 y de la Calle 140 al occidente -> dist/colinaCedritosDatos.js
Adaptado de source/cedritos/comercio.py.

  python3 source/colinaConjuntos/diecinueve.py negocios.json

negocios.json: respuesta de Overpass («out geom tags») con amenity, shop, leisure, healthcare y craft de la zona
(lon -74.0513 a -74.0088, lat 4.6990 a 4.7436). © colaboradores de OpenStreetMap, ODbL. El sitio y el oficio salen del mapa; donde no
dice nada, el oficio sale de la mezcla de cada calle. Sólo entran predios con ficha de casasPopulares.js; no los que tienen modelo de
edificiosFoto.js ni los que dibuja un módulo propio.
"""
import gzip, json, math, re, sys, unicodedata
from pathlib import Path
R = Path(__file__).resolve().parents[2]
D = R / 'dist'
CELDAS = json.load(open(R / 'source/colinaConjuntos/celdas.json'))
# Calle: nombre en el mapa, caja, distancia máxima del eje al muro, parte de casas y de edificios que son locales, y oficios.
CALLES = {
 'cr19': ('Avenida Carrera 19', (-2090, -1330, -6000, -3700), 27, 1, .85, 'restaurante moda banco drogueria cafe ferreteria rapida tecnologia peluqueria mercado optica salud panaderia mascotas calzado lavanderia oficina licores papeleria heladeria gimnasio'),
 'cl140': ('Calle 140', (-2200, -1120, -5100, -4800), 20, .9, .6, 'restaurante moda cafe drogueria tecnologia optica panaderia papeleria calzado peluqueria mercado lavanderia'),
}
OFICIO = {'restaurant': 'restaurante', 'fast_food': 'rapida', 'cafe': 'cafe', 'bakery': 'panaderia', 'pastry': 'panaderia', 'pharmacy': 'drogueria', 'chemist': 'drogueria', 'supermarket': 'mercado', 'convenience': 'mercado', 'greengrocer': 'mercado', 'dairy': 'mercado',
 'hairdresser': 'peluqueria', 'beauty': 'peluqueria', 'bank': 'banco', 'clothes': 'moda', 'fabric': 'moda', 'tailor': 'moda', 'fashion_accessories': 'moda', 'sports': 'calzado', 'shoes': 'calzado', 'laundry': 'lavanderia', 'dry_cleaning': 'lavanderia', 'veterinary': 'mascotas', 'pet': 'mascotas', 'pet_grooming': 'mascotas',
 'optician': 'optica', 'dentist': 'salud', 'clinic': 'salud', 'doctors': 'salud', 'fitness_centre': 'gimnasio', 'hardware': 'ferreteria', 'mobile_phone': 'tecnologia', 'electronics': 'tecnologia', 'bar': 'bar', 'pub': 'bar', 'copyshop': 'papeleria', 'alcohol': 'licores', 'ice_cream': 'heladeria', 'butcher': 'carnes', 'repair': 'calzado',
 'toys': 'juguetes', 'party': 'juguetes', 'variety_store': 'papeleria', 'watches': 'optica', 'art': 'oficina', 'craft': 'oficina', 'books': 'papeleria', 'casino': 'bar', 'department_store': 'mercado', 'post_office': 'envios'}
PALABRAS = {'restaurante': ['ASADOS', 'Cocina de casa', 'PARRILLA', 'PASTAS', 'Almuerzos', 'PIZZA AL HORNO', 'Comida de mar', 'SUSHI'], 'rapida': ['HAMBURGUESAS', 'SALCHICHAS', 'PIZZA', 'Alitas'], 'cafe': ['CAFÉ', 'Café y postres', 'TOSTADORES', 'Brunch'], 'panaderia': ['PANADERÍA', 'Pan artesanal', 'PASTELERÍA', 'Hojaldres'],
 'drogueria': ['DROGUERÍA', 'Farmacia'], 'mercado': ['MERCADO', 'Frutas y verduras', 'VÍVERES', 'Cigarrería'], 'peluqueria': ['PELUQUERÍA', 'Barbería', 'UÑAS', 'Salón de belleza', 'SPA'], 'banco': ['BANCO', 'Cajeros'], 'moda': ['MODA', 'Ropa infantil', 'BOUTIQUE', 'Arreglos de ropa', 'LENCERÍA'], 'calzado': ['CALZADO', 'Zapatos', 'Tenis'],
 'lavanderia': ['LAVANDERÍA', 'Lavado en seco', 'LAVASECO'], 'mascotas': ['MASCOTAS', 'Veterinaria', 'Baño canino'], 'optica': ['ÓPTICA', 'Relojería', 'LENTES'], 'salud': ['ODONTOLOGÍA', 'Fisioterapia', 'Consultorios', 'DERMATOLOGÍA'], 'gimnasio': ['GIMNASIO', 'PILATES', 'SPINNING'], 'ferreteria': ['FERRETERÍA', 'Eléctricos', 'CERRAJERÍA'],
 'tecnologia': ['CELULARES', 'Computadores', 'TECNOLOGÍA'], 'bar': ['CERVECERÍA', 'Bar', 'COCTELES'], 'papeleria': ['PAPELERÍA', 'Fotocopias', 'Libros'], 'licores': ['LICORES', 'Vinos', 'CAVA'], 'heladeria': ['HELADERÍA', 'Helados', 'GELATO'], 'carnes': ['CARNES', 'Carnes finas'], 'juguetes': ['JUGUETERÍA', 'Piñatería'], 'oficina': ['INMOBILIARIA', 'Viajes', 'SEGUROS', 'Marquetería'], 'envios': ['ENVÍOS'], 'flores': ['FLORES', 'Floristería']}
# Cadenas con letrero dibujado en cedritosLocales.js. «»: cadena sin letrero, va sólo con su oficio.
CADENAS = [('cruz verde', 'cruzverde'), ('colsubsidio', 'colsubsidio'), ('mcdonald', 'mcdonalds'), ('oxxo', 'oxxo'), ('bancolombia', 'bancolombia'), ('davivienda', 'davivienda'), ('bodytech', 'bodytech'), ('steren', 'steren'), ('subway', 'subway'), ('kfc', 'kfc'), ('oma', 'oma'), ('juan valdez', 'valdez'), ('tostao', 'tostao'), ('farmatodo', 'farmatodo'),
 ('crepes', 'crepes'), ('lili pink', 'lilipink'), ('caja social', 'cajasocial'), ('av villas', 'avvillas'), ('olimpica', 'olimpica'), ('carulla', 'carulla'), ('locatel', 'locatel'), ('ara', 'ara'), ('d1', ''), ('hsbc', ''), ('colpatria', ''), ('burger king', ''), ('dunkin', ''), ('baskin', ''), ('adidas', ''), ('movistar', ''), ('pepe ganga', ''), ("carter", ''), ('buffalo', ''), ('wok', ''), ('exito', ''), ('efecty', ''), ('cafam', ''), ('drogueria alemana', ''), ('drogueria alemania', ''), ('farmacenter', ''), ("jeno", ''), ('bbc', ''), ('archie', ''), ('puppis', ''), ('gmo', ''), ('zebra', ''), ('miguel', ''), ('mimo', ''), ('mobile planet', ''), ('spinning center', ''), ('chef', ''), ('home burgers', ''), ('oregano', ''), ('cc ', ''), ('c.c', '')]


def ju(lon, lat):
    n = (lat - 4.6771797) * 110585; e = (lon + 74.0526848) * 110954
    return -.4579 * n + .889 * e, -.889 * n - .4579 * e


def dentro(r, x, z):
    s = False; j = len(r) - 1
    for i in range(len(r)):
        (a, b), (c, e) = r[i], r[j]
        if (b > z) != (e > z) and x < (c - a) * (z - b) / (e - b) + a: s = not s
        j = i
    return s


def eje(x, z, vias):
    m = (1e9, 0, 0, 0)
    for a, b, w in vias:
        u, v = b[0] - a[0], b[1] - a[1]; t = max(0, min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v or 1)))
        h = math.hypot(x - a[0] - u * t, z - a[1] - v * t)
        if h - w < m[0] - m[3]: m = (h, u, v, w)
    return m


def azar(a, k):
    m = 0xffffffff; h = ((a ^ k * 7919) * 0x9e3779b1) & m
    h = ((h ^ h >> 15) * 0x85ebca6b) & m
    return (h ^ h >> 13) / 4294967296


def limpio(n):
    """Nombre propio si cabe en un tablero y se puede trazar; None si no."""
    if len(n) > 17 or not re.fullmatch(r"[A-Za-zÁÉÍÓÚÑáéíóúñ& ']+", n): return None
    return n if not re.search('[jq]', n) else n.upper()


def leer(id):
    for c in ('urbana/', '', 'norte/'):
        f = D / 'ciudad' / c / (id + '.bin')
        if f.exists(): return json.loads(gzip.decompress(f.read_bytes()))


def main():
    ind = (D / 'casasIndice.js').read_text()
    puntos = []
    for o in json.load(open(sys.argv[1]))['elements']:
        t = o.get('tags', {}); k = next((t[c] for c in ('amenity', 'shop', 'healthcare') if t.get(c) in OFICIO), None) or (t.get('leisure') if t.get('leisure') == 'fitness_centre' else None) or ('craft' if 'craft' in t else None)
        if not k or not t.get('name'): continue
        g = [(o['lon'], o['lat'])] if o['type'] == 'node' else [(p['lon'], p['lat']) for p in o.get('geometry', [])]
        if g: q = [ju(*p) for p in g]; puntos.append((sum(p[0] for p in q) / len(q), sum(p[1] for p in q) / len(q), OFICIO[k], t['name'].replace('’', "'")))
    celdas = {c: leer(c) for c in CELDAS}; celdas = {c: d for c, d in celdas.items() if d}
    fotos = set(json.load(open(R / 'source/colinaConjuntos/ajenos.json')))
    for c in celdas:
        f = D / 'edificios' / (c + '.bin')
        if f.exists(): o = json.loads(gzip.decompress(f.read_bytes())); fotos |= {int(i) for i in (o.get('edificios') or o.get('fachadas') or {})}
    fichas = {}
    for f in (D / 'ciudad/casas').glob('*.json'):
        for c, v in json.loads(f.read_text()).items():
            if c in celdas: fichas[c] = v
    vias = [(w[2], [a / 10 for a in p], [a / 10 for a in q], w[0] / 100) for d in celdas.values() for w in d[0] for p, q in zip(w[3], w[3][1:])]
    servicio = [(a, b, w) for n, a, b, w in vias if n.startswith(('Vía', 'Conector'))]
    sal = {}; cuenta = {}
    for calle, (nombre, (x0, x1, z0, z1), lejos, casas, bloques, mezcla) in CALLES.items():
        E = [(a, b, w) for n, a, b, w in vias if n == nombre]; mezcla = mezcla.split(); fila = []
        for c, d in celdas.items():
            for e in d[1]:
                r = [[a / 10 for a in p] for p in e[3]]
                if str(e[0]) not in fichas.get(c, {}) or e[0] in fotos: continue
                op = []
                for i, a in enumerate(r):
                    b = r[(i + 1) % len(r)]; L = math.hypot(b[0] - a[0], b[1] - a[1]); mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
                    if L < 3 or not (x0 < mx < x1 and z0 < mz < z1) or i not in e[4]: continue
                    h, u, v, w = eje(mx, mz, E)
                    if h > lejos or abs((b[0] - a[0]) * u + (b[1] - a[1]) * v) / (L * math.hypot(u, v)) < .9: continue
                    op.append((h, L, i, w))
                if not op: continue
                h0 = min(o[0] for o in op); h, L, i, w = max((o for o in op if o[0] < h0 + 1.5), key=lambda o: o[1])
                dentro_ = [p for p in puntos if dentro(r, p[0], p[1])]
                fila.append((r[i][0] * E[0][0][0] if 0 else (r[i][0] + r[i][1]), c, e, r, i, L, w, dentro_))
        fila.sort(key=lambda f: (f[3][f[4]][0] if calle[:2] == 'cl' else f[3][f[4]][1])); giro = 0
        for _, c, e, r, i, L, w, pts in fila:
            id, pisos = e[0], e[1]
            if id in sal: continue
            # Los extremos de una hilera de casas y los conjuntos con peine de muros siguen siendo vivienda.
            vivienda = len(r) > (34 if calle == 'cr19' else 16) or L < 3.8 and pisos < 3 or pisos > 8
            if not pts and (vivienda or azar(id, 5) > (casas if pisos < 4 else bloques)): continue
            a, b = r[i], r[(i + 1) % len(r)]; ux, uz = (b[0] - a[0]) / L, (b[1] - a[1]) / L
            pts = sorted(pts, key=lambda p: (p[0] - a[0]) * ux + (p[1] - a[1]) * uz); vistos = []; lista = []
            for x, z, of, n in pts:
                m = unicodedata.normalize('NFD', n.lower()).encode('ascii', 'ignore').decode(); av = None
                for clave, marca in CADENAS:
                    if re.search(r'\b' + re.escape(clave), m) and (clave not in ('ara', 'oma', 'd1') or re.search(r'\b' + clave + r'\b', m)): av = marca; break
                if av is None: av = limpio(n) or ''
                if (of, av) in vistos: continue
                vistos.append((of, av)); lista.append([of, av])
            caben = max(1, round(L / 5.2)); lista = lista[:max(caben, min(len(lista), int(L / 2.6)))]
            while len(lista) < caben:
                giro += 1; of = mezcla[giro % len(mezcla)]
                if any(q[0] == of for q in lista): giro += 1; of = mezcla[giro % len(mezcla)]
                lista.append([of, ''])
            for k, q in enumerate(lista):
                if not q[1]: o = PALABRAS[q[0]]; q[1] = o[int(azar(id, 31 + k) * len(o))]
            fondo = [round(max(0, min(11, eje(*p, E)[0] - w - 2.55)), 1) for p in (a, b)]
            # La franja no tapa un acceso de carros: se queda corta antes de la vía de servicio más cercana.
            for sa, sb, sw in servicio:
                for t in range(11):
                    x, z = a[0] + (b[0] - a[0]) * t / 10, a[1] + (b[1] - a[1]) * t / 10
                    h = eje(x, z, [(sa, sb, sw)])[0] - sw - .3
                    if 0 <= h < 11: fondo = [round(max(0, min(q, h)), 1) for q in fondo]
            sal[id] = [calle, i, *fondo, lista]; cuenta.setdefault(calle, []).append(len(lista))
    ejes = {k: [[[round(v, 1) for v in a], [round(v, 1) for v in b]] for a, b, w in {(tuple(a), tuple(b), w) for n, a, b, w in vias if n == nombre} if any(x0 < p[0] < x1 and z0 < p[1] < z1 for p in (a, b))] for k, (nombre, (x0, x1, z0, z1), *_) in CALLES.items()}
    for v in ejes.values(): v.sort()
    t = '// Lo escribe source/colinaConjuntos/diecinueve.py. Negocios y ejes: © colaboradores de OpenStreetMap, ODbL.\n// predio: [calle, lado del frente, fondo libre en cada punta, [[oficio, aviso], …] de la primera esquina del lado hacia la otra].\nexport const locales={\n'
    t += ',\n'.join(f' {k}:' + json.dumps(v, ensure_ascii=False, separators=(',', ':')) for k, v in sorted(sal.items())) + '\n}\n'
    t += 'export const ejes=' + json.dumps(ejes, separators=(',', ':')) + '\n'
    (D / 'colinaCedritosDatos.js').write_text(t)
    (R / 'source/colinaConjuntos/celdasCedritos.json').write_text(json.dumps(sorted({f'{math.floor((x+128)/256)}_{math.floor((z+243)/256)}' for l in ejes.values() for s in l for x, z in s} & set(CELDAS))) + '\n')
    print({k: (len(v), sum(v)) for k, v in cuenta.items()}, len(t))


main()
