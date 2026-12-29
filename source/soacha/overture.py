"""Cambia datos/edificios.json.gz por uno hecho con huellas de Overture Maps (ODbL). Nada más hay que tocar.
   uvx overturemaps download --bbox=-74.265,4.55,-74.18,4.62 -f geojson --type=building -o soacha.geojson
   uv run --with shapely,numpy python source/soacha/overture.py soacha.geojson
   uv run --with shapely,numpy python source/soacha/celdas.py && python3 source/soacha/casas.py && node source/al_dia.mjs
Overture funde varias casas en una huella y casi nunca trae pisos: las manzanas se parten en frentes de unos
seis metros y los pisos que falten se sortean. Al usarlo, sumar Overture a CREDITS.md y a dist/datos.html."""
import collections,gzip,json,math,pathlib,random,sys
import numpy as np,shapely as sh
D=pathlib.Path(__file__).resolve().parent/'datos'
celdas={tuple(c) for f in ('celdas','celdas_borde') for c in json.loads((D/f'{f}.json').read_text())}
def xy(lon,lat):
    a=(lon+74.0526848)*110954;b=(lat-4.6771797)*110585
    return .889*a-.4579*b,-.4579*a-.889*b
def partir(p):
    """Una huella que parece manzana de casas, en lotes a los dos lados de su eje largo."""
    q=np.array(sh.oriented_envelope(p).exterior.coords)[:4];a,b=np.hypot(*(q[1]-q[0])),np.hypot(*(q[2]-q[1]))
    if a<b:q=np.roll(q,-1,0);a,b=b,a
    if a<13 or b>34 or p.area<130 or p.area<.55*a*b:return [p]
    n=round(a/6.2);m=2 if b>17 else 1;P=lambda s,t:q[0]+(q[1]-q[0])*s+(q[3]-q[0])*t
    return [g for i in range(n) for j in range(m) for g in sh.get_parts(p.intersection(sh.Polygon([P(i/n,j/m),P((i+1)/n,j/m),P((i+1)/n,(j+1)/m),P(i/n,(j+1)/m)]))) if g.geom_type=='Polygon' and g.area>18]
sal=collections.defaultdict(list)
for f in json.loads(pathlib.Path(sys.argv[1]).read_text())['features']:
    g=f['geometry'];d=f['properties']
    for r in ([g['coordinates']] if g['type']=='Polygon' else g['coordinates']):
        p=sh.Polygon([xy(*c[:2]) for c in r[0]]).buffer(0)
        if p.geom_type!='Polygon' or p.area<18:continue
        pisos=d.get('num_floors') or d.get('height') and max(1,round(d['height']/2.7));c=p.centroid
        for q in [p] if pisos and pisos>4 or p.area>1450 else partir(p):
            c=q.centroid;k=math.floor((c.x+128)/256),math.floor((c.y+243)/256)
            if k not in celdas:continue
            r=[[round(x*10),round(z*10)] for x,z in q.simplify(.4).exterior.coords[:-1]];azar=random.Random(f'{r[0]}')
            if len(r)>2:sal[f'{k[0]}_{k[1]}'].append([int(pisos or (1 if q.area>600 else azar.choices([1,2,3,4],[2,4,5,1])[0])),r])
b=json.dumps({k:sorted(v,key=lambda e:(e[1][0],e[0])) for k,v in sorted(sal.items())},separators=(',',':')).encode()
(D/'edificios.json.gz').write_bytes(gzip.compress(b,9,mtime=0));print(sum(map(len,sal.values())),'edificios en',len(sal),'celdas')
