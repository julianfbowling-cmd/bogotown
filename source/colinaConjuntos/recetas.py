"""Pasa las celdas de la zona a las recetas de dist/colinaRecetas.js, en source/casas y en dist/casasIndice.js. Idempotente.
   python3 source/colinaConjuntos/recetas.py
«…Colina» donde hay conjuntos de casas (celdasCasas.json, la escribe datos.py) y «…Calle» por donde pasa una calle comercial
(celdasComercio.json); «…Cedritos» en la Carrera 19 y la 140. Además El Prado, Prado Pinzón y el Canódromo, que salían con las casas del Chicó, pasan a las de Prado Veraniego
y Ciudad Jardín."""
import json,re,hashlib
from pathlib import Path
R=Path(__file__).resolve().parents[2];leer=lambda f:json.loads((R/f).read_text())
C=set(leer('source/colinaConjuntos/celdas.json'));casas=set(leer('source/colinaConjuntos/celdasCasas.json'))&C;K=set(leer('source/colinaConjuntos/celdasComercio.json'))&C;Z=set(leer('source/colinaConjuntos/celdasCedritos.json'))&C
cambia={c:'nortePrado' for c in '-10_-16 -10_-17 -11_-16 -11_-17 -9_-16 -9_-17 -9_-12 -8_-13'.split()}|{'-8_-12':'norteJardin'}
f=R/'dist/casasIndice.js';s=f.read_text();m=re.search(r'const recetas=(\{.*?\})\n',s);r={k:v.split(' ') for k,v in json.loads(m.group(1)).items()}
base=lambda k:re.sub('(Colina|Calle|Cedritos)$','',k)
de={c:base(k) for k,l in r.items() for c in l if c in C}
nuevo={}
for c,k in de.items():
    k=cambia.get(c,k);nuevo[c]=k+('Cedritos' if c in Z and k in('mediaAlta','mediaModelia','conjuntos') else 'Calle' if c in K else 'Colina' if c in casas else '')
sirven={'conjuntos','mediaAlta','mediaNiza','mediaChico','mediaModelia','nortePrado','norteJardin','norteNiza','laderaNorte','conjuntosPopular'}
for c,k in nuevo.items():assert base(k) in sirven,(c,k)
r={k:[c for c in l if c not in C] for k,l in r.items()}
for c,k in nuevo.items():r.setdefault(k,[]).append(c)
r={k:sorted(l) for k,l in r.items() if l}
hoja='lamina-vitrinas';sello=hashlib.sha256((R/'dist/casas/carpinteria-vitrinas.webp').read_bytes()).hexdigest()[:8]
f.write_text(s[:m.start(1)]+json.dumps({k:' '.join(v) for k,v in r.items()},separators=(',',':'))+re.sub(r'(const hojas=\{.*?"lamina-plana":"\w+")(,"lamina-vitrinas":"\w+")?',lambda q:q.group(1)+f',"{hoja}":"{sello}"',s[m.end(1):]))
# Las familias declaran sus celdas en su archivo; las recetas nuevas van en celdas.json.
for a in ('conjuntos','media','norte','ladera'):
    p=R/f'source/casas/familias/{a}_celdas.json'
    if not p.exists():continue
    t=p.read_text();o=json.loads(t);o={k:[c for c in l if c not in C or nuevo.get(c)==k] for k,l in o.items()}
    p.write_text('{\n'+',\n'.join(json.dumps(k)+':'+json.dumps(v,ensure_ascii=False,separators=(',',':')) for k,v in o.items())+'\n}'+('\n' if t.endswith('\n') else ''))
p=R/'source/casas/celdas.json';o=json.loads(p.read_text());de_familia={c for a in ('conjuntos','media','norte','ladera') for q in [R/f'source/casas/familias/{a}_celdas.json'] if q.exists() for l in json.loads(q.read_text()).values() for c in l}
o={k:[c for c in l if c not in C] for k,l in o.items()};o={k:l for k,l in o.items() if l or not re.search('(Colina|Calle|Cedritos)$',k)}
for c,k in nuevo.items():
    if c not in de_familia:o.setdefault(k,[]).append(c)
o={k:sorted(l) if re.search('(Colina|Calle|Cedritos)$',k) else l for k,l in o.items()};p.write_text(json.dumps(o,ensure_ascii=False,indent=0)+'\n')
import collections;print(collections.Counter(nuevo.values()))
