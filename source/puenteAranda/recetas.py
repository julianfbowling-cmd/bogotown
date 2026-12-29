"""Pone en dist/casasIndice.js y en source/casas las recetas de Puente Aranda (dist/puenteArandaRecetas.js) y publica la ficha de las
fábricas de más de 6.000 m², que publicar.py deja por fuera y salían como cajas lisas. Sólo toca las celdas de celdas.json. Idempotente.
   python3 source/puenteAranda/recetas.py          Después de comercio.mjs."""
import json,re,sys,hashlib
from pathlib import Path
R=Path(__file__).resolve().parents[2];sys.path.insert(0,str(R/'source/casas'))
from celdas import abrir
leer=lambda f:json.loads((R/f).read_text());J=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':'))
C=set(leer('source/puenteAranda/celdas.json'));K=set(leer('source/puenteAranda/celdasComercio.json'))
pareja={'obTaller':'paTaller','obKennedy':'paKennedy','mediaMandalay':'paMandalay','conjuntos':'paConjuntos','conjuntosPopular':'paPopular','norteIndustria':'paIndustria'}
def area(p):return abs(sum(p[k][0]*p[k-1][1]-p[k-1][0]*p[k][1] for k in range(len(p))))/200
f=R/'dist/casasIndice.js';t=f.read_text();lee=lambda n:json.loads(re.search(rf'^const {n}=(.*)$',t,re.M)[1])
r={k:v.split(' ') for k,v in lee('recetas').items()};B=lee('bloques');H=lee('hojas')
de={}
for k,l in r.items():
    for c in l:
        if c in C:
            a=k.removesuffix('Calle');b=pareja.get(a,a);de[c]=b+'Calle' if c in K else b
r={k:[c for c in l if c not in de] for k,l in r.items()}
for c,k in de.items():r.setdefault(k,[]).append(c)
r={k:sorted(l) for k,l in r.items() if l}
# Fichas: las mismas de publicar.py, sin tope de área.
bloques={}
for c in sorted(de):
    d=leer(f'source/casas/datos/{c}.json');i,j=map(int,c.split('_'));k=f'{i//4}_{j//4}'
    v=bloques.setdefault(k,json.loads((R/f'dist/ciudad/casas/{k}.json').read_text()))
    v[c]={str(e[0]):d[str(e[0])] for e in abrir(c)[1] if str(e[0]) in d and e[1]<=6 and e[2] in(0,1,3,5,6)}
for k,v in bloques.items():
    b=json.dumps(v,separators=(',',':')).encode();(R/f'dist/ciudad/casas/{k}.json').write_bytes(b);B[k]=hashlib.sha256(b).hexdigest()[:8]
H['lamina-vitrinas']=hashlib.sha256((R/'dist/casas/carpinteria-vitrinas.webp').read_bytes()).hexdigest()[:8]
for n,o in(('recetas',{k:' '.join(v) for k,v in r.items()}),('bloques',B),('hojas',H)):t=re.sub(rf'^const {n}=.*$',lambda m:f'const {n}={J(o)}',t,flags=re.M)
f.write_text(t)
# Las listas de donde publicar.py rehace el índice.
for p in [R/'source/casas/celdas.json',*sorted((R/'source/casas/familias').glob('*_celdas.json'))]:
    if p.name=='puenteAranda_celdas.json':continue
    s=p.read_text();o=json.loads(s);n={k:[c for c in l if c not in C] for k,l in o.items()}
    if n!=o:p.write_text('{\n'+',\n'.join(json.dumps(k)+':'+J(v) for k,v in n.items())+'\n}'+('\n' if s.endswith('\n') else ''))
mias={}
for c,k in sorted(de.items()):mias.setdefault(k,[]).append(c)
(R/'source/casas/familias/puenteAranda_celdas.json').write_text('{\n'+',\n'.join(json.dumps(k)+':'+J(v) for k,v in sorted(mias.items()))+'\n}\n')
print({k:len(v) for k,v in mias.items()},len(bloques),'bloques')
