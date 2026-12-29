"""Campo del extremo norte, por celda: potreros, golf, agua, árboles, setos, cercas e invernaderos. Escribe dist/guaymaralNorteDatos.js y los árboles de cada celda.
   node source/guaymaralNorte/relieve_hoy.mjs <cotas.json>       con el relieve ya corregido
   uv run -q --with numpy,scipy,shapely,pillow python source/guaymaralNorte/campo.py <cotas.json>
Los potreros y el golf salen de trazos.py; los árboles, de las copas que se ven en la ortoimagen 2025 (CC BY 4.0) que ya está en
dist/ciudad/orto y, donde no llega, de los bosques de OpenStreetMap (ODbL). Agua, setos e invernaderos, de OpenStreetMap."""
import gzip,json,math,sys,time
from pathlib import Path
A=Path(__file__).resolve().parent;sys.path[:0]=[str(A),str(A.parent/'guaymaralZona')]
from comun import ruta,leer,escribir,celda,mosaico,RAIZ
from trazos import *
import numpy as np
from scipy import ndimage as nd
from shapely.geometry import Polygon,LineString,Point,box
from shapely.ops import unary_union,linemerge,substring
from shapely.strtree import STRtree
from shapely import contains_xy,prepare
J=json.loads((A/'celdas.json').read_text());P=lambda c:tuple(map(int,c.split('_')))
NORTE=[P(c) for c in J['norte']];RIO=[P(c) for c in J['rio']];SUR=[P(c) for c in J['sur']];GOLF=[P(c) for c in J['golf']];NORTE+=GOLF;CELDAS=NORTE+SUR;MIAS=set(CELDAS)
D={c:leer(ruta(*c)) for c in CELDAS};m=lambda r:[(a/10,b/10) for a,b in r]
V={c:leer(ruta(*c)) for c in {(i+a,j+b) for i,j in CELDAS for a in(-1,0,1) for b in(-1,0,1)}-MIAS if ruta(*c)}
def poli(r):
    p=Polygon(r);return p if p.is_valid else p.buffer(0)
caja=lambda c:box(c[0]*256-128,c[1]*256-243,c[0]*256+128,c[1]*256+13);tierra_=unary_union([caja(c) for c in CELDAS]);prepare(tierra_)
# Recorte rectangular de una geometría enorme alrededor de otra: restar toda la zona a cada tramo tardaba minutos.
cerca=lambda G,p,b=30:G.intersection(box(p.bounds[0]-b,p.bounds[1]-b,p.bounds[2]+b,p.bounds[3]+b))
partes=lambda g,t='Polygon':[p for p in getattr(g,'geoms',[g]) if p.geom_type==t]
OSM=json.loads(gzip.decompress((A/'osm.json.gz').read_bytes()));W={e[0]:e[2] for e in OSM}
vias=[(v[0]/100,v[2],LineString(m(v[3]))) for d in[*D.values(),*V.values()] for v in d[0] if len(v[3])>1]
edif=[poli(m(e[3])) for d in[*D.values(),*V.values()] for e in d[1] if len(e[3])>2 and e[0]!=2209498624] # Bima lo dibuja guaymaralSitios.js, con su plaza abierta
canchas=[poli(m(z[1])) for d in[*D.values(),*V.values()] for z in d[2] if z[0] in(4,5) and len(z[1])>2]
calzada=unary_union([l.buffer(w) for w,_,l in vias]);casas=unary_union([p.buffer(.4) for p in edif]);duro=unary_union([p.buffer(.8) for p in canchas])
# --- Invernaderos -----------------------------------------------------------------------------------------------
inver=[]
for _,t,g in OSM:
    if t.get('building')=='greenhouse' and len(g)>3:
        r=poli(g).minimum_rotated_rectangle
        if r.geom_type=='Polygon' and celda(r.centroid.x,r.centroid.y) in MIAS and r.area>200 and r.intersection(casas).area<.35*r.area:inver.append(r)
inver+=[poli(r) for r in INVERNADEROS]
techos=unary_union([r.buffer(1) for r in inver])
# --- Agua -------------------------------------------------------------------------------------------------------
H=json.load(open(sys.argv[1]));gx,gz,n_,m_=H['caja'];C=np.array([np.nan if v is None else v for v in H['q']],float).reshape(m_,n_)/40
def cota(x,z):return nd.map_coordinates(np.nan_to_num(C),[(np.asarray(z)+115)/8-gz,np.asarray(x)/8-gx],order=1,mode='nearest')
redondo=lambda p,r:p.buffer(-r).buffer(2*r).buffer(-r)
lagos=[]
for i,t,g in OSM:
    if t.get('natural')=='water' and t.get('water')!='river' and len(g)>3:
        p=poli(g)
        for q in t.get('huecos',[]):p=p.difference(poli(q))
        if p.area>150 and celda(p.centroid.x,p.centroid.y) in set(NORTE):lagos+=[q.simplify(.7) for q in partes(redondo(p,2.5)) if q.area>100]
for c in NORTE:
    for z in D[c][2]:
        if z[0]==3 and len(z[1])>2:
            p=poli(m(z[1]))
            if p.area>120 and not any(p.intersects(q) for q in lagos) and p.centroid.y>-14600:lagos+=[q.simplify(.7) for q in partes(redondo(p,2)) if q.area>100]
# El río Bogotá, en las celdas del occidente.
lagos+=[q for q in partes(redondo(poli(W[175319061]).intersection(box(-9900,-11900,-9300,-10700)),3).simplify(.8)) if q.area>500]
espejo=unary_union(lagos)
eje=[];tramos_=[W[i] for i in(644313306,1482391561,1482391562,28298900,1342997226,784894448,784894447)]
l=linemerge([LineString([tuple(p) for p in t]) for t in tramos_]);l=max(partes(l,'LineString'),key=lambda q:q.length)
if l.coords[0][1]<l.coords[-1][1]:l=LineString(l.coords[::-1])
l=substring(l,l.project(Point(-5363,-13291)),l.length);s=np.arange(0,l.length,8.);E_=np.array([l.interpolate(v).coords[0] for v in s]);E_=np.stack([nd.gaussian_filter1d(E_[:,k],1.2) for k in(0,1)],1)
T_=np.gradient(E_,axis=0);T_/=np.hypot(*T_.T)[:,None];N_=np.stack([-T_[:,1],T_[:,0]],1)
# El eje de OpenStreetMap va hasta 8 m corrido del cauce que trae el relieve: se lleva al fondo.
def normales(E_):T_=np.gradient(E_,axis=0);T_/=np.hypot(*T_.T)[:,None];return np.stack([-T_[:,1],T_[:,0]],1)
for r_ in(12,6,4):
    d_=np.arange(-r_,r_+1);h_=np.stack([cota(*(E_+N_*d).T)+.01*abs(d) for d in d_]);E_=E_+N_*nd.gaussian_filter1d(nd.median_filter(d_[h_.argmin(0)].astype(float),7,mode='nearest'),2)[:,None]
    N_=normales(E_)
lecho=np.min([cota(*(E_+N_*d).T) for d in(-9,-6,-3,0,3,6,9)],0);nivel=nd.gaussian_filter1d(nd.grey_opening(lecho,13,mode='nearest'),3)+1.05
def orilla(k,s_):
    for d in np.arange(3.2,10.1,.5):
        if cota(*(E_[k:k+1]+N_[k:k+1]*s_*d).T)[0]>nivel[k]+.1:return float(d)+.5
    return 7.
orillas=[nd.gaussian_filter1d(np.array([orilla(k,s_) for k in range(len(E_))]),1) for s_ in(-1,1)]
tapado=cota(*E_.T)>nivel-.2 # terraplén de una vía: por ahí pasa la alcantarilla
canal=[[round(float(v),1) for v in(E_[k,0],E_[k,1],orillas[0][k],orillas[1][k])]+[round(float(nivel[k]),2),int(tapado[k])] for k in range(len(E_))]
espejo=unary_union([espejo,*[LineString([a[:2],b[:2]]).buffer(max(a[2],a[3])+1) for a,b in zip(canal,canal[1:])]])
otras=unary_union([poli(m(z[1])) for d in D.values() for z in d[2] if z[0]==3 and len(z[1])>2]+[LineString(m(z[1])).buffer(3) for d in D.values() for z in d[2] if z[0] in(9,10) and len(z[1])>1])
# --- Pisos: golf encima de cultivos ----------------------------------------------------------------------------------
CALLE,GREEN,ARENA_,ARCILLA,LADRILLO=5,6,7,8,9
linea=lambda q,w:LineString(q).buffer(w).simplify(.8)
capas=[(ARENA_,poli(q).buffer(-2).buffer(4).buffer(-2).simplify(.3)) for q in ARENA]+[(GREEN,Point(p).buffer(10.5+(i*5%4),8)) for i,p in enumerate(GREENS)]
capas+=[(ARCILLA,poli(g).buffer(3,join_style=2)) for _,t,g in OSM if t.get('sport')=='tennis' and len(g)>3 and celda(*poli(g).centroid.coords[0]) in MIAS]
capas+=[(LADRILLO,poli(PARQUEO))]+[({'asfalto':10,'recebo':RECEBO,'tierra':ARADA,'ladrillo':LADRILLO}[t],poli(q_)) for t,q_ in PATIOS]+[(CALLE,linea(q,w)) for w,q in CALLES]+[(OCRE,poli(PRACTICA))]+[(c,poli(q)) for c,q in CULTIVOS]
tenis=[]
for _,t,g in OSM:
    if t.get('sport')=='tennis' and len(g)>3 and celda(*poli(g).centroid.coords[0]) in MIAS:
        r=poli(g).minimum_rotated_rectangle;c=list(r.exterior.coords);a,b_=[math.dist(c[k],c[k+1]) for k in(0,1)];k=0 if a>b_ else 1
        if max(a,b_)<48 and max(a,b_)>18:tenis.append((r.centroid.x,r.centroid.y,math.atan2(c[k+1][1]-c[k][1],c[k+1][0]-c[k][0])))
firme=unary_union([calzada.buffer(1.1),casas,espejo.buffer(.6),otras.buffer(.6),techos]);firmeDura=unary_union([calzada.buffer(.3),casas]);ya=Polygon();pisos=[]
for c,p in capas:
    p=p.difference(cerca(firme if c not in(ARCILLA,LADRILLO,10) else firmeDura,p)).difference(cerca(ya,p))
    if c<5:p=p.difference(cerca(duro,p)).buffer(-1).buffer(1)
    ya=ya.union(p);pisos.append((c,p))
golf=unary_union([p for c,p in pisos if c>=4]);prepare(golf)
# --- Árboles ------------------------------------------------------------------------------------------------------------
X0,Z0,X1,Z1=-9400,-15360,-3900,-8690;E=1.25;azar=np.random.default_rng(27)
R=np.asarray(mosaico(X0,Z0,X1,Z1)).astype(np.float32);g=R[...,1];b=R[...,2];L=.2126*R[...,0]+.7152*g+.0722*b;negro=L<3
loc=nd.uniform_filter(L,49);std=np.sqrt(np.maximum(nd.uniform_filter(L*L,5)-nd.uniform_filter(L,5)**2,0));s=nd.gaussian_filter(L,1.2)
copa=(s<np.minimum(loc*.72,62))&(s>12)&(nd.gaussian_filter(std,2)>7)&(nd.gaussian_filter(g-b,1.5)>4)&~nd.binary_dilation(negro,iterations=30)
copa=nd.binary_closing(nd.binary_opening(copa));lab,n=nd.label(copa);copa=(nd.sum(copa,lab,range(n+1))>=12)[lab];radio=nd.distance_transform_edt(copa)*E
prohibido=unary_union([calzada.buffer(1.5),casas.buffer(1.8),duro,espejo.buffer(1.5),otras.buffer(1),techos.buffer(1),golf.buffer(1.5)]).buffer(0);prepare(prohibido)
Q=np.argwhere(copa);cand=[(X0+(b_+.5)*E,Z0+(a_+.5)*E,radio[a_,b_]) for a_,b_ in Q]
# Donde la ortoimagen no llega: hileras trazadas y bosques del mapa abierto.
for w,q in HILERAS:
    l=LineString(q)
    for k in np.arange(0,l.length,3.5):
        p=l.interpolate(k);cand.append((p.x+azar.uniform(-w,w)*.6,p.y+azar.uniform(-w,w)*.6,3+azar.random()))
for _,t,g in[*OSM,*[(0,{'landuse':'forest'},b_) for b_ in BOSQUES]]:
    if t.get('landuse')=='forest' or t.get('natural')=='wood':
        p=poli(g)
        if len(g)>3 and p.area<60000:
            a,c,e,f=p.bounds
            for x in np.arange(a,e,7):
                for z in np.arange(c,f,7):
                    u,v=x+azar.uniform(-3,3),z+azar.uniform(-3,3)
                    if p.contains(Point(u,v)) and (v<Z0+40 or negro[min(copa.shape[0]-1,max(0,int((v-Z0)/E))),min(copa.shape[1]-1,max(0,int((u-X0)/E)))] or copa[min(copa.shape[0]-1,max(0,int((v-Z0)/E))),min(copa.shape[1]-1,max(0,int((u-X0)/E)))]):cand.append((u,v,2.6+2*azar.random()))
    if t.get('natural')=='tree' and len(g)==1:cand.append((*g[0],9))
cand=np.array(cand);x,z,rad=cand.T;ok=contains_xy(tierra_,x,z)&~contains_xy(prohibido,x,z);x,z,rad=x[ok],z[ok],rad[ok]
puestos={};arboles={c:[] for c in CELDAS}
for d in V.values():
    for a in d[3]:puestos.setdefault((int(a[0]//160),int(a[1]//160)),[]).append((a[0]/10,a[1]/10))
TOPE={c:62 if len(D[c][1])>14 else 185 if c[1]<-56 and -28<c[0]<-22 or c in GOLF else 80 if len(D[c][1])>4 else 105 for c in CELDAS}
for k in np.argsort(-rad-azar.random(len(rad))*1.4):
    a,c=float(x[k]),float(z[k]);i=celda(a,c)
    if i not in arboles or len(arboles[i])>=TOPE[i]:continue
    sep=6 if i in GOLF or c<-14650 else 7 if len(D[i][1])>4 else 8.5;q=(int(a//16),int(c//16))
    if any((a-u)**2+(c-v)**2<sep*sep for e in(-1,0,1) for f in(-1,0,1) for u,v in puestos.get((q[0]+e,q[1]+f),[])):continue
    t=azar.random();r_=rad[k]
    if r_>3.6 and t<.45:e_,h=4,13+6*azar.random()
    elif r_>2.4 and t<.75:e_,h=7,9+5*azar.random()
    elif r_>1.6:e_,h=int(azar.integers(0,4)),6.5+3.5*azar.random()
    else:e_,h=8,2.6+1.8*azar.random()
    puestos.setdefault(q,[]).append((a,c));arboles[i].append([a,c,round(float(h)*2)/2,e_])
# --- Setos y cercas --------------------------------------------------------------------------------------------------------
estorbo=unary_union([calzada.buffer(1.6),casas.buffer(.8),espejo.buffer(2),otras.buffer(1.5),techos,duro]);setos=[];cercas=[]
def tiras(g,lim):return [q for q in partes(g,'LineString') if q.length>lim]
for _,t,g in OSM:
    if t.get('barrier') in('hedge','yes') and len(g)>1 and celda(*LineString(g).centroid.coords[0]) in MIAS:
        for q in tiras(LineString(g).simplify(.6).difference(cerca(estorbo,LineString(g))),5):setos.append(q)
AUTOPISTA=('Avenida Carrera 45','Conector','Vía Bogotá - Tunja')
RURAL=('Calle 242','Calle 245','Calle 234','Calle 232','Calle 224','Calle 240','Carrera 70','Carrera 120','Avenida Carrera 7','Vía de servicio','Diagonal 235A','Vía local')
rural=lambda w,n:n in RURAL or n=='Calle 235' and w<3
porVia={}
for w,n,l in vias:
    if n in RURAL and n not in('Vía de servicio','Vía local') or n=='Calle 235' and w<3:porVia.setdefault((n,w),[]).append(l)
cs=unary_union(setos).buffer(4) if setos else Polygon();hecho=[]
libre=lambda l:unary_union([cerca(ESTORBO,l),*[h for h in hecho if h.intersects(l)]])
ESTORBO=unary_union([estorbo,cs,golf.buffer(6)])
for (n,w),ls in sorted(porVia.items()):
    for l in partes(linemerge(ls) if len(ls)>1 else ls[0],'LineString'):
        l=l.simplify(.4)
        if l.length<20:continue
        for lado in(1,-1):
            o=l.offset_curve(lado*(w+2.3),join_style=2);o=o.difference(libre(o)).intersection(tierra_)
            for q in tiras(o,9):cercas.append(q);hecho.append(q.buffer(3))
for c,p in pisos:
    if c>=5:continue
    for q in partes(p):
        r=list(q.exterior.simplify(2.5).coords)
        for a,b_ in zip(r,r[1:]):
            l=LineString([a,b_])
            if l.length>26:
                for t in tiras(l.difference(libre(l)).intersection(tierra_),18):cercas.append(t);hecho.append(t.buffer(9))
# --- Escribir ------------------------------------------------------------------------------------------------------------------
datos={};aux=lambda r,X,Z:[round(v) for a,c in r for v in((a-X)*10,(c-Z)*10)]
for c in CELDAS:
    X,Z=c[0]*256-128,c[1]*256-243;K=caja(c);o={};plano=lambda r:aux(r,X,Z)
    p=[[k,plano(q.exterior.simplify(.4).coords[:-1]),*[plano(h.coords[:-1]) for h in q.interiors if Polygon(h).area>40]] for k,s_ in pisos if s_.intersects(K) for q in partes(s_.intersection(K)) if q.area>12]
    if p:o['p']=p
    # Los árboles van en la propia celda: así también son los de las copas lejanas (source/lejania/arboles.mjs).
    D[c][3]=[[round(a[0]*10),round(a[1]*10),a[2],a[3]] for a in arboles[c]];escribir(ruta(*c),D[c])
    for clave,lista in(('s',setos),('c',cercas)):
        r=[plano(q.simplify(.3).coords) for l in lista if l.intersects(K) for q in tiras(l.intersection(K),1.5)]
        if r:o[clave]=r
    i=[plano(r.exterior.coords[:-1]) for r in inver if celda(r.centroid.x,r.centroid.y)==c]
    if i:o['i']=i
    t_=[[round((x_-X)*10),round((z_-Z)*10),round(a_,3)] for x_,z_,a_ in tenis if celda(x_,z_)==c]
    if t_:o['t']=t_
    g_=[[round((x_-X)*10),round((z_-Z)*10)] for x_,z_ in GREENS if celda(x_,z_)==c]
    if g_:o['g']=g_
    # Lagos: la lámina recortada a la celda y aparte su orilla, sin los cortes del borde, con la tierra a la izquierda.
    w=[];h=[]
    for l in lagos:
        if not l.intersects(K):continue
        for q in partes(l.intersection(K)):w.append([plano(q.exterior.coords[:-1]),*[plano(e.coords[:-1]) for e in q.interiors]])
        for e in[l.exterior,*l.interiors]:
            for q in partes(LineString(e.coords).intersection(K),'LineString'):
                if q.length>2:
                    a,b_=q.coords[0],q.coords[1];d=math.hypot(b_[0]-a[0],b_[1]-a[1]);u=((a[0]+b_[0])/2+(b_[1]-a[1])/d*.4,(a[1]+b_[1])/2-(b_[0]-a[0])/d*.4)
                    h.append(plano(q.coords if l.contains(Point(u)) else q.coords[::-1]))
    if w:o['w']=w;o['h']=h
    datos[f'{c[0]}_{c[1]}']=o
f=RAIZ+'/dist/guaymaralNorteDatos.js'
open(f,'w').write('// Generado por source/guaymaralNorte/campo.py. No editar a mano.\n// Agua, setos e invernaderos: © colaboradores de OpenStreetMap (ODbL). Árboles, potreros y golf: ortoimagen de Bogotá 2025, SDP, SIGLA S.A.S. e IDECA (CC BY 4.0).\n// Decímetros desde la esquina de la celda. p: pisos [clase, contorno, huecos]; s: setos; c: cercas; i: invernaderos; w: lagos; h: su orilla; t: canchas de tenis; g: hoyos.\n// canal: Canal de Torca, de la Calle 235 al río, cada 8 m: [x, z, ancho a cada lado, cota del agua, va por alcantarilla].\nexport const canal='+json.dumps(canal,separators=(',',':'))+'\nexport const campo={\n'+',\n'.join('"'+k+'":'+json.dumps(v,separators=(',',':')) for k,v in datos.items())+'\n}\n')
print(len(datos),'celdas;',sum(len(a) for a in arboles.values()),'árboles;',len(setos),'setos',round(sum(q.length for q in setos)),'m;',len(cercas),'cercas',round(sum(q.length for q in cercas)),'m;',len(inver),'invernaderos;',len(lagos),'lagos; canal',len(canal),'filas',sum(q[5] for q in canal),'tapadas;',Path(f).stat().st_size//1000,'kB')
