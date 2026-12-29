"""Relieve de Soacha: curvas y puntos de cota de la cartografía 1:2.000 (bajarCotas.py), empatados con las
páginas que ya existen. Va después de tener las celdas en datos/celdas.json; es idempotente.
   uv run --with shapely,numpy,scipy python source/soacha/relieve.py [--medir]
 - Los nodos que usa una celda vieja no cambian. Desde ahí el relieve nuevo entra en 41 nodos (328 m).
 - Donde la cartografía no llega sigue el SRTM del horizonte.
 - Una de cada siete cotas no se usa: --medir compara con ellas lo ya publicado.
 - datos/registro.json.gz guarda los nodos viejos del horizonte que se cambian.
Las páginas que escribe derivan de datos CC BY-SA 4.0 y llevan esa licencia: ver CREDITS.md."""
import gzip,hashlib,json,math,pathlib,sys
import numpy as np,shapely as sh
from scipy.interpolate import LinearNDInterpolator
from scipy.ndimage import distance_transform_edt,gaussian_filter,map_coordinates
D=pathlib.Path(__file__).resolve().parent/'datos';ciudad=D.parents[2]/'dist/ciudad';urbana=ciudad/'urbana'
def codificar(a):
    a=np.rint(a).astype('<i4');a[1:]-=a[:-1];a[:,1:]-=a[:,:-1]
    assert a.max()<32767 and a.min()>-32768
    return gzip.compress(a.astype('<i2').tobytes(),compresslevel=7,mtime=0)
def leer(p,n):return np.frombuffer(gzip.decompress(p.read_bytes()),'<i2').reshape(-1,n).cumsum(0).cumsum(1)
def escribir(p,b):
    if p.exists() and gzip.decompress(p.read_bytes())==gzip.decompress(b):return 0
    p.write_bytes(b);return 1
def caja(i,j,pad=0):return sh.box(i*256-128-pad,j*256-243-pad,i*256+128+pad,j*256+13+pad)
suave=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
nuevas={tuple(c) for c in json.loads((D/'celdas.json').read_text())}
viejas={tuple(map(int,p.stem.split('_'))) for p in urbana.glob('*_*.bin')}-nuevas
region=sh.union_all([caja(*k) for k in sorted(nuevas)])
cotas=json.loads(gzip.decompress((D/'cotas.json.gz').read_bytes()))
P=np.array(cotas['puntos'],float);P[:,:2]/=10;P[:,2]-=2550
testigo=np.array([int(hashlib.md5(f'{x},{z}'.encode()).hexdigest(),16)%7==0 for x,z,_ in cotas['puntos']])
ruta=lambda p:f if (f:=ciudad/'mdt'/f'{p[0]}_{p[1]}.bin').exists() else urbana/'mdt'/f'{p[0]}_{p[1]}.bin'
def publicada(x,z):
    """La cota del juego: el mismo spline de dist/relieve.js."""
    u,v=round(x/768),round((z+115)/768);g=PAG.setdefault((u,v),None)
    if g is None:g=PAG[u,v]=leer(ruta((u,v)),103)/40
    X=x/8+51-u*96;Z=(z+115)/8+51-v*96;i,j=int(X),int(Z)
    m=lambda t:np.array([(1-t)**3,3*t**3-6*t*t+4,-3*t**3+3*t*t+3*t+1,t**3])/6
    return float(m(Z-j)@g[j-1:j+3,i-1:i+3]@m(X-i))
PAG={}
if '--medir' in sys.argv:
    borde=sh.union_all([caja(*k) for k in viejas if k[0]<-28 and k[1]>50])
    d=np.array([[publicada(x,z)-h,sh.distance(borde,sh.Point(x,z))] for (x,z,h),t in zip(P,testigo) if t and sh.contains_xy(region,x,z)])
    for n,q in (('empate, a menos de 328 m de una celda vieja',d[d[:,1]<328]),('resto',d[d[:,1]>=328])):print(n,len(q),'cotas sin usar; diferencia p5 p50 p95',np.percentile(q[:,0],[5,50,95]).round(2),'media absoluta',np.abs(q[:,0]).mean().round(2),'máxima',np.abs(q[:,0]).max().round(2))
    sys.exit()
x0,z0,x1,z1=region.bounds
I0,J0=math.floor((x0-600)/8),math.floor((z0+115-600)/8);W,H=math.ceil((x1+600)/8)-I0+1,math.ceil((z1+115+600)/8)-J0+1
X,Z=np.meshgrid((np.arange(W)+I0)*8.,(np.arange(H)+J0)*8.-115)
paginas={}
for u in range(math.floor((I0-51)/96),math.ceil((I0+W+51)/96)+1):
    for v in range(math.floor((J0-51)/96),math.ceil((J0+H+51)/96)+1):
        if ruta((u,v)).exists():paginas[u,v]=leer(ruta((u,v)),103)
actual=np.full((H,W),np.nan)
def ventana(p):
    a,b=p[0]*96-51-I0,p[1]*96-51-J0
    return a,b,max(0,-a),min(103,W-a),max(0,-b),min(103,H-b)
for p,g in paginas.items():
    a,b,p0,p1,q0,q1=ventana(p)
    if p1>p0 and q1>q0:actual[b+q0:b+q1,a+p0:a+p1]=g[q0:q1,p0:p1]
# --- Horizonte: SRTM a 48 m, con lo que este guion ya le haya cambiado puesto en su sitio.
rh=urbana/'horizonte.bin';hz=leer(rh,701).copy();antes=hz.copy();rr=D/'registro.json.gz'
registro=json.loads(gzip.decompress(rr.read_bytes())) if rr.exists() else {}
for c,h in registro.items():
    i,j=map(int,c.split(','));antes[j,i]=h
srtm=map_coordinates(gaussian_filter(antes/2,.7),[Z/48+432,X/48+400],order=1,mode='nearest')
# --- Cartografía: triángulos entre curvas y puntos.
puntos=[P[~testigo]]
for h,l in cotas['curvas']:
    g=sh.LineString(np.array(l)/10) if len(l)>1 else None
    if g and g.length>8:puntos.append(np.array([[*q.coords[0],h-2550] for q in sh.line_interpolate_point(g,np.arange(0,g.length,9))]))
Q=np.concatenate(puntos)
# La fotografía es de 2015: Gran Plaza estaba en obra y el plano trae su excavación, que hoy tapa el edificio.
grandes=sh.Polygon([(-10620,16590),(-10520,16585),(-10470,16640),(-10590,16800),(-10640,16790)])
Q=Q[~sh.contains_xy(grandes.buffer(6),Q[:,0],Q[:,1])]
# Una cota de techo o de puente se nota: queda lejos de lo que dicen sus vecinas.
from scipy.spatial import cKDTree
t=cKDTree(Q[:,:2]);d,n=t.query(Q[:,:2],k=9);loco=np.abs(Q[:,2]-np.median(Q[n[:,1:],2],1))>4+.06*d[:,1:].mean(1);print('Cotas',len(Q),'descartadas',loco.sum());Q=Q[~loco]
_,u=np.unique(np.rint(Q[:,:2]),axis=0,return_index=True);Q=Q[u]
carto=LinearNDInterpolator(Q[:,:2],Q[:,2])(X,Z)
lejos=cKDTree(Q[:,:2]).query(np.column_stack([X.ravel(),Z.ravel()]))[0].reshape(X.shape)
w=np.where(np.isnan(carto),0,1-suave((lejos-90)/160))
# El borde de los triángulos no puede quedar como escalón.
w*=suave(distance_transform_edt(~np.isnan(carto))/12)
nuevo=gaussian_filter(np.where(np.isnan(carto),srtm,carto)*w+srtm*(1-w),1.1)
# --- Cauces abiertos: con nodos cada 8 m el triángulo entre curvas los borra. Zanja de dos metros y medio, lejos de
# casas y calles; las que
# tienen puente la cruzan en losa (celdas.py) y no la frenan. Todo sale del mismo plano, para no mezclar licencias.
lineas=lambda k:sh.union_all([sh.LineString(np.array(l)/10) for l in cotas[k] if len(l)>1])
agua=lineas('cauces').intersection(region);sh.prepare(agua)
cerca=sh.dwithin(agua,sh.points(X,Z),22);pc=sh.points(X[cerca],Z[cerca])
calles=lineas('vias').difference(lineas('puentes').buffer(16));sh.prepare(calles)
casas=sh.union_all([sh.Polygon(np.array(r)/10).buffer(0) for r in cotas['construcciones']]);sh.prepare(casas)
hondo=np.zeros(X.shape);hondo[cerca]=2.5*(1-suave((sh.distance(agua,pc)-3)/12))*suave((sh.distance(calles,pc)-5)/8)*suave((sh.distance(casas,pc)-1)/7)
# Lo que el plano ya trae hundido cuenta: sólo se completa hasta la hondura.
orilla=gaussian_filter(np.where(sh.dwithin(agua,sh.points(X,Z),13),0,nuevo),2)/np.maximum(gaussian_filter((~sh.dwithin(agua,sh.points(X,Z),13)).astype(float),2),1e-3)
nuevo=np.where(hondo>0,np.minimum(nuevo,np.where(hondo>.05,orilla-hondo,nuevo)),nuevo)
# --- Empate
antigua=sh.union_all([caja(*k) for k in viejas if caja(*k,700).intersects(region)])
de_viejas=sh.contains_xy(antigua.buffer(17,join_style='mitre'),X,Z)
fijos=np.where(de_viejas,actual/40,np.nan)
d,(a,b)=distance_transform_edt(np.isnan(fijos),return_indices=True)
base=fijos[a,b]-nuevo[a,b];difusa=gaussian_filter(base,4);w=suave(1-d/41)
final=np.where(de_viejas,actual/40,nuevo+w*(difusa+(base-difusa)*np.maximum(0,1-d/6)))
borde=de_viejas&(distance_transform_edt(de_viejas)<2)&(sh.contains_xy(region.buffer(40),X,Z));print('Empate: lo nuevo contra lo viejo en el lindero, p5 p50 p95',np.percentile((nuevo-actual/40)[borde],[5,50,95]).round(2),'máx',np.abs((nuevo-actual/40)[borde]).max().round(2))
assert not np.isnan(final).any()
entero=np.rint(final*40)
rutas={(round(i/3),round(j/3)) for i,j in nuevas};n=0
for p in sorted(set(paginas)|rutas):
    a,b,p0,p1,q0,q1=ventana(p)
    if p1<=p0 or q1<=q0:continue
    if p in paginas:
        # En una página vieja sólo cambia lo que no usa ninguna celda vieja.
        g=paginas[p].copy();s=np.s_[b+q0:b+q1,a+p0:a+p1];toca=sh.contains_xy(region.buffer(25,join_style='mitre'),X[s],Z[s])&~de_viejas[s]
        if p not in rutas and not toca.any():continue
        g[q0:q1,p0:p1]=np.where(toca,entero[s],g[q0:q1,p0:p1])
    else:
        assert (p0,p1,q0,q1)==(0,103,0,103),p
        g=entero[b:b+103,a:a+103]
    n+=escribir(urbana/'mdt'/f'{p[0]}_{p[1]}.bin' if p not in paginas else ruta(p),codificar(g))
print('Páginas escritas',n,'nuevas',len(rutas-set(paginas)))
# --- Relieve lejano: no puede asomar por encima del cercano, y entra sin salto fuera del mapa.
lx,lz=np.meshgrid((np.arange(701)-400)*48.,(np.arange(1056)-432)*48.)
franja=sh.dwithin(region,sh.points(lx,lz),900)&~sh.contains_xy(antigua,lx,lz)
for j,i in np.argwhere(franja):
    x,z=lx[j,i],lz[j,i];a,b=int(x/8-I0),int((z+115)/8-J0);v=final[max(0,b-5):b+7,max(0,a-5):a+7]
    if not v.size:continue
    k=float(suave(np.array(sh.distance(region,sh.Point(x,z))/550)));m=math.floor(2*((v.min()-.35)*(1-k)+antes[j,i]/2*k))
    if m!=antes[j,i]:registro[f'{i},{j}']=int(antes[j,i]);hz[j,i]=m
escribir(rr,gzip.compress(json.dumps(registro,separators=(',',':')).encode(),9,mtime=0));print('Horizonte',escribir(rh,codificar(hz)),'nodos',len(registro))
