"""Hileras de parqueo junto a las vías internas de Bima y de los concesionarios de la Autopista, y edificios en obra de El Bosque.
Escribe dist/guaymaralSitiosDatos.js y los pisos construidos en las celdas de El Bosque.
   uv run -q --with shapely python source/guaymaralNorte/sitios.py
Cada cupo (2,5 x 5 m) queda pegado a una vía de servicio y lejos de las demás vías, los edificios, el bosque y el agua."""
import gzip,json,math,sys
from pathlib import Path
A=Path(__file__).resolve().parent;sys.path[:0]=[str(A),str(A.parent/'guaymaralZona')]
from comun import ruta,leer,escribir,RAIZ
import shapely as sh
from shapely.ops import unary_union
m=lambda r:[(a/10,b/10) for a,b in r]
# nombre: [caja, tope de cupos, cuántos ocupados, obstáculos propios]
SITIOS={'bima':[(-5430,-13640,-5110,-13360),150,.42,[sh.Point(-5271,-13509).buffer(64)]],'concesionarios':[(-5480,-14990,-5260,-14580),46,.6,[]],'azules':[(-5480,-13960,-5200,-13690),40,.6,[]],'kia':[(-4840,-13230,-4450,-12990),44,.6,[]]}
o={}
for nombre,(caja,tope,lleno,extra) in SITIOS.items():
    x0,z0,x1,z1=caja;B=sh.box(*caja);vias=[];ed=list(extra);zonas=[]
    for i in range(math.floor((x0+128)/256),math.floor((x1+128)/256)+1):
        for j in range(math.floor((z0+243)/256),math.floor((z1+243)/256)+1):
            p=ruta(i,j)
            if not p:continue
            d=leer(p)
            for v in d[0]:vias.append((v[0]/100,v[2],sh.LineString(m(v[3]))))
            ed+=[sh.Polygon(m(e[3])).buffer(0) for e in d[1] if len(e[3])>2];zonas+=[sh.Polygon(m(z[1])).buffer(0) for z in d[2] if z[0] in(2,3) and len(z[1])>2]
    calz=unary_union([l.buffer(w+.25) for w,_,l in vias]);tope_=unary_union([*[e.buffer(1.4) for e in ed],*zonas]);filas=[];puestos=[];n=0
    for w,nom,l in sorted(vias,key=lambda q:-q[2].length):
        if nom!='Vía de servicio' or not l.intersects(B):continue
        c=list(l.coords)
        for a,b in zip(c,c[1:]):
            L=math.dist(a,b)
            if L<14:continue
            u=((b[0]-a[0])/L,(b[1]-a[1])/L)
            for f in(1,-1):
                v=(-u[1]*f,u[0]*f);P=lambda s,d:(a[0]+u[0]*s+v[0]*d,a[1]+u[1]*s+v[1]*d);racha=[]
                def cerrar():
                    global n
                    if len(racha)>=5 and n<tope:
                        s0,s1=racha[0],racha[-1]+2.5;p,q=P(s0,w+5.4),P(s1,w+5.4)
                        if f>0:p,q=q,p
                        # lote(): con a→b, el lado 1 queda a la derecha en el mapa (v=[-uz,ux]).
                        filas.append([[round(t,1) for t in p],[round(t,1) for t in q],1,lleno]);n+=len(racha);puestos.append(sh.Polygon([P(s0,w+.2),P(s1,w+.2),P(s1,w+5.6),P(s0,w+5.6)]))
                    racha.clear()
                s=1.5
                while s+2.5<L-1.5:
                    r=sh.Polygon([P(s,w+.4),P(s+2.5,w+.4),P(s+2.5,w+5.4),P(s,w+5.4)])
                    if B.contains(r) and not r.intersects(calz) and not r.intersects(tope_) and not any(r.intersects(q) for q in puestos):racha.append(s)
                    else:cerrar()
                    s+=2.5
                cerrar()
    o[nombre]=filas;print(nombre,len(filas),'hileras',n,'cupos')
# El Bosque: OpenStreetMap trae los edificios del proyecto con sus 12 o 17 pisos, pero en la ortoimagen de 2025 eran cimentación y
# primeras placas. Cuántos van es una suposición: de 3 a 9. La lista queda en obra.json para poder repetirlo.
F=A/'obra.json';lista=json.loads(F.read_text()) if F.exists() else {}
for c in '-24_-54 -23_-54 -24_-53 -23_-53 -23_-52 -24_-52 -22_-53 -22_-52 -23_-51 -24_-51 -25_-51'.split():
    p=ruta(*map(int,c.split('_')))
    if not p:continue
    d=leer(p)
    for e in d[1]:
        if str(e[0]) in lista or e[1] in(12,17) and e[3][0][0]<-56000 and e[3][0][1]<-132900:
            lista[str(e[0])]=c;e[1]=3+(e[0]*7919>>3)%7
    escribir(p,d)
F.write_text(json.dumps(lista,separators=(',',':')))
(Path(RAIZ)/'dist/guaymaralSitiosDatos.js').write_text('// Generado por source/guaymaralNorte/sitios.py. No editar a mano. Hileras de parqueo [a, b, lado, ocupación], para lote() de almacenesMarcas.js.\nexport const hileras='+json.dumps(o,separators=(',',':'))+'\n// Edificios en obra de El Bosque.\nexport const enObra=new Set('+json.dumps([int(i) for i in lista],separators=(',',':'))+')\n')
print(len(lista),'edificios en obra')
