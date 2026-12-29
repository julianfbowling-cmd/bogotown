// El mundo sin pantalla, para las pruebas y los guiones de esta carpeta: un render de mentira como el de
// prueba_carga.mjs y todos los demás módulos de verdad (choques, relieve, TransMilenio, cuadras armadas).
import {registerHooks} from 'node:module'
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
export const D=new URL('../../dist/',import.meta.url).href
const render=readFileSync(new URL('render.js',D),'utf8')
const parte=(a,b)=>{const i=render.indexOf(a),j=render.indexOf(b,i);if(i<0||j<=i)throw Error(a);return render.slice(i,j)}
const gfx=`import * as T from './three.module.min.js'
import {reflejar} from './metal.js'
import {materialRaya} from './rayas.js'
import {brillo,darBrillo,corregirAlbedo,hojaClara,destelloGLSL} from './brillo.js'
export {T}
export const scene=new T.Scene(),mobile=false,renderer={shadowMap:{},capabilities:{isWebGL2:true}},camera=new T.PerspectiveCamera()
export let horaLocal=globalThis.__hora??16
const maxAniso=1
const tex=new Proxy({},{get:()=>new T.Texture({width:256,height:256})})
${parte('export const $','export const mobile')}
${parte('export const mats','export async function setup')}
mats.env=new T.CubeTexture();mats.sonda={value:mats.env}
${parte('mats.warm=new',"addMat('road'")}
addMat('road')
${parte('export class Batch','export function lighting')}
`
const faltan=[...render.matchAll(/^export (?:async )?(?:const|let|function\*?|class) ([\w$]+)/gm)].map(m=>m[1])
const lista=[...render.matchAll(/^export \{([^}]+)\}/gm)].flatMap(m=>m[1].split(',').map(s=>s.trim().split(' as ').pop()))
const tiene=new Set([...gfx.matchAll(/export (?:async )?(?:const|let|function\*?|class) ([\w$]+)/g)].map(m=>m[1]).concat('mobile','renderer','camera','T'))
const extra=[...new Set([...faltan,...lista])].filter(n=>!tiene.has(n)).map(n=>`export let ${n}=()=>{}`).join('\n')
registerHooks({load(url,ctx,sig){
 if(url===D+'render.js')return {format:'module',source:gfx+extra,shortCircuit:true}
 if(url.startsWith(D)&&url.endsWith('.js'))return {format:'module',source:readFileSync(new URL(url),'utf8')+(url===D+'ciudad.js'?'\nexport {abrir,construir}':''),shortCircuit:true}
 return sig(url,ctx)}})
const ctx=new Proxy({},{get:(o,k)=>k==='canvas'?{}:k==='measureText'?()=>({width:80}):/createLinear|createRadial/.test(k)?()=>({addColorStop(){}}):/ImageData/.test(k)?(x,y,w,h)=>({data:new Uint8ClampedArray(4*(w||x||1)*(h||y||1))}):()=>({e:0,f:0})})
const nodo=()=>new Proxy(function(){},{get:(o,k)=>k==='getContext'?()=>ctx:k==='style'||k==='dataset'?{}:k==='classList'?{add(){},remove(){},toggle(){},contains(){}}:k===Symbol.toPrimitive?()=>'':k==='width'||k==='height'?256:()=>nodo(),set:()=>true})
globalThis.document={createElement:nodo,getElementById:nodo,querySelector:nodo,querySelectorAll:()=>[],addEventListener(){},body:nodo(),documentElement:nodo()}
globalThis.location??={search:'',href:'http://localhost/'}
globalThis.addEventListener??=()=>{}
globalThis.createImageBitmap??=async()=>({width:2048,height:512,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return ctx}}
globalThis.fetch=async u=>{const r=String(u).startsWith('file:')?new URL(u):new URL(String(u).replace(/^\.?\//,'').split('?')[0],D);return new Response(readFileSync(r))}
export const cargar=n=>import(D+n+'.js')
export const datos=c=>{for(const q of ['ciudad/','ciudad/norte/','ciudad/urbana/']){const f=new URL(q+c+'.bin',D);if(existsSync(f))return JSON.parse(gunzipSync(readFileSync(f)))}return null}

// Alto del piso dibujado sobre el terreno en un punto, y el material. Por encima de tope ya no es piso.
export function pisoEn(m,x,z,tope=.5){
 let mejor=-9,cual=null
 const h=m.altura(x,z)
 for(const q of m.celdas)q.g.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh)return
  const c=o.geometry.boundingBox;if(c&&(x<c.min.x||x>c.max.x||z<c.min.z||z>c.max.z))return
  const p=o.geometry.attributes.position.array,ix=o.geometry.index?.array,n=ix?ix.length:p.length/3
  for(let k=0;k<n;k+=3){
   const a=3*(ix?ix[k]:k),b=3*(ix?ix[k+1]:k+1),e=3*(ix?ix[k+2]:k+2),d=(p[b+2]-p[e+2])*(p[a]-p[e])+(p[e]-p[b])*(p[a+2]-p[e+2])
   if(Math.abs(d)<1e-6)continue
   const w=((p[b+2]-p[e+2])*(x-p[e])+(p[e]-p[b])*(z-p[e+2]))/d,v=((p[e+2]-p[a+2])*(x-p[e])+(p[a]-p[e])*(z-p[e+2]))/d
   if(w<0||v<0||w+v>1)continue
   const y=w*p[a+1]+v*p[b+1]+(1-w-v)*p[e+1]-h
   if(y<tope&&y>mejor){mejor=y;cual=o.material}
  }
 })
 return [mejor,cual]
}
// Arma y registra las celdas a menos de r del punto, como ciudad.js.
export async function barrio(x,z,r=300,nivel=2){
 const {scene,T}=await cargar('render'),rel=await cargar('relieve'),E=await cargar('espacio'),{abrir,construir}=await cargar('ciudad'),{prepararSede}=await cargar('sedes'),{locales}=await cargar('locales')
 if(!barrio.relieve){await rel.cargarRelieve();barrio.relieve=true}
 const celdas=[],i0=Math.round(x/256),j0=Math.round((z+115)/256),n=Math.ceil(r/256)+1
 for(let i=i0-n;i<=i0+n;i++)for(let j=j0-n;j<=j0+n;j++){
  if(Math.hypot(Math.max(0,Math.abs(x-i*256)-128),Math.max(0,Math.abs(z+115-j*256)-128))>r)continue
  const id=i+'_'+j,q=datos(id);if(!q)continue
  await prepararSede(id);await rel.cargarPagina(i*256,j*256-115)
  const d=abrir(q,id),g=new T.Group()
  if(nivel!=null){try{const it=construir({id,i,j,n:nivel},d,nivel,locales,g);let r;do r=it.next();while(!r.done);if(r.value)Object.assign(g.userData,r.value.userData)}catch(e){console.log('sin armar',id,String(e.stack).split('\n').slice(0,3).join('|').slice(0,300))}
   g.name='Sector '+id+' · '+nivel;g.userData.sectorEstatico=true;scene.add(g)}
  E.registrar(id,d);celdas.push({id,i,j,d,g})
 }
 // Suelta todo lo de esta zona, para recorrer la ciudad sin juntarla en memoria.
 const soltar=()=>{for(const q of celdas){E.retirar(q.id);scene.remove(q.g);q.g.traverse(o=>o.geometry?.dispose())}}
 return {celdas,scene,T,E,altura:rel.altura,soltar}
}
