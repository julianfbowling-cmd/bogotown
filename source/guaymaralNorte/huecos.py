"""Tres celdas que faltaban junto a la Calle 194 (-20_-36, -18_-38 y -18_-37): se veía un hueco blanco entre los colegios y el club.
   uv run -q --with shapely,numpy python source/guaymaralNorte/huecos.py [respuesta de Overpass.json]      idempotente
Calles, edificios, canchas y agua: © colaboradores de OpenStreetMap (ODbL), en huecos_osm.json.gz. Pasan por source/urbana/sectores.py,
como el resto de la ciudad. El piso base es potrero. Los árboles, de guaymaralNorte/campo.py."""
import sys,json,gzip,re,tempfile
from pathlib import Path
AQUI=Path(__file__).resolve().parent;RAIZ=AQUI.parents[1];F=AQUI/'huecos_osm.json.gz'
tmp=Path(tempfile.mkdtemp());resp=sys.argv[1:];sys.argv=[sys.argv[0],str(tmp)];sys.path.insert(0,str(RAIZ/'source/urbana'))
if resp:
    U=re.compile(r'^(highway|name|oneway|lanes|service|access|junction|tunnel|bridge|building|building:levels|landuse|leisure|natural|waterway|amenity|sport|surface|barrier)$')
    q=[[e['type'][0],e['id'],{k:v for k,v in e['tags'].items() if U.match(k)},[[p['lon'],p['lat']] for p in (e.get('geometry') or [e])]] for e in json.load(open(resp[0]))['elements'] if e.get('tags')]
    F.write_bytes(gzip.compress(json.dumps(sorted([e for e in q if e[2]],key=lambda e:e[1]),separators=(',',':'),ensure_ascii=False).encode(),9,mtime=0))
import base
from base import *
HUECOS=[(-20,-36),(-18,-38),(-18,-37)];base.nuevas=base.urbanas=lambda:set(HUECOS)
import sectores as S
S.ids={k:6900+n for n,k in enumerate(sorted(HUECOS))};S.dest=tmp
red={k:[] for k in HUECOS};casas={k:[] for k in HUECOS}
for tipo,_,t,g in json.loads(gzip.decompress(F.read_bytes())):
    if tipo=='n':continue
    r=[tuple(map(float,xy(*p))) for p in g]
    if 'building' in t:
        if len(r)<4 or r[0]!=r[-1] or t['building'] in('no','roof'):continue
        p=sh.Polygon(r).buffer(0);k=celda(p.centroid.x,p.centroid.y)
        if k not in casas or p.geom_type!='Polygon' or p.area<18:continue
        n=t.get('building:levels','');casas[k].append((int(n) if n.isdigit() and 0<int(n)<8 else 2 if p.area>150 else 1,sh.to_wkb(p.simplify(.25))));continue
    if t.get('highway') in('proposed','construction'):continue
    X=[p[0] for p in r];Z=[p[1] for p in r];b=sh.box(min(X),min(Z),max(X)+.01,max(Z)+.01)
    for k in HUECOS:
        if b.intersects(caja(*k,16)):red[k].append((t,r))
S.datos=lambda dir,k:red[k] if dir=='red' else casas[k]
for k in HUECOS:
    S.sector(k);d=leer(tmp/(nombre(*k)+'.bin'))
    agua=[sh.Polygon(np.array(z[1])/10).buffer(2.5) for z in d[2] if z[0] in(3,4) and len(z[1])>2]
    d[3]=[a for a in d[3] if not any(q.contains(sh.Point(a[0]/10,a[1]/10)) for q in agua)] # ningún árbol en el lago ni en una cancha
    f=dist/'ciudad/urbana'/(nombre(*k)+'.bin');f.write_bytes(compactar(d,9));print(nombre(*k),dict(zip('vias edificios zonas arboles bordillos'.split(),map(len,d))))
f=dist/'urbana.js';s=f.read_text()
def incluir(s,nom):
    def cambiar(m):
        o=json.loads(m.group(1))
        for i,j in HUECOS:
            r=o.get(str(i),[]);filas=sorted({j}|{a for q in range(0,len(r),2) for a in range(r[q],r[q+1]+1)});n=[]
            for a in filas:
                if n and n[-1]==a-1:n[-1]=a
                else:n+=[a,a]
            o[str(i)]=n
        return 'const '+nom+'='+json.dumps(dict(sorted(o.items(),key=lambda q:int(q[0]))),separators=(',',':'))
    return re.sub('const '+nom+r'=(\{.*?\})',cambiar,s,count=1)
f.write_text(incluir(incluir(s,'ciudad'),'rural'))
