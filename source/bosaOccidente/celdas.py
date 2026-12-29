"""Celdas que faltaban en medio de Parques de Bogotá y El Recreo, y edificios de los conjuntos del borde con Soacha.
   uv run --with shapely,numpy python source/bosaOccidente/celdas.py      idempotente
Después: node source/bosaOccidente/conjuntos.mjs, cercos.mjs y source/predios/cerramientos.mjs.
Calles, edificios, parques y canchas: © colaboradores de OpenStreetMap (ODbL), en celdas_osm.json.gz (bajarCeldas.mjs). Pasan por
source/urbana/sectores.py, como el resto de la ciudad. OSM casi nunca trae pisos: en los bloques de apartamentos van seis, que es lo que
hay ahí; en las casas, dos. La ficha de Catastro de estos edificios no existe y queda neutra."""
import sys,json,gzip,re,os,math,tempfile,subprocess,hashlib
from pathlib import Path
AQUI=Path(__file__).resolve().parent;RAIZ=AQUI.parents[1]
tmp=Path(tempfile.mkdtemp());sys.argv=[sys.argv[0],str(tmp)];sys.path.insert(0,str(RAIZ/'source/urbana'))
import base
from base import *
lista=json.loads(subprocess.run(['node',str(AQUI/'celdasNuevas.mjs')],capture_output=True,text=True,check=True).stdout)
par=lambda s:tuple(map(int,s.split('_')))
huecos=[par(c) for c in lista['huecos']];vacias=[par(c) for c in lista['vacias']];todas=set(huecos)|set(vacias)
base.nuevas=base.urbanas=lambda:set(todas)
import sectores as S
S.ids={k:6700+n for n,k in enumerate(sorted(todas))}
S.dest=tmp;dest=dist/'ciudad'/'urbana'
osm=json.loads(gzip.decompress((AQUI/'celdas_osm.json.gz').read_bytes()))
conj=[sh.Polygon(c['p']).buffer(.5) for c in json.loads((AQUI/'conjuntos.json').read_text())]
red={k:[] for k in todas};casas={k:[] for k in todas}
for tipo,_,t,g in osm:
    r=[tuple(map(float,xy(*p))) for p in g]
    if 'building' in t:
        if len(r)<4 or r[0]!=r[-1] or t['building'] in('no','roof'):continue
        p=sh.Polygon(r).buffer(0);k=celda(p.centroid.x,p.centroid.y)
        if k not in casas or p.geom_type!='Polygon' or p.area<18:continue
        n=t.get('building:levels','');dentro=any(c.contains(p.centroid) for c in conj)
        casas[k].append((int(n) if n.isdigit() and 0<int(n)<30 else 6 if t['building']=='apartments' or dentro and p.area>95 else 2 if t['building']=='house' or p.area>=40 else 1,sh.to_wkb(p.simplify(.25))));continue
    X=[p[0] for p in r];Z=[p[1] for p in r];g=sh.box(min(X),min(Z),max(X)+.01,max(Z)+.01)
    for k in todas:
        if g.intersects(caja(*k,16)):red[k].append((t,r))
S.datos=lambda dir,k:red[k] if dir=='red' else casas[k]
def escribir(f,d):
    b=compactar(d,9)
    if f.exists() and gzip.decompress(f.read_bytes())==gzip.decompress(b):return 0
    f.write_bytes(b);return 1
cambios=0;nuevos={}
for k in sorted(todas):
    S.sector(k);d=leer(tmp/(nombre(*k)+'.bin'))
    if k in vacias:
        v=leer(dest/(nombre(*k)+'.bin'));base_=2200000000+S.ids[k]*4096
        v[1]=[e for e in v[1] if not base_<=e[0]<base_+4096]
        ocupa=[sh.LineString(np.array(q[3])/10).buffer(q[0]/100+.4) for q in v[0] if len(q[3])>1]+[sh.Polygon(np.array(e[3])/10).buffer(.2) for e in v[1]]
        arbol=sh.STRtree(ocupa) if ocupa else None
        d[1]=[e for e in d[1] if arbol is None or not len(arbol.query(sh.Polygon(np.array(e[3])/10),predicate='intersects'))]
        # Ningún árbol queda dentro de un edificio nuevo.
        casa=sh.STRtree([sh.Polygon(np.array(e[3])/10).buffer(1.2) for e in d[1]]) if d[1] else None
        if casa:v[3]=[a for a in v[3] if not len(casa.query(sh.Point(a[0]/10,a[1]/10),predicate='intersects'))]
        nuevos[k]=d[1];v[1]+=d[1];d=v
    else:nuevos[k]=d[1]
    cambios+=escribir(dest/(nombre(*k)+'.bin'),d);print(nombre(*k),dict(zip('vias edificios zonas arboles bordillos'.split(),map(len,d))))
# Las celdas entran al mapa con piso base de pasto.
f=dist/'urbana.js';s=f.read_text()
def incluir(s,nom):
    def cambiar(m):
        o=json.loads(m.group(1))
        for i,j in huecos:
            r=o.get(str(i),[]);filas=sorted({j}|{a for q in range(0,len(r),2) for a in range(r[q],r[q+1]+1)});n=[]
            for a in filas:
                if n and n[-1]==a-1:n[-1]=a
                else:n+=[a,a]
            o[str(i)]=n
        return 'const '+nom+'='+json.dumps(dict(sorted(o.items(),key=lambda q:int(q[0]))),separators=(',',':'))
    return re.sub('const '+nom+r'=(\{.*?\})',cambiar,s,count=1)
f.write_text(incluir(incluir(s,'ciudad'),'rural'))
# Fichas y receta de los edificios nuevos: sólo se tocan los bloques de estas celdas (source/casas/publicar.py haría todos).
datos=RAIZ/'source/casas/datos';casasD=dist/'ciudad'/'casas';area=lambda p:abs(sum(p[q][0]*p[q-1][1]-p[q-1][0]*p[q][1] for q in range(len(p))))/200
for k,ed in nuevos.items():
    if not ed:continue
    q=datos/(nombre(*k)+'.json');o=json.loads(q.read_text()) if q.exists() else {}
    o.update({str(e[0]):[2,2,2,2014,0] for e in ed});q.write_text(json.dumps(o,separators=(',',':')))
    b=casasD/(f'{k[0]//4}_{k[1]//4}.json');z=json.loads(b.read_text()) if b.exists() else {}
    z[nombre(*k)]={**z.get(nombre(*k),{}),**{str(e[0]):[2,2,2,2014,0] for e in ed if e[1]<=6 and area(e[3])<=6000}}
    b.write_text(json.dumps(dict(sorted(z.items())),separators=(',',':')))
idx=dist/'casasIndice.js';s=idx.read_text();m=re.search(r'const recetas=(\{.*?\})\n',s);R=json.loads(m.group(1));M={nombre(*k) for k in todas if nuevos[k]}
R={r:' '.join(c for c in l.split(' ') if c not in M) for r,l in R.items()};R['porvenirConjuntos']=' '.join(sorted(set(R['porvenirConjuntos'].split(' '))|M))
s=s[:m.start(1)]+json.dumps(R,separators=(',',':'))+s[m.end(1):]
m=re.search(r'const bloques=(\{.*?\})\n',s);B=json.loads(m.group(1))
for k in todas:
    b=casasD/(f'{k[0]//4}_{k[1]//4}.json')
    if b.exists():B[b.stem]=hashlib.sha256(b.read_bytes()).hexdigest()[:8]
s=s[:m.start(1)]+json.dumps(B,separators=(',',':'))+s[m.end(1):];idx.write_text(s)
C=RAIZ/'source/casas/celdas.json';o=json.loads(C.read_text());o={r:[c for c in l if c not in M] for r,l in o.items()};o['porvenirConjuntos']=sorted(set(o['porvenirConjuntos'])|M);C.write_text(json.dumps(o,ensure_ascii=False,indent=0)+'\n')
A=AQUI/'celdas.json';A.write_text(json.dumps(sorted(set(json.loads(A.read_text()))|{nombre(*k) for k in huecos})))
print('celdas cambiadas',cambios,'· edificios nuevos',sum(map(len,nuevos.values())))
