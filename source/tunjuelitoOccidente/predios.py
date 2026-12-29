"""Venecia, Madelena y la ladera de Ciudad Bolívar: del calco de sitios.py a edificios, canchas, patios, cercos y muebles.
   uv run -q --with shapely python source/tunjuelitoOccidente/predios.py [--revisar]      repetible
Escribe dist/tunjuelitoOccidenteDatos.js y source/predios/cerramientos/tunjuelitoOccidente-<sitio>.json; después van celdas.mjs
y source/predios/cerramientos.mjs. Linderos: OpenStreetMap (ODbL), en osm_linderos.json, o los de sitios.py. Las huellas de
Catastro (CC BY 4.0) que un predio reemplaza salen de las celdas del juego."""
import gzip,json,math,os,sys
from shapely.geometry import Polygon,LineString,Point,box
from shapely.ops import unary_union
AQUI=os.path.dirname(os.path.abspath(__file__));RAIZ=os.path.dirname(os.path.dirname(AQUI))
exec(compile(open(AQUI+'/sitios.py').read(),'sitios.py','exec')) # llena S y PRADOS
OSM=json.load(open(AQUI+'/osm_linderos.json'));SERV='Vía de servicio'
celda=lambda x,z:(math.floor((x+128)/256),math.floor((z+243)/256))
poli=lambda r:(lambda p:p if p.is_valid else p.buffer(0))(Polygon(r))
r1=lambda q:[[round(x,1),round(z,1)] for x,z in q]
partes=lambda g:[v for v in getattr(g,'geoms',[g]) if v.geom_type=='Polygon' and not v.is_empty]
mayor=lambda g:max(partes(g),key=lambda v:v.area)
def ruta(i,j):return f'{RAIZ}/dist/ciudad/urbana/{i}_{j}.bin'
LOTE={n:poli(OSM[s['lindero']] if isinstance(s['lindero'],str) else s['lindero']) for n,s in S.items()}
CELDAS=set()
for P in LOTE.values():
    a,b,c,d=P.buffer(30).bounds;i0,j0=celda(a,b);i1,j1=celda(c,d);CELDAS|={(i,j) for i in range(i0,i1+1) for j in range(j0,j1+1)}
VIAS=[];EDIF=[];SENDAS=[];VERDE=[]
for c in sorted(CELDAS):
    if not os.path.exists(ruta(*c)):continue
    d=json.loads(gzip.open(ruta(*c)).read());m=lambda r:[(x/10,z/10) for x,z in r]
    VIAS+=[(v[0]/100,v[2],LineString(m(v[3]))) for v in d[0] if len(v[3])>1];EDIF+=[(e[0],poli(m(e[3]))) for e in d[1] if len(e[3])>2];SENDAS+=[LineString(m(z[1])).buffer(1.6) for z in d[2] if 6<=z[0]<=8 and len(z[1])>1];VERDE+=[poli(m(z[1])) for z in d[2] if z[0]<=5 and len(z[1])>2]
# Las vías internas del patio La Laguna las dibuja y las recorre TransMilenio (dist/operacionTM.js): nada estacionado encima.
t=open(RAIZ+'/dist/operacionTM.js').read();t=t[t.index('calzadasDistritales = [')+22:];TRONCAL=unary_union([LineString(c[0]).buffer(2.3*c[1]) for c in json.loads(t[:t.index('\n]')+2].replace(',\n]','\n]')) if len(c[0])>1 and LOTE['laguna'].buffer(5).intersects(LineString(c[0]))])
def rect(p):
    q=list(p.minimum_rotated_rectangle.exterior.coords)[:4];return q if math.dist(q[0],q[1])>=math.dist(q[1],q[2]) else q[1:]+q[:1]
def horario(p):
    q=list(p.exterior.coords)[:-1];return q[::-1] if p.exterior.is_ccw else q
def sin_huecos(g):
    if not [h for h in g.interiors if Polygon(h).area>4]:return [Polygon(g.exterior)]
    h=max(g.interiors,key=lambda h:Polygon(h).area);x=Polygon(h).centroid.x;a,b,c,d=g.bounds
    return [r for q in(box(a-1,b-1,x,d+1),box(x,b-1,c+1,d+1)) for p in partes(g.intersection(q)) for r in sin_huecos(p)]
# Los patios grandes se parten por cuadra: cada pedazo lo dibuja su celda.
def por_cuadra(g,paso=128):
    a,b,c,d=g.bounds
    if c-a<paso*1.17 and d-b<paso*1.17:return [g]
    X=[k*paso-128 for k in range(math.floor((a+128)/paso),math.ceil((c+128)/paso))];Z=[k*paso-243 for k in range(math.floor((b+243)/paso),math.ceil((d+243)/paso))]
    r=[p for x in X for z in Z for p in partes(g.intersection(box(x,z,x+paso,z+paso)))]
    # Los retazos se pegan al vecino con que más lindan: sueltos, colegiosNorte.js no los dibuja.
    for p in sorted([p for p in r if p.area<270],key=lambda p:p.area):
        o=[(q.intersection(p).length,i) for i,q in enumerate(r) if q is not p and q.intersection(p).length>.5]
        for _,i in sorted(o,reverse=True):
            u=unary_union([r[i],p])
            if u.geom_type=='Polygon' and not u.interiors:r[i]=u;r=[q for q in r if q is not p];break
    return r
hechos=[];D=[];avisos=[]
for n in sorted(S,key=lambda n:n.startswith('parque') or n=='sierra' or n=='muzu'):
    s=S[n];P=LOTE[n]
    # Nunca sobre la calzada ni sobre su andén, ni encima del predio vecino.
    P=P.difference(unary_union([l.buffer(w+3.1) for w,N,l in VIAS if N!=SERV and l.intersects(P.buffer(12))]+[q.buffer(.4) for q in hechos]))
    if s.get('fuera'):P=P.difference(poli(s['fuera']))
    P=mayor(P).buffer(-.6).buffer(.5).simplify(.35);P=mayor(P);hechos.append(P);lin=horario(P)
    o=dict(id=n,lindero=r1(lin),quita=[i for i,p in EDIF if i%10000 not in s.get('conserva',()) and p.area>0 and (P.contains(p.representative_point()) or p.intersection(P).area>.5*p.area)],calles=[],edificios=[],pisos=[],canchas=[],anillos=[],techos=[],vias=[],bahias=[],buses=[],arboles=[],extras=[],ligero=True,puertas=[])
    if s.get('losa'):o['losa']=s['losa']
    vecinos=unary_union([p.buffer(.3) for i,p in EDIF if i not in o['quita'] and p.intersects(P)]);casas=Polygon()
    for e in s.get('ed',[]):
        e=dict(e);p0=poli(e.pop('p'));p=p0.intersection(P.buffer(-.3)).difference(vecinos)
        if p.is_empty or mayor(p).area<8:avisos.append(f'{n}: edificio fuera del lote {r1([p0.centroid.coords[0]])}');continue
        p=mayor(p);
        if p.area<.8*p0.area:avisos.append(f'{n}: edificio recortado al {100*p.area/p0.area:.0f} % en {r1([p0.centroid.coords[0]])}')
        p=Polygon(p.exterior);
        if len(p.exterior.coords)>5 and p.area>.97*p0.area:p=p.simplify(.6)
        casas=casas.union(p);e.setdefault('alcance',40);e.setdefault('liso',1);o['edificios'].append(dict(p=r1(horario(p)),**e))
    lib=P.buffer(-1).difference(casas.buffer(.6)).difference(vecinos)
    for t,q in s.get('canchas',[]):
        q=rect(poli(q))
        for _ in range(16):
            if lib.buffer(.05).contains(Polygon(q)):break
            x0,z0=Polygon(q).centroid.coords[0];q=[(x0+(x-x0)*.96,z0+(z-z0)*.96) for x,z in q]
        else:avisos.append(f'{n}: cancha {t} no cabe');continue
        o['canchas'].append([t,r1(q)])
    duro=unary_union([poli(q).buffer(.25) for _,q in o['canchas']]);ocupado=unary_union([casas.buffer(-.2),duro,vecinos])
    pisos=[[m,poli(q),c] for m,q,c in s.get('pisos',[])]
    if s.get('asfalto'):pisos.append(['road',P.buffer(-1.2).difference(unary_union([poli(v) for v in s.get('verde',[])])),s['asfalto']])
    for m,g,c in pisos:
        g=g.intersection(P.buffer(-.7)).difference(ocupado);ocupado=ocupado.union(g.buffer(.05))
        for q in partes(g.buffer(-.05).simplify(.25)):
            for h in sin_huecos(q):
                for k in por_cuadra(h):
                    if k.area>5:o['pisos'].append([m,r1(horario(k)),c])
    # Franja de pasto por dentro del lindero: el prado de base va por cuadros y dejaba dientes de concreto contra el andén.
    franja=P.difference(P.buffer(-9)).difference(ocupado.buffer(.05)).difference(unary_union([v for v in SENDAS if v.intersects(P)]))
    for q in partes(franja.buffer(-.4).buffer(.4,join_style=2).simplify(.3)):
        for h in sin_huecos(q):
            for k in por_cuadra(h):
                if k.area>14:o['pisos'].append(['grass',r1(horario(k)),'#99d49d'])
    # Por fuera, lo mismo al revés: los cuadros de pasto asomaban sobre el andén. Lo dibuja tunjuelitoOccidente.js.
    ajeno=unary_union([v for v in VERDE+[q for q in LOTE.values()] if v.intersects(P.buffer(6)) and v is not LOTE[n]]+[l.buffer(w+.2) for w,_,l in VIAS if l.intersects(P.buffer(12))]+[v for v in SENDAS if v.intersects(P.buffer(6))]+[p for _,p in EDIF if p.intersects(P.buffer(6))])
    o['bordes']=[r1(horario(k)) for q in partes(P.buffer(6).difference(P).difference(ajeno).buffer(-.3).buffer(.3,join_style=2).simplify(.3)) for h in sin_huecos(q) for k in por_cuadra(h,64) if k.area>5]
    o['bahias']=s.get('bahias',[])
    for x,z,f,c in s.get('buses',[]):
        u,v=math.cos(f),math.sin(f);q=Polygon([(x+a*u-b*v,z+a*v+b*u) for a,b in((-4.9,-1.4),(4.9,-1.4),(4.9,1.4),(-4.9,1.4))])
        if P.buffer(-1).contains(q) and not casas.intersects(q):o['buses'].append([x,z,f,c])
    # Cerco: por la calle, el del sitio; por los demás lados, el suyo.
    tr=[];port=[];G=[(w,N,l) for w,N,l in VIAS if N!=SERV and l.intersects(P.buffer(18))]
    for A,B in zip(lin,lin[1:]+lin[:1]):
        L=math.dist(A,B)
        if L<1.2:continue
        m=LineString([A,B]).interpolate(.5,normalized=True);d,N=min(((l.distance(m)-w,N) for w,N,l in G),default=(99,''));frente=d<9
        if frente:o['calles'].append(r1([A,B]))
        q=s.get('cerco') if frente else s.get('lado')
        if s.get('abierto') and poli(s['abierto']).contains(m):q=None
        if not q:continue
        q=dict(q,nombre=N if frente else 'costado',puntos=r1([A,B]));igual=lambda t:{k:v for k,v in t.items() if k not in('puntos','nombre')}
        if tr and igual(tr[-1])==igual(q) and tr[-1]['puntos'][-1]==q['puntos'][0]:tr[-1]['puntos'].append(q['puntos'][1])
        else:tr.append(q)
    for N,q,k in s.get('cercas',[]):tr.append(dict(k,nombre=N,puntos=r1([P.exterior.interpolate(P.exterior.project(Point(v))).coords[0] for v in q])))
    for q,alto,c,bocas in s.get('cercados',[]):
        g=mayor(poli(q).intersection(P.buffer(-.5)));tr.append(dict(tipo='malla-eslabonada',color=c,alto=alto,cerrado=True,ligero=True,nombre='cancha',puntos=r1(horario(g))))
        for a,b in bocas:
            v=g.exterior.interpolate(g.exterior.project(Point((a[0]+b[0])/2,(a[1]+b[1])/2)));port.append(dict(x=round(v.x,1),z=round(v.y,1),ancho=3,color=c,relleno='malla',hojas='batientes',pilares=False))
    for g in s.get('puertas',[]):
        g=dict(g);q=g.pop('p');q=q[0] if isinstance(q[0],(list,tuple)) else q;v=P.exterior.interpolate(P.exterior.project(Point(q)));x,z=round(v.x,1),round(v.y,1)
        if v.distance(Point(q))>9:avisos.append(f'{n}: portería a {v.distance(Point(q)):.0f} m de donde se calcó')
        port.append(dict(x=x,z=z,**g));o['puertas'].append([x,z,g['ancho']])
    if tr:json.dump(dict(predio=s['nombre'],fuente='Lindero de OpenStreetMap (ODbL) o calcado de la vista aérea. Tipo de cerco mirado en la calle donde se alcanza a ver.',dentro=r1([P.representative_point().coords[0]])[0],tramos=tr,porterias=port),open(f'{RAIZ}/source/predios/cerramientos/tunjuelitoOccidente-{n}.json','w'),ensure_ascii=False)
    # Muebles, torres de luz, setos, rayas y articulados, repartidos por celda.
    calzada=unary_union([l.buffer(w+.6) for w,N,l in VIAS if N!=SERV and l.intersects(P.buffer(20))]);solido=unary_union([casas.buffer(.5),duro])
    grupos={}
    for t,q,a in s.get('muebles',[]):
        x,z=q[0];v=Point(x,z)
        if not P.buffer(-.8).contains(v) or solido.intersects(v.buffer(.9 if t in('banca','cesta','luz','gym') else 1.6)):avisos.append(f'{n}: {t} mal puesto en {x},{z}');continue
        grupos.setdefault(celda(x,z),[]).append([t,x,z,a,len(grupos)])
    for l in grupos.values():o['extras'].append(dict(t='muebles',p=[l[0][1:3],[l[0][1]+.01,l[0][2]]],lista=l))
    for q,h in s.get('torres',[]):
        v=Point(q[0]);
        if solido.intersects(v.buffer(.3)) or TRONCAL.intersects(v) or not P.buffer(-.4).contains(v):avisos.append(f'{n}: torre mal puesta en {q[0]}');continue
        o['extras'].append(dict(t='torreLuz',p=[q[0],[q[0][0]+.01,q[0][1]]],h=h))
    for q in s.get('setos',[]):
        l=LineString(q).intersection(P.buffer(-1)).difference(unary_union([solido,*[g.buffer(.4) for m,g,_ in pisos]]))
        for k in getattr(l,'geoms',[l]):
            if k.length>3:o['extras'].append(dict(t='seto',p=r1([k.coords[0],k.coords[-1]]),linea=r1(k.coords)))
    for q,paso,m in s.get('rayas',[]):o['extras'].append(dict(t='rayas',p=q,paso=paso,m=m))
    grupos={}
    for x,z,l in s.get('articulados',[]):
        r=box(x-l/2-.2,z-1.4,x+l/2+.2,z+1.4)
        if not P.buffer(-1).contains(r) or casas.intersects(r) or TRONCAL.intersects(r):avisos.append(f'{n}: articulado mal puesto en {x},{z}');continue
        grupos.setdefault(celda(x,z),[]).append([x,z,l])
    for l in grupos.values():o['extras'].append(dict(t='articulados',p=[l[0][:2],[l[0][0]+.01,l[0][1]]],lista=l))
    o['extras']+=s.get('extras',[])
    pat=unary_union([poli(q) for m,q,_ in o['pisos'] if m!='grass']+[casas.buffer(1.8),duro,calzada])
    for i,(x,z) in enumerate(s.get('arboles',[])):
        if P.buffer(-1).contains(Point(x,z)) and not pat.intersects(Point(x,z).buffer(.5)):o['arboles'].append([x,z,round(7+3.5*((i*7)%10)/9,1),i%3])
    D.append(o);areas=[p.area for i,p in EDIF if i in o['quita']]
    print(n,'edificios',len(o['edificios']),'de',len(s.get('ed',[])),'| quita',len(areas),'canchas',len(o['canchas']),'patios',len(o['pisos']),'extras',len(o['extras']),'árboles',len(o['arboles']),'tramos',len(tr))
# Árboles por el eje del separador: a mitad de camino entre las dos calzadas.
hileras=[]
for N,x0,x1,paso in HILERAS:
    L=[(w,l) for w,n,l in VIAS if n==N];puntos=[]
    for w,l in L:
        for t in range(0,int(l.length)+1,2):
            p=l.interpolate(t)
            if not x0<p.x<x1:continue
            o=[(l2.distance(p),w2,l2) for w2,l2 in L if l2 is not l and 6<l2.distance(p)<26]
            if not o:continue
            d,w2,l2=min(o,key=lambda q:q[0]);q=l2.interpolate(l2.project(p));m=Point((p.x+q.x)/2,(p.y+q.y)/2)
            if min(l3.distance(m)-w3 for w3,_,l3 in VIAS)>1.3:puntos.append((m.x,m.y))
    puestos=[]
    for x,z in sorted(puntos):
        if all(math.dist((x,z),q)>paso for q in puestos):puestos.append((x,z))
    hileras+=[[round(x,1),round(z,1),round(7.2+2.6*((i*7)%10)/9,1),i%3] for i,(x,z) in enumerate(puestos)]
print('separadores:',len(hileras),'árboles')
with open(RAIZ+'/dist/tunjuelitoOccidenteDatos.js','w') as f:
    f.write('// Generado por source/tunjuelitoOccidente/predios.py. No editar a mano.\n// Linderos: © colaboradores de OpenStreetMap (ODbL). Predios que reemplaza: Catastro de Bogotá (CC BY 4.0).\nexport const sitios=[\n'+',\n'.join(json.dumps(d,ensure_ascii=False,separators=(',',':')) for d in D)+'\n]\n// Laderas y rondas en pasto que el mapa trae sin zona.\nexport const prados='+json.dumps([r1(q) for q in PRADOS],separators=(',',':'))+'\n// Árboles de separador: [x, z, alto, especie].\nexport const hileras='+json.dumps(hileras,separators=(',',':'))+'\n')
print(len(D),'sitios;',os.path.getsize(RAIZ+'/dist/tunjuelitoOccidenteDatos.js')//1000,'kB');print('\n'.join(avisos) or 'sin avisos')
