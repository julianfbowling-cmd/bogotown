// Calles comerciales de Ciudad Bolívar: escribe dist/bolivarCalles.js con el trazo de las cuadras, la gente, los puestos y las ventas
// de sus andenes. Vías de OpenStreetMap y locales de Catastro, tal como están en las celdas.
//   node source/ciudadBolivar/comercio.mjs
import {readFileSync,writeFileSync} from 'node:fs'
import {abrir,aTramo,que,celdaDe,azar} from './lugar.mjs'
import * as cable from '../../dist/cableBolivar.js'
const {ESCALINATA,RELLANO}=cable
const base=new URL('../../',import.meta.url).pathname,C=JSON.parse(readFileSync(new URL('celdas.json',import.meta.url))),suyas=new Set(C)
// clave: [[vía, x0, x1, z0, z1], ...]
const calles={
 lucero:[['Carrera 17G',-2380,-1950,16600,17320],['Calle 66A Sur',-2420,-2050,16600,16900]],
 quintas:[['Carrera 17F',-2230,-1900,16860,17320],['Calle 70C Sur',-2140,-1820,17120,17400]],
 cr17a:[['Carrera 17A',-1900,-1600,17100,17600]],
 sanfco:[['Carrera 19D',-3700,-3150,16000,16480]],
 vista:[['Transversal 18I',-3050,-2700,17050,17800]],
 paraiso:[['Carrera 27B',-4260,-4030,17500,18500],['Calle 71P Sur',-4540,-4120,18140,18220]],
 cr26:[['Carrera 26',-3520,-3150,18180,18820]],
 tesoro:[['Diagonal 77A Sur',-2500,-2100,18250,18360],['Carrera 18I',-2560,-2300,18400,18620]],
 acapulco:[['Calle 76 Sur',-1320,-1040,17700,17800]]
}
const red=v=>Math.round(v*10)/10,junto=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<.6,ejes={},anchos={}
for(const k in calles){
 const van=[];for(const id of C)for(const v of abrir(id)?.vias??[])for(const [n,x0,x1,z0,z1] of calles[k])if(v.nombre===n){anchos[k]??=v.w;for(let i=1;i<v.p.length;i++){const [a,b]=[v.p[i-1],v.p[i]],x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;if(x>x0&&x<x1&&z>z0&&z<z1&&!junto(a,b))van.push([a,b])}}
 const lineas=[];while(van.length){const o=van.shift().slice();for(let s=true;s;){s=false;for(let i=0;i<van.length;i++){const [a,b]=van[i];if(junto(o.at(-1),a))o.push(b);else if(junto(o.at(-1),b))o.push(a);else if(junto(o[0],a))o.unshift(b);else if(junto(o[0],b))o.unshift(a);else continue;van.splice(i,1);s=true;break}}lineas.push(o)}
 ejes[k]=lineas.map(o=>{const r=[o[0]];for(let i=1;i<o.length-1;i++)if(aTramo(o[i],r.at(-1),o[i+1])>.08)r.push(o[i]);r.push(o.at(-1));return r.map(p=>p.map(red))})
}
// ---------- Andenes ----------
const arbol=([x,z],r)=>{const [i,j]=celdaDe([x,z]).split('_').map(Number);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const t of abrir((i+a)+'_'+(j+b))?.arboles??[])if(Math.hypot(t[0]-x,t[1]-z)<r)return true;return false}
const libre=(p,m=.5)=>{const q=que(p,m);return !q.has('via')&&!q.has('edificio')&&!q.has('ciclorruta')&&!arbol(p,.7)}
const recorrer=(o,paso,f,desde=0)=>{let s=desde;for(let i=1,l=0;i<o.length;i++){const [a,b]=[o[i-1],o[i]],h=Math.hypot(b[0]-a[0],b[1]-a[1]),u=(b[0]-a[0])/h,v=(b[1]-a[1])/h;while(s<l+h){f([a[0]+u*(s-l),a[1]+v*(s-l)],u,v,s);s+=paso}l+=h}}
const caminan=[],quietos=[],puestos=[],ventas=[],lejos=(l,p,r)=>l.every(q=>Math.hypot(q[0]-p[0],q[1]-p[1])>r)
for(const k in ejes)for(const o of ejes[k])for(const g of [1,-1]){
 const lado=(p,u,v,s,d)=>[p[0]+u*s-v*g*d,p[1]+v*s+u*g*d],w=anchos[k],vivo=k==='lucero'||k==='quintas'
 // Ventas con sombrilla contra el bordillo, como en Lucero: dejan paso junto a las vitrinas.
 if(vivo)recorrer(o,3.4,(p,u,v,s)=>{const n=azar(p[0]+g,s);if(n>.62)return;const a=lado(p,u,v,0,w+.95);if([[-.9,.95],[.9,.95],[0,.35],[0,1.9]].every(([t,d])=>libre(lado(p,u,v,t,w+d),.16))&&lejos(ventas,a,2.7))ventas.push([...a.map(red),+Math.atan2(v,u).toFixed(3),g])},g>0?4:6)
 recorrer(o,vivo?24:40,(p,u,v,s)=>{for(const d of [2.3,1.9,1.5,2.7]){const r=[0,4,8,12,16].map(t=>lado(p,u,v,t,w+d));if(r.every(q=>libre(q,.35)&&lejos(ventas,q,1.1))&&lejos(caminan,r[0],vivo?9:14)){caminan.push([...r[0],...r[4]].map(red));break}}},g>0?6:17)
 recorrer(o,vivo?30:48,(p,u,v,s)=>{for(const d of [2.4,1.9,1.5]){const a=lado(p,u,v,0,w+d),b=lado(p,u,v,.95,w+d);if(libre(a,.35)&&libre(b,.35)&&lejos(quietos,a,12)&&lejos(ventas,a,1.2)&&lejos(ventas,b,1.2)){quietos.push([...a,...b].map(red),[...b,...a].map(red));break}}},g>0?33:12)
 if(!vivo)recorrer(o,62,(p,u,v,s)=>{for(const d of [1.3,1.7]){const a=lado(p,u,v,0,w+d);if(libre(a,.4)&&lejos(puestos,a,30)){puestos.push(a.map(red));break}}},g>0?20:51)
}
// En los parques, la plaza de mercado y las estaciones del cable: unos pasean por los senderos y otros conversan.
{
 const {parques}=await import('../../dist/bolivarDatos.js'),{dentro}=await import('./lugar.mjs'),{estaciones}=cable
 const cosas=parques.flatMap(q=>[...q.juegos,...q.gym,...q.luces,...q.carteles]),cabe=p=>libre(p,.5)&&cosas.every(c=>Math.hypot(c[0]-p[0],c[1]-p[1])>1.8)
 for(const q of parques){
  for(const [w,l] of q.senderos)recorrer(l,21,(p,u,v)=>{const o=(azar(p[0],3)-.5)*w*.5,a=[p[0]-v*o,p[1]+u*o],r=[0,3,6,9].map(t=>[a[0]+u*t,a[1]+v*t]);if(r.every(b=>cabe(b)&&dentro(b,q.lindero)))caminan.push([...r[0],...r[3]].map(red))},5)
  const [piso]=q.pisos[0],m=[0,1].map(k=>piso.reduce((s,p)=>s+p[k],0)/piso.length);let n=0
  for(let i=0;i<400&&n<7;i++){const g=azar(i,1)*6.283,r=6+azar(i,2)*(q.id==='mirador'?42:22),a=[m[0]+r*Math.cos(g),m[1]+r*Math.sin(g)],b=[a[0]+.9*Math.cos(g*3),a[1]+.9*Math.sin(g*3)];if([a,b].every(p=>dentro(p,piso)&&cabe(p)&&!q.pisos.slice(1).some(([s])=>dentro(p,s)))&&lejos(quietos,a,6)){quietos.push([...a,...b].map(red),[...b,...a].map(red));n++}}
 }
 for(const [x,z] of [[-2101,17018],[-2115,17006],[-2129,16986]])for(const [a,b] of [[[x-3.4,z+3],[x-2.9,z+3.8]]])if(libre(a,.3)&&libre(b,.3))quietos.push([...a,...b].map(red),[...b,...a].map(red))
 for(const e of estaciones.slice(1))for(const [t,d] of [[-5,4],[-7,-3]]){const a=e.L.xz(e.s(t),e.puerta+d),b=e.L.xz(e.s(t-.9),e.puerta+d);// Contra el murete del rellano, que les tapa medio cuerpo, no se para nadie.
  if(libre(a,.3)&&libre(b,.3)&&!(e.id==='paraiso'&&a[1]>ESCALINATA[3]&&a[1]<ESCALINATA[3]+3))quietos.push([...a,...b].map(red),[...b,...a].map(red))}
}
const J=JSON.stringify,celdas=new Set()
for(const k in ejes)for(const o of ejes[k])recorrer(o,4,(p,u,v)=>{for(const d of [-12,0,12])celdas.add(celdaDe([p[0]-v*d,p[1]+u*d]))})
// La escalinata pintada y el rellano del Mirador van sobre el terreno: quien conversa ahí lleva un 1 y pisa la losa.
for(const q of quietos)if(q[0]>ESCALINATA[0]&&q[0]<RELLANO&&q[1]>ESCALINATA[2]&&q[1]<ESCALINATA[3])q.push(1)
const escribir=()=>writeFileSync(base+'dist/bolivarCalles.js',`// Lo escribe source/ciudadBolivar/comercio.mjs. Trazo de las calles: © colaboradores de OpenStreetMap (ODbL).
export const ejes=${J(ejes)}
// Cuadras por donde pasan.
export const celdasCalle=new Set('${[...celdas].filter(c=>suyas.has(c)).sort().join(' ')}'.split(' '))
const caminan=${J(caminan)}
const quietos=${J(quietos)}
// Vecinos adultos: unos recorren el andén y otros conversan de a dos. Los mueve vendedores.js, con su tope de personas a la vez.
const modelos=['mujer05','hombre17','oficina06','mujer14','hombre07','mujer07','oficinaf04','hombre20','mujer04','hombre05']
export const genteBolivar=[...caminan.map((r,i)=>({x:r[0],z:r[1],a:0,modelo:modelos[i%10],ruta:r})),...quietos.map(([x,z,X,Z,capa],i)=>({x,z,a:Math.atan2(X-x,Z-z),modelo:modelos[(i*3+1)%10],capa:!!capa}))]
/** Ventas con sombrilla de Lucero y Quintas del Sur: [x, z, rumbo de la calle, lado]. Las dibuja bolivarSitios.js. */
export const ventas=${J(ventas)}
/** Puestos de tinto, fruta y dulces: vendedores.js los acomoda en el andén más cercano. */
export const puestosBolivar=${J(puestos)}.map(([x,z])=>({x,z,cat:'comercial'}))
`)
escribir()
// Sale quien pise el umbral de una casa o quede con la cabeza en un toldo: se arma la cuadra y se mira.
{
 globalThis.createImageBitmap??=async()=>({width:2048,height:2048,close(){}});globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
 const {sobreLosPies,pasos}=await import('./pisoDibujado.mjs'),{preparar}=await import('../prueba_carga.mjs'),carga=await preparar(false),{altura}=await carga.cargar('relieve'),{pieEnCapa,pisosCerro}=await carga.cargar('pisosCerro'),capas=await carga.cargar('cableBolivar'),{genteBolivar}=await carga.cargar('bolivarCalles')
 capas.preparar(altura,t=>t);pisosCerro.push(...capas.capas);const P=genteBolivar.flatMap((q,i)=>pasos(q).map(([x,z])=>({i,x,z,capa:q.capa})))
 const r=await sobreLosPies(carga,P.map(({x,z,capa})=>[x,z,capa?(x,z)=>pieEnCapa(x,z,altura(x,z)):(x,z)=>altura(x,z)+.2])),fuera=new Set(P.filter((_,k)=>r[k][0]>.1).map(p=>p.i)),n=caminan.length
 for(let i=genteBolivar.length-1;i>=0;i--)if(i<n?fuera.has(i):fuera.has(i)||fuera.has(n+((i-n)^1)))(i<n?caminan:quietos).splice(i<n?i:i-n,1)
 console.log(fuera.size,'personas salen por el piso');escribir();carga.limpiar?.()
}
for(const k in ejes)console.log(k,ejes[k].length,'tramos',Math.round(ejes[k].reduce((s,o)=>s+o.reduce((t,p,i)=>i?t+Math.hypot(p[0]-o[i-1][0],p[1]-o[i-1][1]):0,0),0)),'m, w',anchos[k])
console.log(caminan.length,'caminan',quietos.length,'quietos',puestos.length,'puestos',ventas.length,'ventas',celdas.size,'celdas')
process.exit(0)
