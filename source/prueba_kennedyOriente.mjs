// Oriente de Kennedy: cada sitio se dibuja en los tres niveles, choca donde se ve, está sobre el suelo y no invade la calzada.
//   node source/prueba_kennedyOriente.mjs [carpeta dist]
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {pathToFileURL} from 'node:url'
import * as T from '../dist/three.module.min.js'
const dist=process.argv[2]?pathToFileURL(process.argv[2].replace(/\/?$/,'/')):new URL('../dist/',import.meta.url)
globalThis.fetch=async r=>new Response(await readFile(new URL(String(r).split('?')[0],dist)))
const imp=f=>import(new URL(f,dist)),{altura}=await imp('relieve.js'),A=await imp('kennedyOriente.js'),D=await imp('kennedyOrienteDatos.js'),{dentro}=await imp('almacenesMarcas.js')
const sedes=await readFile(new URL('sedes.js',dist),'utf8'),celdas=sedes.match(/enCeldas\('([^']+)'\),\(\)=>import\('\.\/kennedyOriente\.js'\)/)?.[1].split(' ')??[]
assert.deepEqual([...A.celdasKennedy].sort(),[...celdas].sort(),'celdas de sedes.js')
const crudas=new Set(celdas.flatMap(c=>{const [i,j]=c.split('_').map(Number);return [-1,0,1].flatMap(a=>[-1,0,1].map(b=>i+a+'_'+(j+b)))}))
const vias=[],solidos=[],vistos=new Set(),peso={},arboles=[],materiales=new Set(['solid','glass','road','paving','ladrilloFoto','grass','steel'])
const reja=[],caras=[],pastos=[],rayas=[]
for(const id of crudas){
 const d=JSON.parse(gunzipSync(await readFile(new URL('ciudad/urbana/'+id+'.bin',dist))))
 for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10])
 for(const z of d[2])z[1]=z[1].map(q=>[q[0]/10,q[1]/10])
 for(const p of d[3]){p[0]/=10;p[1]/=10}
 for(const v of d[0])for(let k=1;k<v[3].length;k++)vias.push([v[3][k-1],v[3][k],v[0]/100,v[2]])
 if(!celdas.includes(id)){for(const p of d[1]){assert.ok(!(p[0] in D.predios),'el predio '+p[0]+' vive en '+id+' y nadie lo quita');solidos.push(p)}continue}
 await A.prepararCelda(id);A.arboladoOnce(id,d);const uno=JSON.stringify(d);A.arboladoOnce(id,d);assert.equal(JSON.stringify(d),uno,'idempotente '+id)
 for(const p of d[1]){solidos.push(p);if(A.sustituye(p[0]))vistos.add(p[0])}
 arboles.push(...d[3])
 A.murosInstitucionales(id,(...r)=>{assert.ok(r.slice(0,5).every(Number.isFinite),'choque sin medida');reja.push(r)})
 for(const n of [0,1,2]){
  let c=0,turno=0,antes=0
  const punto=(m,p)=>{assert.ok(p.every(Number.isFinite)&&p[1]>-9&&p[1]<32,`${m} a ${p[1]} m en ${id}`);caras.push([p[0],p[1],p[2],m,n])}
  const b={face(m,p,col,uv){assert.ok(materiales.has(m),m);assert.ok(p.length===3||p.length===4,'cara de '+p.length);if(uv)assert.equal(uv.length,p.length*2);for(const q of p)punto(m,q);if(n===2&&D.parejas.some(q=>Math.hypot(p[0][0]-q[0][0],p[0][2]-q[0][1])<62))(m==='grass'?pastos:col===0xe9ebe2?rayas:[]).push(p.map(([x,y,z])=>[x,y+altura(x,z),z]));const [P,Q,R]=p.map(q=>new T.Vector3(...q));assert.ok(Q.sub(P).cross(R.sub(P)).length()>1e-7,'cara sin área '+m+' '+JSON.stringify(p));c+=p.length-2},
   box(m,k,x,y,z,w,h,l){assert.ok(w>0&&h>0&&l>0);punto(m,[x,y,z]);c+=12},rod(m,k,a,q,r,s,N=7){punto(m,a);punto(m,q);c+=N*2}}
  for(const _ of A.dibujar(b,{id},n,d,altura,T,null)){turno=Math.max(turno,c-antes);antes=c}
  assert.ok(turno<1500,`${id} suelta ${turno} triángulos en un turno`);(peso[id]??=[])[n]=c
 }
}
const ids=Object.keys(D.predios).filter(i=>D.predios[i]).map(Number)
assert.deepEqual([...vistos].sort(),ids.sort(),'huellas sin celda')
assert.ok(ids.length>20)
const aSeg=(p,a,b)=>{const u=b[0]-a[0],w=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*u+(p[1]-a[1])*w)/(u*u+w*w||1)));return Math.hypot(p[0]-a[0]-u*t,p[1]-a[1]-w*t)}
const holgura=p=>vias.reduce((m,[a,b,w,s])=>{const h=aSeg(p,a,b)-w;return h<m[0]?[h,s]:m},[1e9])
const contorno=r=>r.flatMap((a,i)=>{const b=r[(i+1)%r.length],n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/2)||1;return Array.from({length:n},(_,k)=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])})
const fallas=[],falla=(ok,t)=>{if(!ok)fallas.push(t)}
for(const i of ids)for(const p of contorno(D.predios[i])){const [h,v]=holgura(p);if(h<.25){falla(false,`el predio ${i} invade ${v} (${h.toFixed(1)} m) en ${p.map(q=>q.toFixed(0))}`);break}}
for(const [x,z,w,l,g] of reja)for(const [a,b] of [[0,0],[1,1],[1,-1],[-1,1],[-1,-1]]){const p=[x+a*w/2*Math.cos(g)-b*l/2*Math.sin(g),z+a*w/2*Math.sin(g)+b*l/2*Math.cos(g)],[h,v]=holgura(p);falla(h>.3,`choque sobre ${v} en ${p.map(q=>q.toFixed(0))}`)}
// Nada bajo sobre la calzada: los pisos no cuentan, las marquesinas y los vuelos van por encima de 2,6 m.
for(const [x,y,z,m,n] of caras)if(n===2&&y>.4&&y<2.6){const [h,v]=holgura([x,z]);if(h<0){falla(false,`${m} a ${y.toFixed(1)} m sobre ${v} en ${x.toFixed(0)},${z.toFixed(0)}`)}}
// En los tres niveles cada predio se levanta y llega al suelo: tiene vértices bajos junto a su contorno y otros por encima de 2,5 m.
for(const i of ids){const q=D.predios[i];for(const n of [0,1,2]){const cerca=caras.filter(([x,,z,,l])=>l===n&&q.some(p=>Math.hypot(p[0]-x,p[1]-z)<1.6));falla(cerca.some(c=>c[1]<.1),`el predio ${i} flota en el nivel ${n}`);falla(cerca.some(c=>c[1]>2.5),`el predio ${i} no se levanta en el nivel ${n}`)}}
// Las dos tribunas de tubo, las torres de luz y el campanario también se ven de lejos.
for(const [que,p] of [['tribuna norte',D.N(-11,0)],['tribuna oriental',D.E(-11,0)],['torre',D.torres[0]],['campanario',D.campanario]])for(const n of [0,1,2])falla(caras.some(([x,y,z,,l])=>l===n&&y>5&&Math.hypot(x-p[0],z-p[1])<60),`${que} no se dibuja en el nivel ${n}`)
// Las huellas no se enciman con las vecinas ni con los choques sueltos.
for(const i of ids)for(const p of solidos)if(p[0]!==i&&!ids.includes(p[0])){const q=p[3].find(q=>dentro(D.predios[i],...q));if(q){const m=[p[3].reduce((s,q)=>s+q[0],0)/p[3].length,p[3].reduce((s,q)=>s+q[1],0)/p[3].length];falla(!dentro(D.predios[i],...m),`el predio ${p[0]} queda dentro de ${i}`)}}
for(const p of ids)for(const q of D.arcos)falla(!dentro(D.predios[p],q[0],q[1]),'edificio en una cancha')
// Galpones y arrumes del patio: libres de predios y sin montarse unos en otros.
const bultos=[...D.galpones,...D.arrumes].map(([x,z,a,l,w])=>D.caja(D.eje(x,z,a),-l/2,l/2,-w/2,w/2))
for(const [i,r] of bultos.entries()){for(const p of solidos)falla(![...contorno(r),r[0]].some(q=>dentro(p[3],...q))&&!p[3].some(q=>dentro(r,...q)),`el bulto ${i} se monta en el predio ${p[0]}`);for(const o of bultos.slice(i+1))falla(!contorno(r).some(q=>dentro(o,...q))&&!contorno(o).some(q=>dentro(r,...q)),`el bulto ${i} se monta en otro`)}
// Las líneas de las canchas parejas quedan por encima de su pasto.
// Se mide donde cada raya cae sobre un paño de pasto.
{const sobre=([x,,z])=>{let m=null;for(const p of pastos)for(let i=1;i<p.length-1;i++){const [A,B,C]=[p[0],p[i],p[i+1]],d=(B[2]-C[2])*(A[0]-C[0])+(C[0]-B[0])*(A[2]-C[2]);if(Math.abs(d)<1e-6)continue;const w=((B[2]-C[2])*(x-C[0])+(C[0]-B[0])*(z-C[2]))/d,v=((C[2]-A[2])*(x-C[0])+(A[0]-C[0])*(z-C[2]))/d;if(w>=0&&v>=0&&w+v<=1)m=Math.max(m??-9,w*A[1]+v*B[1]+(1-w-v)*C[1])}return m}
 let n=0,bajas=0;for(const p of rayas)for(const q of p){const y=sobre(q);if(y===null)continue;n++;if(q[1]<=y+.004)bajas++}
 falla(bajas<n*.02,`el pasto tapa las líneas de una cancha en ${bajas} de ${n} puntos`);if(process.env.VER)console.log('líneas',n,bajas)
 falla(n>400,'sin líneas en las canchas parejas: '+n)}
// Ni un árbol dentro de una cancha o de un edificio.
const {canchas}=await imp('canchasDatos.js'),todas=[...celdas.flatMap(c=>canchas[c]??[]),...D.multicanchas,...D.sinteticas]
for(const [x,z] of arboles){for(const [a,b,g,L,W] of todas){const u=Math.cos(g),v=Math.sin(g);falla(!(Math.abs((x-a)*u+(z-b)*v)<L/2&&Math.abs((z-b)*u-(x-a)*v)<W/2),`árbol en la cancha ${a},${b}`)}for(const i of ids)falla(!dentro(D.predios[i],x,z),'árbol dentro de '+i)}
// Los pisos pintados no pisan una calzada con nombre.
for(const [t,r] of D.suelos)for(const p of contorno(r)){const [h,v]=holgura(p);if(h<.1&&!/servicio/.test(v)){falla(false,`piso ${t} sobre ${v} en ${p.map(q=>q.toFixed(0))}`);break}}
// Cupos del parqueadero: en su piso, sin edificio y sin otro encima.
for(const l of A.parqueaderos)for(const [i,c] of l.cajones.entries()){falla(l.pisos.some(p=>dentro(p,c.x,c.z)),`cupo fuera del asfalto ${c.x.toFixed(0)},${c.z.toFixed(0)}`);falla(!solidos.some(p=>dentro(p[3],c.x,c.z)),`cupo bajo un edificio ${c.x.toFixed(0)},${c.z.toFixed(0)}`);for(const o of l.cajones.slice(i+1))falla(Math.hypot(o.x-c.x,o.z-c.z)>2.3,'cupos encimados')}
for(const [id,[a,b,c]] of Object.entries(peso))falla(a<1100&&b<3600&&c<12500,id+' pesa '+[a,b,c])
assert.deepEqual([...new Set(fallas)],[])
console.log('Oriente de Kennedy:',ids.length,'predios ·',reja.length,'choques sueltos · triángulos lejos/medio/cerca',JSON.stringify(Object.fromEntries(Object.entries(peso).filter(p=>p[1][2]))))
process.exit(0)
