"""Pasa a su receta con conjuntos las celdas de celdasConjuntos.json, en source/casas y en dist/casasIndice.js. Idempotente.
   python3 source/bosaOccidente/recetas.py
Sólo mueve celdas del occidente de Bosa: bosa, porvenir y planaPatio tienen cada una su pareja en dist/bosaOccidenteRecetas.js, y las
celdas de celdasComercio.json, por donde pasa una calle comercial, la misma receta terminada en «Calle»."""
import json,re
from pathlib import Path
R=Path(__file__).resolve().parents[2];leer=lambda f:json.loads((R/f).read_text())
parejas={'bosa':'bosaConjuntos','porvenir':'porvenirConjuntos','planaPatio':'patioConjuntos'}
C=set(leer('source/bosaOccidente/celdasConjuntos.json'))&set(leer('source/bosaOccidente/celdas.json'))
K=set(leer('source/bosaOccidente/celdasComercio.json'))
f=R/'dist/casasIndice.js';s=f.read_text();m=re.search(r'const recetas=(\{.*?\})\n',s);r={k:v.split(' ') for k,v in json.loads(m.group(1)).items()};n=0
for a,b in parejas.items():
    v=[c for c in r[a] if c in C];n+=len(v);r[a]=[c for c in r[a] if c not in C];r[b]=sorted(set(r.get(b,[]))|set(v))
# Con comercio: primero se devuelven todas, por si cambió alguna calle, y luego se pasan las de hoy.
nombres=['bosa','porvenir','bosaConjuntos','porvenirConjuntos','patioConjuntos']
for a in nombres:
    r[a]=sorted(set(r.get(a,[]))|set(r.pop(a+'Calle',[])));v=[c for c in r[a] if c in K]
    if v:r[a+'Calle']=v;r[a]=[c for c in r[a] if c not in K]
import hashlib
hoja='lamina-vitrinas';sello=hashlib.sha256((R/'dist/casas/carpinteria-vitrinas.webp').read_bytes()).hexdigest()[:8]
f.write_text(s[:m.start(1)]+json.dumps({k:' '.join(v) for k,v in r.items()},separators=(',',':'))+re.sub(r'(const hojas=\{.*?"lamina-plana":"\w+")(,"lamina-vitrinas":"\w+")?',lambda q:q.group(1)+f',"{hoja}":"{sello}"',s[m.end(1):]))
p=R/'source/casas/celdas.json';o=json.loads(p.read_text())
for a,b in parejas.items():
    if a in o:o[a]=[c for c in o[a] if c not in C]
    o[b]=r[b]
for a in nombres:
    o.pop(a+'Calle',None)
    if a in o or a+'Calle' in r:o[a]=r[a]
    if a+'Calle' in r:o[a+'Calle']=r[a+'Calle']
p.write_text(json.dumps(o,ensure_ascii=False,indent=0)+'\n')
p=R/'source/casas/familias/plana_celdas.json';t=p.read_text();o=json.loads(t);o['planaPatio']=[c for c in o['planaPatio'] if c not in C]
p.write_text('{\n'+',\n'.join(json.dumps(k)+':'+json.dumps(v,ensure_ascii=False,separators=(',',':')) for k,v in o.items())+'\n}'+('\n' if t.endswith('\n') else ''))
print(n,'celdas movidas;',{b:len(r[b]) for b in parejas.values()})
