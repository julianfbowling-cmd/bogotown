"""Pone en dist/casasIndice.js y en source/casas las recetas con comercio de Antonio Nariño (dist/narinoComercio.js). Sólo toca las celdas
de celdasComercio.json. Idempotente.
   python3 source/narino/recetas.py          Después de comercio.mjs."""
import json,re,hashlib
from pathlib import Path
R=Path(__file__).resolve().parents[2]
leer=lambda f:json.loads((R/f).read_text());J=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':'))
C=set(leer('source/narino/celdasComercio.json'));pareja={'obTaller':'nrTaller','an_santos':'nrSantos','mediaJardin':'nrJardin'};vuelta={v:k for k,v in pareja.items()}
f=R/'dist/casasIndice.js';t=f.read_text();lee=lambda n:json.loads(re.search(rf'^const {n}=(.*)$',t,re.M)[1])
r={k:v.split(' ') for k,v in lee('recetas').items()};H=lee('hojas')
# Primero se deshace lo de antes, por si cambiaron las calles.
for v,k in vuelta.items():r[k]=sorted(set(r.get(k,[]))|set(r.pop(v,[])))
mias={}
for k,v in pareja.items():
    van=[c for c in r[k] if c in C];r[k]=[c for c in r[k] if c not in C]
    if van:mias[v]=sorted(van)
r.update(mias);r={k:sorted(l) for k,l in r.items() if l}
for k in('vitrinas','gremios'):H['lamina-'+k]=hashlib.sha256((R/f'dist/casas/carpinteria-{k}.webp').read_bytes()).hexdigest()[:8]
for n,o in(('recetas',{k:' '.join(v) for k,v in r.items()}),('hojas',H)):t=re.sub(rf'^const {n}=.*$',lambda m:f'const {n}={J(o)}',t,flags=re.M)
f.write_text(t)
# Las listas de donde publicar.py rehace el índice.
todas={c for l in mias.values() for c in l}
for p in [R/'source/casas/celdas.json',*sorted((R/'source/casas/familias').glob('*_celdas.json'))]:
    if p.name=='narino_celdas.json':continue
    s=p.read_text();o=json.loads(s);n={k:[c for c in l if c not in todas] for k,l in o.items()}
    if n!=o:p.write_text('{\n'+',\n'.join(json.dumps(k)+':'+J(v) for k,v in n.items())+'\n}'+('\n' if s.endswith('\n') else ''))
(R/'source/casas/familias/narino_celdas.json').write_text('{\n'+',\n'.join(json.dumps(k)+':'+J(v) for k,v in sorted(mias.items()))+'\n}\n')
print({k:len(v) for k,v in mias.items()},'sin receta',sorted(C-todas))
