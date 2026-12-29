// Ventura Terreros, Gran Plaza Soacha, Mercurio y Unisur: cada cuerpo en su sitio, nada sobre la calzada ni encima de una casa, puertas a
// las que se llega, cupos libres, logos en vector y tope de peso.   node source/prueba_hitosSoacha.mjs
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
const dist=new URL('../dist/',import.meta.url),{floor,min,max,hypot,ceil}=Math
globalThis.fetch=async r=>{try{return new Response(await readFile(new URL(String(r).split('?')[0],dist)))}catch{return new Response(null,{status:404})}}
const T=await import('../dist/three.module.min.js'),{altura}=await import('../dist/relieve.js'),{dentro}=await import('../dist/almacenesMarcas.js'),{plantasTM}=await import('../dist/plantaTM.js'),{sectorUrbano}=await import('../dist/urbana.js')
const sedes=await readFile(new URL('sedes.js',dist),'utf8'),materiales=new Set(['solid','glass','road','ladrilloFoto'])
const aSeg=(x,z,a,b)=>{const u=b[0]-a[0],w=b[1]-a[1],t=max(0,min(1,((x-a[0])*u+(z-a[1])*w)/(u*u+w*w||1)));return hypot(x-a[0]-u*t,z-a[1]-w*t)}
const contorno=r=>r.flatMap((a,i)=>{const b=r[(i+1)%r.length],n=ceil(hypot(a[0]-b[0],a[1]-b[1])/2)||1;return Array.from({length:n},(_,k)=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])})
const abrir=async id=>{const d=JSON.parse(gunzipSync(await readFile(new URL('ciudad/urbana/'+id+'.bin',dist))));for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);for(const p of d[3]){p[0]/=10;p[1]/=10}return d}
const TOPE={2:3600,1:520,0:200} // caras por celda
const todos=[]
for(const [modulo,logos] of [['venturaTerreros',['logoVentura']],['granPlazaSoacha',[]],['mercurioSoacha',['logoMercurio','logoCineColombia']],['unisur',['logoUnisur','logoOlimpica','logoCafam']]]){
 const M=await import('../dist/'+modulo+'.js'),fuente=await readFile(new URL(modulo+'.js',dist),'utf8')
 const puestas=sedes.match(new RegExp("enCeldas\\('([^']+)'\\),\\(\\)=>import\\('\\./"+modulo+"\\.js'\\)"))?.[1].split(' ')??[]
 assert.deepEqual([...M.celdas].sort(),puestas.sort(),'celdas de '+modulo+' en sedes.js');assert.ok(!/rotulo\(|fillText|createElement/.test(fuente),'letrero con texto en '+modulo)
 for(const l of logos)for(const n of [0,1,2]){const q=M[l](n);assert.ok(q.length&&q.every(([c,p])=>/^#/.test(c)&&(p.length===3||p.length===4)&&p.flat().every(Number.isFinite)),l+' '+n);if(n<2)assert.ok(q.length<30,l+' pesa de lejos')}
 const vecinas=new Set(M.celdas.flatMap(c=>{const [i,j]=c.split('_').map(Number);return [-1,0,1].flatMap(a=>[-1,0,1].filter(b=>sectorUrbano(i+a,j+b)).map(b=>i+a+'_'+(j+b)))}))
 const vias=[],solidos=[],vistos=new Set(),peso={}
 for(const id of vecinas){
  const d=await abrir(id);for(const v of d[0])if(v.length<7)for(let k=1;k<v[3].length;k++)vias.push([v[3][k-1],v[3][k],v[0]/100,v[2]])
  if(M.celdas.includes(id)){
   await M.prepararCelda(id);M.arboladoOnce(id,d);const n0=JSON.stringify(d);M.arboladoOnce(id,d);assert.equal(JSON.stringify(d),n0,'idempotente '+id)
   for(const [x,z] of d[3])assert.ok(!Object.values(M.predios).some(p=>dentro(p,x,z)),'árbol dentro de '+modulo)
   for(const n of [0,1,2]){
    let caras=0;const punto=p=>assert.ok(p.every(Number.isFinite)&&p[1]>-8&&p[1]<45,id+' '+p)
    const b={face(m,p){assert.ok(materiales.has(m),m);assert.ok(p.length===3||p.length===4);p.forEach(punto);caras++},box(m,c,x,y,z,w,h,l){assert.ok(w>0&&h>0&&l>0);punto([x,y,z]);caras+=5},rod(m,c,a,q){punto(a);punto(q);caras+=4}}
    for(const _ of M.dibujar(b,{id},n,d,altura,T,null));
    assert.ok(caras<=TOPE[n],modulo+' '+id+' nivel '+n+': '+caras+' caras');(peso[id]??=[])[n]=caras
   }
  }
  for(const p of d[1]){solidos.push(p);if(M.sustituye(p[0]))vistos.add(p[0])}
 }
 const ids=Object.keys(M.predios).map(Number);assert.deepEqual([...vistos].sort(),ids.sort(),'huellas sin celda')
 const holgura=(x,z)=>vias.reduce((m,[a,b,w,s])=>{const h=aSeg(x,z,a,b)-w;return h<m[0]?[h,s]:m},[1e9])
 for(const i of ids){
  for(const [x,z] of contorno(M.predios[i])){const [h,s]=holgura(x,z);assert.ok(h>1.2,modulo+' '+i+' a '+h.toFixed(1)+' m de '+s+' en '+[x,z].map(Math.round))}
  for(const e of plantasTM)for(const [,q] of e.piezas)for(const [x,z] of q)assert.ok(!dentro(M.predios[i],x,z),modulo+' se mete en la estación '+e.nombre)
  // Los cuerpos no se enciman entre sí ni con otros predios.
  for(const p of solidos)if(p[0]!==i)for(const q of p[3])assert.ok(!dentro(M.predios[i],...q)||M.predios[i].some((a,k,r)=>aSeg(...q,a,r[(k+1)%r.length])<.9),'el predio '+p[0]+' entra en '+i+' por '+q)
 }
 for(const l of M.parqueaderos){
  for(const p of l.pisos)for(const [x,z] of contorno(p)){const [h,s]=holgura(x,z);assert.ok(h>.2,'piso de '+l.id+' a '+h.toFixed(1)+' m de '+s+' en '+[x,z].map(Math.round))}
  for(const c of l.cajones){assert.ok(l.pisos.some(p=>dentro(p,c.x,c.z)),l.id+' cupo fuera del asfalto '+[c.x,c.z].map(Math.round));assert.ok(!solidos.some(p=>dentro(p[3],c.x,c.z)||p[3].some((a,k,r)=>aSeg(c.x,c.z,a,r[(k+1)%r.length])<1.1)),l.id+' cupo contra un edificio '+[c.x,c.z].map(Math.round))}
  for(const [i,a] of l.cajones.entries())for(const b of l.cajones.slice(i+1))assert.ok(hypot(a.x-b.x,a.z-b.z)>2.3,l.id+' cupos encimados '+[a.x,a.z].map(Math.round))
 }
 todos.push([modulo,peso,M.parqueaderos.reduce((s,l)=>s+l.cupos.length,0)+' cupos'])
}
for(const t of todos)console.log(...t)
