// Alrededores del Portal del Norte: las calles comerciales tienen oficios variados sin repetir entre vecinos y tableros por encima de
// la cabeza; la gente y los puestos van en el andén o en el prado; y el agua no deja picos, árboles adentro ni cortes en la celda.
//   node source/prueba_norteComercio.mjs        VER=1 muestra el resumen por calle
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
globalThis.createImageBitmap??=async()=>({width:2048,height:2048,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const {preparar}=await import('./prueba_carga.mjs'),{cargar,limpiar}=await preparar(false)
try{
 const [T,casas,{celdasCasas},C,G,W]=await Promise.all(['three.module.min','casasPopulares','casasIndice','norteComercio','norteGente','norteAgua'].map(cargar))
 const base=new URL('../dist/',import.meta.url),datos={}
 const leer=async id=>datos[id]??=await (async()=>{for(const c of ['urbana/','','norte/']){const b=await readFile(new URL('ciudad/'+c+id+'.bin',base)).catch(()=>null);if(!b)continue;const d=JSON.parse(gunzipSync(b));for(const k of [0,1])for(const p of d[k])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);for(const z of d[2])z[1]=z[1].map(q=>[q[0]/10,q[1]/10]);for(const a of d[3]){a[0]/=10;a[1]/=10}return d}})()
 const celda=(x,z)=>Math.floor((x+128)/256)+'_'+Math.floor((z+243)/256),celdas=new Set()
 for(const k in C.ejesComercio)for(const l of C.ejesComercio[k])for(let i=1;i<l.length;i++)for(let t=0;t<=1;t+=.1)celdas.add(celda(l[i-1][0]+(l[i][0]-l[i-1][0])*t,l[i-1][1]+(l[i][1]-l[i-1][1])*t))
 // --- Comercio ---
 const cuenta={},fila=[],plano=()=>0;let n=0
 for(const id of celdas){
  if(!['conjuntos','conjuntosPopular','laderaNorte'].includes(celdasCasas.get(id)?.[1]))continue
  const d=await leer(id);await casas.prepararCelda(id);const caras=[0,0]
  for(const [k,nivel] of [2,1].entries()){const b={face(){caras[k]++},box(){},rod(){}};for(const _ of casas.dibujar(b,{id},nivel,{0:d[0],1:d[1],3:[]},plano,T,{carpinteria:{},pielPopular:{}}));}
  assert.ok(caras[1]<caras[0]*.6,'la versión de lejos de '+id+' pesa casi lo mismo')
  for(const p of d[1]){const q={B:{}};C.vestirComercio(q,{r:()=>.3,predio:p});if(!q.calle_norte)continue;n++;const o=q.comercio?q.oficio_norte:'casa';fila.push([q.calle_norte+q.puesto_norte[1],q.puesto_norte[0],o]);(cuenta[q.calle_norte]??={})[o]=(cuenta[q.calle_norte][o]??0)+1}
 }
 for(const k in C.ejesComercio){assert.ok(cuenta[k],'sin casas en '+k);const m=Object.values(cuenta[k]).reduce((a,b)=>a+b,0);assert.ok(Object.keys(cuenta[k]).length>=5,'pocos oficios en '+k);assert.ok((cuenta[k].casa??0)<m*.35,'casi todo es casa en '+k)}
 fila.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:a[1]-b[1]);const iguales=fila.filter((f,i)=>i&&f[2]!=='casa'&&f[0]===fila[i-1][0]&&f[2]===fila[i-1][2]).length
 assert.ok(iguales<fila.length*.15,'vecinos con el mismo oficio: '+iguales+' de '+fila.length)
 // Cada tablero, probado solo: base sobre 2,2 m, a menos de un metro de la pared (la lona llega a 1,6) y sin pasarse del frente.
 for(const k in C.callesComercio){const [a,b]=C.ejesComercio[k][0],l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=(b[0]-a[0])/l,v=(b[1]-a[1])/l
  for(let id=1;id<40;id++){const visto=[],r=[];C.frenteComercio({q:{calle:k,oficio:C.callesComercio[k].rubros.split(' ')[id%4],turno:id,comercio:1,tipo:'panete'},n:2,L:6,vuelo:.5,principal:true,pisos:3,x:a[0]+u*(l/2-3),z:a[1]+v*(l/2-3),u,v,id,piso:0,altura:plano,poner(){},lejos:.02,andenEn:plano,col:c=>({c,multiplyScalar(){return this}}),b:{face:(m,p)=>visto.push(...p)},P:(s,y,o=0)=>[s,y,o],cara:(m,c,a,e,y,h,o=0)=>visto.push([a,y,o],[e,h,o])})
   assert.ok(visto.every(([s,y,o])=>s>-.01&&s<6.01&&y<5.7&&(o<1?y>1.8:y>1.85&&o<1.6)),'tablero fuera de su sitio en '+k+' '+id)}}
 const area=q=>q.reduce((s,[a,b],i)=>{const [c,e]=q[(i+1)%q.length];return s+a*e-b*c},0)
 for(const w of ['DROGUERÍA','PIÑATERÍA','UÑAS Y CEJAS','ILUMINACIÓN'])for(const q of C.palabra(w).trazos)assert.ok(area(q)>0,'trazo al revés en '+w)
 // --- Gente y puestos ---
 const dentro=(r,x,z)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,e]=r[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)s=!s}return s}
 const seg=(x,z,a,b)=>{const u=b[0]-a[0],v=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)));return Math.hypot(x-a[0]-u*t,z-a[1]-v*t)}
 const puntos=[...G.quietos.map(q=>['persona',q[0],q[1],.5]),...G.puestosNorte.map(q=>['puesto',q.x,q.z,.5]),...[...G.caminan,...G.pasean].flatMap(([a,b,c,d])=>[0,.25,.5,.75,1].map(t=>['caminante',a+(c-a)*t,b+(d-b)*t,.4]))]
 for(const [t,x,z,m] of puntos)for(const id of new Set([celda(x,z),celda(x-15,z),celda(x+15,z),celda(x,z-15),celda(x,z+15)])){const d=await leer(id);if(!d)continue
  for(const v of d[0])for(let i=1;i<v[3].length;i++)assert.ok(seg(x,z,v[3][i-1],v[3][i])-v[0]/200>m,t+' en la calzada '+[x,z])
  assert.ok(!d[1].some(p=>dentro(p[3],x,z)),t+' dentro de un predio '+[x,z])
  assert.ok(!d[2].some(q=>q[0]===3&&dentro(q[1],x,z)),t+' en el agua '+[x,z])}
 // --- Agua ---
 let laminas=0,arboles=0
 for(const id of W.celdasAgua){
  const d=structuredClone(await leer(id)),antes=d[3].length;W.arboladoOnce(id,d);arboles+=antes-d[3].length
  assert.ok(!d[2].some(z=>z[0]===3&&z[2]!=='canal'&&z[2]!=='humedal'),'agua sin orilla en '+id)
  const [i,j]=id.split('_').map(Number),caras=[[],[],[]]
  for(const nivel of [0,1,2]){const b={face:(m,p)=>caras[nivel].push([m,p]),box(){},rod(){}};for(const _ of W.dibujar(b,{id},nivel,d,plano,T,{estanque:{},follaje:{}}));}
  const agua=caras[2].filter(q=>q[0]==='estanque');laminas+=agua.length>0;assert.ok(agua.length,'sin agua en '+id)
  for(const [m,p] of caras[2])for(const q of p)assert.ok(q.every(Number.isFinite),'punto roto en '+id)
  for(const [,p] of agua)for(const [x,y,z] of p){assert.ok(y>.1&&y<.5,'agua a mala altura en '+id);assert.ok(Math.abs(x-i*256)<129&&Math.abs(z-j*256+115)<129,'agua fuera de '+id)}
  for(const [x,z] of d[3])assert.ok(!agua.some(([,p])=>dentro(p.map(q=>[q[0],q[2]]),x,z)),'árbol en el agua '+[x,z])
  assert.ok(caras[0].length<=caras[2].length*.45,'de lejos el agua de '+id+' pesa casi lo mismo')
 }
 if(process.env.VER)console.log(cuenta)
 console.log(`Norte: ${n} predios en ${Object.keys(cuenta).length} calles (${iguales} vecinos iguales), ${G.genteNorte.length} personas, ${G.puestosNorte.length} puestos, ${laminas} celdas con agua y ${arboles} árboles fuera de ella`)
}finally{limpiar?.()}
process.exit(0)
