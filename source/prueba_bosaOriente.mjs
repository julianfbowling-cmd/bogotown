// Oriente de Bosa: cada sitio se dibuja en los tres niveles, queda sobre el suelo, choca donde se ve y no invade la calzada.
//   node source/prueba_bosaOriente.mjs        VER=1 lista todo en vez de parar en el primero
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import * as T from '../dist/three.module.min.js'
const dist=new URL('../dist/',import.meta.url),fallas=[]
globalThis.fetch=async r=>readFile(new URL(String(r).split('?')[0],dist)).then(b=>new Response(b),()=>new Response(null,{status:404}))
const ok=(v,m)=>{if(v)return;if(process.env.VER)fallas.push(m);else assert.ok(false,m)}
const R=await import('../dist/relieve.js'),M=await import('../dist/bosaOriente.js'),D=await import('../dist/bosaOrienteDatos.js'),{celdaDe,dentro}=await import('../dist/almacenesMarcas.js'),{altura}=R
const {hypot,min,max,floor,cos,sin}=Math
const celdas=(await readFile(new URL('sedes.js',dist),'utf8')).match(/enCeldas\('([^']+)'\),\(\)=>import\('\.\/bosaOriente\.js'\)/)?.[1].split(' ')??[]
assert.deepEqual([...M.celdasBosaOriente],[...celdas],'celdas de sedes.js: node source/bosaOriente_celdas.mjs')
await R.cargarRelieve();for(const c of celdas)await M.prepararCelda(c)
// ---------- Vías y predios de la zona, en metros ----------
const crudas=new Map(),vias=new Map(),G=24
for(const c of celdas){const [i,j]=c.split('_').map(Number);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const id=i+a+'_'+(j+b);if(crudas.has(id))continue;let q;try{q=await readFile(new URL('ciudad/urbana/'+id+'.bin',dist))}catch{continue}
 const d=JSON.parse(gunzipSync(q));for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);for(const z of d[2])z[1]=z[1].map(q=>[q[0]/10,q[1]/10]);for(const p of d[3]){p[0]/=10;p[1]/=10}
 crudas.set(id,d);const red=structuredClone(d);if(celdas.includes(id))M.arboladoOnce(id,red) // en los patios de fábrica ya no hay vías de servicio
 for(const v of red[0])for(let k=1;k<v[3].length;k++){const [A,B]=[v[3][k-1],v[3][k]],w=v[0]/100+3;for(let x=floor((min(A[0],B[0])-w)/G);x<=floor((max(A[0],B[0])+w)/G);x++)for(let z=floor((min(A[1],B[1])-w)/G);z<=floor((max(A[1],B[1])+w)/G);z++){const n=x+'_'+z;vias.has(n)?vias.get(n).push([A,B,v[0]/100,v[2]]):vias.set(n,[[A,B,v[0]/100,v[2]]])}}}}
const aSeg=(p,a,b)=>{const u=b[0]-a[0],w=b[1]-a[1],t=max(0,min(1,((p[0]-a[0])*u+(p[1]-a[1])*w)/(u*u+w*w||1)));return hypot(p[0]-a[0]-u*t,p[1]-a[1]-w*t)}
const enVia=(p,m=0)=>(vias.get(floor(p[0]/G)+'_'+floor(p[1]/G))??[]).find(([a,b,w])=>aSeg(p,a,b)<w+m)
const orilla=r=>r.flatMap((a,i)=>{const b=r[(i+1)%r.length],n=Math.ceil(hypot(a[0]-b[0],a[1]-b[1]))||1;return Array.from({length:n},(_,k)=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])})
// ---------- Predios: ninguno sobre una vía ni encima de otro ----------
const mios=Object.entries(D.predios).filter(([,p])=>p).map(([i,p])=>[+i,p])
for(const [i,p] of mios){
 const q=orilla(p).find(z=>enVia(z,-.2));ok(!q,'predio '+i+' sobre '+(q&&enVia(q,-.2)[3])+' en '+q)
 for(const d of crudas.values())for(const o of d[1])if(!(o[0] in D.predios)&&hypot(o[3][0][0]-p[0][0],o[3][0][1]-p[0][1])<220){const z=orilla(p).find(z=>dentro(o[3],...z)&&dentro(o[3],z[0]+.7,z[1]+.7)&&dentro(o[3],z[0]-.7,z[1]-.7));ok(!z,'predio '+i+' se mete en '+o[0]+' en '+z)}
}
// ---------- Cada celda ----------
const pie=[],muros=[],topes=[1200,3200,9000],pesos={},vistos=new Set,materiales=new Set;let choques=0,arboles=0
for(const id of celdas){
 const d=structuredClone(crudas.get(id));if(!d)continue
 M.arboladoOnce(id,d);const n0=JSON.stringify(d);M.arboladoOnce(id,d);assert.equal(JSON.stringify(d),n0,'idempotente '+id)
 for(const p of d[1]){if(M.sustituye(p[0]))vistos.add(p[0]);ok(D.predios[p[0]]!==null,'sigue en pie '+p[0])}
 const bloques=[];M.murosInstitucionales(id,(x,z,w,l,a=0)=>{ok([x,z,w,l,a].every(Number.isFinite)&&w>0&&l>0,'choque roto en '+id);bloques.push([x,z,w,l,a])})
 const esquinas=([x,z,w,l,a])=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>[x+cos(a)*s*w/2-sin(a)*t*l/2,z+sin(a)*s*w/2+cos(a)*t*l/2])
 for(const [x,z] of d[3].filter(q=>Number.isInteger(q[0]))){arboles++;const b=bloques.find(b=>dentro(esquinas(b),x,z));ok(!b,'árbol dentro de '+b);ok(!enVia([x,z],.5),'árbol en la vía '+x+','+z);for(const [i,p] of mios)ok(!dentro(p,x,z),'árbol en '+i)}
 for(const n of [0,1,2]){
  let c=0;const punto=p=>ok(p.length===3&&p.every(Number.isFinite)&&p[1]>-32&&p[1]<45,id+' punto '+p)
  const anota=(x,y,z)=>{if(n===2&&y<2.2&&y>-6)pie.push([x,z])}
  const b={face(m,p,_,uv){materiales.add(m);ok(p.length===3||p.length===4,'cara de '+p.length);p.forEach(punto);ok(!uv||uv.length===p.length*2,'uv de '+m);p.forEach(q=>anota(...q));c+=p.length-2},box(m,_,x,y,z,w,h,l,a){materiales.add(m);punto([x,y,z]);ok(w>0&&h>0&&l>0,'caja vacía');if(y-h/2<2.2)for(const q of esquinas([x,z,w,l,a??0]))anota(q[0],max(0,y-h/2),q[1]);c+=12},rod(m,_,a,q,r,s,N=7){materiales.add(m);punto(a);punto(q);anota(...a);anota(...q);c+=N*2}}
  for(const _ of M.dibujar(b,{id},n,d,altura,T,null));(pesos[id]??=[])[n]=c;ok(c<=topes[n],id+' pesa '+c+' en '+n)
 }
 // Lo que choca se dibuja ahí, y nada de eso queda en una calzada.
 muros.push(...bloques)
}
const cerca=new Map();for(const p of pie){const k=floor(p[0]/8)+'_'+floor(p[1]/8);cerca.has(k)?cerca.get(k).push(p):cerca.set(k,[p])}
{
 const esquinas=([x,z,w,l,a])=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>[x+cos(a)*s*w/2-sin(a)*t*l/2,z+sin(a)*s*w/2+cos(a)*t*l/2])
 for(const q of muros){choques++
  const e=esquinas(q),s=[...orilla(e),[q[0],q[1]]].find(p=>enVia(p,.1));ok(!s,'choque sobre '+(s&&enVia(s,.1)[3])+' en '+(s??[]).map(v=>v.toFixed(1))+' de '+q.map(v=>+v.toFixed(1)))
  const R=max(1.2,min(q[2],q[3])*.5+.8);const o=[];for(let i=-3;i<4;i++)for(let j=-3;j<4;j++)o.push(...cerca.get(floor(q[0]/8)+i+'_'+(floor(q[1]/8)+j))??[]);ok(o.some(([x,z])=>{const u=(x-q[0])*cos(q[4])+(z-q[1])*sin(q[4]),v=-(x-q[0])*sin(q[4])+(z-q[1])*cos(q[4]);return Math.abs(u)<q[2]/2+R&&Math.abs(v)<q[3]/2+R}),'choque sin dibujo en '+q.map(v=>+v.toFixed(1)))}
}
ok([...materiales].every(m=>['solid','glass','grass','road','paving','old','clay','ladrilloFoto','concretoFoto'].includes(m)),'material nuevo: '+[...materiales])
for(const [i] of mios)ok(vistos.has(i),'huella sin celda '+i)
{ // Terminal del Sur: vehículos en el patio, sin pisarse ni meterse en el edificio.
 const V=await import('../dist/bosaOrienteTerminal.js'),Q=c=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>[c.x+cos(c.a)*s*c.ancho/2-sin(c.a)*t*c.largo/2,c.z+sin(c.a)*s*c.ancho/2+cos(c.a)*t*c.largo/2]),casa=crudas.get('-32_56').d?.[1]??crudas.get('-32_56')[1],edificio=casa.find(p=>p[0]===2205074948)[3]
 ok(V.cuposTerminal.filter(c=>c.clase==='b').length>=10,'faltan buses');for(const [i,c] of V.cuposTerminal.entries()){for(const z of orilla(Q(c))){ok(dentro(V.patioSur,...z),'vehículo fuera del patio '+c.clase+' '+z);ok(!dentro(edificio,...z),'vehículo en el edificio '+c.clase+' '+z)}for(const o of V.cuposTerminal.slice(i+1))ok(!orilla(Q(c)).some(z=>dentro(Q(o),...z)),'vehículos encimados '+[c.x,c.z])}
}
for(const l of M.parqueaderos.filter(l=>l.cajones))for(const [i,c] of l.cajones.entries()){ok(l.pisos.some(p=>dentro(p,c.x,c.z)),l.id+' cupo fuera');ok(!enVia([c.x,c.z],.8),l.id+' cupo en la vía '+c.x+','+c.z);for(const o of l.cajones.slice(i+1))ok(hypot(o.x-c.x,o.z-c.z)>2.3,l.id+' cupos encimados '+[c.x,c.z])}
const peor=n=>Object.entries(pesos).sort((a,b)=>b[1][n]-a[1][n])[0]
if(fallas.length){console.log([...new Set(fallas)].slice(0,+process.env.VER||80).join('\n'));console.log(fallas.length+' fallas');console.log(JSON.stringify(pesos));process.exit(1)}
console.log('Oriente de Bosa: '+celdas.length+' celdas, '+mios.length+' edificios, '+choques+' choques, '+arboles+' árboles; la más cargada de cerca '+peor(2).join(' ')+', de lejos '+peor(0).join(' '));process.exit(0)
