// Rafael Uribe Uribe: cada sitio se dibuja en los tres niveles, choca donde se ve, queda sobre el suelo, no invade la calzada, se puede
// entrar y ningún árbol nace adentro.
//   node source/prueba_rafaelUribe.mjs        VER=1 muestra además el peso por celda
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
const dist=new URL('../dist/',import.meta.url);globalThis.fetch=async r=>new Response(await readFile(new URL(String(r).split('?')[0],dist)))
const T=await import('../dist/three.module.min.js'),{altura}=await import('../dist/relieve.js'),P=await import('../dist/rafaelUribe.js'),D=await import('../dist/rafaelUribeDatos.js'),{catastroUribe}=await import('../dist/rafaelUribeCatastro.js'),{dentro}=await import('../dist/colegiosNorte.js'),{celdaDe}=await import('../dist/almacenesMarcas.js')
const sedes=await readFile(new URL('sedes.js',dist),'utf8');assert.deepEqual((sedes.match(/enCeldas\('([^']+)'\),\(\)=>import\('\.\/rafaelUribe\.js'\)/)?.[1].split(' ')??[]).sort(),P.celdasUribe,'celdas de rafaelUribe en sedes.js')
const cache=new Map(),leer=id=>{if(!cache.has(id))cache.set(id,(async()=>{const d=JSON.parse(gunzipSync(await readFile(new URL('ciudad/urbana/'+id+'.bin',dist))));for(const p of [...d[0],...d[1],...d[2]]){const r=p[3]?.map?p[3]:p[1];if(r)r.forEach((q,i)=>r[i]=[q[0]/10,q[1]/10])}for(const a of d[3]){a[0]/=10;a[1]/=10}return d})());return cache.get(id)}
const vias=[],muros=[],vistos=new Set(),dibujado={},peso={},predios=new Set(),materiales=new Set(['solid','glass','road','paving','cement','ladrilloFoto','grass','old'])
for(const id of P.celdasUribe){for(const p of (await leer(id))[1])predios.add(p[0]);const [i,j]=id.split('_').map(Number);for(const a of [-1,0,1])for(const b of [-1,0,1]){const e=await leer((i+a)+'_'+(j+b)).catch(()=>null);if(e)for(const v of e[0])if(!v[6]&&!/servicio/i.test(v[2]??''))for(let k=1;k<v[3].length;k++)vias.push([v[3][k-1],v[3][k],v[0]/100,v[2]])}}
for(const id in catastroUribe)for(const p in catastroUribe[id])assert.ok(predios.has(+p),'no existe el predio '+p)
for(const s of P.sitios)for(const p of s.quita)assert.ok(predios.has(p),'no existe el predio '+p+' de '+s.id)
for(const id of P.celdasUribe){
 const d=await leer(id);await P.prepararCelda(id);P.arboladoOnce(id,d);const n0=JSON.stringify(d);P.arboladoOnce(id,d);assert.equal(JSON.stringify(d),n0,'idempotente '+id)
 P.murosInstitucionales(id,(x,z,w,h,a)=>{assert.ok([x,z,w,h,a].every(Number.isFinite),'choque sin medida en '+id);muros.push({x,z,w,h,a,id})})
 for(const n of [0,1,2]){
  let caras=0,turno=0,mayor=0;const punto=p=>{assert.ok(p.every(Number.isFinite)&&p[1]>-20&&p[1]<42,`${id} nivel ${n}: ${p}`);dibujado[n+celdaDe([p[0],p[2]])]=1}
  const cuenta=q=>{caras+=q;turno+=q},b={face(m,p){assert.ok(materiales.has(m),m);assert.ok(p.length===3||p.length===4,id);p.forEach(punto);cuenta(p.length-2)},rod(m,c,p,q,r,s,N=6){punto(p);punto(q);assert.ok(Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])>1e-4,'barra nula');cuenta(N*2)},box(m,c,x,y,z){punto([x,y,z]);cuenta(12)}}
  for(const _ of P.dibujar(b,{id},n,d,altura,T,{})){mayor=Math.max(mayor,turno);turno=0}
  assert.ok(Math.max(mayor,turno)<2600,`${id} nivel ${n}: turno de ${mayor} caras`);(peso[id]??=[0,0,0])[n]+=caras
 }
 for(const p of d[1])if(P.sustituye(p[0]))vistos.add(p[0])
 for(const [x,z] of d[3]){for(const e of P.edificios)assert.ok(!dentro(e.p,x,z),'árbol en un edificio de '+e.colegio);for(const s of P.sitios)for(const q of s.canchas)assert.ok(!dentro(q[1],x,z),'árbol en una cancha de '+s.id)}
 // La cantera pinta tierra, sin salirse de la celda.
 for(const z of d[2])if(z[2]==='recebo')for(const q of z[1])assert.ok([-1.6,0,1.6].some(e=>[-1.6,0,1.6].some(f=>celdaDe([q[0]+e,q[1]+f])===id)),'recebo fuera de '+id)
}
assert.equal(vistos.size,P.edificios.length,'edificios sin celda')
for(const c of P.sitios)if(c.edificios.length+c.pisos.length+c.canchas.length)for(const n of [1,2])assert.ok(c.lindero.some(q=>dibujado[n+celdaDe(q)]),`${c.id} no se dibuja en el nivel ${n}`)
for(const q of [D.torres.claret[0],D.torres.judas[0],D.portada.alas[0][0]])assert.ok(dibujado[0+celdaDe(q)],'no se ve de lejos '+q)
const aVia=(x,z)=>vias.reduce((m,[a,b,w,s])=>{if(Math.min(a[0],b[0])-30>x||Math.max(a[0],b[0])+30<x||Math.min(a[1],b[1])-30>z||Math.max(a[1],b[1])+30<z)return m;const u=b[0]-a[0],v=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1))),h=Math.hypot(x-a[0]-u*t,z-a[1]-v*t)-w;return h<m[0]?[h,s]:m},[1e9])
const malos=[]
for(const e of P.edificios)for(const [i,a] of e.p.entries())for(const t of [0,.25,.5,.75]){const b=e.p[(i+1)%e.p.length],x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,[h,s]=aVia(x,z);if(h<.6)malos.push(['edificio',e.colegio,s,x.toFixed(0),z.toFixed(0),h.toFixed(1)].join(' '))}
for(const s of P.sitios)for(const [t,q] of [...s.canchas.map(c=>['cancha',c[1]]),...s.pisos.map(c=>['piso',c[1]])])for(const [i,a] of q.entries())for(const k of [0,.5]){const b=q[(i+1)%q.length],x=a[0]+(b[0]-a[0])*k,z=a[1]+(b[1]-a[1])*k,[h,v]=aVia(x,z);if(h<.05)malos.push([t,s.id,v,x.toFixed(0),z.toFixed(0),h.toFixed(1)].join(' '))}
for(const m of muros)for(const u of [-.5,0,.5])for(const v of [-.5,0,.5]){const c=Math.cos(m.a),q=Math.sin(m.a),x=m.x+c*m.w*u-q*m.h*v,z=m.z+q*m.w*u+c*m.h*v,[h,s]=aVia(x,z);if(h<.3)malos.push(['choque',m.id,s,x.toFixed(0),z.toFixed(0),h.toFixed(1)].join(' '))}
assert.deepEqual([...new Set(malos)],[],'invade la calzada')
// Se puede entrar al cementerio por el vano de la portada, llegar a la iglesia del Claret y pasar por la portería de la Alcaldía.
const W=await import('../dist/rafaelUribeSeparadores.js');for(const q of W.separadores)for(const [x,z] of q){const [h,s]=aVia(x,z);assert.ok(h>.2,'separador sobre '+s+' '+[x,z])}
for(const [x,z] of W.copas){const [h,s]=aVia(x,z);assert.ok(h>.8,'árbol del separador en '+s+' '+[x,z])}
const libre=(x,z,m)=>!muros.some(r=>{const c=Math.cos(r.a),s=Math.sin(r.a);return Math.abs((x-r.x)*c+(z-r.z)*s)<r.w/2+m&&Math.abs((z-r.z)*c-(x-r.x)*s)<r.h/2+m})&&!P.edificios.some(e=>dentro(e.p,x,z))
{const [a,b]=D.portada.puerta,m=[(a[0]+b[0])/2,(a[1]+b[1])/2],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[-(b[1]-a[1])/l,(b[0]-a[0])/l];for(let t=-7;t<=7;t+=.3)assert.ok(libre(m[0]+n[0]*t,m[1]+n[1]*t,.4),'la entrada del cementerio está tapada en '+t.toFixed(1))}
for(const id in peso)assert.ok(peso[id][2]<34000&&peso[id][0]<3600,`${id} pesa ${peso[id]}`)
if(process.env.VER)console.table(peso)
console.log(`Rafael Uribe Uribe: ${P.sitios.length} sitios, ${P.edificios.length} edificios, ${muros.length} choques en ${P.celdasUribe.length} celdas`)
