// Escaleras de barrio de Ciudad Bolívar: cada peldaño mira hacia arriba, sigue el terreno, no pisa la calzada ni entra en un predio, y
// el sendero que había debajo ya no se dibuja.
//   node source/prueba_bolivarEscaleras.mjs        VER=1 muestra el peso por celda
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
const dist=new URL('../dist/',import.meta.url);globalThis.fetch=async r=>new Response(await readFile(new URL(String(r).split('?')[0],dist)))
const {altura}=await import('../dist/relieve.js'),E=await import(process.env.MODULO??'../dist/bolivarEscaleras.js'),{escaleras}=await import('../dist/bolivarEscalerasDatos.js'),{dentro}=await import('../dist/colegiosNorte.js')
const lista=(await readFile(new URL('sedes.js',dist),'utf8')).match(/enCeldas\('([^']+)'\),\(\)=>import\('\.\/bolivarEscaleras\.js'\)/)[1].split(' ').sort();assert.deepEqual(lista,[...E.celdasEscaleras].sort(),'celdas en sedes.js')
const HUELLAS=new Set(['#c3beb2','#bab5a9','#c8c3b8'])
let asoma=0,muestras=0,tramos=0,peldanos=0,quitados=0,pintados=0;const peso={}
for(const id of E.celdasEscaleras){
 const d=JSON.parse(gunzipSync(await readFile(new URL('ciudad/urbana/'+id+'.bin',dist))));for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);for(const z of d[2])z[1]=z[1].map(q=>[q[0]/10,q[1]/10]);for(const a of d[3]){a[0]/=10;a[1]/=10}
 await E.prepararCelda(id);E.arboladoOnce(id,d);const n0=JSON.stringify(d);E.arboladoOnce(id,d);assert.equal(JSON.stringify(d),n0);quitados+=d[2].filter(z=>z[2]==='mapa').length
 const aVia=(x,z)=>d[0].reduce((m,v)=>{for(let i=1;i<v[3].length;i++){const a=v[3][i-1],b=v[3][i],u=b[0]-a[0],w=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*w)/(u*u+w*w||1)));m=Math.min(m,Math.hypot(x-a[0]-u*t,z-a[1]-w*t)-v[0]/100)}return m},99)
 for(const n of [2,1,0]){
  let caras=0,turno=0,mayor=0
  const b={face(m,p,c){caras+=2;turno++;assert.ok(p.flat().every(Number.isFinite));if(n===2){for(const q of p)assert.ok(q[1]>-1.9&&q[1]<1.9,`${id}: peldaño a ${q[1].toFixed(2)} m del suelo en ${q[0].toFixed(1)},${q[2].toFixed(1)}`)
    // Huella: las dos puntas de cada orilla van a la misma cota. Ninguna orilla queda por debajo del prado.
    const y=p.map(q=>q[1]+altura(q[0],q[2]));if(p.length===4&&c.startsWith('#')&&HUELLAS.has(c)&&Math.abs(y[0]-y[1])<.001&&Math.abs(y[2]-y[3])<.001){const [A,B,C]=p,Y=(B[2]-A[2])*(C[0]-A[0])-(B[0]-A[0])*(C[2]-A[2]);assert.ok(Y>0,'peldaño boca abajo en '+id);for(let a=0;a<=1;a+=.25)for(let e=0;e<=1;e+=.25){const m=(i,j)=>[0,2].map(q=>p[i][q]+(p[j][q]-p[i][q])*a),[u,v]=m(0,1),[U,V]=m(3,2),x=u+(U-u)*e,z=v+(V-v)*e,h=y[0]+(y[3]-y[0])*e-altura(x,z);if(h<.145)asoma++;muestras++}peldanos++}}
   for(const q of p)assert.ok(aVia(q[0],q[2])>.05,`${id}: escalera en la calzada ${q[0].toFixed(1)},${q[2].toFixed(1)}`)},rod(){caras+=8;turno++}}
  for(const _ of E.dibujar(b,{id},n,d,altura)){mayor=Math.max(mayor,turno);turno=0}
  assert.ok(Math.max(mayor,turno)<700,id+' trabaja de más en un turno: '+Math.max(mayor,turno));(peso[id]??=[])[2-n]=caras
 }
 assert.ok(!peso[id][2],id+' se dibuja de lejos')
 for(const [a,b,c,e,,color] of escaleras[id]){tramos++;pintados+=color;for(const t of [0,.5,1])assert.ok(!d[1].some(p=>dentro(p[3],a/10+(c-a)/10*t,b/10+(e-b)/10*t)),`${id}: escalera dentro de un predio en ${a/10},${b/10}`)}
}
const mayor=Object.entries(peso).sort((a,b)=>b[1][0]-a[1][0]).slice(0,5);assert.ok(mayor[0][1][0]<60000,'pesa '+mayor[0])
assert.ok(peldanos>15000&&asoma<muestras*.001,`el prado asoma en ${asoma} de ${muestras} puntos`)
assert.ok(quitados>60,'quedan senderos debajo: sólo se quitaron '+quitados)
if(process.env.VER)console.log(mayor)
console.log(`Escaleras de Ciudad Bolívar: ${tramos} tramos (${pintados} pintados), ${peldanos} peldaños en ${E.celdasEscaleras.length} celdas; ${quitados} senderos del mapa reemplazados`)
