// Calles comerciales del sur de Usme: cada una tiene locales de varios oficios, la vitrina corresponde al tablero, los tableros
// quedan por encima de la cabeza y no salen a la calzada, dos casas seguidas no repiten oficio.
//   node source/prueba_usmeSurComercio.mjs        VER=1 muestra el resumen por calle
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
globalThis.createImageBitmap??=async()=>({width:2048,height:2048,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const {preparar}=await import('./prueba_carga.mjs'),{cargar,limpiar}=await preparar(false)
try{
 const [T,casas,{celdasCasas},{piezas},C]=await Promise.all(['three.module.min','casasPopulares','casasIndice','casasPiezas','usmeSurComercio'].map(cargar))
 const base=new URL('../dist/',import.meta.url),de=(x,z)=>Math.floor((x+128)/256)+'_'+Math.floor((z+243)/256),celdas=new Set()
 for(const k in C.ejesComercio)for(const l of C.ejesComercio[k])for(let i=1;i<l.length;i++)for(let t=0;t<=1;t+=.05)celdas.add(de(l[i-1][0]+(l[i][0]-l[i-1][0])*t,l[i-1][1]+(l[i][1]-l[i-1][1])*t))
 const datos={},abrir=async id=>{
  if(id in datos)return datos[id]
  const f=await readFile(new URL('ciudad/urbana/'+id+'.bin',base)).catch(()=>null);if(!f)return datos[id]=null
  const d=JSON.parse(gunzipSync(f));for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);return datos[id]=d
 }
 for(const w of ['PANADERÍA','PIÑATERÍA','UÑAS Y CEJAS'])for(const [g,cae] of [[.19,0],[.28,.2]])for(const q of C.palabra(w,g,cae).trazos)assert.ok(q.reduce((s,[a,b],i)=>{const [c,e]=q[(i+1)%4];return s+a*e-b*c},0)>0,'trazo al revés en '+w)
 for(const o in C.oficiosComercio){const [v,,d,...t]=C.oficiosComercio[o];assert.ok(piezas[v]||piezas[v+'0'],'sin vitrina para '+o);assert.ok(piezas['gi_'+d],'sin dibujo para '+o);for(const w of t)assert.ok(/^[A-ZÁÉÍÓÚÑ ]+$/.test(w)&&!/[KW]/.test(w),'letra sin trazo en '+w)}
 // Pan con pan y droguería con droguería.
 for(const [w,v] of [['PANADERÍA','t2'],['DROGUERÍA','t3'],['PELUQUERÍA','t4'],['PAPELERÍA','t5'],['CELULARES','t6'],['FRUVER','t7'],['VARIEDADES','t8'],['RESTAURANTE','t9'],['ROPA','t1'],['CARNES','ca_carnes'],['FERRETERÍA','ca_ferreteria']])assert.equal(Object.values(C.oficiosComercio).find(o=>o.includes(w))?.[0],v,'la vitrina no va con el letrero '+w)
 // Casas de verdad: qué hay en cada frente y cuánto pesa de lejos.
 const cuenta={},fila=[];let casasN=0,vitrinas=0
 const vitrinaDe=new Map(Object.entries(piezas).map(([k,p])=>[p.slice(0,4).map(v=>v.toFixed(4)).join(),k])),abiertas=new Set(Object.values(C.oficiosComercio).map(o=>o[0]))
 for(const id of celdas){
  if(!/^(ladera|laderaSur|planaLibrada)$/.test(celdasCasas.get(id)?.[1]??''))continue
  const d=await abrir(id);await casas.prepararCelda(id);const caras=[[],[]],visto=new Set()
  for(const [k,n] of [2,1].entries()){
   const b={face(m,p,c,uv){caras[k].push(m);if(n===2&&uv?.length===8&&String(m).startsWith('carpinteria')){const e=vitrinaDe.get([uv[4],1-uv[1],uv[0],1-uv[3]].map(v=>v.toFixed(4)).join());if(abiertas.has(e))visto.add(e)}},box(){},rod(){}}
   for(const _ of casas.dibujar(b,{id},n,{1:d[1],0:d[0],3:[]},()=>0,T,{carpinteria:{},'carpinteria-vitrinas':{},pielPopular:{}}));
  }
  vitrinas+=visto.size
  for(const p of d[1]){const q={B:{},comercio:1,r:Math.random};C.vestirComercio(q,{r:()=>.3,predio:p});if(!q.calle_usmesur)continue;casasN++;assert.equal(q.B.locales[0][0],C.oficiosComercio[q.oficio_usmesur][0],'la vitrina no va con el oficio');fila.push([q.calle_usmesur+q.puesto_usmesur[1],q.puesto_usmesur[0],q.oficio_usmesur]);const o=cuenta[q.calle_usmesur]??={};o[q.oficio_usmesur]=(o[q.oficio_usmesur]??0)+1}
  assert.ok(caras[1].length<caras[0].length*.6,'la versión de lejos de '+id+' pesa casi lo mismo')
 }
 assert.ok(vitrinas>celdas.size*2,'casi no salen vitrinas: '+vitrinas)
 for(const k in C.ejesComercio)assert.ok(Object.keys(cuenta[k]??{}).length>=6,'pocos oficios en '+k)
 fila.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:a[1]-b[1]);const iguales=fila.filter((f,i)=>i&&f[0]===fila[i-1][0]&&f[2]===fila[i-1][2]).length;assert.ok(iguales<fila.length*.15,'vecinos con el mismo oficio: '+iguales+' de '+fila.length)
 // El tablero, probado solo: base sobre 1,9 m con lona y a poco más de un metro de la pared.
 for(const id of [7,8,9,10,11,12]){
  const visto=[],P=(s,y,o=0)=>[s,y,o]
  C.frenteComercio({q:{calle_usmesur:'k6e',puesto_usmesur:[20,0],oficio_usmesur:'moda',turno_usmesur:4,comercio:1,tipo:'panete',toldo:'#a8483e'},n:2,L:6,vuelo:.5,principal:true,pisos:3,x:C.ejesComercio.k6e[0][0][0],z:C.ejesComercio.k6e[0][0][1],u:0,v:0,id,poner(){},lejos:.02,andenEn:()=>0,altura:()=>0,piso:0,col:c=>new T.Color(c),b:{face:(m,p)=>visto.push(...p)},P,cara:(m,c,a,e,l,h,o=0)=>visto.push(P(a,l,o),P(e,h,o))})
  assert.ok(visto.length>9&&visto.every(([s,y,o])=>s>-.01&&s<6.01&&y>1.9&&y<5.6&&o<1.6),'tablero fuera de su sitio '+visto.length+' '+visto.filter(([s,y,o])=>!(s>-.01&&s<6.01&&y>1.9&&y<5.6&&o<1.6)).slice(0,3).map(p=>p.map(v=>v.toFixed(2))).join(' | '))
 }
 if(process.env.VER)console.log(cuenta)
 console.log(`Comercio del sur de Usme: ${casasN} predios en ${Object.keys(cuenta).length} calles, ${vitrinas} vitrinas distintas por cuadra`)
}finally{limpiar?.()}
process.exit(0)
