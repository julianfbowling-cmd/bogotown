// node source/prueba_monserrateVida.mjs
// Gente de los cerros y nave de la basílica: cada quien parado sobre un piso, afuera de muros y barandas, con rutas que
// se pueden andar; y la nave por dentro, con caras sólo entre el piso y la cubierta.
import assert from 'node:assert/strict'
import {copyFile,mkdtemp,readFile,readdir,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
const base=new URL('../dist/',import.meta.url),tmp=await mkdtemp(join(tmpdir(),'vida-cerros-')),importar=n=>import(pathToFileURL(join(tmp,n+'.js')))
const {abs,min,max}=Math
const render=`import * as T from './three.module.min.js'
export {T}
export const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,-9,9),renderer={shadowMap:{}},mobile=false,horaLocal=11
export class Batch{constructor(g){this.g=g} face(){} box(){} rod(){} finish(){return this.g}}
export const mats={follaje:{}},tex={},PI=Math.PI,clamp=T.MathUtils.clamp,hour=0,levels={},V=(...p)=>new T.Vector3(...p),col=c=>new T.Color(c),tone=(c,v)=>col(c).multiplyScalar(v),rnd=Math.random,rand=(a,b)=>a+(b-a)*rnd(),pick=a=>a[0],addMat=()=>({}),calDeNoche=()=>{},semillaArbolado=()=>{}`
try{
 await Promise.all((await readdir(base)).filter(n=>n.endsWith('.js')&&n!=='render.js').map(n=>copyFile(new URL(n,base),join(tmp,n))))
 await Promise.all([writeFile(join(tmp,'package.json'),'{"type":"module"}'),writeFile(join(tmp,'render.js'),render)])
 globalThis.fetch=async p=>new Response(await readFile(new URL(String(p).split('?')[0],base)))
 const {cargarRelieve,cargarPagina,altura}=await importar('relieve');await cargarRelieve()
 for(const p of [[3264,7181],[3400,7100],[3400,7300],[3500,7100],[3500,7300],[3300,7000],[4150,8490],[4260,8490]])await cargarPagina(...p)
 const [M,datos,G,{chocaCerro},V]=await Promise.all(['monserrate','monserrateDatos','guadalupe','pisosCerro','monserrateVida'].map(importar))
 const obra=M.cumbre();G.cumbre();for(const p of [[2960,7728],[2816,7100],[3072,6797]])await cargarPagina(...p)
 {const [{capaPatio},{pisosCerro}]=await Promise.all(['monserratePatio','pisosCerro'].map(importar)),S=await importar('monserrateSendero');pisosCerro.push(capaPatio(altura),{...S.caja,piso:S.pisoSendero,choca:S.chocaSendero})}
 const grupos={Monserrate:V.monserrate(obra,datos),Guadalupe:V.guadalupe(),Abajo:V.abajo(),Sendero:V.descansos()},cuenta={},fallas=[]
 for(const [n,lista] of Object.entries(grupos)){
  cuenta[n]={quietos:lista.filter(q=>!q.r).length,andan:lista.filter(q=>q.r).length}
  for(const q of lista){
   const donde=`${n} ${q.x.toFixed(1)},${q.z.toFixed(1)}`
   if(!q.r){
    const h=q.y-altura(q.x,q.z);if(h<.1||h>9)fallas.push(`${donde}: a ${h.toFixed(2)} m del suelo`)
    if(!q.atiende&&chocaCerro(q.x,q.z,.2,q.y))fallas.push(donde+': metido en un muro')
    if(q.atiende&&chocaCerro(q.x,q.z,.2,q.y))fallas.push(donde+': metido en el puesto')
    continue
   }
   const {X,Z,Y,n:N}=q.r;let roza=0
   for(let k=0;k<=N;k++){
    const a=min(k+1,N),b=max(0,k-1),u=X[a]-X[b],v=Z[a]-Z[b],l=Math.hypot(u,v)
    for(const e of [-1,1])if(chocaCerro(X[k]-v/l*abs(q.lado)*e,Z[k]+u/l*abs(q.lado)*e,.16,Y[k]))roza++
    if(k&&abs(Y[k]-Y[k-1])>.45)fallas.push(donde+': salto en la ruta')
   }
   if(roza>N*.03)fallas.push(`${donde}: la ruta roza ${roza} de ${2*N}, carril ${q.lado}`)
  }
 }
 assert.deepEqual(fallas,[]);assert.ok(cuenta.Monserrate.quietos>60&&cuenta.Monserrate.andan>=20&&cuenta.Guadalupe.quietos>12&&cuenta.Guadalupe.andan>=4,JSON.stringify(cuenta))
 // Quinta de Bolívar: del portón a la fuente, por el jardín y al corredor de la casa por sus dos entradas.
 {const {capaQuinta}=await importar('monserrateQuinta'),q=capaQuinta(altura);await cargarPagina(2750,7850)
  for(const [a,b] of [[[2758.2,7860.3],[2759.6,7859.5]],[[2761.9,7870.7],[2764.7,7869.3]]]){let y=altura(...a)+.2,piso=0;for(let i=0;i<=30;i++){const x=a[0]+(b[0]-a[0])*i/30,z=a[1]+(b[1]-a[1])*i/30,h=q.piso(x,z,y);if(h!==null)piso++;const n=h??altura(x,z)+.2;assert.ok(abs(n-y)<.35&&(h===null||!q.choca(x,z,.3,h)),`no se entra al corredor en ${x.toFixed(1)},${z.toFixed(1)}`);y=n}assert.ok(piso>10)}
  assert.ok(q.choca(...[2765.3,7873],.3,104.2),'la baranda del corredor')}
 // Nave: nada por debajo del piso ni por encima de las tejas, y techo cerrado sobre todo lo que se camina.
 const I=await importar('monserrateInterior'),{aLocal,PISO}=await importar('santuarioMonserrate'),caras=[]
 I.dibujarInterior({face(m,p){caras.push(p)},box(m,c,x,y,z){caras.push([[x,y,z]])}})
 for(const p of caras)for(const [x,y,z] of p){const [u,v]=aLocal(x,z),h=y-PISO;assert.ok(Number.isFinite(x+y+z)&&h>-.3&&h<12.2&&u>.2&&u<26.6&&v>4.8&&v<52.9,`cara fuera de la nave: ${u.toFixed(1)},${h.toFixed(1)},${v.toFixed(1)}`)}
 // El tejado baja de 12,4 en el eje a 10,2 en los aleros: la bóveda va siempre por debajo.
 for(let x=-7.4;x<=7.4;x+=.2)for(let s=-2.8;s<=2.8;s+=.2)assert.ok(I.boveda(x,s)+I.SUELO<12.38-2.3*abs(x)/8.35-.02,`la bóveda atraviesa la teja en ${x.toFixed(1)},${s.toFixed(1)}`)
 for(let u=.5;u<26;u+=.7)for(let v=5;v<51.6;v+=.7)if(I.enInterior(u,v)){const [x,z]=(await importar('santuarioMonserrate')).aMundo(u,v);assert.ok(altura(x,z)<I.cotaInterior(u,v)-.05,`el cerro asoma en la nave en ${u.toFixed(1)},${v.toFixed(1)}`)}
 console.log('Gente de los cerros y nave bien',JSON.stringify(cuenta),caras.length+' caras')
}finally{await rm(tmp,{recursive:true,force:true})}
process.exit(0)
