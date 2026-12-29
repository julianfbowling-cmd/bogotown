// Barrios alrededor del Simón Bolívar: las celdas de Barrios Unidos usan su receta, las calles comerciales tienen locales de varios
// oficios, dos vecinos casi nunca venden lo mismo, y los tableros van sobre la cabeza y pegados a la fachada.
//   node source/prueba_simonBolivarComercio.mjs        VER=1 muestra el resumen por calle
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
globalThis.createImageBitmap??=async()=>({width:2048,height:2048,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const {preparar}=await import('./prueba_carga.mjs'),{cargar,limpiar}=await preparar(false)
try{
 const [T,casas,{celdasCasas},C,D]=await Promise.all(['three.module.min','casasPopulares','casasIndice','simonBolivarComercio','simonBolivarComercioDatos'].map(cargar))
 const base=new URL('../dist/',import.meta.url),celdas=[...celdasCasas].filter(([,r])=>Array.isArray(r)&&/^sb/.test(r[1])).map(([id])=>id)
 assert.ok(celdas.length>60,'faltan celdas con receta')
 for(const id of ['-8_9','-9_7','-10_10','-7_11','-9_19'])assert.ok(celdas.includes(id),'sin receta '+id)
 const cuenta={},fila=[],plano=()=>0,pesos=[];let vestidas=0
 for(const id of celdas){
  let f;for(const s of ['urbana/',''])f??=await readFile(new URL('ciudad/'+s+id+'.bin',base)).catch(()=>null);const d=JSON.parse(gunzipSync(f));for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10])
  await casas.prepararCelda(id);const caras=[[],[]]
  for(const [k,n] of [2,1].entries()){const b={face:(m,p,c)=>{for(const q of p)for(const v of q)assert.ok(Number.isFinite(v),'vértice roto en '+id);caras[k].push(p)},box(){},rod(){}};for(const _ of casas.dibujar(b,{id},n,{1:d[1],0:d[0],3:[]},plano,T,{carpinteria:{},pielPopular:{}}));}
  pesos.push([id,caras[0].length,caras[1].length]);if(caras[0].length>400)assert.ok(caras[1].length<caras[0].length*.65,'la versión de lejos de '+id+' pesa casi lo mismo')
  const B=C.conComercio({})
  for(const p of d[1]){const q={};B.vestir(q,{predio:p});vestidas++;if(!q.via)continue
   const c=[0,1].map(k=>p[3].reduce((s,e)=>s+e[k],0)/p[3].length),[of,t]=C.negocioEn(q.via,...c),o=cuenta[q.via]??={};o[q.comercio?of:'casa']=(o[q.comercio?of:'casa']??0)+1;fila.push([q.via,...c,of])}
 }
 for(const k in C.calles){const o=cuenta[k];assert.ok(o,'sin casas en '+k);const n=Object.values(o).reduce((a,b)=>a+b,0);assert.ok(Object.keys(o).length>=6,'pocos oficios en '+k);assert.ok((o.casa??0)<n*.3,'casi todo es casa en '+k)}
 let iguales=0;for(const a of fila){let m=[1e9];for(const b of fila)if(a!==b&&a[0]===b[0]){const d=Math.hypot(a[1]-b[1],a[2]-b[2]);if(d<m[0])m=[d,b]}if(m[1]?.[3]===a[3])iguales++}
 assert.ok(iguales<fila.length*.22,'vecinos con el mismo oficio: '+iguales+' de '+fila.length)
 for(const k in C.oficios)for(const t of C.oficios[k].slice(1)){assert.ok(!/[KW0-9]/.test(t),'letra sin trazo en '+t);for(const g of [.17,.24])for(const q of C.palabra(t,g).trazos)assert.ok(q.reduce((s,[a,b],i)=>{const [c,e]=q[(i+1)%4];return s+a*e-b*c},0)>0,'trazo al revés en '+t)}
 // Un frente solo, en cada calle: el tablero, sobre 2,2 m y a menos de 1,3 m de la pared.
 for(const k in D.ejes){const [a,e]=D.ejes[k][0],L=Math.hypot(e[0]-a[0],e[1]-a[1]),u=(e[0]-a[0])/L,v=(e[1]-a[1])/L,x=(a[0]+e[0])/2-v*8,z=(a[1]+e[1])/2+u*8,visto=[]
  const col=c=>({c,clone(){return this},multiplyScalar(){return this}}),B=C.conComercio({frente:c=>{c.poner('ob_c0',3,.16,.02,2.6,2.3);c.poner('a1',3,2.5,.1,2.6,.6);return true}})
  B.frente({q:{via:k,comercio:1,tipo:'panete'},n:2,L:6,vuelo:.4,principal:true,pisos:3,x,z,u,v,lejos:.02,andenEn:()=>0,cotas:{ANDEN:.16,PISO1:2.72,PISO:2.5},col,b:{face:(m,p)=>visto.push(...p)},poner(m,s,y,o,w,h){visto.push([s-w/2,y,o],[s+w/2,y+h,o])},P:(s,y,o=0)=>[s,y,o],cara:(m,c,s,e,l,h,o=0)=>visto.push([s,l,o],[e,h,o])})
  assert.ok(visto.length>20,'sin tablero en '+k);assert.ok(visto.every(([s,y,o])=>s>-.2&&s<6.2&&y>.1&&y<5&&o<1.6),'tablero fuera de su sitio en '+k);assert.ok(visto.filter(([,,o])=>o>.35).every(([,y])=>y>2.05),'algo sale a la altura de la cabeza en '+k)}
 if(process.env.VER)console.log(cuenta,pesos.sort((a,b)=>b[1]-a[1]).slice(0,8))
 console.log(`Barrios del Simón Bolívar: ${celdas.length} celdas con receta, ${vestidas} predios, ${fila.length} en calles comerciales, ${iguales} con el oficio de su vecino`)
}finally{limpiar?.()}
process.exit(0)
