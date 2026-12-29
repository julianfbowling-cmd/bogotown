"""Pasa las celdas con comercio de Los Mártires a su receta mt_…, que es la misma de antes con las calles comerciales. Toca sólo la
lista de recetas y la hoja nueva en dist/casasIndice.js, y las listas de source/casas/familias. Las fichas por celda no cambian."""
import json,os,re,hashlib
r=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..');I=r+'/dist/casasIndice.js';t=open(I).read()
A={'an_soledad':'mt_soledad','obTaller':'mt_taller','norteIndustria':'mt_industria'};V=json.load(open(r+'/source/martires/celdasComercio.json'))
lee=lambda n:json.loads(re.search(rf'^const {n}=(.*)$',t,re.M)[1]);R,H=lee('recetas'),lee('hojas');M={}
for viejo,nuevo in A.items():
    q=set(R[viejo].split())|set(R.get(nuevo,'').split());m=sorted(c for c in q if c in V);R[viejo]=' '.join(sorted(q-set(m)));R[nuevo]=' '.join(m);M[nuevo]=m;print(nuevo,len(m))
H['lamina-vitrinas']=hashlib.sha256(open(r+'/dist/casas/carpinteria-vitrinas.webp','rb').read()).hexdigest()[:8]
J=lambda o:json.dumps(o,separators=(',',':'))
for n,o in(('recetas',R),('hojas',dict(sorted(H.items(),key=lambda q:q[0]+'~')))):t=re.sub(rf'^const {n}=.*$',lambda m:f'const {n}={J(o)}',t,flags=re.M)
open(I,'w').write(t)
F=r+'/source/casas/familias/'
for f in('antiguas','obrero','norte'):
    d=json.load(open(F+f+'_celdas.json'))
    for k in d:d[k]=[c for c in d[k] if not(k in A and c in V)]
    open(F+f+'_celdas.json','w').write(J(d)+'\n')
open(F+'martires_celdas.json','w').write(J(M)+'\n')
