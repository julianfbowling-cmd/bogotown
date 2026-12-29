// Edificios públicos de Soacha: que cada uno se dibuje en los tres niveles, choque, quede apoyado en el suelo, no pise la calzada ni se
// encime con otro, y que sus cerramientos no cierren la vía.   node source/prueba_soachaPublico.mjs
import assert from 'node:assert/strict'
import {copyFile,mkdtemp,readFile,readdir,rm,writeFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
const dist=new URL('../dist/',import.meta.url),{floor,min,max,hypot,ceil,abs,cos,sin}=Math
globalThis.fetch=async r=>{try{return new Response(await readFile(new URL(String(r).split('?')[0],dist)))}catch{return new Response(null,{status:404})}}
const T=await import('../dist/three.module.min.js'),{altura}=await import('../dist/relieve.js'),{dentro}=await import('../dist/almacenesMarcas.js'),{plantasTM}=await import('../dist/plantaTM.js'),{sectorUrbano}=await import('../dist/urbana.js')
const sedes=await readFile(new URL('sedes.js',dist),'utf8'),materiales=new Set(['solid','glass','ladrilloFoto','concretoFoto','cerca'])
const aSeg=(x,z,a,b)=>{const u=b[0]-a[0],w=b[1]-a[1],t=max(0,min(1,((x-a[0])*u+(z-a[1])*w)/(u*u+w*w||1)));return hypot(x-a[0]-u*t,z-a[1]-w*t)}
const contorno=(r,cierra=true)=>r.slice(0,cierra?undefined:-1).flatMap((a,i)=>{const b=r[(i+1)%r.length],n=ceil(hypot(a[0]-b[0],a[1]-b[1])/2)||1;return Array.from({length:n},(_,k)=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])})
const abrir=async id=>{const d=JSON.parse(gunzipSync(await readFile(new URL('ciudad/urbana/'+id+'.bin',dist))));for(const p of [...d[0],...d[1],])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);for(const z of d[2])z[1]=z[1].map(q=>[q[0]/10,q[1]/10]);for(const p of d[3]){p[0]/=10;p[1]/=10}return d}
const TOPE={2:4200,1:1300,0:420},avisar=process.argv.includes('--avisar'),fallas=[] // caras por celda
const exigir=(ok,m)=>{if(!ok){if(avisar)fallas.push(m);else assert.fail(m)}}
const modulos=(await readdir(dist)).filter(f=>/^soachaPublico[A-Z]\w*\.js$/.test(f)&&f!=='soachaPublicoPiezas.js').map(f=>f.slice(0,-3)).sort(),todas={},pesos=[]
let sitiosN=0,edificios=0,triangulos=[0,0,0]
for(const modulo of modulos){
 const M=await import('../dist/'+modulo+'.js'),fuente=await readFile(new URL(modulo+'.js',dist),'utf8'),sitios=Object.entries(M).find(([k])=>k.startsWith('sitios'))[1]
 const puestas=sedes.match(new RegExp("enCeldas\\('([^']+)'\\),\\(\\)=>import\\('\\./"+modulo+"\\.js'\\)"))?.[1].split(' ')??[]
 exigir(JSON.stringify([...M.celdas].sort())===JSON.stringify(puestas.sort()),modulo+' en sedes.js debe ir con: '+[...M.celdas].sort().join(' '));assert.ok(!/rotulo\(|fillText|createElement/.test(fuente),'letrero con texto en '+modulo)
 const ids=Object.keys(M.predios).map(Number);for(const i of ids){assert.ok(!todas[i],'número repetido '+i);todas[i]=1}
 const vecinas=new Set(M.celdas.flatMap(c=>{const [i,j]=c.split('_').map(Number);return [-1,0,1].flatMap(a=>[-1,0,1].filter(b=>sectorUrbano(i+a,j+b)).map(b=>i+a+'_'+(j+b)))}))
 const vias=[],solidos=new Map(),peso={},alto={},pie={},muros=[]
 for(const c of M.celdas)await M.prepararCelda(c)
 for(const id of vecinas){
  const d=await abrir(id);for(const v of d[0])if(v.length<7)for(let k=1;k<v[3].length;k++)vias.push([v[3][k-1],v[3][k],v[0]/100,v[2]])
  if(M.celdas.includes(id)){
   M.arboladoOnce(id,d);const n0=JSON.stringify(d);M.arboladoOnce(id,d);assert.equal(JSON.stringify(d),n0,'idempotente '+id)
   for(const [x,z] of d[3])exigir(!Object.values(M.predios).some(p=>dentro(p,x,z)),'árbol dentro de '+modulo+' '+[x,z].map(Math.round))
   M.murosInstitucionales(id,(x,z,w,l,g=0)=>{assert.ok([x,z,w,l,g].every(Number.isFinite)&&w>0&&l>0);muros.push([x,z,w,l,g])})
   for(const n of [0,1,2]){
    let caras=0,tri=0
    // Lo que se dibuja sobre la huella de cada predio: su altura y su pie, medidos contra el suelo.
    const punto=(p,m)=>{assert.ok(p.every(Number.isFinite),id+' '+p);if(m!=='cerca'&&(p[1]<-9||p[1]>36))exigir(false,id+' cota '+p.map(v=>v.toFixed(1)));if(n===2)for(const i of ids)if(M.predios[i].some(q=>hypot(q[0]-p[0],q[2-1]-p[2])<.7)){alto[i]=max(alto[i]??-99,p[1]);pie[i]=min(pie[i]??99,p[1])}}
    const b={face(m,p){assert.ok(materiales.has(m),m);assert.ok(p.length===3||p.length===4);p.forEach(q=>punto(q,m));caras++;tri+=p.length-2},box(m,c,x,y,z,w,h,l){assert.ok(w>0&&h>0&&l>0);punto([x,y,z],m);caras+=5;tri+=10},rod(m,c,a,q,r,s,k=6){punto(a,m);punto(q,m);caras+=4;tri+=2*k}}
    for(const _ of M.dibujar(b,{id},n,d,altura,T,null));
    exigir(caras<=TOPE[n],modulo+' '+id+' nivel '+n+': '+caras+' caras');(peso[id]??=[])[n]=tri;triangulos[n]+=tri
   }
  }
  for(const p of d[1])solidos.set(p[0],p)
 }
 sitiosN+=sitios.length
 for(const s of sitios)for(const [i,p] of Object.entries(s.predios)){
  edificios++;assert.ok(solidos.has(+i),s.nombre+' no choca: falta su huella');assert.ok(M.sustituye(+i));exigir(alto[i]>2,s.nombre+' '+i+' sin cuerpo');exigir(pie[i]<.05,s.nombre+' '+i+' flota a '+pie[i]?.toFixed(2)+' m')
  const holgura=(x,z)=>vias.reduce((m,[a,b,w,n])=>{const h=aSeg(x,z,a,b)-w;return h<m[0]?[h,n]:m},[1e9])
  const [h,v]=contorno(p).reduce((m,q)=>{const g=holgura(...q);return g[0]<m[0]?g:m},[1e9]);exigir(h>.3,s.nombre+' '+i+' a '+h.toFixed(1)+' m de '+v)
  for(const e of plantasTM)for(const [,q] of e.piezas)for(const [x,z] of q)assert.ok(!dentro(p,x,z),s.nombre+' se mete en la estación '+e.nombre)
  // Ni encima de los vecinos ni de otra pieza del mismo sitio.
  for(const o of solidos.values())if(o[0]!==+i&&o[3].some(q=>dentro(p,...q)&&!p.some((a,k)=>aSeg(...q,a,p[(k+1)%p.length])<1.6)))exigir(false,s.nombre+' '+i+' encima del predio '+o[0]+(todas[o[0]]?'':' ('+o[1]+' pisos)'))
 }
 for(const o of M.cercos)for(let i=1;i<o.pts.length;i++)for(const q of contorno([o.pts[i-1],o.pts[i]],false)){const f=vias.find(([a,b,w])=>aSeg(...q,a,b)<w+.1);exigir(!f,modulo+' cerca en la calzada de '+f?.[3]+' en '+q.map(Math.round))}
 for(const [x,z] of M.muebles)exigir(!vias.some(([a,b,w])=>aSeg(x,z,a,b)<w),modulo+' mueble en la calzada '+[x,z].map(Math.round))
 pesos.push([modulo,ids.length+' cuerpos',M.celdas.length+' celdas',JSON.stringify(peso)])
}
// Choque de verdad, con el índice del juego: nadie entra por un muro ni cruza una cerca, y a cada cuerpo se puede llegar por fuera.
const tmp=await mkdtemp(join(tmpdir(),'soachaPublico-')),avisos=console.warn
try{
 await Promise.all((await readdir(dist)).filter(n=>n.endsWith('.js')&&n!=='render.js').map(n=>copyFile(new URL(n,dist),join(tmp,n))))
 await writeFile(join(tmp,'package.json'),'{"type":"module"}');await writeFile(join(tmp,'render.js'),`import * as T from './three.module.min.js'
 export {T};export const scene=new T.Scene(),camera=new T.PerspectiveCamera(),renderer={shadowMap:{}},mobile=true,mats={},PI=Math.PI,clamp=T.MathUtils.clamp,hour=0
 export class Batch{};export const V=(...p)=>new T.Vector3(...p),col=c=>new T.Color(c),tone=(c,v)=>col(c).multiplyScalar(v),rnd=Math.random,rand=(a,b)=>a,pick=a=>a[0]
 export const addMat=()=>{},semillaArbolado=()=>{}`)
 // Las láminas de las casas no se pueden abrir sin navegador y aquí no hacen falta.
 console.warn=()=>{}
 const cargar=n=>import(pathToFileURL(join(tmp,n+'.js'))),espacio=await cargar('espacio'),{prepararSede,conjuntoDe}=await cargar('sedes'),celdas=new Set(),listas=[]
 for(const modulo of modulos){const M=await import('../dist/'+modulo+'.js');listas.push(M);M.celdas.forEach(c=>celdas.add(c))}
 for(const id of celdas){const [i,j]=id.split('_').map(Number);if(!sectorUrbano(i,j)){celdas.delete(id);continue}await prepararSede(id);const d=await abrir(id);for(const {mod} of conjuntoDe(id)??[])mod.arboladoOnce?.(id,d);espacio.registrar(id,d)}
 const choca=(x,z,r=.28)=>espacio.bloqueo(x,z,r,null,false)
 for(const M of listas){
  for(const [i,p] of Object.entries(M.predios)){
   let libres=0,n=0
   for(const [k,a] of p.entries()){
    const b=p[(k+1)%p.length],L=hypot(b[0]-a[0],b[1]-a[1]);if(L<1.5)continue
    const u=[(b[0]-a[0])/L,(b[1]-a[1])/L],m=[(a[0]+b[0])/2,(a[1]+b[1])/2],s=dentro(p,m[0]-u[1]*.1,m[1]+u[0]*.1)?1:-1;if(!celdas.has(floor((m[0]+128)/256)+'_'+floor((m[1]+243)/256)))continue
    n++;exigir(choca(m[0]-u[1]*s*.15,m[1]+u[0]*s*.15),i+' se atraviesa en '+m.map(Math.round));if([.8,1.6,2.6].some(d=>!choca(m[0]+u[1]*s*d,m[1]-u[0]*s*d)))libres++
   }
   exigir(!n||libres>0,i+' sin un lado por donde llegar')
  }
  for(const o of M.cercos)for(let i=1;i<o.pts.length;i++)for(const [x,z] of contorno([o.pts[i-1],o.pts[i]],false).slice(1))exigir(choca(x,z,.2)||!celdas.has(floor((x+128)/256)+'_'+floor((z+243)/256)),'cerca que se atraviesa en '+[x,z].map(Math.round))
 }
}finally{console.warn=avisos;await rm(tmp,{recursive:true,force:true})}
for(const p of pesos)console.log(...p)
console.log('Sitios',sitiosN,'· cuerpos',edificios,'· triángulos por nivel (lejos, medio, cerca)',triangulos.join(' '))
if(fallas.length){for(const f of new Set(fallas))console.log('—',f);process.exit(1)}
