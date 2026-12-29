"""Recorta de una respuesta de Overpass lo que usa campo.py: python3 source/guaymaralNorte/osm.py <respuesta.json>
© colaboradores de OpenStreetMap (ODbL). Ya en metros del juego; queda en osm.json.gz."""
import gzip,json,sys
from pathlib import Path
A=Path(__file__).resolve().parent
def J(p):n=(p['lat']-4.6771797)*110585;e=(p['lon']+74.0526848)*110954;return [round(-.4579*n+.889*e,1),round(-.889*n-.4579*e,1)]
S='name leisure natural water waterway landuse building barrier sport amenity shop'.split();r=[]
for e in json.load(open(sys.argv[1]))['elements']:
    t={k:v for k,v in (e.get('tags') or {}).items() if k in S}
    if not t or 'highway' in (e.get('tags') or {}):continue
    g=[J(e)] if e['type']=='node' else [J(p) for p in e.get('geometry') or [] if p]
    if e['type']=='relation' and e.get('members'):
        q=[[J(p) for p in k.get('geometry') or [] if p] for k in e['members'] if k.get('role')!='inner']
        if len(q)!=1:continue # sólo las de un contorno cerrado
        g=q[0];t['huecos']=[[J(p) for p in k.get('geometry') or [] if p] for k in e['members'] if k.get('role')=='inner']
    if g and any(-9900<x<-3900 and -15900<z<-8690 for x,z in g):r.append([e['id'],t,g])
(A/'osm.json.gz').write_bytes(gzip.compress(json.dumps(r,ensure_ascii=False,separators=(',',':')).encode(),9,mtime=0));print(len(r),(A/'osm.json.gz').stat().st_size)
