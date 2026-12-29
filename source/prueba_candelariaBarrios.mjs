// node source/prueba_candelariaBarrios.mjs
// Templos, edificios, parques y remates de calle de La Candelaria y sus barrios: predios que existen y nadie más reclama,
// tres niveles de detalle, siluetas a su altura, nada sobre la calzada, atrio de Egipto que se sube caminando y calles abiertas.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import * as T from '../dist/three.module.min.js'
import {altura,cargarPagina} from '../dist/relieve.js'
import * as Iglesias from '../dist/candelariaIglesias.js'
import * as Edificios from '../dist/candelariaEdificios.js'
import * as Parques from '../dist/candelariaParques.js'
import * as Vacios from '../dist/candelariaVacios.js'
import {sustituye as deTejido} from '../dist/candelariaTejido.js'
import {reemplazosHitos} from '../dist/centroHitos.js'
const dist=new URL('../dist/',import.meta.url),{hypot,max,min,cos,sin,abs}=Math
globalThis.fetch=async p=>new Response(await readFile(new URL(p,dist)))
const sedes=await readFile(new URL('sedes.js',dist),'utf8')
const M=[['candelariaIglesias',Iglesias,[...new Set([...Iglesias.celdasIglesias,'8_37'])]],['candelariaEdificios',Edificios,[...new Set([...Edificios.celdasEdificios,'4_34'])]],['candelariaParques',Parques,Parques.celdasParques],['candelariaVacios',Vacios,Vacios.celdasVacios]]
for(const [archivo,,celdas] of M){
 const e=sedes.match(new RegExp("enCeldas\\('([^']*)'\\),\\(\\)=>import\\('\\./"+archivo))
 assert.deepEqual(e[1].split(' ').sort(),[...celdas].sort(),'celdas de '+archivo)
}
const datos=new Map()
async function abrir(id){
 if(datos.has(id))return datos.get(id)
 const [i,j]=id.split('_').map(Number);for(const a of [-140,140])for(const c of [-260,40])await cargarPagina(i*256+a,j*256+c)
 let d;for(const c of ['urbana/','norte/',''])try{d=JSON.parse(gunzipSync(await readFile(new URL('ciudad/'+c+id+'.bin',dist))));break}catch(e){if(e.code!=='ENOENT')throw e}
 assert.ok(d,'falta la celda '+id)
 for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10])
 for(const p of d[2])p[1]=p[1].map(q=>[q[0]/10,q[1]/10])
 for(const p of d[3]){p[0]/=10;p[1]/=10}
 datos.set(id,d);return d
}
const aSeg=(x,z,[a,b],[c,e])=>{const u=c-a,v=e-b,t=max(0,min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));return hypot(x-a-t*u,z-b-t*v)}
const vias=[]
for(const c of new Set(M.flatMap(m=>m[2])))for(const v of (await abrir(c))[0])if(!/servicio/.test(v[2]))for(let k=1;k<v[3].length;k++)vias.push([v[3][k-1],v[3][k],v[0]/100,v[2]])
// Metros que faltan hasta la calzada: negativo es estar encima.
const holgura=(x,z)=>vias.reduce((m,[a,b,w,n])=>{const d=aSeg(x,z,a,b)-w;return d<m[0]?[d,n]:m},[1e9,''])
// [celda, x, z, radio, altura mínima y máxima sobre el terreno, nombre]
const señales=[['10_36',2618,9049,5,24,33,'torre de Egipto'],['9_37',2154.5,9465.2,4,25,33,'torre de Belén'],['7_38',1750,9680,14,13,18,'hastial de Santa Bárbara'],['6_35',1451,8777,5,13,20,'espadaña de San Juan de Dios'],
 ['6_36',1524,8992,9,9.5,16,'teja de La Concepción'],['4_34',1156,8484,6,24,31,'torre de La Capuchina'],['7_40',1720.5,10099.5,4,19,26,'torre de la Trinidad'],['7_40',1747.8,10101.8,6,16,26,'cúpula de la Trinidad'],
 ['13_38',3356.5,9608,6,14,19,'cúpula de La Peña'],['4_33',1166,8444,14,14,20,'pabellón de la Merced'],['6_36',1486,9118,8,14,19,'frente del Museo de la Policía'],['10_37',2592,9255,9,7,12,'sala de Bomberos'],['6_41',1492,10410,26,14,22,'Samaritana'],['6_42',1489.6,10628.4,3,12,18,'torreón'],['8_41',2016,10302,18,7,14,'coliseo de Las Cruces'],['1_38',295,9667,20,7,14,'coliseo Eduardo Santos'],['5_39',1189,9790,36,6,12,'bodega de San Bernardo'],['3_36',863,9018,48,7,13,'nave de Los Mártires']]
const topes=new Map(señales.map(s=>[s,[-1,-1,-1]])),totales={}
for(const [archivo,mod,celdas] of M)for(const id of celdas){
 const d=await abrir(id),ids=new Set(d[1].map(p=>p[0]));let cuantos=0
 for(const p of ids)if(mod.sustituye(p,id)){
  cuantos++;assert.ok(!deTejido(p,id,2),'lo dibuja también el tejido: '+p);assert.ok(!reemplazosHitos[id]?.includes(p),'lo dibuja también centroHitos: '+p)
  for(const [otro,m] of M)if(m!==mod)assert.ok(!m.sustituye(p,id),otro+' también reclama '+p)
 }
 if(!/Parques|Vacios/.test(archivo)&&mod.sustituye&&id!=='8_37'&&!(archivo==='candelariaEdificios'&&id==='4_34'))assert.ok(cuantos>0,id+' sin predio en '+archivo)
 const caps=d[4].length;mod.arboladoOnce?.(id,d);assert.ok(d[4].length>=caps)
 mod.murosInstitucionales?.(id,(x,z,w,l,f=0)=>{
  assert.ok([x,z,w,l,f].every(Number.isFinite)&&w>0&&l>0,'choque roto en '+id)
  for(const a of [-1,0,1])for(const c of [-1,1]){const X=x+a*w/2*cos(f)-c*l/2*sin(f),Z=z+a*w/2*sin(f)+c*l/2*cos(f),[h,n]=holgura(X,Z);assert.ok(h>.1,archivo+': muro sobre '+n+' en '+X.toFixed(1)+','+Z.toFixed(1)+' ('+h.toFixed(2)+')')}
 })
 const t=[0,0,0]
 for(const n of [0,1,2]){
  let paso=0,antes=0
  const punto=(p,m)=>{
   assert.ok(p.every(Number.isFinite)&&p[1]>-18&&p[1]<40,archivo+' '+id+' '+p)
   for(const s of señales)if(s[0]===id&&hypot(p[0]-s[1],p[2]-s[2])<s[3])topes.get(s)[n]=max(topes.get(s)[n],p[1])
   if(p[1]>.45&&p[1]<2.4){const [h,q]=holgura(p[0],p[2]);assert.ok(h>-.05,archivo+' '+id+' '+m+' sobre '+q+' en '+p.map(v=>v.toFixed(1)))}
  }
  const b={face(m,p,c,uv){assert.ok(p.length===3||p.length===4);if(typeof c==='string')assert.match(c,/^#[0-9a-f]{6}$/i,archivo+' color '+c);if(uv)assert.equal(uv.length,p.length*2);p.forEach(q=>punto(q,m));t[n]+=p.length-2},
   box(m,c,x,y,z,w,h,l){assert.ok(w>0&&h>0&&l>0);punto([x,y,z],m);t[n]+=12},rod(m,c,a,q,r,s,N=7){punto(a,m);punto(q,m);t[n]+=2*N}}
  for(const _ of mod.dibujar(b,{id},n,d,altura,T,{})){paso=max(paso,t[n]-antes);antes=t[n]}
  assert.ok(paso<16000,archivo+' '+id+': un solo paso de '+paso+' triángulos')
 }
 if(cuantos){assert.ok(t[0]>0&&t[0]<t[1]&&t[1]<t[2],archivo+' '+id+' niveles '+t);assert.ok(t[0]<1400&&t[2]<42000,archivo+' '+id+' pesa '+t)}
 totales[archivo.slice(10)+' '+id]=t.join('/')
}
for(const [s,alturas] of topes)alturas.forEach((h,n)=>assert.ok(h>=s[4]&&h<=s[5],s[6]+' nivel '+n+': '+h.toFixed(1)))
// Egipto: de la plaza a la puerta se sube sin saltos y por las terrazas se camina al nivel de la puerta.
{
 let previo=null,sube=0
 for(let x=2596;x<2615;x+=.05){const h=Iglesias.pisoMuelle(x,9048.4),y=altura(x,9048.4)+max(h??0,.17);if(previo!=null){assert.ok(abs(y-previo)<.3,'salto de '+(y-previo).toFixed(2)+' en x='+x.toFixed(1));sube+=y-previo}if(x>2598.5)assert.ok(h>0,'la grada se hunde en el terreno en x='+x.toFixed(1)+': '+h);previo=y}
 assert.ok(sube>4.5&&sube<6.5,'gradería de '+sube)
 for(const [x,z] of [[2606,9038],[2616,9040],[2606,9060],[2616,9059]])assert.ok(abs(altura(x,z)+Iglesias.pisoMuelle(x,z)-140)<1e-6,'terraza '+x)
 assert.equal(Iglesias.pisoMuelle(2590,9048),null);assert.equal(Iglesias.pisoMuelle(2611,9025),null)
 assert.match(await readFile(new URL('control.js',dist),'utf8'),/p\.x>2594&&p\.x<2624&&p\.z>9032&&p\.z<9066\)\{const y=pisoMuelle/)
}
// Remates: ya no queda bordillo cruzando la punta de la calle, y a cada lado sigue uno.
for(const [id,x,z,dentro] of [['7_36',1748.5,9135.8,1780],['7_35',1750.5,8908.1,1780],['7_33',1885.9,8361,1910]]){
 const l=datos.get(id)[4].map(q=>q.map(p=>[p[0]/10,p[1]/10])),toca=(X,Z,r)=>l.filter(q=>q.some((p,i)=>i&&aSeg(X,Z,q[i-1],p)<r)).length
 assert.equal(toca(x,z,2),0,'sigue cerrada la calle de '+id);assert.ok(toca(dentro,z+(dentro-x)*.08,9)>=2,'se perdió el bordillo de '+id)
}
console.log(totales)
