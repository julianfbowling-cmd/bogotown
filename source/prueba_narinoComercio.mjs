// Calles comerciales de Antonio Nariño: la vitrina corresponde al tablero, los tableros quedan sobre la cabeza, dos casas
// seguidas no repiten oficio (salvo los gremios: calzado, telas, bares, muebles, motos y repuestos), y la gente y los puestos van en el
// andén con tope por celda.
//   node source/prueba_narinoComercio.mjs        VER=1 muestra el resumen por calle
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
globalThis.createImageBitmap??=async()=>({width:2048,height:2048,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const {huellas}=await import('../dist/narinoSitios.js') // los predios que ese módulo redibuja
const {preparar}=await import('./prueba_carga.mjs'),{cargar,limpiar}=await preparar(false)
try{
 const [T,casas,{celdasCasas,bloqueDe},{piezas},C,G,V]=await Promise.all(['three.module.min','casasPopulares','casasIndice','casasPiezas','narinoComercio','narinoGente','narinoVitrinas'].map(cargar))
 const base=new URL('../dist/',import.meta.url),de=(x,z)=>Math.floor((x+128)/256)+'_'+Math.floor((z+243)/256),mias=JSON.parse(await readFile(new URL('narino/celdas.json',import.meta.url))),celdas=new Set()
 for(const k in C.ejesComercio)for(const [,...l] of C.ejesComercio[k])for(let i=1;i<l.length;i++)for(let t=0;t<=1;t+=.05)celdas.add(de(l[i-1][0]+(l[i][0]-l[i-1][0])*t,l[i-1][1]+(l[i][1]-l[i-1][1])*t))
 const datos={},abrir=async id=>{
  if(id in datos)return datos[id]
  const f=await readFile(new URL('ciudad/urbana/'+id+'.bin',base)).catch(()=>null);if(!f)return datos[id]=null
  const d=JSON.parse(gunzipSync(f));for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);d[1]=d[1].filter(p=>!(p[0] in huellas)||huellas[p[0]]).map(p=>huellas[p[0]]?[...p.slice(0,3),huellas[p[0]],...p.slice(4)]:p);return datos[id]=d
 }
 for(const o in C.oficiosComercio){const [v,,d,...t]=C.oficiosComercio[o];for(const id of [1,2,3,4,5,6])assert.ok(piezas[V.vitrinaDe(v,id)],'sin vitrina para '+o);assert.ok(piezas['gi_'+d],'sin dibujo para '+o);for(const w of t)assert.ok(V.hayPalabra(w),'falta en la lámina la palabra '+w+': correr source/narino/gremios/lamina.py')}
 for(const [w,v] of [['PANADERÍA','t2'],['DROGUERÍA','t3'],['PELUQUERÍA','t4'],['PAPELERÍA','t5'],['CELULARES','t6'],['FRUVER','t7'],['VARIEDADES','t8'],['RESTAURANTE','t9'],['ROPA','t1'],['CALZADO','gr_calzado'],['TELAS','gr_telas'],['BAR','gr_bar'],['MOTOS','gr_motos'],['MUEBLES','gr_muebles'],['CUEROS','gr_cueros'],['CARNES','ca_carnes'],['FERRETERÍA','ca_ferreteria'],['REPUESTOS','ca_taller']])assert.equal(Object.values(C.oficiosComercio).find(o=>o.includes(w))?.[0],v,'la vitrina no va con el letrero '+w)
 const gremios=new Set(['calzado','cueros','telas','bar','muebles','motos','repuestos']),cuenta={},fila=[];let casasN=0,vitrinas=0
 const vitrinaDe=new Map(Object.entries(piezas).map(([k,p])=>[p.slice(0,4).map(v=>v.toFixed(4)).join(),k])),abiertas=new Set(Object.values(C.oficiosComercio).flatMap(o=>[1,2,3,4,5,6].map(i=>V.vitrinaDe(o[0],i))))
 for(const id of celdas){
  if(!mias.includes(id))continue
  assert.match(celdasCasas.get(id)?.[1]??'',/^nr/,'sin receta de comercio '+id)
  const d=await abrir(id);await casas.prepararCelda(id);const caras=[[],[]],visto=new Set()
  for(const [k,n] of [2,1].entries()){
   const b={face(m,p,c,uv){caras[k].push(m);if(n===2&&uv?.length===8&&String(m).startsWith('carpinteria')){const e=vitrinaDe.get([uv[4],1-uv[1],uv[0],1-uv[3]].map(v=>v.toFixed(4)).join());if(abiertas.has(e))visto.add(e)}},box(){},rod(){}}
   for(const _ of casas.dibujar(b,{id},n,{1:d[1].filter(p=>!(p[0] in huellas)),0:d[0],3:[]},()=>0,T,{carpinteria:{},'carpinteria-vitrinas':{},'carpinteria-gremios':{},pielPopular:{}}));
  }
  vitrinas+=visto.size
  for(const p of d[1]){const q={B:{},comercio:1};C.vestirComercio(q,{r:()=>.3,predio:p});if(!q.calle_narino)continue;casasN++;assert.ok(q.B.locales[0][0].startsWith(C.oficiosComercio[q.oficio_narino][0]),'la vitrina no va con el oficio');fila.push([q.calle_narino+q.puesto_narino[1],q.puesto_narino[0],q.oficio_narino]);const o=cuenta[q.calle_narino]??={};o[q.oficio_narino]=(o[q.oficio_narino]??0)+1}
  assert.ok(caras[1].length<caras[0].length*.6,'la versión de lejos de '+id+' pesa casi lo mismo')
 }
 assert.ok(vitrinas>celdas.size*2,'casi no salen vitrinas: '+vitrinas)
 for(const k in C.ejesComercio)assert.ok(Object.keys(cuenta[k]??{}).length>=4,'pocos oficios en '+k)
 fila.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:a[1]-b[1]);const iguales=fila.filter((f,i)=>i&&f[0]===fila[i-1][0]&&f[2]===fila[i-1][2]&&!gremios.has(f[2])).length;assert.ok(iguales<fila.length*.08,'vecinos con el mismo oficio: '+iguales+' de '+fila.length)
 // El tablero, probado solo: base sobre 1,9 m con lona y a poco más de un metro de la pared.
 for(const id of [7,8,9,10,11,12]){
  const visto=[],P=(s,y,o=0)=>[s,y,o],[,[x,z]]=C.ejesComercio.cr24[0]
  C.frenteComercio({q:{calle_narino:'cr24',puesto_narino:[20,0],oficio_narino:'moda',turno_narino:4,comercio:1,tipo:'panete',toldo:'#a8483e'},n:2,L:6,vuelo:.5,principal:true,pisos:3,x,z,u:0,v:0,id,poner(){},lejos:.02,andenEn:()=>0,altura:()=>0,piso:0,col:c=>new T.Color(c),b:{face:(m,p)=>visto.push(...p)},P,cara:(m,c,a,e,l,h,o=0)=>visto.push(P(a,l,o),P(e,h,o))})
  assert.ok(visto.length>9&&visto.every(([s,y,o])=>s>-.01&&s<6.01&&y>1.9&&y<5.6&&o<1.6),'tablero fuera de su sitio')
 }
 // Gente y puestos.
 const dentro=(r,x,z)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,e]=r[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)s=!s}return s}
 const aVia=async(x,z)=>{let m=99;const [i,j]=de(x,z).split('_').map(Number);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const v of (await abrir((i+a)+'_'+(j+b)))?.[0]??[]){if(v[6])continue;for(let k=1;k<v[3].length;k++){const [p,q]=[v[3][k-1],v[3][k]],u=q[0]-p[0],w=q[1]-p[1],t=Math.max(0,Math.min(1,((x-p[0])*u+(z-p[1])*w)/(u*u+w*w||1)));m=Math.min(m,Math.hypot(x-p[0]-u*t,z-p[1]-w*t)-v[0]/100)}}return m}
 const porCelda={}
 for(const [t,l,m] of [['gente',G.genteNarino.flatMap(q=>q.ruta?[[q.ruta[0],q.ruta[1]],[q.ruta[2],q.ruta[3]],[(q.ruta[0]+q.ruta[2])/2,(q.ruta[1]+q.ruta[3])/2]]:[[q.x,q.z]]),.25],['puesto',G.puestosNarino.map(q=>[q.x,q.z]),.4]])for(const [x,z] of l){
  const v=await aVia(x,z);assert.ok(v>m-.01,t+' en la calzada '+[x,z]+' '+v.toFixed(2));assert.ok(!(await abrir(de(x,z)))[1].some(p=>dentro(p[3],x,z)),t+' dentro de un edificio '+[x,z])}
 for(const q of G.genteNarino){const k=de(q.x,q.z);porCelda[k]=(porCelda[k]??0)+1;assert.ok(!/nin[oa]/.test(q.modelo),'sólo adultos')}
 const lleno=Math.max(...Object.values(porCelda));assert.ok(lleno<=G.TOPE*2,'demasiada gente en una celda: '+lleno)
 if(process.env.VER)console.log(cuenta)
 console.log(`Comercio de Antonio Nariño: ${casasN} predios en ${Object.keys(cuenta).length} calles, ${iguales} vecinos iguales, ${G.genteNarino.length} personas (hasta ${lleno} por celda), ${G.puestosNarino.length} puestos`)
}finally{limpiar?.()}
process.exit(0)
