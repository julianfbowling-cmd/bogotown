// Rafael Uribe Uribe, casas: las bóvedas de Quiroga se dibujan en los tres niveles, cubren la casa y asoman en la fachada; en las calles
// comerciales la vitrina corresponde al tablero, los vecinos no repiten oficio, los tableros quedan sobre la cabeza, y la gente y los
// puestos van en el andén, con tope por celda.
//   node source/prueba_rafaelUribeCasas.mjs        VER=1 muestra el resumen por calle
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
globalThis.createImageBitmap??=async()=>({width:2048,height:2048,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const {preparar}=await import('./prueba_carga.mjs'),{cargar,limpiar}=await preparar(false)
try{
 const [T,casas,{celdasCasas},{piezas},C,R,{oficiosComercio}]=await Promise.all(['three.module.min','casasPopulares','casasIndice','casasPiezas','rafaelUribeCasas','rafaelUribeCalles','bosaOccidenteComercio'].map(cargar))
 const base=new URL('../dist/',import.meta.url),de=(x,z)=>Math.floor((x+128)/256)+'_'+Math.floor((z+243)/256),comercio=new Set(R.celdasCalles.split(' ')),celdas=new Set([...comercio,...C.celdasBovedas,...C.celdasConjuntos]),B=await cargar('rafaelUribeConjuntosDatos'),enConjunto=[]
 const datos={},abrir=async id=>{
  if(id in datos)return datos[id]
  const f=await readFile(new URL('ciudad/urbana/'+id+'.bin',base)).catch(()=>null);if(!f)return datos[id]=null
  const d=JSON.parse(gunzipSync(f));for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);return datos[id]=d
 }
 // El arco nace en el muro y llega a su flecha en la mitad de cada bóveda.
 assert.ok(C.arcoEn(0,8.8)===0&&Math.abs(C.arcoEn(4.4,8.8))<1e-6&&Math.abs(C.arcoEn(2.2,8.8)-4.4*.23)<.01,'el arco no cierra')
 const cuenta={},fila=[],vitrinaDe=new Map(Object.entries(piezas).map(([k,p])=>[p.slice(0,4).map(v=>v.toFixed(4)).join(),k])),abiertas=new Set(Object.values(oficiosComercio).map(o=>o[0]))
 const dentro=(r,x,z)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,e]=r[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)s=!s}return s},aBorde=(x,z,a,b)=>{const u=b[0]-a[0],v=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)));return Math.hypot(x-a[0]-u*t,z-a[1]-v*t)}
 let casasN=0,bovedas=0,vitrinas=0
 for(const id of celdas){
  const d=await abrir(id);assert.ok(d,'falta la celda '+id);await casas.prepararCelda(id)
  const caras=[[],[],[]],visto=new Set(),altos=new Map()
  for(const [k,n] of [2,1,0].entries()){
   const b={face(m,p,c,uv){
     assert.ok(p.every(q=>q.every(Number.isFinite)),'cara sin medida en '+id);caras[k].push(m);if(n!==2)return
     if(String(m).startsWith('pielPopular'))for(const [x,y,z] of p){const i=Math.round(x)+'_'+Math.round(z);altos.set(i,Math.max(altos.get(i)??0,y))}
     if(uv?.length===8&&String(m).startsWith('carpinteria')){const e=vitrinaDe.get([uv[4],1-uv[1],uv[0],1-uv[3]].map(v=>v.toFixed(4)).join());if(abiertas.has(e))visto.add(e)}
    },box(){},rod(){}}
   for(const _ of casas.dibujar(b,{id},n,{1:d[1],0:d[0],3:[]},()=>0,T,{carpinteria:{},'carpinteria-vitrinas':{},pielPopular:{}}));
  }
  // Cada hilera de conjunto se parte en casas: puertas y ventanas en sus frentes y un techo por casa, no una nave lisa.
  if(B.bloques[id]){
   const solo={1:d[1].filter(p=>p[0] in B.bloques[id]),0:d[0],3:[]};for(const p of solo[1])if(B.alturas[id]?.[p[0]])p[1]=B.alturas[id][p[0]][0]
   assert.equal(solo[1].length,Object.keys(B.bloques[id]).length,'falta un bloque de conjunto en '+id)
   for(const p of solo[1])for(const n of [2,1,0]){let piezasN=0,techos=0,tris=0;const g=p[3],perimetro=g.reduce((s,a,i)=>s+Math.hypot(a[0]-g[(i+1)%g.length][0],a[1]-g[(i+1)%g.length][1]),0),alto=.16+2.72+(p[1]-1)*2.5
    const b={face(m,q){assert.ok(q.every(v=>v.every(Number.isFinite)),'cara sin medida en '+p[0]);tris+=q.length-2;if(String(m).startsWith('carpinteria'))piezasN++;if(q.every(v=>v[1]>alto-.06))techos++;assert.ok(q.every(v=>v[1]<alto+3.4),'techo disparado en '+p[0]);if(q.every(v=>v[1]>alto-.06)){const x=q.reduce((s,v)=>s+v[0],0)/q.length,z=q.reduce((s,v)=>s+v[2],0)/q.length;assert.ok(dentro(g,x,z)||g.some((a,i)=>aBorde(x,z,a,g[(i+1)%g.length])<.12),'techo volando sobre el patio de '+p[0])}},box(){},rod(){}}
    for(const _ of casas.dibujar(b,{id},n,{...solo,1:d[1].filter(o=>o===p)},()=>0,T,{carpinteria:{},'carpinteria-vitrinas':{},pielPopular:{}}));
    if(n===2){assert.ok(piezasN>perimetro/9,'fachada de bodega en '+p[0]+': '+piezasN);assert.ok(techos>perimetro/12,'techo de bodega en '+p[0])}
    enConjunto.push([n,tris])}
  }
  vitrinas+=visto.size;assert.ok(caras[1].length<caras[0].length*.7&&caras[2].length<caras[1].length,'la versión de lejos de '+id+' pesa casi lo mismo')
  const bloque=JSON.parse(await readFile(new URL('ciudad/casas/'+id.split('_').map(v=>Math.floor(v/4)).join('_')+'.json',base)))[id]
  for(const p of d[1]){
   const ficha=bloque[p[0]];if(!ficha)continue
   const g=p[3],lote=Math.abs(g.reduce((s,[a,b],i)=>{const [c,e]=g[(i+1)%g.length];return s+a*e-b*c},0)/2),q={B:{},comercio:ficha[4],tipo:'panete',r:Math.random}
   if(C.celdasBovedas.has(id))C.vestirBoveda(q,{pisos:Math.max(1,Math.round(p[1])),ficha,lote,predio:p})
   if(comercio.has(id))C.vestirCalle(q,{r:()=>.3,predio:p})
   if(q.boveda){bovedas++;const x=g.reduce((s,a)=>s+a[0],0)/g.length,z=g.reduce((s,a)=>s+a[1],0)/g.length;let alto=0;for(let a=-9;a<=9;a++)for(let b=-9;b<=9;b++)alto=Math.max(alto,altos.get(Math.round(x+a)+'_'+Math.round(z+b))??0);assert.ok(alto>3.35,'casa sin bóveda '+p[0]+' '+alto)}
   if(!q.calle_quiroga)continue
   casasN++;assert.equal(q.B.locales[0][0],oficiosComercio[q.oficio_quiroga][0],'la vitrina no va con el oficio');fila.push([q.calle_quiroga+q.puesto_quiroga[1],q.puesto_quiroga[0],q.oficio_quiroga]);const o=cuenta[q.calle_quiroga]??={};o[q.oficio_quiroga]=(o[q.oficio_quiroga]??0)+1
  }
 }
 assert.ok(bovedas>180,'quedan pocas bóvedas: '+bovedas);assert.ok(vitrinas>comercio.size*2,'casi no salen vitrinas: '+vitrinas)
 for(const k in C.calles){assert.ok(R.ejes[k]?.length,'calle sin trazo '+k);assert.ok(Object.keys(cuenta[k]??{}).length>=6,'pocos oficios en '+k);for(const o of C.calles[k].rubros.split(' '))assert.ok(oficiosComercio[o],'oficio sin vitrina: '+o)}
 fila.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:a[1]-b[1]);const iguales=fila.filter((f,i)=>i&&f[0]===fila[i-1][0]&&f[2]===fila[i-1][2]).length;assert.ok(iguales<fila.length*.16,'vecinos con el mismo oficio: '+iguales+' de '+fila.length)
 // El tablero, probado solo: base sobre 1,9 m con lona y a poco más de un metro de la pared.
 for(const id of [7,8,9,10,11,12]){
  const visto=[],P=(s,y,o=0)=>[s,y,o]
  C.frenteCalle({q:{calle_quiroga:'cl32',puesto_quiroga:[20,0],oficio_quiroga:'moda',turno_quiroga:4,comercio:1,tipo:'panete',toldo:'#a8483e'},n:2,L:6,vuelo:.5,principal:true,pisos:3,x:0,z:0,u:0,v:0,id,poner(){},lejos:.02,andenEn:()=>0,altura:()=>0,piso:0,col:c=>new T.Color(c),b:{face:(m,p)=>visto.push(...p)},P,cara:(m,c,a,e,l,h,o=0)=>visto.push(P(a,l,o),P(e,h,o))})
  assert.ok(visto.length>9&&visto.every(([s,y,o])=>s>-.01&&s<6.01&&y>1.9&&y<5.6&&o<1.6),'tablero fuera de su sitio')
 }
 const aVia=async(x,z)=>{let m=99;const [i,j]=de(x,z).split('_').map(Number);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const v of (await abrir((i+a)+'_'+(j+b)))?.[0]??[]){if(v[6])continue;for(let k=1;k<v[3].length;k++){const [p,q]=[v[3][k-1],v[3][k]],u=q[0]-p[0],w=q[1]-p[1],t=Math.max(0,Math.min(1,((x-p[0])*u+(z-p[1])*w)/(u*u+w*w||1)));m=Math.min(m,Math.hypot(x-p[0]-u*t,z-p[1]-w*t)-v[0]/100)}}return m}
 const porCelda={},G=await cargar('rafaelUribeGente')
 for(const [t,l,m] of [['gente',G.genteUribe.flatMap(q=>q.ruta?[[q.ruta[0],q.ruta[1]],[q.ruta[2],q.ruta[3]],[(q.ruta[0]+q.ruta[2])/2,(q.ruta[1]+q.ruta[3])/2]]:[[q.x,q.z]]),.5],['puesto',G.puestosUribe.map(q=>[q.x,q.z]),.4]])for(const [x,z] of l){
  const v=await aVia(x,z);assert.ok(v>m-.01,t+' en la calzada '+[x,z]+' '+v.toFixed(2));assert.ok(!(await abrir(de(x,z)))[1].some(p=>dentro(p[3],x,z)),t+' dentro de un edificio '+[x,z])}
 for(const q of G.genteUribe){const k=de(q.x,q.z);porCelda[k]=(porCelda[k]??0)+1;assert.ok(!/nin[oa]/.test(q.modelo),'sólo adultos')}
 const lleno=Math.max(...Object.values(porCelda));assert.ok(lleno<=G.TOPE,'demasiada gente en una celda: '+lleno)
 if(process.env.VER)console.log(cuenta)
 assert.equal(enConjunto.length,3*99,'bloques de conjunto');const peso=k=>enConjunto.filter(e=>e[0]===k).reduce((s,e)=>s+e[1],0);assert.ok(peso(0)<peso(1)&&peso(1)<peso(2)*.75,'conjuntos: de lejos pesan casi lo mismo '+[0,1,2].map(peso))
 console.log(`Rafael Uribe Uribe: 99 bloques de conjunto; ${bovedas} bóvedas en Quiroga; ${casasN} predios de comercio en ${Object.keys(cuenta).length} calles; ${G.genteUribe.length} personas (hasta ${lleno} por celda) y ${G.puestosUribe.length} puestos`)
}finally{limpiar?.()}
process.exit(0)
