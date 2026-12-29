// Calles comerciales del occidente de Kennedy: varios oficios por calle, vecinos que no se repiten, la vitrina que corresponde al
// tablero, tableros por encima de la cabeza, y la gente y los puestos en el andén y con tope por celda.
//   node source/prueba_kennedyComercio.mjs [carpeta dist de otra copia]        VER=1 muestra el resumen por calle
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {pathToFileURL} from 'node:url'
globalThis.createImageBitmap??=async()=>({width:2048,height:2048,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const {preparar}=await import('./prueba_carga.mjs'),{cargar,limpiar}=await preparar(false)
const otra=process.argv[2]&&pathToFileURL(process.argv[2]+'/').href
try{
 const [T,casas,{celdasCasas,bloqueDe},V]=await Promise.all(['three.module.min','casasPopulares','casasIndice','kennedyOccidenteParques'].map(cargar))
 const [C,G]=await Promise.all(['kennedyOccidenteComercio','kennedyOccidenteCalles'].map(n=>otra?import(otra+n+'.js'):cargar(n)))
 const base=new URL('../dist/',import.meta.url),mias=V.zona.flatMap(([i,a,b])=>Array.from({length:b-a+1},(_,k)=>i+'_'+(a+k))),vias=[],datos={},fichas={}
 for(const id of mias){
  const d=datos[id]=JSON.parse(gunzipSync(await readFile(new URL('ciudad/urbana/'+id+'.bin',base))));for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);for(const a of d[3]){a[0]/=10;a[1]/=10}
  for(const v of d[0])if(!v[6])for(let i=1;i<v[3].length;i++)vias.push([v[3][i-1],v[3][i],v[0]/100])
  const k=bloqueDe(id);if(k)fichas[k]??=JSON.parse(await readFile(new URL('ciudad/casas/'+k+'.json',base)))
 }
 const aVia=(x,z)=>vias.reduce((m,[a,b,w])=>{if(x<Math.min(a[0],b[0])-20||x>Math.max(a[0],b[0])+20||z<Math.min(a[1],b[1])-20||z>Math.max(a[1],b[1])+20)return m;const u=b[0]-a[0],v=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)));return Math.min(m,Math.hypot(x-a[0]-u*t,z-a[1]-v*t)-w)},99)
 // --- Oficios por calle
 const cuenta={},fila=[],celdas=new Set();let casasN=0
 for(const id of mias)for(const p of datos[id][1]){
  const f=fichas[bloqueDe(id)]?.[id]?.[p[0]];if(!f)continue
  const q={B:{},comercio:f[4]};C.vestirComercio(q,{r:()=>.3,predio:p});if(!q.calle_patio)continue
  casasN++;celdas.add(id);const o=cuenta[q.calle_patio]??={};o[q.oficio_patio??'casa']=(o[q.oficio_patio??'casa']??0)+1;if(q.oficio_patio)fila.push([q.calle_patio+q.puesto_patio[1],q.puesto_patio[0],q.oficio_patio])
 }
 assert.deepEqual(Object.keys(cuenta).sort(),Object.keys(C.calles).sort(),'una calle quedó sin casas')
 for(const k in cuenta){const n=Object.values(cuenta[k]).reduce((a,b)=>a+b,0);assert.ok(Object.keys(cuenta[k]).length>=7,'pocos oficios en '+k);assert.ok(n>25,'pocas casas en '+k)}
 fila.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:a[1]-b[1]);const iguales=fila.filter((f,i)=>i&&f[0]===fila[i-1][0]&&f[2]===fila[i-1][2]).length;assert.ok(iguales<fila.length*.15,'vecinos con el mismo oficio: '+iguales+' de '+fila.length)
 // --- Vitrina y tablero: cada oficio arma su local, con su pieza propia, y nada baja de la cabeza ni sale de la casa.
 const propias={panaderia:'t2',reposteria:'t2',ropa:'t1',jeans:'t1',calzado:'gr_calzado',carnes:'ca_carnes',asadero:'ca_asadero',ferreteria:'ca_ferreteria',motos:'ca_taller',restaurante:'t9',comidas:'t9',celulares:'t6',granos:'ca_costal',fruver:'t7',drogueria:'t3',peluqueria:'t4',unas:'t4',papeleria:'t5',miscelanea:'t8',optica:'gr_optica',muebles:'gr_muebles',colchones:'gr_colchones',telas:'gr_telas'}
 const usados=new Set(Object.values(C.calles).flatMap(c=>c.rubros.split(' '))),palabras=new Set()
 for(const e of usados){
  assert.ok(C.oficios[e]?.length>2,'oficio sin tablero: '+e);for(const w of C.oficios[e].slice(2)){assert.ok(!palabras.has(w),'dos oficios con el mismo tablero: '+w);palabras.add(w);for(const q of C.palabra(w).trazos)assert.ok(q.reduce((s,[a,b],i)=>{const [c,d]=q[(i+1)%4];return s+a*d-b*c},0)>0,'trazo al revés en '+w)}
  for(const n of [2,1])for(const grande of [false,true]){
   const calle=Object.keys(C.calles).find(k=>C.calles[k].rubros.split(' ').includes(e)),l=C.calles[calle].rubros.split(' '),[a,b,c,d,w]=G.ejes[calle][0],h=Math.hypot(c-a,d-b),u=(c-a)/h,v=(d-b)/h
   let hecho=false
   for(let turno=0;turno<400&&!hecho;turno++)for(const id of [7,11,29]){
    const piezas=[],caras=[],q={calle_patio:calle,oficio_patio:e,turno_patio:turno,lado_patio:0,comercio:1,tipo:grande?'bodega':'panete',puerta:'p0',B:{toldos:['#a8483e','#54739a']}},L=3.4
    const P=(s,y,o=0)=>[s,y,o],x=(a+c)/2+v*(w+3)-u*L/2,z=(b+d)/2-u*(w+3)-v*L/2
    const k={q,n,L,vuelo:.5,principal:true,pisos:3,x,z,u,v,id,lejos:.02,andenEn:()=>0,cotas:{ANDEN:.16},col:c=>new T.Color(c),b:{face:(m,p)=>caras.push(p)},P,poner:(m,s,y,o,w,h)=>piezas.push([m,s,y,w,h]),losa(){},cara:(m,c,s0,s1,y0,y1,o=0)=>caras.push([[s0,y0,o],[s1,y1,o]])}
    if(grande)C.frenteComercio(k);else assert.ok(C.localComercio(k),'no arma el local')
    if(piezas.some(p=>/^c\\d$/.test(p[0])))continue
    for(const p of caras)for(const [s,y,o] of p)assert.ok(s>-.3&&s<L+.3&&y>-.1&&y<5.6&&o<1.3,'pieza fuera de su sitio en '+e+': '+[s,y,o].map(v=>v.toFixed(2)))
    for(const p of caras)for(const q of p)assert.ok(q[2]<.6||q[1]>1.85,'tablero o toldo por debajo de la cabeza')
    if(n===1||piezas.some(p=>p[0].startsWith(propias[e]))||!propias[e]){hecho=true;break}
   }
   assert.ok(hecho,'el local de '+e+' nunca muestra '+propias[e]+' en el nivel '+n)
  }
 }
 // --- La cuadra armada: de lejos pesa bastante menos que de cerca, y sin errores.
 for(const id of ['-38_39','-34_38','-27_31']){
  await casas.prepararCelda(id);const d=datos[id],n=[0,0,0]
  for(const k of [0,1,2]){const b={face(){n[k]++},box(){},rod(){}};for(const _ of casas.dibujar(b,{id},k,{0:d[0],1:d[1],3:[]},()=>0,T,{carpinteria:{},pielPopular:{}}));}
  assert.ok(n[1]<n[2]*.6&&n[0]<n[1],'los niveles de '+id+' pesan casi lo mismo: '+n)
 }
 // --- Gente y puestos
 const dentro=(r,x,z)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,e]=r[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)s=!s}return s},porCelda={}
 for(const [t,l] of [['persona',G.gente],['puesto',G.puestos]])for(const g of l){
  const p=g.length===4?[[g[0],g[1]],[(g[0]+g[2])/2,(g[1]+g[3])/2],[g[2],g[3]]]:[[g[0],g[1]]]
  for(const [x,z] of p){assert.ok(aVia(x,z)>.3,t+' en la calzada '+[x,z]);const id=Math.floor((x+128)/256)+'_'+Math.floor((z+243)/256);assert.ok(!(datos[id]?.[1]??[]).some(e=>dentro(e[3],x,z)),t+' dentro de un predio '+[x,z])}
  const id=t+Math.floor((g[0]+128)/256)+'_'+Math.floor((g[1]+243)/256);porCelda[id]=(porCelda[id]??0)+1
 }
 assert.ok(Object.values(porCelda).every(n=>n<=14),'demasiada gente en una celda: '+Math.max(...Object.values(porCelda)));assert.ok(G.gente.length>300&&G.puestos.length>40)
 if(process.env.VER)console.log(cuenta)
 console.log(`Comercio del occidente de Kennedy: ${casasN} predios en ${Object.keys(cuenta).length} calles y ${celdas.size} celdas, ${fila.length} con local, ${iguales} vecinos repetidos, ${G.gente.length} personas, ${G.puestos.length} puestos`)
}finally{limpiar?.()}
process.exit(0)
