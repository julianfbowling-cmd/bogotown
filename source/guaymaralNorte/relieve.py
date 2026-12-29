"""Muestras del relieve 2025 de IDECA (CC BY 4.0) para el extremo norte: de la Calle 235 al río Bogotá, a los dos lados de la Autopista,
y la orilla del río al occidente de la Carrera 120.
   node source/guaymaralNorte/relieve_hoy.mjs <hoy.json>          con el relieve sin este cambio
   uv run -q --with numpy,scipy,pillow,shapely python source/guaymaralNorte/relieve.py <carpeta de baldosas> <hoy.json>
   node source/cruces/relieve_ideca.mjs guaymaralNorte
El relieve de antes (SRTM, del año 2000) trae lomas de hasta 18 m donde la sabana es plana. Mismo filtro de source/cruces/relieve_ideca.py.
Sólo cambia las celdas de celdas.json. El peso baja a cero en 150 m antes de las celdas de otras zonas y en 60 m antes del campo del
aeropuerto, que tiene su cota propia, y no toca lo que ya puso source/guaymaralZona/relieve.py."""
import gzip,json,sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd
import shapely as sh
AQUI=Path(__file__).resolve().parent;datos=AQUI.parent/'cruces/datos';sys.path.insert(0,str(AQUI.parent/'guaymaral'))
from comun import campo
E,S=.889**2+.4579**2,.000018
def ll(x,z):return -74.0526848+(.889*x-.4579*z)/(110954*E),4.6771797+(-.4579*x-.889*z)/(110585*E)
def baldosa(u,v):
    M=40;x=np.arange(-M,384+M)*2+u*768;z=np.arange(-M,384+M)*2+v*768-115;X,Z=np.meshgrid(x,z);lo,la=ll(X,Z);l0,b0=lo.min()-4*S,la.min()-4*S
    p=Path(sys.argv[1])/f'{u}_{v}.tif'
    if not p.exists():return np.zeros((96,96)),np.zeros((96,96),bool)
    a=np.array(Image.open(p))[::-1];ok=np.isfinite(a)&(a>2300)&(a<4000);c=[(la-b0)/S-.5,(lo-l0)/S-.5]
    m=np.where(nd.map_coordinates(ok.astype('f4'),c,order=1)>.999,1.,0.);e=nd.map_coordinates(np.where(ok,a,2550)-2550,c,order=1)
    den=nd.gaussian_filter(m,2.1);r=nd.gaussian_filter(e*m,2.1)/np.maximum(den,1e-6)
    for s in(6,12,20):d2=nd.gaussian_filter(m,s);r=np.where(den<.5,nd.gaussian_filter(e*m,s)/np.maximum(d2,1e-6),r);den=np.where(den<.5,d2*2,den)
    return r[M:-M:4,M:-M:4],den[M:-M:4,M:-M:4]>.1
J=json.loads((AQUI/'celdas.json').read_text());mias={tuple(map(int,c.split('_'))) for c in J['relieve']}
H=json.load(open(sys.argv[2]));gx,gz,n,m=H['caja'];hoy=np.array([np.nan if v is None else v for v in H['q']],float).reshape(m,n)/40
F=np.zeros((m,n));falta=np.ones((m,n),bool)
for u in range(gx//96,(gx+n)//96+1):
    for v in range(gz//96,(gz+m)//96+1):
        r,ok=baldosa(u,v)
        for j in range(96):
            b=v*96+j-gz
            if 0<=b<m:
                a0=max(0,gx-u*96);a1=min(96,gx+n-u*96)
                if a1>a0:q=u*96-gx;F[b,q+a0:q+a1]=r[j,a0:a1];falta[b,q+a0:q+a1]=~ok[j,a0:a1]
X,Z=np.meshgrid((np.arange(n)+gx)*8.,(np.arange(m)+gz)*8.-115)
en={tuple(map(int,k.split('_'))) for k in H['celdas']};ci=np.floor((X+128)/256).astype(int);cj=np.floor((Z+243)/256).astype(int)
propia=np.zeros(X.shape,bool);ajena=np.zeros(X.shape,bool)
for i,j in {(int(p),int(q)) for p,q in zip(ci.ravel(),cj.ravel())}:
    q=(ci==i)&(cj==j)
    if (i,j) in mias:propia|=q
    elif (i,j) in en and f'{i}_{j}' not in J['mias']:ajena|=q
# El corte va fuera del mapa, donde no hay suelo que ver: hasta 100 m más allá de la última celda y se apaga en otros 150.
afuera=nd.distance_transform_edt(~propia)*8;suyo=propia|(~ajena&(afuera<250))
suave=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))
sh.prepare(campo);lejosDelCampo=sh.distance(sh.points(X,Z),campo)
w=np.where(suyo&(lejosDelCampo>0),suave((250-afuera)/150)*suave((nd.distance_transform_edt(~ajena)*8-8)/150),0)
# Junto al campo se pasa de su cota (6) a la de IDECA en 60 m, y no por la loma vieja que había entre las dos.
F=np.where(lejosDelCampo<60,6+(F-6)*suave(lejosDelCampo/60),F)
# La franja de la pista, con 90 m más allá de cada cabecera, no se toca.
pista=sh.LineString([(-9009.9,-12441.1),(-7140.1,-12905.9)]);w*=suave((sh.distance(sh.points(X,Z),pista)-60)/60)
# Al sur de la Calle 235 y al occidente de la Autopista el suelo ya es de guaymaralZona/relieve.py.
puesto=(Z>np.where(X>-6200,-13250,-13000))&(X<-3868+(Z+9728)*.3215-190)&(X>-6950);puesto|=(X>-8480)&(Z>-13000)&(X<-3868+(Z+9728)*.3215-190);w[puesto]=0
# IDECA trae hundidos el Canal de Torca y las zanjas también donde los cruza una vía: ahí va el terraplén de la alcantarilla. El perfil de
# cada vía se cierra (todo valle de menos de 60 m) y levanta el suelo bajo la calzada.
CIUDAD=AQUI.parents[1]/'dist/ciudad';alza=F.copy()
def leer(c):
    for s in('urbana/','norte/',''):
        q=CIUDAD/f'{s}{c}.bin'
        if q.exists():return json.loads(gzip.decompress(q.read_bytes()))
ejes=[]
for c in J['relieve']:
    for v in leer(c)[0]:ejes.append((v[0]/100,v[2],[(a/10,b/10) for a,b in v[3]]))
# Los tramos de una misma vía que siguen en la celda vecina se unen, para que el perfil no se corte en el borde.
cambio=True
while cambio:
    cambio=False;punta={}
    for k,(wv,nv,q) in enumerate(ejes):
        for e in(0,-1):punta.setdefault((nv,round(q[e][0]),round(q[e][1])),[]).append((k,e))
    usado=set();nuevos=[]
    for g in punta.values():
        if len(g)==2 and g[0][0]!=g[1][0] and not {g[0][0],g[1][0]}&usado:
            (a,ea),(b,eb)=g;usado|={a,b};A=ejes[a][2] if ea==-1 else ejes[a][2][::-1];B=ejes[b][2] if eb==0 else ejes[b][2][::-1]
            nuevos.append((max(ejes[a][0],ejes[b][0]),ejes[a][1],A+B[1:]));cambio=True
    ejes=[q for k,q in enumerate(ejes) if k not in usado]+nuevos
def cotaF(x,z):return nd.map_coordinates(F,[(np.asarray(z)+115)/8-gz,np.asarray(x)/8-gx],order=1,mode='nearest')
for wv,_,q in ejes:
    l=sh.LineString(q)
    if l.length<12:continue
    s=np.arange(0,l.length+4,4.);p=sh.get_coordinates(sh.line_interpolate_point(l,s));h=cotaF(p[:,0],p[:,1]);h=np.pad(h,8,mode='edge')
    f=nd.grey_closing(h,15)[8:-8];h=h[8:-8]
    if (f-h).max()<.45:continue
    f=nd.gaussian_filter1d(f,1.2)
    for k in np.nonzero(f-h>.3)[0]:
        i0,j0=int(round(p[k,0]/8))-gx,int(round((p[k,1]+115)/8))-gz
        for a in range(-2,3):
            for b in range(-2,3):
                j,i=j0+b,i0+a
                if 0<=j<m and 0<=i<n and np.hypot(X[j,i]-p[k,0],Z[j,i]-p[k,1])<wv+5:alza[j,i]=max(alza[j,i],f[k])
print('muestras alzadas bajo las vías',int((alza-F>.1).sum()),'hasta',round(float((alza-F).max()),1),'m');F=alza
# El cauce del río Bogotá ya venía excavado a mano: se respeta con su orilla.
rio=sh.Polygon(next(e[2] for e in json.loads(gzip.decompress((AQUI/'osm.json.gz').read_bytes())) if e[0]==175319061)).buffer(0);occ=(X<-9000)&(Z>-12000)
w=np.where(occ,w*suave((sh.distance(sh.points(X,Z),rio)-14)/50),w)
# Lo que IDECA no cubre toma la corrección de su muestra vecina, que se apaga en 200 m.
dif=np.where(falta|~np.isfinite(hoy),0,F-hoy);lejos,(ix,iz)=nd.distance_transform_edt(falta,return_indices=True)
dif=np.where(falta,dif[ix,iz]*np.clip(1-lejos*8/200,0,1),dif)
cota=hoy+dif;peso=np.round(255*w).astype(int);peso[~np.isfinite(cota)|(np.abs(dif*w)<.02)]=0
r=[];total=0
for j in range(m):
    k=np.nonzero(peso[j])[0]
    for t in np.split(k,np.nonzero(np.diff(k)>1)[0]+1):
        if len(t):r.append([int(j+gz),int(t[0]+gx),[int(round(v*40)) for v in cota[j,t]],[int(v) for v in peso[j,t]]]);total+=len(t)
s=datos/'relieve_guaymaralNorte.json.gz';s.write_bytes(gzip.compress(json.dumps(r,separators=(',',':')).encode(),9,mtime=0))
e=np.abs(dif*w);print('muestras',total,'bytes',s.stat().st_size,'cambio medio',round(float(e[peso>0].mean()),2),'mayor',round(float(np.nanmax(e)),1))
