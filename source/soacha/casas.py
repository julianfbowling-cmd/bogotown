"""Receta y ficha de las casas de Soacha para dist/casasPopulares.js.
   python3 source/soacha/casas.py
Publica sólo los bloques de estas celdas; source/casas/publicar.py los vuelve a escribir igual con los demás.
La receta de cada celda sale de lo que hay en ella: conjuntos o barrio de casas. Las bodegas de Cazucá van con la
del barrio, que ya las trae: la de Puente Aranda se ve parecida y carga otras dos hojas de textura. La ficha (fachada,
cubierta, conservación, década y comercio) no viene de ningún dato: se sortea con la semilla del edificio y las
proporciones de las celdas vecinas de Bosa. El comercio se junta en las calles principales."""
import hashlib,json,math,random,re,sys
from pathlib import Path
A=Path(__file__).resolve().parent;C=A.parent/'casas';sys.path.insert(0,str(C))
from celdas import abrir,celdas
nuevas=[f'{i}_{j}' for i,j in json.loads((A/'datos/celdas.json').read_text())];borde=[f'{i}_{j}' for i,j in json.loads((A/'datos/celdas_borde.json').read_text())]
area=lambda p:abs(sum(p[k][0]*p[k-1][1]-p[k-1][0]*p[k][1] for k in range(len(p))))/200
propias=C/'familias/soacha_celdas.json';propias.write_text('{}\n')
recetas={};bloques={};de_otra={c for l in celdas().values() for c in l}
def ficha(e,principales):
    r=random.Random(e[0]);x,z=(sum(p[k] for p in e[3])/len(e[3]) for k in(0,1));cerca=math.inf
    for a,b in principales:
        u,v=b[0]-a[0],b[1]-a[1];t=max(0,min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v or 1)));cerca=min(cerca,math.hypot(x-a[0]-t*u,z-a[1]-t*v))
    w=lambda l:r.choices([v for v,_ in l],[p for _,p in l])[0]
    return [w([(2,86),(1,12),(3,2)]),w([(2,46),(3,36),(4,18)]),w([(1,60),(2,38),(3,2)]),w([(1970,20),(1980,34),(1990,26),(2000,14),(2010,6)]),int(bool(e[4]) and e[1]<5 and area(e[3])<190 and r.random()<(.72 if cerca<220 else .2))]
for c in nuevas+borde:
    d=abrir(c);f=C/'datos'/f'{c}.json';ya=json.loads(f.read_text()) if f.exists() else {}
    if c not in de_otra:
        ya={};a=[(area(e[3]),e) for e in d[1]];total=sum(s for s,_ in a) or 1
        conjunto=sum(s for s,e in a if e[1]>4 or e[1]>1 and s>190 and e[2]!=6 and len(e[3])>9)/total;sinCalle=sum(not e[4] for _,e in a)/max(1,len(a))
        recetas.setdefault('conjuntos' if conjunto>.6 else 'conjuntosPopular' if conjunto>.2 or sinCalle>.45 else 'bosa',[]).append(c)
    o=dict(ya);P=[(p,q) for v in d[0] if v[1] for p,q in zip(v[3],v[3][1:])]
    for e in d[1]:
        if str(e[0]) not in o:o[str(e[0])]=ficha(e,P)
    vivos={str(e[0]) for e in d[1]};o={k:v for k,v in o.items() if k in vivos}
    f.write_text(json.dumps(o,separators=(',',':')))
    # Los mismos filtros de publicar.py.
    i,j=map(int,c.split('_'));bloques.setdefault(f'{i//4}_{j//4}',{})[c]={str(e[0]):o[str(e[0])] for e in d[1] if e[1]<=6 and e[2] in(0,1,3,5,6) and area(e[3])<=6000}
propias.write_text(json.dumps({k:sorted(v) for k,v in sorted(recetas.items())},separators=(',',':'))+'\n')
print({k:len(v) for k,v in recetas.items()})
sellos={}
for k,v in bloques.items():
    f=A.parents[1]/f'dist/ciudad/casas/{k}.json';b=json.loads(f.read_text()) if f.exists() else {}
    b=json.dumps(dict(sorted({**b,**v}.items())),separators=(',',':')).encode();f.write_bytes(b);sellos[k]=hashlib.sha256(b).hexdigest()[:8]
f=A.parents[1]/'dist/casasIndice.js';s=f.read_text();mias={c for l in recetas.values() for c in l}
R={k:sorted((set(l.split())-mias)|set(recetas.get(k,[]))) for k,l in json.loads(re.search(r'const recetas=(.*)',s)[1]).items()}
B={**json.loads(re.search(r'const bloques=(.*)',s)[1]),**sellos}
s=re.sub(r'const recetas=.*',lambda _:'const recetas='+json.dumps({k:' '.join(l) for k,l in R.items()},separators=(',',':')),s)
f.write_text(re.sub(r'const bloques=.*',lambda _:'const bloques='+json.dumps(dict(sorted(B.items())),separators=(',',':')),s))
