// Calles comerciales de Los Mártires: cada una tiene locales de varios oficios, la vitrina corresponde al tablero, los tableros quedan por
// encima de la cabeza y no salen a la calzada, dos locales seguidos casi nunca repiten oficio, y la gente y los puestos van en el andén.
//   node source/prueba_martiresComercio.mjs        VER=1 muestra el resumen por calle
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
globalThis.createImageBitmap??=async()=>({width:2048,height:2048,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const Sitios=await import('../dist/martiresSitios.js')
const {preparar}=await import('./prueba_carga.mjs'),{cargar,limpiar}=await preparar(false)
try{
 const [T,casas,{celdasCasas},{piezas},C,G]=await Promise.all(['three.module.min','casasPopulares','casasIndice','casasPiezas','martiresComercio','martiresGente'].map(cargar))
 const base=new URL('../dist/',import.meta.url),de=(x,z)=>Math.floor((x+128)/256)+'_'+Math.floor((z+243)/256),celdas=new Set()
 for(const k in C.ejesComercio)for(const l of C.ejesComercio[k])for(let i=1;i<l.length;i++)for(let t=0;t<=1;t+=.05)celdas.add(de(l[i-1][0]+(l[i][0]-l[i-1][0])*t,l[i-1][1]+(l[i][1]-l[i-1][1])*t))
 const datos={},abrir=async id=>{
  if(id in datos)return datos[id]
  let f;for(const k of ['urbana/','','norte/'])f??=await readFile(new URL('ciudad/'+k+id+'.bin',base)).catch(()=>undefined);if(!f)return datos[id]=null
  const d=JSON.parse(gunzipSync(f));for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);return datos[id]=d
 }
 for(const w of ['LITOGRAFÍA','PESCADERÍA','YERBATERÍA'])for(const [g,cae] of [[.19,0],[.28,.2]])for(const q of C.palabra(w,g,cae).trazos)assert.ok(q.reduce((s,[a,b],i)=>{const [c,e]=q[(i+1)%4];return s+a*e-b*c},0)>0,'trazo al revés en '+w)
 for(const o in C.oficiosComercio){const {ve,dibujo,dice,chico}=C.oficiosComercio[o];assert.ok(ve[0]==='+'||piezas[ve]||piezas[ve+'0'],'sin vitrina para '+o);assert.ok(C.dibujos[dibujo],'sin dibujo para '+o);for(const w of [...dice,...chico])assert.ok(/^[A-ZÁÉÍÓÚÑ ]+$/.test(w)&&!/W/.test(w),'letra sin trazo en '+w)}
 // Pan con pan y repuesto con repuesto.
 for(const [w,v] of [['PANADERÍA','t2'],['DROGUERÍA','t3'],['PELUQUERÍA','t4'],['PAPELERÍA','t5'],['CELULARES','t6'],['FRUVER','t7'],['VARIEDADES','t8'],['RESTAURANTE','t9'],['ROPA','t1'],['EXOSTOS','+exostos'],['RINES','+rines'],['TALLER','+taller'],['BAR','gr_bar'],['LITOGRAFÍA','+litografia'],['EMPAQUES','+empaques'],['HIERBAS','+hierbas'],['PESCADERÍA','+pescado'],['TORNILLOS','+herrajes'],['VELAS','+velas'],['HOTEL','+hotel'],['QUESOS','+queso']])assert.equal(Object.values(C.oficiosComercio).find(o=>o.dice.includes(w))?.ve,v,'la vitrina no va con el letrero '+w)
 const cuenta={};let casasN=0,vitrinas=0,trazos=0,peor=0
 const vitrinaDe=new Map(Object.entries(piezas).map(([k,p])=>[p.slice(0,4).map(v=>v.toFixed(4)).join(),k])),abiertas=new Set(Object.values(C.oficiosComercio).map(o=>o.ve))
 for(const id of celdas){
  if(!/^mt_/.test(celdasCasas.get(id)?.[1]??''))continue
  const d=await abrir(id);await casas.prepararCelda(id);const tri=[0,0,0],caras=[0,0,0],visto=new Set()
  for(const n of [2,1,0]){
   const b={face(m,p,c,uv){caras[n]++;tri[n]+=p.length-2;assert.ok(p.every(q=>q.every(Number.isFinite)),'vértice roto en '+id);if(n===2&&uv?.length===8&&String(m).startsWith('carpinteria')){const e=vitrinaDe.get([uv[4],1-uv[1],uv[0],1-uv[3]].map(v=>v.toFixed(4)).join());if(abiertas.has(e))visto.add(e)}},box(){},rod(){}}
   for(const _ of casas.dibujar(b,{id},n,{1:d[1],0:d[0],3:[]},()=>0,T,{carpinteria:{},'carpinteria-vitrinas':{},pielPopular:{}}));
  }
  vitrinas+=visto.size;if(process.env.VER)console.log(id,d[1].length,'predios',tri.join(' / '))
  assert.ok(tri[1]<tri[2]*.6,'la versión de lejos de '+id+' pesa casi lo mismo')
  for(const p of d[1]){const q={B:{},comercio:1,r:Math.random};C.vestirComercio(q,{r:()=>.3,predio:p,pisos:2});if(q.calle_martires){casasN++;cuenta[q.calle_martires]=(cuenta[q.calle_martires]??0)+1}}
 }
 assert.ok(vitrinas>celdas.size,'casi no salen vitrinas: '+vitrinas);for(const k in C.ejesComercio)assert.ok(cuenta[k]>20,'pocos locales en '+k+': '+cuenta[k])
 // Un frente solo: el tablero va sobre 1,8 m, dentro de su casa y a menos de dos metros de la pared; y siempre hay un local abierto.
 let abiertos=0
 for(const calle in C.callesComercio)for(let id=1;id<30;id++){
  const visto=[],P=(s,y,o=0)=>[s,y,o];let ab=0
  const [e,f]=C.ejesComercio[calle][0],l=Math.hypot(f[0]-e[0],f[1]-e[1]),u=(f[0]-e[0])/l,v=(f[1]-e[1])/l
  C.frenteComercio({q:{calle_martires:calle,puesto_martires:[20,0],turno_martires:id,comercio:1,tipo:'panete',toldo:'#a8483e',B:{}},n:2,L:9,vuelo:.5,principal:true,pisos:3,x:(e[0]+f[0])/2-v*8-u*4.5,z:(e[1]+f[1])/2+u*8-v*4.5,u,v,id,poner(m,s,y){if(y<1&&m!=='c0'&&m!=='p1'&&m!=='m0')ab++},lejos:.02,andenEn:()=>0,altura:()=>0,piso:0,col:c=>new T.Color(c),b:{face:(m,p)=>visto.push(...p)},P,cara:(m,c,a,e,l,h,o=0)=>{if(o<.05&&l<1.8)ab++;visto.push(P(a,l,o),P(e,h,o))}})
  assert.ok(ab>0,'casa sin local abierto en '+calle+' '+id);abiertos+=ab
  const mal=visto.filter(([s,y,o])=>!(s>-.4&&s<9.4&&y>.1&&y<9&&o<1.75&&o>=0)||o>.1&&y<1.8);assert.ok(visto.length>15&&!mal.length,'tablero fuera de su sitio en '+calle+' '+id+' '+mal.slice(0,3).map(p=>p.map(v=>v.toFixed(2))).join(' | '))
 }
 const dentro=(r,x,z)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,e]=r[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)s=!s}return s}
 const aVia=async(x,z)=>{let m=99;const [i,j]=de(x,z).split('_').map(Number);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const v of (await abrir((i+a)+'_'+(j+b)))?.[0]??[]){if(v[6])continue;for(let k=1;k<v[3].length;k++){const [p,q]=[v[3][k-1],v[3][k]],u=q[0]-p[0],w=q[1]-p[1],t=Math.max(0,Math.min(1,((x-p[0])*u+(z-p[1])*w)/(u*u+w*w||1)));m=Math.min(m,Math.hypot(x-p[0]-u*t,z-p[1]-w*t)-v[0]/100)}}return m}
 const porCelda={}
 for(const [t,l,m] of [['gente',G.genteMartires.flatMap(q=>q.ruta?[[q.ruta[0],q.ruta[1]],[q.ruta[2],q.ruta[3]],[(q.ruta[0]+q.ruta[2])/2,(q.ruta[1]+q.ruta[3])/2]]:[[q.x,q.z]]),.5],['puesto',G.puestosMartires.map(q=>[q.x,q.z]),.4]])for(const [x,z] of l){
  const v=await aVia(x,z);assert.ok(v>m-.01,t+' en la calzada '+[x,z]+' '+v.toFixed(2));assert.ok(!(await abrir(de(x,z)))[1].some(p=>(Sitios.sustituye(p[0],de(x,z))?Sitios.huellasCentro(p[0]):[p[3]]).some(r=>dentro(r,x,z))),t+' dentro de un edificio '+[x,z])}
 for(const q of G.genteMartires){const k=de(q.x,q.z);porCelda[k]=(porCelda[k]??0)+1;assert.ok(!/nin[oa]/.test(q.modelo),'sólo adultos')}
 const lleno=Math.max(...Object.values(porCelda));assert.ok(lleno<=G.TOPE,'demasiada gente en una celda: '+lleno)
 if(process.env.VER)console.log(cuenta)
 console.log(`Comercio de Los Mártires: ${casasN} predios en ${Object.keys(cuenta).length} calles, ${G.genteMartires.length} personas (hasta ${lleno} por celda), ${G.puestosMartires.length} puestos`)
}finally{limpiar?.()}
process.exit(0)
