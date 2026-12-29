// Calles comerciales de Ciudad Bolívar: la vitrina corresponde al tablero, los tableros quedan sobre la cabeza también en la cuesta, dos
// casas seguidas no repiten oficio, y la gente, los puestos y las ventas con sombrilla van en el andén.
//   node source/prueba_bolivarComercio.mjs        VER=1 muestra el resumen por calle
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
globalThis.createImageBitmap??=async()=>({width:2048,height:2048,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const {preparar}=await import('./prueba_carga.mjs'),{cargar,limpiar}=await preparar(false)
try{
 const [T,casas,barrios,{piezas},C,K,G,R,{celdasComercio}]=await Promise.all(['three.module.min','casasPopulares','casasBarrios','casasPiezas','bolivarComercio','bosaOccidenteComercio','bolivarCalles','relieve','narinoVitrinas'].map(cargar))
 const base=new URL('../dist/',import.meta.url),de=(x,z)=>Math.floor((x+128)/256)+'_'+Math.floor((z+243)/256),datos={}
 const abrir=async id=>{
  if(id in datos)return datos[id]
  const f=await readFile(new URL('ciudad/urbana/'+id+'.bin',base)).catch(()=>null);if(!f)return datos[id]=null
  const d=JSON.parse(gunzipSync(f));for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);return datos[id]=d
 }
 for(const k in C.calles)for(const o of C.calles[k].rubros.split(' '))assert.ok(K.oficiosComercio[o],k+': no existe el oficio '+o)
 const cuenta={},fila=[],bajos=[];let casasN=0,tableros=0
 for(const id of G.celdasCalle){
  const d=await abrir(id);await casas.prepararCelda(id);const [i,j]=id.split('_').map(Number);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)await R.cargarPagina(i*256+a*150,j*256-115+b*150)
  assert.ok(celdasComercio.has(id),id+' no carga las vitrinas')
  const caras=[[],[]]
  for(const [k,n] of [2,1].entries())for(const _ of casas.dibujar({face(m,p,c,uv){assert.ok(p.flat().every(Number.isFinite),'punto roto en '+id);caras[k].push(m)},box(){},rod(){}},{id},n,{1:d[1],0:d[0],3:[]},R.altura,T,{carpinteria:{},'carpinteria-vitrinas':{},'carpinteria-ladera':{},pielPopular:{},'pielPopular-ladera':{}}));
  const dan=d[1].filter(p=>p[4]?.length&&p[3].some(([x,z])=>C.calleEn(x,z,9))).length;assert.ok(dan<12||caras[0].includes('carpinteria-vitrinas'),`sin vitrinas de cerca en ${id}, con ${dan} predios sobre la calle`);assert.ok(caras[1].length<caras[0].length*.7,'la versión de lejos de '+id+' pesa casi lo mismo')
  for(const p of d[1]){const q={B:{},comercio:1,r:Math.random};C.vestirComercio(q,{r:()=>.3,predio:p});if(!q.calle_lucero)continue;casasN++;assert.equal(q.B.locales[0][0],K.oficiosComercio[q.oficio_lucero][0],'la vitrina no va con el oficio');fila.push([q.calle_lucero+q.puesto_lucero[1],q.puesto_lucero[0],q.oficio_lucero]);(cuenta[q.calle_lucero]??={})[q.oficio_lucero]=(cuenta[q.calle_lucero][q.oficio_lucero]??0)+1}
 }
 for(const k in G.ejes)assert.ok(Object.keys(cuenta[k]??{}).length>=6,'pocos oficios en '+k)
 fila.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:a[1]-b[1]);const iguales=fila.filter((f,i)=>i&&f[0]===fila[i-1][0]&&f[2]===fila[i-1][2]&&f[1]-fila[i-1][1]<9).length;assert.ok(iguales<fila.length*.17,'vecinos con el mismo oficio: '+iguales+' de '+fila.length)
 // El frente en la cuesta, en plano y en obra: de la calle más pareja a la más parada, el tablero queda sobre 1,9 m del andén.
 const L=await cargar('casasLadera'),P=(s,y,o=0)=>[s,y,o]
 for(const [k,B] of [['ladera',L.recetas.ladera],['laderaSur',L.recetas.laderaSur],['plana',barrios.barrios.planaTunjuelito]])for(const g of [0,.05,.1])for(const id of [3,8,21,40]){
  const V=C.recetaBolivar([...G.celdasCalle][0],B),e=G.ejes.vista[0][0],predio=[id,3,0,[[e[0],e[1]+5],[e[0]+6,e[1]+5],[e[0]+6,e[1]+14],[e[0],e[1]+14]],[0,1]],q={B:V,tipo:'panete',alto:['panete','#ffffff'],bajo:['panete','#ffffff'],muro:['panete','#ffffff'],abajo:'#ffffff',fuerte:'#ffffff',techo:'terraza',lona:'#ffffff',comercio:1,puerta:'p0',garaje:'g0',reja:'v0',ventana:'s0',ventanal:'u0',lote:60,vuelo:.5,toldo:'#a8483e'}
  let s=7;V.vestir(q,{r:()=>(s=s*16807%2147483647)/2147483647,pisos:3,ficha:[2,2,1,1990,1],predio,lote:60});assert.ok(q.calle_lucero,'no reconoce la calle')
  const signos=[],viejo=K.tablero,col=c=>new T.Color(c),alt=x=>x*g
  const c={b:{face(m,p){},box(){},rod(){}},n:2,T,q,r:()=>.5,i:0,L:6,A:0,E:6,u:1,v:0,P,H:y=>y,x:0,z:0,vuelo:.5,pisos:3,piso:0,techo:8,antepecho:1,principal:true,altura:x=>alt(x),cara(m,k,a,f,y,h,o=0){if(m==='solid'&&f-a>4.5&&h-y>.55&&h-y<1.7&&o>.5)signos.push([y,h])},poner(){},losa(){},plano(){},col,lejos:.02,andenEn:x=>alt(x),vecino:()=>null,id,choca(){},cotas:[]}
  V.frente(c);for(const [y] of signos){tableros++;if(y<alt(6)+1.9)bajos.push(k+' '+g+' '+(y-alt(6)).toFixed(2))}
 }
 assert.ok(tableros>=30,'faltan tableros: '+tableros);assert.ok(!bajos.length,'tableros bajos: '+bajos.join(' · '))
 const dentro=(r,x,z)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,e]=r[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)s=!s}return s}
 const aVia=async(x,z)=>{let m=99;const [i,j]=de(x,z).split('_').map(Number);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const v of (await abrir((i+a)+'_'+(j+b)))?.[0]??[]){if(v[6])continue;for(let k=1;k<v[3].length;k++){const [p,q]=[v[3][k-1],v[3][k]],u=q[0]-p[0],w=q[1]-p[1],t=Math.max(0,Math.min(1,((x-p[0])*u+(z-p[1])*w)/(u*u+w*w||1)));m=Math.min(m,Math.hypot(x-p[0]-u*t,z-p[1]-w*t)-v[0]/100)}}return m}
 for(const [t,l,m] of [['gente',G.genteBolivar.flatMap(q=>q.ruta?[[q.ruta[0],q.ruta[1]],[q.ruta[2],q.ruta[3]],[(q.ruta[0]+q.ruta[2])/2,(q.ruta[1]+q.ruta[3])/2]]:[[q.x,q.z]]),.3],['puesto',G.puestosBolivar.map(q=>[q.x,q.z]),.4],['venta',G.ventas,.6]])for(const [x,z] of l){
  const v=await aVia(x,z);assert.ok(v>m-.01,t+' en la calzada '+[x,z]+' '+v.toFixed(2));assert.ok(!(await abrir(de(x,z)))[1].some(p=>dentro(p[3],x,z)),t+' dentro de un edificio '+[x,z])}
 for(const q of G.genteBolivar)assert.ok(!/nin[oa]/.test(q.modelo),'sólo adultos')
 if(process.env.VER)console.log(cuenta)
 console.log(`Comercio de Ciudad Bolívar: ${casasN} predios en ${Object.keys(cuenta).length} calles y ${G.celdasCalle.size} celdas, ${G.genteBolivar.length} personas, ${G.puestosBolivar.length} puestos, ${G.ventas.length} ventas con sombrilla`)
}finally{limpiar?.()}
process.exit(0)
