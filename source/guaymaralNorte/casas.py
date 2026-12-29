"""Casas de Los Laureles, El Maguey y San Sebastián que el mapa abierto traía como siete bloques macizos de hasta 21.000 m².
   uv run -q --with shapely python source/guaymaralNorte/casas.py      idempotente; antes de campo.py
Los centros, a ojo sobre la ortoimagen 2025 (CC BY 4.0). La planta, en ele, es genérica: no se copió la de cada casa."""
import math,sys
from pathlib import Path
A=Path(__file__).resolve().parent;sys.path[:0]=[str(A),str(A.parent/'guaymaralZona')]
from comun import ruta,leer,escribir,celda
import shapely as sh
BLOQUES={2207151618,2207151619,2207151620,2207147520,2206299656,2205877760};PRIMERO=2999240001
LAURELES=[(165,222),(205,180),(255,155),(300,180),(328,228),(170,280),(210,278),(262,272),(345,285),(175,360),(228,350),(288,345),(360,340),(312,435),(195,465),(245,460),(335,482),(383,405),(412,455),(432,500),(225,540),(282,527),(355,528),(240,615),(295,622),(345,612),(387,600),(440,625),(480,580),
 (465,262),(480,320),(567,355),(590,400),(610,475),(568,555),(630,550),(680,550),(660,450),(650,370),(703,330),(735,445)]
SEBASTIAN=[(168,169),(218,172),(245,122),(290,136),(345,157),(400,169),(268,199),(318,214),(372,234),(422,256),(470,274),(525,289),(578,309),(622,334),(490,209),(540,219),(590,239)]
C=[(-6860+u/1.6,-14500+v/1.6,-.21) for u,v in LAURELES]+[(-7620+u/1.6,-13420+v/1.6,.3) for u,v in SEBASTIAN]
def planta(x,z,a,k):
    L,W=13.5+(k*7%5)*.6,10+(k*5%4)*.7;s=1 if k%2 else -1;t=1 if k%3 else -1
    p=[(-L/2,-W/2),(L/2,-W/2),(L/2,W/2+4.5),(L/2-5.5,W/2+4.5),(L/2-5.5,W/2),(-L/2,W/2)]
    q=[(x+math.cos(a)*u*s-math.sin(a)*v*t,z+math.sin(a)*u*s+math.cos(a)*v*t) for u,v in p]
    return q if s*t>0 else q[::-1]
celdas={celda(x,z) for x,z,_ in C}|{(-26,-55),(-26,-56),(-28,-51),(-29,-51)};D={c:leer(ruta(*c)) for c in celdas}
for d in D.values():d[1]=[e for e in d[1] if e[0] not in BLOQUES and not PRIMERO<=e[0]<PRIMERO+200]
vias=sh.union_all([sh.LineString([(a/10,b/10) for a,b in v[3]]).buffer(v[0]/100+2) for d in D.values() for v in d[0]]);hay=[sh.Polygon([(a/10,b/10) for a,b in e[3]]).buffer(1.5) for d in D.values() for e in d[1] if len(e[3])>2];n=0
for k,(x,z,a) in enumerate(C):
    p=sh.Polygon(planta(x,z,a,k))
    if p.intersects(vias) or any(p.intersects(h) for h in hay):print('no cabe',round(x),round(z));continue
    hay.append(p.buffer(1.5));n+=1;D[celda(x,z)][1].append([PRIMERO+k,2 if k%4 else 1,5,[[round(u*10),round(v*10)] for u,v in planta(x,z,a,k)],[]])
for c,d in D.items():escribir(ruta(*c),d)
print(n,'casas en',len(D),'celdas')
# Fichas neutras («sin dato de Catastro») para las casas nuevas, y todas las celdas de la zona con la receta de casas blancas de teja en lote de
# jardín: las de San Simón y San Sebastián iban como barrio popular, de techo plano. Luego: python3 source/casas/sumar.py conjuntosBavaria <celdas>
import json
F=Path(A).parents[0]/'casas/datos'
for c,d in D.items():
    f=F/f'{c[0]}_{c[1]}.json'
    if f.exists():
        o=json.loads(f.read_text());o.update({str(e[0]):[0]*5 for e in d[1] if str(e[0]) not in o});f.write_text(json.dumps(o,separators=(',',':')))
