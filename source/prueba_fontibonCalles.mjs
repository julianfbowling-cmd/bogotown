// Calles comerciales de Fontibón y Modelia: cada una tiene locales de varios oficios, la vitrina corresponde al tablero, los tableros quedan por
// encima de la cabeza y no salen a la calzada, dos casas seguidas no repiten oficio, y la gente, los puestos y los parasoles van en el andén.
//   node source/prueba_fontibonCalles.mjs        VER=1 muestra el resumen por calle
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
globalThis.createImageBitmap??=async()=>({width:2048,height:2048,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const {preparar}=await import('./prueba_carga.mjs'),{cargar,limpiar}=await preparar(false)
try{
 const [T,casas,{celdasCasas},{piezas},C,D,G]=await Promise.all(['three.module.min','casasPopulares','casasIndice','casasPiezas','fontibonCalles','fontibonCallesDatos','fontibonGente'].map(cargar))
 const base=new URL('../dist/',import.meta.url),de=(x,z)=>Math.floor((x+128)/256)+'_'+Math.floor((z+243)/256),datos={}
 const abrir=async id=>{if(id in datos)return datos[id];const f=await readFile(new URL('ciudad/urbana/'+id+'.bin',base)).catch(()=>null);if(!f)return datos[id]=null
  const d=JSON.parse(gunzipSync(f));for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);return datos[id]=d}
 for(const w of ['PANADERÍA','PIÑATERÍA','UÑAS Y CEJAS','KIOSCO WEB'])for(const [g,cae] of [[.19,0],[.28,.2]])for(const q of C.palabra(w,g,cae).trazos)assert.ok(q.reduce((s,[a,b],i)=>{const [c,e]=q[(i+1)%q.length];return s+a*e-b*c},0)>0,'trazo al revés en '+w)
 for(const o in C.oficiosFontibon){const [v,,d,...t]=C.oficiosFontibon[o];assert.ok(piezas[v]||piezas[v+'0']||C.vitrinasFontibon[o],'sin vitrina para '+o);assert.ok(C.dibujos[d],'sin dibujo para '+o);for(const w of t)assert.ok(/^[A-ZÁÉÍÓÚÑ ]+$/.test(w),'letra sin trazo en '+w)}
 for(const [,,,o,n] of D.reales){assert.ok(C.oficiosFontibon[o],'oficio desconocido '+o);if(n)assert.ok(/^[A-ZÁÉÍÓÚÑ ]+$/.test(n),'letra sin trazo en '+n)}
 // Pan con pan y droguería con droguería.
 for(const [w,v] of [['PANADERÍA','t2'],['DROGUERÍA','t3'],['PELUQUERÍA','t4'],['PAPELERÍA','t5'],['CELULARES','t6'],['FRUVER','t7'],['VARIEDADES','t8'],['RESTAURANTE','t9'],['ROPA','t1'],['CARNES','ca_carnes'],['FERRETERÍA','ca_ferreteria'],['BICICLETAS','ca_taller']])assert.equal(Object.values(C.oficiosFontibon).find(o=>o.includes(w))?.[0],v,'la vitrina no va con el letrero '+w)
 for(const k in C.vitrinasFontibon)for(const w of [1.6,2.6,3.3]){const visto=[],q=l=>visto.push(...l),r=(a,h,W,H)=>q([[a,h],[a+W,h],[a+W,h+H],[a,h+H]]),o=(x,h,R)=>q([[x-R,h-R],[x+R,h+R]]);C.vitrinasFontibon[k]({q,r,o},w,2.26,.37);assert.ok(visto.length>20&&visto.every(([a,h])=>Math.abs(a)<w/2+.12&&h>-.01&&h<2.3),'vitrina de '+k+' fuera del vano de '+w)}
 const vitrinaDe=new Map(Object.entries(piezas).map(([k,p])=>[p.slice(0,4).map(v=>v.toFixed(4)).join(),k])),area=r=>Math.abs(r.reduce((s,[x,z],i)=>{const [u,v]=r[(i+1)%r.length];return s+x*v-z*u},0))/2
 const cuenta={},fila=[],{vestir}=C.conFontibon({});let casasN=0,laminas=0
 for(const id of D.celdasCalles){
  const d=await abrir(id);if(!d||!celdasCasas.get(id))continue
  await casas.prepararCelda(id);const caras=[0,0],vistas=new Set()
  for(const [k,n] of [2,1].entries()){const b={face(m,p,c,uv){caras[k]++;if(n===2&&uv?.length===8&&m==='carpinteria-vitrinas')vistas.add(vitrinaDe.get([uv[4],1-uv[1],uv[0],1-uv[3]].map(v=>v.toFixed(4)).join()))},box(){},rod(){}};for(const _ of casas.dibujar(b,{id},n,{1:d[1],0:d[0],3:[]},()=>0,T,{carpinteria:{},'carpinteria-vitrinas':{},pielPopular:{}}));}
  laminas+=vistas.size
  for(const p of d[1]){const q={B:{},r:Math.random};vestir(q,{r:()=>.3,predio:p,pisos:Math.max(1,p[1]),lote:area(p[3])});if(!q.calle_fontibon)continue;casasN++;fila.push([q.calle_fontibon+q.puesto_fontibon[1],q.puesto_fontibon[0],q.oficio_fontibon]);const o=cuenta[q.calle_fontibon]??={};o[q.oficio_fontibon]=(o[q.oficio_fontibon]??0)+1}
  assert.ok(caras[1]<caras[0]*.6,'la versión de media distancia de '+id+' pesa casi lo mismo: '+caras)
 }
 assert.ok(laminas>D.celdasCalles.length*2,'casi no salen vitrinas: '+laminas)
 for(const k in C.ejesFontibon){const n=Object.values(cuenta[k]??{}).reduce((a,b)=>a+b,0);assert.ok(Object.keys(cuenta[k]??{}).length>=6,'pocos oficios en '+k);assert.ok(n>30,'pocas casas en '+k+': '+n)}
 fila.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:a[1]-b[1]);const iguales=fila.filter((f,i)=>i&&f[0]===fila[i-1][0]&&f[2]===fila[i-1][2]).length;assert.ok(iguales<fila.length*.15,'vecinos con el mismo oficio: '+iguales+' de '+fila.length)
 // El tablero, probado solo: base sobre 1,9 m con lona y a poco más de un metro de la pared.
 for(const id of [7,8,9,10,11,12]){
  const visto=[],P=(s,y,o=0)=>[s,y,o],[a,b]=C.ejesFontibon.cr75[0],U=Math.hypot(b[0]-a[0],b[1]-a[1])
  C.frenteFontibon({q:{calle_fontibon:'cr75',puesto_fontibon:[20,0],oficio_fontibon:'moda',turno_fontibon:4,comercio:1,tipo:'panete',techo:'eternit'},n:2,r:()=>.4,i:0,L:6,A:0,E:6,vuelo:.4,pisos:1,x:a[0],z:a[1],u:(b[0]-a[0])/U,v:(b[1]-a[1])/U,id,poner(){},losa(){},techo:3,antepecho:.2,cotas:{ANDEN:.16,PISO1:2.9,PISO:2.6},lejos:.02,andenEn:()=>0,altura:()=>0,col:c=>new T.Color(c),b:{face:(m,p)=>p.length===4&&visto.push(...p)},P,cara:(m,c,s0,s1,l,h,o=0)=>{if(l>1.9)visto.push(P(s0,l,o),P(s1,h,o))}})
  assert.ok(visto.length>15&&visto.every(([s,y,o])=>s>-.1&&s<6.1&&y<5.6&&o<1.6),'tablero fuera de su sitio')
 }
 // Gente, puestos, parasoles y bolardos.
 const dentro=(r,x,z)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,e]=r[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)s=!s}return s}
 const aVia=async(x,z)=>{let m=99;const [i,j]=de(x,z).split('_').map(Number);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const v of (await abrir((i+a)+'_'+(j+b)))?.[0]??[]){if(v[6])continue;for(let k=1;k<v[3].length;k++){const [p,q]=[v[3][k-1],v[3][k]],u=q[0]-p[0],w=q[1]-p[1],t=Math.max(0,Math.min(1,((x-p[0])*u+(z-p[1])*w)/(u*u+w*w||1)));m=Math.min(m,Math.hypot(x-p[0]-u*t,z-p[1]-w*t)-v[0]/100)}}return m}
 const porCelda={},esquinas=([x,z,g])=>[[-1,-.45],[1,-.45],[1,.45],[-1,.45]].map(([a,b])=>[x+Math.cos(g)*a-Math.sin(g)*b,z+Math.sin(g)*a+Math.cos(g)*b])
 for(const [t,l,m] of [['gente',G.genteFontibon.flatMap(q=>q.ruta?[[q.ruta[0],q.ruta[1]],[q.ruta[2],q.ruta[3]],[(q.ruta[0]+q.ruta[2])/2,(q.ruta[1]+q.ruta[3])/2]]:[[q.x,q.z]]),.35],['puesto',D.puestos,.4],['bolardo',D.bolardos,.3],['parasol',D.toldos.flatMap(esquinas),0]])for(const [x,z] of l){
  const v=await aVia(x,z);assert.ok(v>m-.01,t+' en la calzada '+[x,z]+' '+v.toFixed(2));assert.ok(!(await abrir(de(x,z)))?.[1].some(p=>dentro(p[3],x,z)),t+' dentro de un edificio '+[x,z])}
 for(const q of G.genteFontibon){const k=de(q.x,q.z);porCelda[k]=(porCelda[k]??0)+1;assert.ok(!/nin[oa]/.test(q.modelo),'sólo adultos')}
 const lleno=Math.max(...Object.values(porCelda));assert.ok(lleno<=G.TOPE,'demasiada gente en una celda: '+lleno)
 if(process.env.VER)console.log(cuenta)
 console.log(`Comercio de Fontibón: ${casasN} predios en ${Object.keys(cuenta).length} calles, ${G.genteFontibon.length} personas (hasta ${lleno} por celda), ${D.puestos.length} puestos, ${D.toldos.length} parasoles, ${D.bolardos.length} bolardos; ${iguales} vecinos con el mismo oficio`)
}finally{limpiar?.()}
process.exit(0)
