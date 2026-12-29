// Escaleras de la ladera: cada peldaño mira hacia arriba, sigue el terreno, no pisa la calzada ni entra en un predio, y el
// sendero que había debajo ya no se dibuja.
//   node source/prueba_usmeSurEscaleras.mjs        VER=1 muestra el peso por celda
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
const dist=new URL('../dist/',import.meta.url);globalThis.fetch=async r=>new Response(await readFile(new URL(String(r).split('?')[0],dist)))
// El relieve sale de la misma carpeta que el módulo: si no, una copia dañada se mide sobre terreno plano.
const M=process.env.MODULO??new URL('usmeSurEscaleras.js',dist).href,{altura}=await import(new URL('relieve.js',M).href),E=await import(M),{escaleras}=await import('../dist/usmeSurEscalerasDatos.js'),{dentro}=await import('../dist/colegiosNorte.js')
const lista=(await readFile(new URL('sedes.js',dist),'utf8')).match(/enCeldas\('([^']+)'\),\(\)=>import\('\.\/usmeSurEscaleras\.js'\)/)[1].split(' ').sort();assert.deepEqual(lista,E.celdasEscaleras,'celdas en sedes.js')
let tramos=0,peldanos=0,quitados=0;const peso={}
for(const id of E.celdasEscaleras){
 const d=JSON.parse(gunzipSync(await readFile(new URL('ciudad/urbana/'+id+'.bin',dist))));for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);for(const z of d[2])z[1]=z[1].map(q=>[q[0]/10,q[1]/10]);for(const a of d[3]){a[0]/=10;a[1]/=10}
 await E.prepararCelda(id);E.arboladoOnce(id,d);const n0=JSON.stringify(d);E.arboladoOnce(id,d);assert.equal(JSON.stringify(d),n0);quitados+=d[2].filter(z=>z[2]==='mapa').length
 const aVia=(x,z)=>d[0].reduce((m,v)=>{for(let i=1;i<v[3].length;i++){const a=v[3][i-1],b=v[3][i],u=b[0]-a[0],w=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*w)/(u*u+w*w||1)));m=Math.min(m,Math.hypot(x-a[0]-u*t,z-a[1]-w*t)-v[0]/100)}return m},99)
 for(const n of [2,1,0]){
  let caras=0,turno=0,mayor=0
  const b={face(m,p){caras+=2;turno++;assert.ok(p.flat().every(Number.isFinite));if(n===2){for(const q of p)assert.ok(q[1]>-1.6&&q[1]<1.9,`${id}: peldaño a ${q[1].toFixed(2)} m del suelo en ${q[0].toFixed(1)},${q[2].toFixed(1)}`)
    const y=p.map(q=>q[1]+altura(q[0],q[2]));if(Math.max(...y)-Math.min(...y)<.001){const [A,B,C]=p,Y=(B[2]-A[2])*(C[0]-A[0])-(B[0]-A[0])*(C[2]-A[2]);assert.ok(Y>0,'peldaño boca abajo en '+id);assert.ok(Math.min(...p.map(q=>q[1]))>.02,id+': el terreno asoma sobre un peldaño');peldanos++}}
   for(const q of p){assert.ok(aVia(q[0],q[2])>.1,`${id}: escalera en la calzada ${q[0].toFixed(1)},${q[2].toFixed(1)}`)}},rod(){caras+=8;turno++}}
  for(const _ of E.dibujar(b,{id},n,d,altura)){mayor=Math.max(mayor,turno);turno=0}
  assert.ok(Math.max(mayor,turno)<700,id+' trabaja de más en un turno');(peso[id]??=[])[2-n]=caras
 }
 assert.ok(peso[id][0]<17000&&peso[id][2]<900,id+' pesa '+peso[id])
 for(const [,...q] of escaleras[id]??[]){tramos++;for(let i=0;i<q.length;i+=2)assert.ok(!d[1].some(p=>dentro(p[3],q[i],q[i+1])),`${id}: escalera dentro de un predio en ${q[i]},${q[i+1]}`)}
}
assert.ok(quitados>60,'quedan senderos debajo: sólo se quitaron '+quitados)
if(process.env.VER)console.log(peso)
console.log(`Escaleras de la ladera: ${tramos} tramos, ${peldanos} peldaños en ${E.celdasEscaleras.length} celdas; ${quitados} senderos del mapa reemplazados`)
