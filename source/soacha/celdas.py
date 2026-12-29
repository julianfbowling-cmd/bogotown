"""Celdas de Soacha: calles, bordillos, zonas y árboles de OpenStreetMap, y edificios de datos/edificios.json.gz.
   uv run --with shapely,numpy python source/soacha/celdas.py
Idempotente y sin tocar las demás celdas. Antes: urbana/bajarBorde.py (osm.json.gz) y relieve.py.
 - Calles, bordillos, zonas y volúmenes pasan por urbana/sectores.py, igual que el resto de la ciudad.
 - edificios.json.gz es {celda: [[pisos, contorno en decímetros], ...]}; overture.py escribe otro igual. Donde
   no trae nada se usa la huella de OSM.
 - celdas_borde.json son celdas que ya existían con parte de su suelo en Soacha: sólo reciben edificios.
 - También escribe las tablas de dist/urbana.js, los pasos elevados y la losa de TransMilenio (dist/soachaVial.js), y los nombres del mapa.
   Después: rasante_tableros.mjs, casas.py y al_dia.mjs, que rehace el mapa, las siluetas y la lejanía.
Calles, zonas y huellas de OSM: © colaboradores de OpenStreetMap (ODbL)."""
import re,sys,pathlib,tempfile
D=pathlib.Path(__file__).resolve().parent/'datos'
sys.path.insert(0,str(D.parents[1]/'urbana'));sys.argv[1:]=[str(D)]
import base
from base import *
from shapely.ops import linemerge,substring,unary_union
dest=dist/'ciudad'/'urbana'
lista=[tuple(c) for c in json.loads((D/'celdas.json').read_text())]
base.nuevas=base.urbanas=lambda:set(lista)
import sectores as S
S.ids={k:8000+n for n,k in enumerate(sorted(lista))}
osm=json.loads(gzip.decompress((D/'osm.json.gz').read_bytes()))
lineas=[(e['tags'],[xy(*p) for p in e['g']]) for e in osm if e['tipo']=='w' and len(e['g'])>1]
nodos=[(e['tags'],[xy(*e['g'][0])]) for e in osm if e['tipo']=='n']
def cerrada(r):return len(r)>3 and r[0]==r[-1]
for e in osm:
    if e['tipo']!='r':continue
    # Las zonas no admiten huecos: del multipolígono se toman los anillos exteriores.
    for g in S.partes(linemerge([sh.LineString([xy(*p) for p in m]) for rol,m in e['m'] if rol!='inner' and len(m)>1]),'LineString'):
        if g.is_ring:lineas.append((e['tags'],list(g.coords)))
# Pasos elevados sobre la Autopista Sur: la calzada va en su tablero, no en el suelo.
PASOS=('Avenida Calle 38','Avenida Calle 31')
puentes=[(t,sh.LineString(r)) for t,r in lineas if t.get('bridge')=='yes' and t.get('name') in PASOS]
# Puentes sobre la quebrada y el río: losa de orilla a orilla, con doce metros más por lado porque el cauce del juego es ancho.
VIAL=('trunk','primary','secondary','tertiary','residential','unclassified','service','living_street')
cauces=[(t,sh.LineString(r)) for t,r in lineas if t.get('waterway') in ('river','canal','stream') and t.get('tunnel') not in ('yes','culvert')]
def alargar(t,r,m):
    vias=[q for o,q in lineas if (o.get('highway','').removesuffix('_link') in VIAL or t['highway']=='track' and o.get('highway') in ('track','path','footway','cycleway')) and o.get('bridge')!='yes']
    for _ in range(2):
        r=r[::-1];falta=m
        while falta>0:
            u=np.subtract(r[-1],r[-2]);u=u/np.hypot(*u);sig=max(((float(u@np.subtract(q[1],q[0]))/math.dist(q[0],q[1]),q) for v in vias for q in (v,v[::-1]) if q[0]==r[-1] and q[1]!=r[-2] and q[0]!=q[1]),default=(0,None))
            if sig[0]<.8:break
            l=sh.LineString(sig[1]);q=list(substring(l,0,min(falta,l.length)).coords)[1:];falta-=l.length;r=r+q
    return r
aguas=[(t,c.get('name','Canal'),sh.LineString(alargar(t,r,12))) for t,r in lineas if t.get('bridge')=='yes' and t.get('highway','').removesuffix('_link') in VIAL+('track',) for c in [next((c for c,l in cauces if l.crosses(sh.LineString(r))),None)] if c]
puente=unary_union([l.buffer(.4,cap_style='flat') for _,l in puentes]+[l.buffer(.4,cap_style='flat') for *_,l in aguas])
sobre={t.get('name') for t,*_ in aguas}|set(PASOS)|{None}
red={k:[] for k in lista};casas={k:[] for k in lista};sueltas=[]
def repartir(g,dato,pad=30):
    a,b,c,e=g.bounds
    for i in range(celda(a-pad,b)[0],celda(c+pad,b)[0]+1):
        for j in range(celda(a,b-pad)[1],celda(a,e+pad)[1]+1):
            if (i,j) in red and g.intersects(caja(i,j,pad)):red[i,j].append(dato)
for t,r in nodos:
    k=celda(*r[0])
    if k in red:red[k].append((t,r))
for t,r in lineas:
    if 'building' in t:
        if cerrada(r):sueltas.append((t,sh.Polygon(r).buffer(0)))
    # Lo que va bajo tierra no se dibuja.
    elif 'highway' in t and (t.get('tunnel') in ('yes','building_passage') or t.get('layer','').startswith('-')):continue
    # Un camino de herradura con puente va en su losa.
    elif t.get('highway')=='track' and t.get('bridge')=='yes':continue
    else:repartir(sh.LineString(r),(t,r))
# Las estaciones y su carril no son un predio: las dibujan los módulos de TransMilenio.
estacion=lambda t:t.get('building')=='bus_station' or t.get('amenity')=='bus_station' and 'Intermedia' not in t.get('name','')
troncal=unary_union([sh.LineString(r).buffer(2.4) for t,r in lineas if t.get('name')=='TransMilenio' and t.get('highway')=='service' and not t.get('layer','').startswith('-')]+[p.buffer(1) for t,p in sueltas if estacion(t)])
# Donde hoy baja un puente peatonal los datos todavía traen las casas que se demolieron.
bajadas=unary_union([sh.LineString(r).buffer(2.4) for t,r in lineas if t.get('highway') in ('footway','steps','path','corridor') and t.get('bridge')=='yes'])
# Los centros comerciales y los edificios públicos tienen su propio módulo con su huella: aquí no va nada en ese suelo, y al vecino que lo pisa un poco se le recorta.
modulos=[(dist/f'{m}.js').read_text() for m in ('venturaTerreros','granPlazaSoacha','mercurioSoacha','unisur','soachaPublicoSalud','soachaPublicoSeguridad','soachaPublicoColegios','soachaPublicoColegiosSur','soachaPublicoSena')]
hitos=unary_union([sh.Polygon(json.loads(r)).buffer(.5) for m in modulos for r in re.findall(r'29994\d{5}:(\[\[.*?\]\])[,\n}]',m)]+[sh.Polygon(r).buffer(.5) for m in modulos for t in re.findall(r'pisos:(\[\[\[.*?\]\]\])',m) for r in json.loads(t)])
# La rampa de un parqueadero que entra a uno de ellos termina en su muro.
for k in red:red[k]=[(t,list(q.coords)) for t,r in red[k] for q in (S.partes(sh.LineString(r).difference(hitos.buffer(3.6)),'LineString') if t.get('highway')=='service' and t.get('name')!='TransMilenio' and len(r)>1 else [sh.LineString(r)] if len(r)>1 else [sh.Point(r[0])])]
edificios=json.loads(gzip.decompress((D/'edificios.json.gz').read_bytes()))
for id,l in edificios.items():
    k=tuple(map(int,id.split('_')))
    if k in casas:casas[k]=[(h,max(S.partes(p.difference(hitos),'Polygon'),key=lambda g:g.area)) for h,r in l if (p:=sh.Polygon(np.array(r)/10).buffer(0)).intersection(troncal).area<.1*p.area and p.intersection(bajadas).area<4 and p.intersection(hitos).area<.25*p.area]
hay={k:sh.STRtree([p for _,p in l]) for k,l in casas.items()};huella={k:[p for _,p in l] for k,l in casas.items()}
de_osm=0
for t,p in sueltas:
    if t['building'] in ('construction','roof','greenhouse') or estacion(t) or p.geom_type!='Polygon' or p.area<18 or p.intersection(hitos).area>.25*p.area:continue
    p=max(S.partes(p.difference(hitos),'Polygon'),key=lambda g:g.area)
    c=p.representative_point();k=celda(c.x,c.y)
    if k not in casas:continue
    cerca=[huella[k][n] for n in hay[k].query(p)]
    if cerca and unary_union(cerca).intersection(p).area>.12*p.area:continue
    n=t.get('building:levels','')
    pisos=int(n) if n.isdigit() and 0<int(n)<40 else {'apartments':6 if c.x<-11000 else 5,'house':3,'school':2,'university':3,'hospital':4}.get(t['building'],1 if p.area<120 else 2)
    casas[k].append((pisos,p));de_osm+=1
S.datos=lambda dir,k:red[k] if dir=='red' else [(h,sh.to_wkb(p)) for h,p in casas[k] if p.geom_type=='Polygon']
lotes=json.loads((D/'lotes.json').read_text());cuenta=np.zeros(6,int);cambios=0;rurales=set()
# Una plazoleta de OSM llega como contorno y sólo se dibujaba su borde: junto a la Autopista el resto quedaba en pasto. Va de
# adoquín rojo la que se ve así en la aérea y de losa las demás; las jardineras de lotes.json quedan abiertas.
ADOQUIN={631638297,551515461,551515462,1222895637,631665893,1220382087,1076234028,657407768}
jardineras=unary_union([sh.Polygon(r) for piso,_,r in lotes if piso=='jardinera']);lotes=[l for l in lotes if l[0]!='jardinera']
fuera=unary_union([sh.Polygon(r) for *_,r in lotes]+[hitos,jardineras,troncal])
for e in osm:
    if e['tipo']=='w' and e['tags'].get('highway')=='pedestrian' and e['g'][0]==e['g'][-1] and len(e['g'])>4:
        for g in S.partes(sh.Polygon([xy(*p) for p in e['g']]).buffer(0).difference(fuera).simplify(.2),'Polygon'):
            if g.area>60:lotes.append(['adoquin' if e['id'] in ADOQUIN else 'losa','',g])
def recortar(l):return [q for s in S.partes(l,'LineString') if s.length>.6 and len(q:=S.compactar_linea(s))>1]
for k in lista:
    f=dest/(nombre(*k)+'.bin');previo=f.read_bytes() if f.exists() else None
    S.sector(k);d=leer(f)
    if caja(*k).intersects(puente):
        vias=[]
        for v in d[0]:
            l=sh.LineString(np.array(v[3])/10)
            if v[2] not in sobre and v[2] not in ('Vía local','Vía de servicio') or l.intersection(puente).length<1:vias.append(v);continue
            vias+=[v[:3]+[p,v[4]] for p in recortar(l.difference(puente))]+[v[:3]+[p,v[4],None,2] for p in recortar(l.intersection(puente))]
        d[0]=vias
        # El bordillo del tablero lo pone el tablero; el de lo que pasa por debajo se queda.
        hueco=unary_union([l.buffer(6,cap_style='flat') for *_,l in puentes+aguas]).difference(unary_union([sh.LineString(np.array(v[3])/10).buffer(v[0]/100+.4) for v in vias if len(v)<7]))
        d[4]=[p for b in d[4] for p in recortar(sh.LineString(np.array(b)/10).difference(hueco))]
    # Lotes grandes que no son losa, medidos sobre la aérea: sin esto quedaban como una explanada gris.
    pisos=[]
    for piso,_,r in lotes:
        g=(r if hasattr(r,'geom_type') else sh.Polygon(r)).intersection(caja(*k))
        if g.is_empty:continue
        g=g.difference(unary_union([sh.LineString(np.array(v[3])/10).buffer(v[0]/100+3) for v in d[0]])).buffer(-.5).buffer(.5)
        pisos+=[[5,S.poligono(q),piso] for p in S.partes(g.simplify(.4),'Polygon') for q in S.sin_huecos(p) if q.area>40]
    d[2]=pisos+d[2]
    area=sum(sh.Polygon(np.array(e[3])).area for e in d[1])/100
    if area<2600:rurales.add(k)
    cuenta+=[len(a) for a in d];nuevo=compactar(d,9)
    if previo and gzip.decompress(previo)==gzip.decompress(nuevo):f.write_bytes(previo)
    else:f.write_bytes(nuevo);cambios+=1
# --- Celdas que ya existían con media cuadra en Soacha: tenían las calles y ninguna casa de ese lado.
borde=[tuple(c) for c in json.loads((D/'celdas_borde.json').read_text())];puestas=0
# Las primeras bodegas de la avenida ya están hechas a mano (autopistaSurDatos.js).
hechas=[sh.Polygon(json.loads(r)).buffer(.3) for r in re.findall(r'29993700\d\d:(\[\[.*?\]\])[,\n}]',(dist/'autopistaSurDatos.js').read_text())]
with tempfile.TemporaryDirectory() as tmp:
    S.dest=pathlib.Path(tmp)
    for n,k in enumerate(borde):
        S.ids[k]=8000+len(lista)+n;f=dest/(nombre(*k)+'.bin');crudo=f.read_bytes();d=json.loads(gzip.decompress(crudo))
        d[1]=[e for e in d[1] if (e[0]-2200000000)//4096!=S.ids[k]]
        previos=[sh.Polygon(np.array(e[3])/10).buffer(0) for e in d[1]]+hechas;hay=sh.STRtree(previos)
        libre=[(h,p) for h,r in edificios.get(nombre(*k),[]) if (p:=sh.Polygon(np.array(r)/10).buffer(0)).geom_type=='Polygon' and unary_union([previos[q] for q in hay.query(p)]).intersection(p).area<.12*p.area]
        # Las calles de la celda, con el ancho que ya tienen.
        calles=[({'highway':'service' if v[0]==220 else 'residential','lanes':str(round((v[0]-44)/158)),'name':v[2]},[(x/10,z/10) for x,z in v[3]]) for a in (-1,0,1) for b in (-1,0,1) if (dest/(nombre(k[0]+a,k[1]+b)+'.bin')).exists() for v in (d if a==b==0 else leer(dest/(nombre(k[0]+a,k[1]+b)+'.bin')))[0]]
        S.datos=lambda dir,_:calles if dir=='red' else [(h,sh.to_wkb(p.difference(unary_union([previos[q] for q in hay.query(p)])))) for h,p in libre]
        S.sector(k);mios=leer(S.dest/(nombre(*k)+'.bin'))[1];d[1]+=mios;puestas+=len(mios)
        if json.loads(gzip.decompress(crudo))!=d:f.write_bytes(compactar(d,9));cambios+=1
print('Borde',len(borde),'celdas con',puestas,'edificios más')
print('Celdas',len(lista),'cambiadas',cambios,dict(zip('vias edificios zonas arboles bordillos nodos'.split(),map(int,cuenta))),'huellas de OSM',de_osm,'con piso de pasto',len(rurales))
# --- Frentes. sectores.py sólo mira la calle más cercana a cada muro: en una esquina, o con un sendero de por medio, la avenida
# quedaba frente a un muro ciego. Aquí cada casa abre también hacia la calle más importante que tiene a la vista.
hojas={};mias=lambda e:8000<=(e[0]-2200000000)//4096<8000+len(lista)+len(borde)
def hoja(i,j):
    if (i,j) not in hojas:hojas[i,j]=leer(f) if (f:=dest/(nombre(i,j)+'.bin')).exists() else [[],[]]
    return hojas[i,j]
abiertos=0
for i,j in lista+borde:
    cerca=[hoja(i+a,j+b) for a in (-1,0,1) for b in (-1,0,1)];d=hoja(i,j);antes=json.dumps(d[1])
    calles=[v for c in cerca for v in c[0] if len(v)<7 and len(v[3])>1];ejes=[sh.LineString(np.array(v[3])/10) for v in calles]
    if not ejes:continue
    arbol=sh.STRtree(ejes);muros=[sh.Polygon(np.array(e[3])/10).buffer(0) for c in cerca for e in c[1]];tapan=sh.STRtree(muros)
    for e in d[1]:
        if not mias(e) or e[2]==6:continue
        r=np.array(e[3])/10;ve=[]
        # Una fila corta de conjunto no lleva frente propio: así casasConjuntos.js la viste entera, por sus dos lados.
        if e[1]==3 and 190<sh.Polygon(r).area<=420:e[4]=[];continue
        for n,(a,b) in enumerate(zip(r,np.roll(r,-1,0))):
            largo=np.hypot(*(b-a))
            if largo<2.4:continue
            m=(a+b)/2
            for h in arbol.query(sh.Point(m),predicate='dwithin',distance=26):
                s=np.array(sh.shortest_line(sh.Point(m),ejes[h]).coords[1]);u=s-m;L=np.hypot(*u)
                if L<.5 or (b-a)[1]*u[0]-(b-a)[0]*u[1]<=.7*largo*L:continue
                rayo=sh.LineString([m+u/L*.4,s])
                if not any(muros[o].intersects(rayo) for o in tapan.query(rayo)):ve.append((calles[h][1],calles[h][0],n))
        if ve and not any(n in e[4] for c,w,n in ve if (c,w)==max(ve)[:2]):
            e[4]=sorted(set(e[4])|{n for c,w,n in ve if (c,w)==max(ve)[:2]});abiertos+=1
    if json.dumps(d[1])!=antes:(dest/(nombre(i,j)+'.bin')).write_bytes(compactar(d,9))
print('Casas que ahora abren a su calle principal',abiertos)
# --- Tablas de urbana.js
def tabla(c):
    filas={}
    for x,z in sorted(c):
        a=filas.setdefault(x,[])
        if a and a[-1]+1==z:a[-1]=z
        else:a.extend([z,z])
    return json.dumps(filas,separators=(',',':'))
numeros=lambda dir:{tuple(map(int,p.stem.split('_'))) for p in dir.glob('*_*.bin')}
u=(dist/'urbana.js').read_text()
u=re.sub(r'const ciudad=.*',lambda m:'const ciudad='+tabla(numeros(dest)),u,count=1)
u=re.sub(r'const terreno=.*',lambda m:'const terreno='+tabla(numeros(dest/'mdt')),u,count=1)
ya={(int(i),j) for i,r in json.loads(re.search(r'const rural=(.*)',u)[1]).items() for a,b in zip(r[::2],r[1::2]) for j in range(a,b+1)}
u=re.sub(r'const rural=.*',lambda m:'const rural='+tabla(ya-set(lista)|rurales),u,count=1)
(dist/'urbana.js').write_text(u)
# --- Pasos elevados y losa de TransMilenio
paginas={}
def cota(x,z):
    # El spline de dist/relieve.js.
    u,v=round(x/768),round((z+115)/768)
    if (u,v) not in paginas:
        f=next(p for p in (dist/'ciudad/mdt'/f'{u}_{v}.bin',dest/'mdt'/f'{u}_{v}.bin') if p.exists())
        paginas[u,v]=np.frombuffer(gzip.decompress(f.read_bytes()),'<i2').reshape(103,103).cumsum(0).cumsum(1)/40
    X=x/8+51-u*96;Z=(z+115)/8+51-v*96;i,j=int(X),int(Z);m=lambda t:np.array([(1-t)**3,3*t**3-6*t*t+4,-3*t**3+3*t*t+3*t+1,t**3])/6
    return float(m(Z-j)@paginas[u,v][j-1:j+3,i-1:i+3]@m(X-i))
ALTO=6.05;PENDIENTE=.07;REDONDO=14
def seguir(pts):
    """La misma avenida después del puente, para que la rampa quepa."""
    p=pts[-1];u=np.subtract(p,pts[-2]);u=u/np.hypot(*u);mejor=(.6,None)
    for t,l in puentes_y_mas:
        for r in (l,l[::-1]):
            if r[0]==p and r[1]!=pts[-2]:
                v=np.subtract(r[1],p);c=float(u@v/np.hypot(*v))
                if c>mejor[0]:mejor=(c,r)
    return pts+mejor[1][1:] if mejor[1] else pts
puentes_y_mas=[(t,r) for t,r in lineas if t.get('name') in PASOS and 'highway' in t]
tab=[]
for t,l in puentes:
    a=[tuple(p) for p in l.coords];b=seguir(seguir(a)[::-1])[::-1];l2=sh.LineString(b);desde=l2.project(sh.Point(a[0]));fin=l2.project(sh.Point(a[-1]))
    cruces=[];bajo=[]
    for o,r in lineas:
        if o.get('highway','').removesuffix('_link') not in ('trunk','primary','secondary') and o.get('name')!='TransMilenio' or o.get('name') in PASOS or o.get('layer','').startswith('-'):continue
        for q in S.partes(l.intersection(sh.LineString(r)),'Point'):
            # Las que sólo empalman en la punta no pasan por debajo.
            if min(l.project(q),l.length-l.project(q))>3:cruces.append(l2.project(q));bajo.append(cota(q.x,q.y))
    alto=max(bajo)+ALTO;s0,s1=min(cruces)-6,max(cruces)+6
    # Cada rampa mide lo que pida el desnivel de su lado.
    for _ in range(9):
        s0,s1=(max(0,min(l2.length,c+g*((alto-cota(*l2.interpolate(e).coords[0]))/PENDIENTE+REDONDO))) for c,g,e in ((min(cruces)-6,-1,s0),(max(cruces)+6,1,s1)))
    l3=substring(l2,s0,s1);n=math.ceil(l3.length/3.8);q=[];r0,r1=min(cruces)-6-s0,s1-max(cruces)-6
    ini,ter=cota(*l3.coords[0]),cota(*l3.coords[-1])
    def rampa(d,L):
        # Recta con las dos puntas redondeadas.
        k=1/(L-REDONDO);return k*d*d/(2*REDONDO) if d<REDONDO else 1-k*(L-d)**2/(2*REDONDO) if d>L-REDONDO else k*(d-REDONDO/2)
    for k in range(n+1):
        s=l3.length*k/n;p=l3.interpolate(s);u=min(1,rampa(s,r0) if s<r0 else 1);w=min(1,rampa(l3.length-s,r1) if l3.length-s<r1 else 1)
        y=min(ini+(alto-ini)*u,ter+(alto-ter)*w);q.append([round(p.x,2),round(p.y,2),0 if k in (0,n) else round(max(0,y-cota(p.x,p.y)),3)])
    libres=[c-s0 for c in cruces];pilas=[];ultima=-99
    for k in range(2,n-1):
        s=l3.length*k/n
        if q[k][2]>2.4 and s-ultima>=19 and min(abs(s-c) for c in libres)>8.5:pilas.append([k,3]);ultima=s
    ancho=round(min(1060,int(t.get('lanes','2'))*158+44)/100,2)
    tab.append([t['name'],t['name'],int(t.get('lanes','2')),ancho,1,False,True,q,pilas]);print('Paso',t['name'],round(l3.length),'m, sobre el suelo',max(c[2] for c in q),'pilas',len(pilas),'pendiente',round(max(abs((b[2]+cota(*b[:2])-a[2]-cota(*a[:2]))/math.hypot(b[0]-a[0],b[1]-a[1])) for a,b in zip(q,q[1:])),3))
for t,rio,l in aguas:
    n=max(4,math.ceil(l.length/3.6));e=[l.interpolate(k/n,normalized=True) for k in range(n+1)];a,b=cota(e[0].x,e[0].y),cota(e[-1].x,e[-1].y)
    angosta=t['highway'] in ('service','track');carriles=int(t['lanes']) if t.get('lanes','').isdigit() else 1 if angosta else 2;ancho=2.2 if angosta else round(min(1060,carriles*158+44)/100,2)
    q=[[round(p.x,3),round(p.y,3),0 if k in (0,n) else round(max(.06,a+(b-a)*k/n+.05-cota(p.x,p.y)),3),ancho] for k,p in enumerate(e)]
    tab.append(['Puentes sobre agua · '+rio,t.get('name') or 'Vía de servicio',carriles,ancho,1,False,t.get('oneway')=='yes',q,[],'losa',[-1,-1]]);print('Agua',tab[-1][0],tab[-1][1],round(l.length),'m, hasta',max(c[2] for c in q),[round(v) for v in q[0][:2]])
# La losa por donde pasa un recorrido la pone recorridos.py, corrida junto a cada andén, y la de más al norte ya estaba en
# operacionTM.js. Aquí va sólo lo que ningún bus pisa: entra 20 cm en la losa vecina para no dejar un hueco en el empalme.
# Lo que nunca se aparta un carril de esas losas es el mismo carril, corrido frente a una estación.
def ejes_de(archivo,nombre):
    v=json.loads(re.search(nombre+r' ?= ?(\[.*?\n\])',(dist/archivo).read_text(),re.S)[1])
    return [sh.LineString(q[0]) for q in v if any(x<-8600 and z>14400 for x,z in q[0])]
puesta=unary_union(ejes_de('recorridosTM.js','calzadasFaltantes')+ejes_de('operacionTM.js','calzadasDistritales'))
aparta=lambda g:max(g.interpolate(s).distance(puesta) for s in np.arange(0,g.length+.5,.5))
losa=[[[[round(x,2),round(z,2)] for x,z in g.simplify(.05).coords],1] for t,r in lineas if t.get('name')=='TransMilenio' and t.get('highway')=='service' and not t.get('layer','').startswith('-') for g in S.partes(sh.LineString(r).difference(puesta.buffer(1.5)),'LineString') if g.length>1 and aparta(g)>3.4]
W=lambda o:'[\n'+',\n'.join(json.dumps(v,ensure_ascii=False,separators=(',',':')) for v in o)+'\n]\n'
(dist/'soachaVial.js').write_text('// Generado por source/soacha/celdas.py. © colaboradores de OpenStreetMap (ODbL).\n// Pasos elevados sobre la Autopista Sur, como en tableros.js, y losa de TransMilenio, como calzadasFaltantes en recorridosTM.js.\nexport const tablerosSoacha='+W(tab)+'export const calzadasSoacha='+W(losa))

# --- Nombres en el mapa: barrios de OSM y centros comerciales, con su llegada en la calle más cercana, como en urbana/atlas.py.
at=leer(dest/'atlas.bin');antes=json.dumps(at[2]);dentro={k for k in lista}
at[2]=[a for a in at[2] if celda(a[2],a[3]) not in dentro]
tramos=[(v[2],sh.LineString(np.array(v[3])/10)) for k in lista for v in hoja(*k)[0] if len(v)<7 and v[2] not in ('Conector','Vía de servicio','Autopista Sur')]
tramos=[(n,l) for n,l in tramos if l.length>9];indice=sh.STRtree([l for _,l in tramos])
lugares=[(t['name'],*r[0]) for t,r in nodos if t.get('place') in ('neighbourhood','quarter') and t.get('name')]+[('San Mateo',-9940,16560),('Ventura Terreros',-9660,16098),('Gran Plaza Soacha',-10480,16552),('Mercurio',-10322,16455),('Unisur',-10440,16866)]
for nom,x,z in lugares:
    q=sh.Point(x,z)
    if celda(x,z) not in dentro or any(a[0]==nom for a in at[2]):continue
    for n in sorted(indice.query(q,predicate='dwithin',distance=175),key=lambda n:(tramos[n][1].distance(q)+12*(tramos[n][0]=='Vía local'),n)):
        l=tramos[n][1];c=max(4,min(l.length-4,l.project(q)));e=l.interpolate(c)
        if not all(celda(e.x+u,e.y+v) in dentro for u in (-10,10) for v in (-10,10)):continue
        a,b=l.interpolate(c-2),l.interpolate(c+2);at[2].append([nom,tramos[n][0],round(e.x,1),round(e.y,1),round(math.atan2(b.x-a.x,a.y-b.y),3),.105]);break
if json.dumps(at[2])!=antes:(dest/'atlas.bin').write_bytes(compactar(at,9))
print('Nombres en el mapa',sum(celda(a[2],a[3]) in dentro for a in at[2]))
