"""Conjuntos cerrados de los alrededores de Colina Campestre que seguían sueltos sobre la losa: Mazurén, Cantalejo, Gilmar, Britalia,
Gratamira, Iberia, La Sultana, Provenza, Niza IX, Santa Coloma y Cedritos. Escribe dist/colinaConjuntosDatos.js con el tipo de cada
bloque, el cierre y la portería de cada conjunto, sus pasillos, bahías, prado y árboles. Mismas piezas de dist/colina.js.
  uv run -q --with shapely,numpy python -I source/colinaConjuntos/datos.py      (idempotente, cerca de un minuto)
lotes.json: linderos, puertas y pasillos de OpenStreetMap (ODbL) y, por conjunto, cuánto verde y qué color de cubierta se ve en la
aérea. copas.json: copas vistas en la aérea. muros.json: rejas y muros que ya había, para no repetirlos."""
import json,math,os,sys,re,zlib
A=os.path.dirname(os.path.abspath(__file__));sys.path[:0]=[A,os.path.join(A,'..','casas')]
from celdas import abrir
from shapely.geometry import Polygon,LineString,Point,MultiPolygon,box
from shapely.ops import unary_union,substring
from shapely.strtree import STRtree
from shapely.prepared import prep
from shapely import make_valid
leer=lambda f:json.load(open(os.path.join(A,f)))
MIAS=set(leer('celdas.json'));SALIDA=os.path.join(A,'..','..','dist','colinaConjuntosDatos.js')
celda=lambda x,z:f'{math.floor((x+128)/256)}_{math.floor((z+243)/256)}'
R=lambda v:round(v,1);dm=lambda r:[round(v*10) for p in r for v in p]
CEL=sorted({f'{i+a}_{j+b}' for c in MIAS for i,j in [map(int,c.split('_'))] for a in(-1,0,1) for b in(-1,0,1)})
D={c:d for c in CEL if (d:=abrir(c))}
pred={};donde={}
for c,d in D.items():
    for e in d[1]:pred[e[0]]=e;donde[e[0]]=c
P={k:q for k,e in pred.items() if (q:=Polygon([(x/10,z/10) for x,z in e[3]]).buffer(0)).area>1}
P={k:max(q.geoms,key=lambda g:g.area) if isinstance(q,MultiPolygon) else q for k,q in P.items()}
llaves=list(P);AP=STRtree([P[k] for k in llaves])
cerca_de=lambda g:[llaves[i] for i in AP.query(g)]
# Vías: [línea, medio ancho, ¿pública?]
V=[(LineString([(x/10,z/10) for x,z in v[3]]),v[0]/100,not v[2].startswith(('Vía','Conector'))) for d in D.values() for v in d[0] if len(v[3])>1]
AV=STRtree([v[0] for v in V])
SEND=[LineString([(x/10,z/10) for x,z in z_[1]]) for d in D.values() for z_ in d[2] if z_[0] in(6,7,8) and len(z_[1])>1];AS=STRtree(SEND)
MUROS=[LineString(m) for m in leer('muros.json')];AM=STRtree(MUROS)
LEJOS=box(1e6,1e6,1e6+1,1e6+1) # para restar cuando no hay nada cerca
def poli(g):return [q for q in (getattr(g,'geoms',[g])) if q.geom_type=='Polygon']
def lineas(g):return [q for q in (getattr(g,'geoms',[g])) if q.geom_type=='LineString']
L=leer('lotes.json')
G={}
for k,o in L.items():
    q=make_valid(Polygon(o['p']));q=max(poli(q),key=lambda g:g.area) if poli(q) else None
    if q is not None and q.area>500:G[k]=q
# Dos linderos encimados: queda el pequeño, y el grande sólo si es claramente otro.
ord_=sorted(G,key=lambda k:G[k].area);fuera=set()
for i,k in enumerate(ord_):
    for j in ord_[i+1:]:
        if j not in fuera and G[k].intersects(G[j]) and G[k].intersection(G[j]).area>.6*G[k].area:fuera.add(k if G[k].area<.5*G[j].area else j)
for k in fuera:G.pop(k,None)
# ---------- Tipos ----------
def tono(t):
    r,g,b=t;m=max(t);s=(m-min(t))/m if m else 0
    if s>.17 and r==m and g<r*.9:return 'rojo'
    if s>.14 and b==m:return 'azul'
    if s>.1 and g==m:return 'verde'
    return 'claro' if m>.72 else 'gris'
familia=lambda n:re.sub(r'\b([IVX]+|\d+[A-Z]?|[A-D]|Etapa|Sector|Agrupación|Conjunto|Residencial|y)\b','',n).strip(' -').lower()
# Lo visto en la calle (ene a nov 2025): San Lucas y San Esteban en blanco y rojo, Nilo y Portus en ladrillo café, Del Monte y los
# Portales en ladrillo liso, Quintas de Santa María de culata, Hacienda Iberia con frente gris y Santa Coloma en crema y teja.
VISTO=[('lucas','san lucas|san esteban|santa inés'),('nilo','nilo|portus|azimut|vintage|mediterraneo|balcones del carmel'),('monte','del monte|portales|bacat|santo domingo'),('quintas','quintas de santa|santa maría del campo|caminos de'),('iberia','hacienda iberia|plazuela de iberia'),('coloma','santa coloma'),('nizaix','niza ix'),('naranja','sotavento|gilmar|picasso|monet')]
ALTOS=['naranja','crema','nilo','balcon','aleta','franja'];MEDIOS=['monte','corrido','salido','franja','caja','pares'];BAJOS=['quintas','villa','antepecho']
def tipo(k,n,pisos):
    f=familia(n) or k;h=zlib.crc32(f.encode())
    for t,e in VISTO:
        if re.search(e,f) or re.search(e,n.lower()):
            if t in('quintas','iberia','coloma') and pisos>4:break
            return t
    l=ALTOS if pisos>8 else MEDIOS if pisos>3 else BAJOS;return l[h//7%len(l)]
CIERRES=['setonegra','negra','cj_plinto','cj_pilares','verdegris','setoalto','cj_plinto','cj_gris']
def cierre(k,n,f=None):
    f=familia(n) or k
    if 'santa coloma' in f:return 'cj_tapia'
    if re.search('san lucas|san esteban',f):return 'cj_gris'
    if re.search('iberia',f):return 'setoalto'
    if re.search('del monte|portales|nilo|portus|azimut',f):return 'cj_plinto'
    return CIERRES[zlib.crc32(f.encode())%len(CIERRES)]
def codigos(r,propio):
    """Lado -> 0 tapado por otro edificio, 1 libre, 2 a menos de 40 m de una calle y sin nada delante."""
    n=len(r);o=[];g=P[propio];ot=[P[j] for j in cerca_de(g.buffer(42)) if j!=propio];AO=STRtree(ot) if ot else None
    ca=[V[i] for i in AV.query(g.buffer(52)) if V[i][2]]
    toca=lambda q:AO is not None and any(ot[i].intersects(q) for i in AO.query(q))
    for i in range(n):
        (x,z),(X,Z)=r[i],r[(i+1)%n];l=math.hypot(X-x,Z-z)
        if l<.8:o.append(0);continue
        u,v=(X-x)/l,(Z-z)/l
        if sum(toca(Point(x+u*l*t+v*.7,z+v*l*t-u*.7)) for t in(.2,.5,.8))>1:o.append(0);continue
        ve=0
        for t in(.15,.5,.85):
            a=(x+u*l*t+v*.7,z+v*l*t-u*.7);ray=LineString([a,(a[0]+v*40,a[1]-u*40)]);dd=[ray.intersection(c).distance(Point(a)) for c,_,_ in ca if ray.intersects(c)]
            if dd and not toca(LineString([a,(a[0]+v*min(dd),a[1]-u*min(dd))])):ve+=1
        o.append(2 if ve>1 else 1)
    return o
AJENOS=set(leer('ajenos.json'));CASA=set(leer('casas.json')) # con módulo propio, y casas que viste casasPopulares.js
PISOS={};torres={};casetas={};pinta={};viviendas={}
def bloque(i,ti,t):
    pisos=PISOS.get(i,pred[i][1]);a=P[i].area
    g0=[(x/10,z/10) for x,z in pred[i][3]]
    if len(g0)>2 and g0[0]==g0[-1]:g0=g0[:-1]
    s=sum(p[0]*q[1]-q[0]*p[1] for p,q in zip(g0,g0[1:]+g0[:1]));giro=s<0;r=g0[::-1] if giro else g0
    cod=codigos(r,i)
    # Contorno grueso para lejos: los vértices que quedan al simplificar.
    sim={(R(x),R(z)) for x,z in P[i].simplify(1.4).exterior.coords};gr=[j for j,p in enumerate(r) if (R(p[0]),R(p[1])) in sim]
    if len(gr)<3:gr=list(range(len(r)))
    techa={'rojo':1,'verde':2,'azul':3}.get(t,0) if pisos<=4 and ti!='salon' and a>60 else 0
    torres.setdefault(donde[i],{})[i]=[ti,pisos,techa,''.join(map(str,cod)),gr]
for k,g in sorted(G.items()):
    o=L[k];ids=[i for i in cerca_de(g) if g.contains(P[i].representative_point()) and donde[i] in MIAS and i not in AJENOS]
    if not ids:continue
    alto=max(pred[i][1] for i in ids);tt=[tono(t) for t in o['techos'].values()];techo=o.get('techo') or (max(set(tt),key=tt.count) if tt else 'gris')
    grandes=sum(P[i].area>75 and pred[i][1]>=.6*alto for i in ids)
    for i in ids:
        pisos,a=pred[i][1],P[i].area
        # Portería, salón o cuarto de basuras con los pisos de su torre.
        if pisos>=4 and a<75 and grandes and 'san lucas' not in familia(o['n']):
            pisos=1;casetas.setdefault(donde[i],[]).append(i)
        # Los colegios y el seminario van enteros con su tipo; en los conjuntos, las casas bajas las viste casasPopulares.js.
        if i in CASA and 'tipo' not in o:
            if not(pisos>=5 and a>150):continue
        PISOS[i]=pisos
        bloque(i,'salon' if a<75 and pisos<3 or pisos==1 else o.get('tipo') or tipo(k,o['n'],pisos),tono(o['techos'][str(i)]) if str(i) in o['techos'] else techo)
    if 'tipo' not in o and any(i in CASA and pred[i][1]<5 for i in ids):viviendas[k]=[{'rojo':1,'verde':2,'azul':3,'claro':4}.get(techo,0),[round(v) for p in g.simplify(.6).exterior.coords[:-1] for v in p]]
# Torres de apartamentos fuera de un lindero del mapa, casi todas de Caobos y Cedritos, y casetas con los pisos de su torre.
for i in leer('sueltos.json'):
    if i not in AJENOS and not any(i in t for t in torres.values()):bloque(i,tipo(str(i//7),'',pred[i][1]),'gris')
for i in (2213500420,2213500421,2213500422,2213500423,2212574723,2212574725,2212578832,2211092008,2214397470,2213484049,2213033478,2213033479,2211108380,2210600456,2210600458):casetas.setdefault(donde[i],[]).append(i)
# ---------- Tejados de las hileras ----------
import numpy as np
from shapely import contains_xy
def rectangulos(g,ang,cuantos,minimo=22):
    c,s=math.cos(-ang),math.sin(-ang);q=Polygon([(x*c-z*s,x*s+z*c) for x,z in g.exterior.coords]).buffer(0);x0,z0,x1,z1=q.bounds;p=.5
    X,Y=np.meshgrid(np.arange(x0+p/2,x1,p),np.arange(z0+p/2,z1,p));M=contains_xy(q.buffer(.2),X,Y);o=[]
    for _ in range(cuantos):
        al=np.zeros(M.shape[1],int);mejor=(0,)
        for j in range(M.shape[0]):
            al=np.where(M[j],al+1,0);pila=[]
            for i in range(len(al)+1):
                h=al[i] if i<len(al) else 0;ini=i
                while pila and pila[-1][1]>=h:
                    ini,H=pila.pop();a=(i-ini)*H
                    if a>mejor[0] and min(i-ini,H)*p>=3:mejor=(a,ini,j-H+1,i-ini,H)
                pila.append((ini,h))
        if mejor[0]*p*p<minimo:break
        _,i,j,w,h=mejor;M[j:j+h,i:i+w]=False;o.append((x0+i*p,z0+j*p,w*p,h*p))
    c,s=math.cos(ang),math.sin(ang)
    return [[R((a+w/2)*c-(b+h/2)*s),R((a+w/2)*s+(b+h/2)*c),round(c,3),round(s,3),R(w/2),R(h/2)] for a,b,w,h in o]
for c in torres.values():
    for i,q in c.items():
        if q[2]:
            r=list(P[i].simplify(1.5).exterior.coords);a,b=max(zip(r,r[1:]),key=lambda e:math.dist(*e));t=rectangulos(P[i],math.atan2(b[1]-a[1],b[0]-a[0]),9 if P[i].area>2000 else 4)
            if t:q.append(t)
            else:q[2]=0
# ---------- Cierres, porterías, pasillos ----------
CAN=[Polygon([(x/10,z/10) for x,z in q[1]]).buffer(0) for d in D.values() for q in d[2] if q[0]==4 and len(q[1])>2];ACA=STRtree(CAN)
PASOS=[];C={};POR={};asf={};ado={};pra={};cupos=[];hecho=[];SUELOS=[];resumen=[0,0,0]
def pisar(dest,g,minimo):
    pz=[q for q in poli(g) if q.area>=minimo]
    while pz:
        h=pz.pop();x0,z0,x1,z1=h.bounds;cx=[math.floor((v+128)/256) for v in(x0+.01,x1-.01)];cz=[math.floor((v+243)/256) for v in(z0+.01,z1-.01)]
        if cx[0]!=cx[1]:co=('x',cx[1]*256-128)
        elif cz[0]!=cz[1]:co=('z',cz[1]*256-243)
        elif h.interiors:co=('x',Polygon(h.interiors[0]).centroid.x)
        else:
            r=list(h.simplify(.25).exterior.coords)[:-1];c=celda(*h.representative_point().coords[0])
            if len(r)>2 and c in MIAS:dest.setdefault(c,[]).append(dm(r))
            continue
        for l in(-1,1):
            m=(Polygon([(co[1],-2e4),(co[1],2e4),(co[1]+l*2e4,2e4),(co[1]+l*2e4,-2e4)]) if co[0]=='x' else Polygon([(-2e4,co[1]),(2e4,co[1]),(2e4,co[1]+l*2e4),(-2e4,co[1]+l*2e4)]))
            pz+=[e for e in poli(h.intersection(m)) if e.area>2]
for k,g in sorted(G.items(),key=lambda q:-q[1].area):
    o=L[k];z=g.buffer(14);casas=[P[i] for i in cerca_de(z)];vi=[V[i] for i in AV.query(z)]
    pub=unary_union([l.buffer(w) for l,w,p in vi if p]) if any(p for *_,p in vi) else LEJOS;srv=unary_union([l.buffer(w+.5) for l,w,p in vi if not p]) if any(not p for *_,p in vi) else LEJOS
    todo=unary_union(casas) if casas else LEJOS;sen=unary_union([SEND[i].buffer(1.5) for i in AS.query(z)]) if len(AS.query(z)) else LEJOS;previos=unary_union([MUROS[i].buffer(2) for i in AM.query(z)]+[h.buffer(1.6) for h in hecho if h.intersects(z)]) if len(AM.query(z)) or hecho else LEJOS
    canchas=unary_union([CAN[i].buffer(.4) for i in ACA.query(z)]) if len(ACA.query(z)) else LEJOS
    pro=unary_union([pub.buffer(2.95),todo.buffer(.4),sen,previos]);est=o.get('cierre') or cierre(k,o['n'])
    h=g.buffer(-.3).difference(pub.buffer(3));h=max(poli(h),key=lambda q:q.area,default=None)
    if h is None or h.area<300:continue
    b=h.exterior.difference(pro);nuevo=[t for t in lineas(b) if t.length>2.5]
    if len(nuevo)>1 and math.dist(nuevo[0].coords[0],nuevo[-1].coords[-1])<.1:nuevo=[LineString([*nuevo[-1].coords,*nuevo[0].coords[1:]]),*nuevo[1:-1]]
    if not nuevo:continue
    pas=[LineString(p) for p in o['pasillos'] if len(p)>1];borde=g.exterior
    pt=[Point(p[:2]) for p in o['puertas'] if p[2]] or [Point(p[:2]) for p in o['puertas']]
    cr=pt or [q for l in pas+[v[0] for v in vi if not v[2]] if l.intersects(borde) for e in [l.intersection(borde)] for q in getattr(e,'geoms',[e]) if q.geom_type=='Point']
    mejor=None;chico=None
    for t in nuevo:
        if t.length<6:continue
        for s in range(3,int(t.length)-2):
            p=t.interpolate(s);d=pub.distance(p);c=min((p.distance(q) for q in cr),default=30)
            if d>14:continue
            q0,q1=t.interpolate(max(0,s-3.6)),t.interpolate(min(t.length,s+3.6));w0=q0.distance(q1)
            if w0<4:continue
            u,w=(q1.x-q0.x)/w0,(q1.y-q0.y)/w0
            if not g.contains(Point(p.x-w*1.5,p.y+u*1.5)):u,w=-u,-w
            Q=lambda a,e:Point(p.x+u*a-w*e,p.y+w*a+u*e);v=d+min(c,30)*.6
            if todo.distance(LineString([Q(0,-1.5),Q(0,5)]))<1.1:continue
            if chico is None or v<chico[0]:chico=(v,t,s,p)
            if s<5 or s>t.length-5 or w0<7:continue
            for caseta in(1,0):
                pisa=[Q(a,e) for a,e in((-6,.3),(-4,.3),(3.1,0),(-3.1,0),(0,4),*(((6.3,1.3),(6.3,3.9),(3.7,2.6),(5,2.6)) if caseta else ()))]
                if any(pub.distance(q)<2.4 for q in pisa) or any(todo.distance(q)<.45 for q in pisa) or any(sen.contains(q) for q in pisa):continue
                n=v+(0 if caseta else 7)
                if mejor is None or n<mejor[0]:mejor=(n,t,s,p,caseta,u,w)
                break
    corte=None
    if mejor:corte=(mejor[1],mejor[2],3.1);c=celda(mejor[3].x,mejor[3].y);resumen[0]+=1
    elif chico:corte=(chico[1],chico[2],1.7);resumen[1]+=1
    if mejor and c in MIAS:POR.setdefault(c,[]).append([est,R(mejor[3].x),R(mejor[3].y),round(mejor[5],3),round(mejor[6],3),mejor[4]])
    if mejor:PASOS.append((mejor[3].x,mejor[3].y,mejor[5],mejor[6],3.05))
    elif chico:
        a,e=chico[1].interpolate(max(0,chico[2]-1)),chico[1].interpolate(chico[2]+1);w=a.distance(e) or 1;u,v=(e.x-a.x)/w,(e.y-a.y)/w
        if not g.contains(Point(chico[3].x-v*1.5,chico[3].y+u*1.5)):u,v=-u,-v
        PASOS.append((chico[3].x,chico[3].y,u,v,1.6))
    puesto=[]
    for t in nuevo:
        tr=[t]
        if corte and t is corte[0]:tr=[substring(t,0,corte[1]-corte[2]),substring(t,corte[1]+corte[2],t.length)]
        for q in tr:
            if q.length<1.2 or q.geom_type!='LineString':continue
            q=q.simplify(.2);r=list(q.coords);puesto.append(q);(x,z),(X,Z)=r[0],r[1];l=math.dist(r[0],r[1]);m=Point((x+X)/2-(Z-z)/l*.8,(z+Z)/2+(X-x)/l*.8)
            if not g.contains(m):r=r[::-1]
            for a,c in zip(r,r[1:]):
                l=math.dist(a,c);n=max(1,math.ceil(l/60))
                for e in range(n):
                    p,w=[(a[0]+(c[0]-a[0])*(e+f)/n,a[1]+(c[1]-a[1])*(e+f)/n) for f in(0,1)]
                    if l>.5 and (cc:=celda((p[0]+w[0])/2,(p[1]+w[1])/2)) in MIAS:C.setdefault(cc,{}).setdefault(est,[]).extend(dm([p,w]))
    hecho+=puesto;resumen[2]+=1
    # Pasillos de asfalto y carros a los lados donde quepan.
    ll=[e for l in pas if l.intersects(g) for e in lineas(l.intersection(g))]
    via=unary_union([l.buffer(2.8,cap_style=2) for l in ll]) if ll else LEJOS;pt=via.union(srv);libre=prep(g.buffer(-1.2).difference(todo.buffer(.8)).difference(sen));n0=len(cupos);bah=[]
    for s in [] if 'tipo' in o else ll+[e for l,w,p in vi if not p for e in lineas(l.intersection(g))]:
        for a,c in zip(s.coords,list(s.coords)[1:]):
            l=math.dist(a,c)
            if l<5:continue
            u,v=(c[0]-a[0])/l,(c[1]-a[1])/l
            for la in(1,-1):
                for e in range(int(l/2.6)):
                    t=(e+.5)*2.6;q=lambda f,d:(a[0]+u*(t+f)-v*d*la,a[1]+v*(t+f)+u*d*la);ca=Polygon([q(-1.2,3.1),q(1.2,3.1),q(1.2,7.9),q(-1.2,7.9)])
                    if libre.contains(ca) and not pt.intersects(ca.buffer(-.15)) and all(math.dist(q(0,5.4),w[:2])>2.4 for w in bah) and celda(*q(0,5.4)) in MIAS:bah.append([*map(R,q(0,5.4)),round(math.atan2(v*la,u*la),2)])
    tope=60;bah=bah if len(bah)<=tope else [bah[int(e*len(bah)/tope)] for e in range(tope)]
    suelo=Polygon()
    if ll or bah:
        # Bahía de 2,6 por 5: cuadros con lados rectos, para que el contorno salga corto.
        caja=lambda x,z,a:Polygon([(x+math.cos(a)*p-math.sin(a)*q,z+math.sin(a)*p+math.cos(a)*q) for p,q in((-1.5,-2.8),(1.5,-2.8),(1.5,2.6),(-1.5,2.6))])
        suelo=unary_union([via if ll else Polygon(),*[caja(x,z,w).buffer(.05,join_style=2) for x,z,w in bah],*[caja(x,z,w+math.pi).buffer(.05,join_style=2) for x,z,w in bah]]).buffer(.7,join_style=2).buffer(-.7,join_style=2).intersection(g.buffer(-.4)).difference(pub.buffer(2.9)).difference(todo.buffer(-.4)).difference(canchas).simplify(.9);pisar(asf,suelo,25)
    m=max(1,len(bah)//9);cupos+=bah[::m][:10]
    # El prado cubre todo el lote y pasa por debajo de pisos y edificios. Donde la aérea muestra ladrillo o adoquín, encima va ese piso.
    lote=g.buffer(-.25).difference(pub.buffer(2.9)).simplify(.5);pisar(pra,lote,14)
    if o['ladrillo']>.3 and o['verde']<.35 or o['verde']<.1:
        pisar(ado,lote.buffer(-2.6,join_style=2).difference(suelo.buffer(.05)).difference(srv).difference(canchas).difference(unary_union([q for q in casas if q.area>150]).buffer(-.3) if casas else LEJOS).buffer(-.5).buffer(.5,join_style=2).simplify(.8),60)
# Ninguna reja, tampoco la del vecino, tapa una portería ni un paso: se corta lo que cae en su corredor.
for q in PASOS:
    x,z,u,v,w=q;K=Polygon([(x+u*e-v*d,z+v*e+u*d) for e,d in((-w,-2.6),(w,-2.6),(w,5),(-w,5))])
    for c in {celda(x+i,z+j) for i in(-9,0,9) for j in(-9,0,9)}:
        for e,l in C.get(c,{}).items():
            o=[]
            for i in range(0,len(l),4):
                t=LineString([(l[i]/10,l[i+1]/10),(l[i+2]/10,l[i+3]/10)])
                if not t.intersects(K):o+=l[i:i+4];continue
                for r in lineas(t.difference(K)):
                    if r.length>.8:
                        g0=list(r.coords)
                        if (g0[-1][0]-g0[0][0])*(l[i+2]-l[i])+(g0[-1][1]-g0[0][1])*(l[i+3]-l[i+1])<0:g0=g0[::-1]
                        o+=dm([g0[0],g0[-1]])
            C[c][e]=o
C={c:{e:l for e,l in q.items() if l} for c,q in C.items()}
# ---------- Árboles ----------
viejos=[(a[0]/10,a[1]/10) for d in D.values() for a in d[3]];AR={};lin=[];TOPE=leer('tope.json')
for c in C.values():
    for v in c.values():lin+=[LineString([(v[i]/10,v[i+1]/10),(v[i+2]/10,v[i+3]/10)]) for i in range(0,len(v),4)]
AL=STRtree(lin);suelos=[Polygon([(r[i]/10,r[i+1]/10) for i in range(0,len(r),2)]).buffer(0) for l in asf.values() for r in l];AU=STRtree(suelos);pq=[(q[1],q[2]) for l in POR.values() for q in l]
can=[Polygon([(x/10,z/10) for x,z in q[1]]).buffer(1) for d in D.values() for q in d[2] if q[0]==4 and len(q[1])>2];AC=STRtree(can);malla={}
cl=lambda x,z:(int(x//6),int(z//6))
for p in viejos:malla.setdefault(cl(*p),[]).append(p)
GS=list(G.values());AG=STRtree(GS);n=0
for x,z,alto,t in leer('copas.json'):
    p=Point(x,z);c=celda(x,z)
    if c not in MIAS or len(AR.get(c,[]))>=TOPE.get(c,60) or not any(GS[i].contains(p) for i in AG.query(p)):continue
    if any(V[i][0].distance(p)<V[i][1]+.9 for i in AV.query(p.buffer(12))) or any(P[i].distance(p)<1.9 for i in cerca_de(p.buffer(2))) or any(lin[i].distance(p)<.9 for i in AL.query(p.buffer(1))) or any(suelos[i].intersects(p.buffer(.5)) for i in AU.query(p.buffer(1))) or any(can[i].contains(p) for i in AC.query(p)) or any(math.dist((x,z),q)<5.5 for q in pq):continue
    i,j=cl(x,z)
    if any(math.dist((x,z),q)<4.6 for a in(-1,0,1) for b in(-1,0,1) for q in malla.get((i+a,j+b),[])):continue
    malla.setdefault((i,j),[]).append((x,z));AR.setdefault(c,[]).append([R(x),R(z),alto,t,1+int(abs(x*7+z*13))%3]);n+=1
J=lambda o:json.dumps(o,separators=(',',':'),ensure_ascii=False).replace('.0,',',').replace('.0]',']')
# Anillos en texto: el primer punto en decímetros y los demás como diferencia con el anterior; una barra separa los anillos.
def hilo(l):
    o=[]
    for r in l:
        x=z=0;p=[]
        for i in range(0,len(r),2):p+=[r[i]-x,r[i+1]-z];x,z=r[i],r[i+1]
        o.append(' '.join(map(str,p)))
    return '/'.join(o)
hilos=lambda d:{c:hilo(l) for c,l in sorted(d.items())}
compacta=lambda e:[e[0],e[1],e[2],e[3],e[4] if len(e[4])<len(e[3]) else 0,*e[5:]]
open(SALIDA,'w').write(f"""// Lo escribe source/colinaConjuntos/datos.py: no editar a mano. Linderos, puertas y pasillos: © colaboradores de OpenStreetMap
// (ODbL). Huellas: Catastro (CC BY 4.0).
// celda -> predio -> [tipo, pisos, cubierta: 0 plana, 1 teja, 2 verde, 3 azul, lados de su huella: 0 tapado, 1 libre, 2 a la calle,
// vértices del contorno grueso o 0 si van todos, tejados]
export const torres={J({c:{i:compacta(e) for i,e in t.items()} for c,t in sorted(torres.items())})}
// Porterías y salones que traían los pisos de su torre: van de uno.
export const casetas={J(sorted(i for l in casetas.values() for i in l))}
// Todo lo que va como texto son enteros en decímetros: el primer punto y las diferencias con el anterior; una barra separa anillos.
// celda -> cierre -> puntos de a dos por tramo; el conjunto queda a la izquierda.
export const cierres={J({c:{e:hilo([v]) for e,v in q.items()} for c,q in sorted(C.items())})}
// celda -> [cierre, x, z, u, v, caseta]
export const porterias={J(POR)}
// Pisos por celda.
export const asfaltos={J(hilos(asf))}
export const adoquines={J(hilos(ado))}
export const prados={J(hilos(pra))}
// [x, z, rumbo]
export const cupos={J(cupos)}
export const arboles={J(AR)}
""")
open(os.path.join(os.path.dirname(SALIDA),'colinaCasasDatos.js'),'w').write(f"""// Lo escribe source/colinaConjuntos/datos.py: conjuntos de casas que viste casasPopulares.js. Cubierta (0 gris, 1 teja, 2 verde, 3 azul,
// 4 clara) y lindero x,z,x,z… en metros. © colaboradores de OpenStreetMap (ODbL).
export const casas={J(list(viviendas.values()))}
""")
json.dump(sorted({donde[i] for k in viviendas for i in cerca_de(G[k]) if G[k].contains(P[i].representative_point()) and i in CASA}),open(os.path.join(A,'celdasCasas.json'),'w'))
import collections
print('conjuntos',len(G),'torres',sum(map(len,torres.values())),collections.Counter(e[0] for t in torres.values() for e in t.values()),'casetas',sum(map(len,casetas.values())),'casas',len(viviendas),'porterías/paso/total',resumen,'cupos',len(cupos),'árboles',n,'peso',os.path.getsize(SALIDA))
