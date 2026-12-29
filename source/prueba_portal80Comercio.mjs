// Calles con comercio alrededor del Portal de la 80: cada una tiene locales de varios oficios, dos casas seguidas casi nunca repiten, los
// tableros quedan por encima de la cabeza y no salen a la calzada, y la gente y los puestos van en el andén.
//   node source/prueba_portal80Comercio.mjs        VER=1 muestra el resumen por calle
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
globalThis.createImageBitmap??=async()=>({width:2048,height:2048,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const {preparar}=await import('./prueba_carga.mjs'),{cargar,limpiar}=await preparar(false)
try{
 const [T,casas,{celdasCasas},C,G]=await Promise.all(['three.module.min','casasPopulares','casasIndice','portal80Comercio','portal80Gente'].map(cargar))
 const base=new URL('../dist/',import.meta.url),celdas=new Set(),vias=[],predios=[],{abs,floor,hypot,max,min}=Math
 for(const k in C.ejesComercio)for(const l of C.ejesComercio[k])for(let i=1;i<l.length;i++)for(let t=0;t<=1;t+=.1){const x=l[i-1][0]+(l[i][0]-l[i-1][0])*t,z=l[i-1][1]+(l[i][1]-l[i-1][1])*t;celdas.add(floor((x+128)/256)+'_'+floor((z+243)/256))}
 const datos={};for(const id of celdas){const d=datos[id]=JSON.parse(gunzipSync(await readFile(new URL('ciudad/urbana/'+id+'.bin',base))));for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);for(const v of d[0])for(let i=1;i<v[3].length;i++)vias.push([v[3][i-1],v[3][i],v[0]/100]);predios.push(...d[1])}
 const aVia=(x,z)=>vias.reduce((m,[a,b,w])=>{if(x<min(a[0],b[0])-20||x>max(a[0],b[0])+20||z<min(a[1],b[1])-20||z>max(a[1],b[1])+20)return m;const u=b[0]-a[0],v=b[1]-a[1],t=max(0,min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)));return min(m,hypot(x-a[0]-u*t,z-a[1]-v*t)-w)},99)
 const cuenta={},fila=[];let casasN=0,cerca=0,lejos=0
 for(const id of celdas){
  if(celdasCasas.get(id)?.[1]!=='obGranada')continue
  await casas.prepararCelda(id);const d=datos[id],caras=[0,0]
  for(const [k,n] of [2,1].entries()){const b={face(m,p){assert.ok(p.flat().every(Number.isFinite));caras[k]++;if(m==='solid')for(const [x,y,z] of p)if(y>.6&&y<2)assert.ok(aVia(x,z)>-.4,'algo de una casa sobre la calzada '+[x.toFixed(1),y.toFixed(1),z.toFixed(1)])},box(){},rod(){}};for(const _ of casas.dibujar(b,{id},n,{1:d[1],0:d[0],3:[]},()=>0,T,{carpinteria:{},pielPopular:{}}));}
  cerca+=caras[0];lejos+=caras[1]
  for(const p of d[1]){const q={B:{obrero:null},tipo:'bodega'};const s=C.sitioDe(p[3]);if(!s)continue;casasN++;const l=C.callesComercio[s[0]].rubros.split(' '),turno=floor(s[1]/5.6)+s[2]*3,o=C.oficioDe(l,turno,s[2]);fila.push([s[0]+s[2],s[1],o]);(cuenta[s[0]]??={})[o]=(cuenta[s[0]][o]??0)+1}
 }
 assert.ok(lejos<cerca*.6,'la versión de lejos pesa casi lo mismo')
 if(process.env.VER)console.log(cuenta)
 for(const k in C.ejesComercio){assert.ok(cuenta[k],'sin casas en '+k);assert.ok(Object.keys(cuenta[k]).length>=4||Object.values(cuenta[k]).reduce((a,b)=>a+b,0)<12,'pocos oficios en '+k)}
 fila.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:a[1]-b[1]);const iguales=fila.filter((f,i)=>i&&f[0]===fila[i-1][0]&&f[2]===fila[i-1][2]&&f[1]-fila[i-1][1]>3).length;assert.ok(iguales<fila.length*.15,'vecinos con el mismo oficio: '+iguales+' de '+fila.length)
 for(const w of ['ÓPTICA','PIÑATERÍA','VÍVERES'])for(const q of C.palabra(w).trazos)assert.ok(q.reduce((s,[a,b],i)=>{const [c,e]=q[(i+1)%4];return s+a*e-b*c},0)>0,'trazo al revés en '+w)
 const dentro=(r,x,z)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,e]=r[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)s=!s}return s}
 const lejosPortal=q=>abs(q.x+7450)>60||abs(q.z+210)>45
 for(const [t,l,m] of [['persona',G.gentePortal80.filter(lejosPortal),.3],['puesto',G.puestosPortal80,.4]])for(const {x,z} of l){assert.ok(aVia(x,z)>m,t+' en la calzada '+[x,z]);assert.ok(!predios.some(p=>dentro(p[3],x,z)),t+' dentro de un predio '+[x,z])}
 if(process.env.VER)console.log(cuenta)
 console.log(`Comercio alrededor del Portal de la 80: ${casasN} predios en ${Object.keys(cuenta).length} calles, ${G.gentePortal80.length} personas, ${G.puestosPortal80.length} puestos`)
}finally{limpiar?.()}
process.exit(0)
