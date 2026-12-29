// Calles comerciales de Venecia, Isla del Sol, Candelaria La Nueva y la ladera: cada una tiene locales de varios oficios, los tableros quedan por encima de la cabeza y no salen a la
// calzada, dos casas seguidas no repiten letrero, y la gente, los puestos y los bolardos van en el andén.
//   node source/prueba_tunjuelitoOccidenteComercio.mjs        VER=1 muestra el resumen por calle
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
globalThis.createImageBitmap??=async()=>({width:2048,height:2048,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const {preparar}=await import('./prueba_carga.mjs'),{cargar,limpiar}=await preparar(false)
try{
 const [T,casas,{celdasCasas,bloqueDe},C,G]=await Promise.all(['three.module.min','casasPopulares','casasIndice','tunjuelitoOccidenteComercio','tunjuelitoOccidenteGente'].map(cargar))
 const base=new URL('../dist/',import.meta.url),celdas=new Set(),vias=[],predios=[]
 for(const k in C.ejesComercio)for(const l of C.ejesComercio[k])for(let i=1;i<l.length;i++)for(let t=0;t<=1;t+=.1){const x=l[i-1][0]+(l[i][0]-l[i-1][0])*t,z=l[i-1][1]+(l[i][1]-l[i-1][1])*t;celdas.add(Math.floor((x+128)/256)+'_'+Math.floor((z+243)/256))}
 const datos={};for(const id of celdas){const d=datos[id]=JSON.parse(gunzipSync(await readFile(new URL('ciudad/urbana/'+id+'.bin',base))));for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);for(const a of d[3]){a[0]/=10;a[1]/=10};for(const v of d[0])for(let i=1;i<v[3].length;i++)vias.push([v[3][i-1],v[3][i],v[0]/100]);predios.push(...d[1])}
 const aVia=(x,z)=>vias.reduce((m,[a,b,w])=>{if(x<Math.min(a[0],b[0])-20||x>Math.max(a[0],b[0])+20||z<Math.min(a[1],b[1])-20||z>Math.max(a[1],b[1])+20)return m;const u=b[0]-a[0],v=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)));return Math.min(m,Math.hypot(x-a[0]-u*t,z-a[1]-v*t)-w)},99)
 const cuenta={},fila=[];let casasN=0
 const plano=()=>0
 for(const id of celdas){
  if(!celdasCasas.has(id))continue
  await casas.prepararCelda(id);const d=datos[id],caras=[[],[]]
  for(const [k,n] of [2,1].entries()){const b={face:(m,p,c)=>{caras[k].push([m,p,c])},box(){},rod(){}};for(const _ of casas.dibujar(b,{id},n,{1:d[1],0:d[0],3:[]},plano,T,{carpinteria:{},pielPopular:{}}));}
  for(const p of d[1]){const q={B:{},r:Math.random};C.vestirComercio(q,{r:()=>.3,predio:p});if(q.calle_venecia){casasN++;fila.push([q.calle_venecia+q.puesto_venecia[2]+'/'+q.puesto_venecia[1],q.puesto_venecia[0],q.oficio_venecia]);const o=cuenta[q.calle_venecia]??={};o[q.comercio?q.oficio_venecia:'casa']=(o[q.comercio?q.oficio_venecia:'casa']??0)+1}}
  assert.ok(caras[1].length<caras[0].length*.6,'la versión de lejos de '+id+' pesa casi lo mismo')
 }
 for(const k in C.ejesComercio){assert.ok(cuenta[k],'sin casas en '+k);const n=Object.values(cuenta[k]).reduce((a,b)=>a+b,0);assert.ok(Object.keys(cuenta[k]).length>=4,'pocos oficios en '+k);assert.ok((cuenta[k].casa??0)<n*.66,'casi todo es casa en '+k)}
 fila.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:a[1]-b[1]);const iguales=fila.filter((f,i)=>i&&f[0]===fila[i-1][0]&&f[2]===fila[i-1][2]).length;assert.ok(iguales<fila.length*.15,'vecinos con el mismo oficio: '+iguales+' de '+fila.length)
 // Un frente por oficio, solo: la vitrina y el tablero caben en la casa, el tablero va sobre la cabeza y nada sale más de metro y medio.
 const eje=C.ejesComercio.cl67b[0],[ax,az]=eje[0],[bx,bz]=eje[1],LL=Math.hypot(bx-ax,bz-az),u=(bx-ax)/LL,v=(bz-az)/LL
 for(const oficio in C.oficiosComercio)for(const L of [3,5.2,7.6,12]){
  const visto=[],piezasPuestas=[],q={calle_venecia:'cl67b',oficio_venecia:oficio,turno_venecia:4,comercio:1,tipo:'panete',puerta:'p0',garaje:'g0',reja:'v0',toldo:'#a8483e'},col=c=>Object.assign(Object(c),{multiplyScalar:()=>c})
  C.frenteComercio({q,n:2,L,vuelo:.5,principal:true,pisos:3,x:ax+u*8,z:az+v*8,u,v,id:7+L*10,poner:(n,s,y,o,w,h)=>{piezasPuestas.push(n);visto.push([s-w/2,y,o],[s+w/2,y+h,o])},losa(){},lejos:.02,andenEn:()=>0,col,b:{face:(m,p)=>visto.push(...p)},P:(s,y,o=0)=>[s,y,o],cara:(m,c,a,e,l,h,o=0)=>visto.push([a,l,o],[e,h,o])})
  assert.ok(visto.length>20,'sin frente: '+oficio);assert.ok(visto.every(([s,y,o])=>s>-.12&&s<L+.12&&y>-.05&&y<4.6&&o<1.65),oficio+' se sale de la casa de '+L)
  assert.ok(piezasPuestas.some(p=>/^(t\d|gr_|ca_)/.test(p)||p===C.oficiosComercio[oficio][0])||L>9,oficio+' sin su local');assert.equal(q.comercio,0,'la casa común volvería a poner locales')
 }
 for(const w of ['PANADERÍA','PIÑATERÍA','UÑAS Y CEJAS'])for(const q of C.palabra(w).trazos)assert.ok(q.reduce((s,[a,b],i)=>{const [c,e]=q[(i+1)%4];return s+a*e-b*c},0)>0,'trazo al revés en '+w)
 const dentro=(r,x,z)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,e]=r[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)s=!s}return s}
 for(const [t,l,m] of [['gente',G.genteOccidente.flatMap(q=>q.ruta?[[q.x,q.z],q.ruta.slice(2)]:[[q.x,q.z]]).filter(([x,z])=>C.calleEn(x,z,8)),.5],['puesto',G.puestosOccidente.map(q=>[q.x,q.z]),.4]])for(const [x,z] of l){assert.ok(aVia(x,z)>m,t+' en la calzada '+[x,z]);assert.ok(!predios.some(p=>dentro(p[3],x,z)),t+' dentro de un predio '+[x,z])}
 const porCelda={};for(const q of G.genteOccidente){const k=Math.floor((q.x+128)/256)+'_'+Math.floor((q.z+243)/256);porCelda[k]=(porCelda[k]??0)+1}
 assert.ok(Math.max(...Object.values(porCelda))<=26,'demasiada gente en una celda')
 if(process.env.VER)console.log(cuenta)
 console.log(`Comercio del occidente de Tunjuelito: ${casasN} predios en ${Object.keys(cuenta).length} calles, ${G.genteOccidente.length} personas, ${G.puestosOccidente.length} puestos`)
}finally{limpiar?.()}
process.exit(0)
