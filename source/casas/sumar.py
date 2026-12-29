"""Suma celdas nuevas a una receta sin volver a publicar toda la ciudad: sumar.py <receta> <celda...>.
Lee source/casas/datos/<celda>.json; si no está, la escribe con fichas en cero, que son «sin dato de Catastro»: la casa sale de
su huella, sus pisos y la receta. Toca sólo los bloques de esas celdas y dist/casasIndice.js."""
import json,os,re,sys,hashlib
from celdas import abrir
r=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..');I=r+'/dist/casasIndice.js'
def area(p):return abs(sum(p[k][0]*p[k-1][1]-p[k-1][0]*p[k][1] for k in range(len(p))))/200
receta,*nuevas=sys.argv[1:];t=open(I).read()
def lee(n):return json.loads(re.search(rf'^const {n}=(.*)$',t,re.M)[1])
R,B=lee('recetas'),lee('bloques')
for c in nuevas:
    f=f'{r}/source/casas/datos/{c}.json';P=abrir(c)[1]
    if not os.path.exists(f):json.dump({str(e[0]):[0]*5 for e in P},open(f,'w'),separators=(',',':'))
    d=json.load(open(f));i,j=map(int,c.split('_'));k=f'{i//4}_{j//4}';b=f'{r}/dist/ciudad/casas/{k}.json'
    v=json.load(open(b)) if os.path.exists(b) else {}
    v[c]={str(e[0]):d[str(e[0])] for e in P if e[1]<=6 and e[2] in(0,1,3,5,6) and area(e[3])<=6000}
    v={q:v[q] for q in sorted(v)};s=json.dumps(v,separators=(',',':')).encode();open(b,'wb').write(s);B[k]=hashlib.sha256(s).hexdigest()[:8]
    for l in R:R[l]=' '.join(q for q in R[l].split(' ') if q!=c)
    R[receta]=' '.join(sorted([*R[receta].split(' '),c]));print(c,len(v[c]),'casas en',k)
J=lambda o:json.dumps(o,separators=(',',':'))
for n,o in(('recetas',R),('bloques',dict(sorted(B.items())))):t=re.sub(rf'^const {n}=.*$',lambda m:f'const {n}={J(o)}',t,flags=re.M)
open(I,'w').write(t)
"""Suma celdas nuevas a una receta sin volver a publicar toda la ciudad: sumar.py <receta> <celda...>.
Lee source/casas/datos/<celda>.json; si no está, la escribe con fichas en cero, que son «sin dato de Catastro»: la casa sale de
su huella, sus pisos y la receta. Toca sólo los bloques de esas celdas y dist/casasIndice.js."""
import json,os,re,sys,hashlib
from celdas import abrir
r=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..');I=r+'/dist/casasIndice.js'
def area(p):return abs(sum(p[k][0]*p[k-1][1]-p[k-1][0]*p[k][1] for k in range(len(p))))/200
receta,*nuevas=sys.argv[1:];t=open(I).read()
def lee(n):return json.loads(re.search(rf'^const {n}=(.*)$',t,re.M)[1])
R,B=lee('recetas'),lee('bloques')
for c in nuevas:
    f=f'{r}/source/casas/datos/{c}.json';P=abrir(c)[1]
    if not os.path.exists(f):json.dump({str(e[0]):[0]*5 for e in P},open(f,'w'),separators=(',',':'))
    d=json.load(open(f));i,j=map(int,c.split('_'));k=f'{i//4}_{j//4}';b=f'{r}/dist/ciudad/casas/{k}.json'
    v=json.load(open(b)) if os.path.exists(b) else {}
    v[c]={str(e[0]):d[str(e[0])] for e in P if e[1]<=6 and e[2] in(0,1,3,5,6) and area(e[3])<=6000}
    v={q:v[q] for q in sorted(v)};s=json.dumps(v,separators=(',',':')).encode();open(b,'wb').write(s);B[k]=hashlib.sha256(s).hexdigest()[:8]
    for l in R:R[l]=' '.join(q for q in R[l].split(' ') if q!=c)
    R[receta]=' '.join(sorted([*R.get(receta,'').split(),c]));print(c,len(v[c]),'casas en',k)
J=lambda o:json.dumps(o,separators=(',',':'))
for n,o in(('recetas',R),('bloques',dict(sorted(B.items())))):t=re.sub(rf'^const {n}=.*$',lambda m:f'const {n}={J(o)}',t,flags=re.M)
open(I,'w').write(t)
"""Suma celdas nuevas a una receta sin volver a publicar toda la ciudad: sumar.py <receta> <celda...>.
Lee source/casas/datos/<celda>.json; si no está, la escribe con fichas en cero, que son «sin dato de Catastro»: la casa sale de
su huella, sus pisos y la receta. Toca sólo los bloques de esas celdas y dist/casasIndice.js."""
import json,os,re,sys,hashlib
from celdas import abrir
r=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..');I=r+'/dist/casasIndice.js'
def area(p):return abs(sum(p[k][0]*p[k-1][1]-p[k-1][0]*p[k][1] for k in range(len(p))))/200
receta,*nuevas=sys.argv[1:];t=open(I).read()
def lee(n):return json.loads(re.search(rf'^const {n}=(.*)$',t,re.M)[1])
R,B=lee('recetas'),lee('bloques')
for c in nuevas:
    f=f'{r}/source/casas/datos/{c}.json';P=abrir(c)[1]
    if not os.path.exists(f):json.dump({str(e[0]):[0]*5 for e in P},open(f,'w'),separators=(',',':'))
    d=json.load(open(f));i,j=map(int,c.split('_'));k=f'{i//4}_{j//4}';b=f'{r}/dist/ciudad/casas/{k}.json'
    v=json.load(open(b)) if os.path.exists(b) else {}
    v[c]={str(e[0]):d[str(e[0])] for e in P if e[1]<=6 and e[2] in(0,1,3,5,6) and area(e[3])<=6000}
    v={q:v[q] for q in sorted(v)};s=json.dumps(v,separators=(',',':')).encode();open(b,'wb').write(s);B[k]=hashlib.sha256(s).hexdigest()[:8]
    for l in R:R[l]=' '.join(q for q in R[l].split(' ') if q!=c)
    R[receta]=' '.join(sorted([*R[receta].split(' '),c]));print(c,len(v[c]),'casas en',k)
J=lambda o:json.dumps(o,separators=(',',':'))
for n,o in(('recetas',R),('bloques',dict(sorted(B.items())))):t=re.sub(rf'^const {n}=.*$',lambda m:f'const {n}={J(o)}',t,flags=re.M)
open(I,'w').write(t)
