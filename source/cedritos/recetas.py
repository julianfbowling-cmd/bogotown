#!/usr/bin/env python3
"""Cambia de receta las celdas planas de Cedro Golf y Cedro Salazar, que salían con casas de ladera popular: python3 source/cedritos/recetas.py
Las fichas de Catastro no cambian; sólo dist/casasIndice.js y la lista de microzonas. Idempotente."""
import json, re
from pathlib import Path
R = Path(__file__).resolve().parents[2]; I = R / 'dist/casasIndice.js'; NUEVAS = ['-1_-23', '0_-23', '0_-24', '1_-23', '1_-24']; RECETA = 'conjuntos'
t = I.read_text(); d = json.loads(re.search(r'^const recetas=(.*)$', t, re.M)[1])
for k in d: d[k] = ' '.join(c for c in d[k].split(' ') if c not in NUEVAS)
d[RECETA] = ' '.join(sorted([*d[RECETA].split(' '), *NUEVAS]))
I.write_text(re.sub(r'^const recetas=.*$', lambda m: 'const recetas=' + json.dumps(d, separators=(',', ':')), t, flags=re.M)); print(len(NUEVAS), 'celdas en', RECETA)
