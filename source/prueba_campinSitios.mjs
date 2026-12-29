// Obra del nuevo estadio y sitios de barrio de El Campín: se dibujan en los tres niveles, más livianos de lejos, quedan sobre el suelo,
// no invaden la calzada, chocan donde se ven y las puertas de la obra dejan pasar.
//   node source/prueba_campinSitios.mjs        VER=1 muestra el peso por celda
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {registerHooks} from 'node:module'
import * as T from '../dist/three.module.min.js'
// Los carros quietos del parqueadero necesitan navegador: aquí sólo se comprueba que reciban lo que piden. Sin eso la celda no termina
// de armarse y el juego se queda en la pantalla de carga.
registerHooks({load(url,ctx,sigue){
 if(url.endsWith('/dist/autosQuietos.js'))return {format:'module',shortCircuit:true,source:`export function* instanciarAutos(b,T,mats,altura,autos){if(!T?.InstancedMesh||!mats||typeof altura!=='function')throw Error('a los carros quietos les falta algo');globalThis.quietos=(globalThis.quietos??0)+autos.length}`}
 if(url.endsWith('/dist/autosReales.js'))return {format:'module',shortCircuit:true,source:'export const autoReal=()=>({})'}
 return sigue(url,ctx)
}})
const base=new URL('../dist/',import.meta.url);globalThis.fetch=async p=>new Response(await readFile(new URL(String(p).split('?')[0],base)))
const {altura,cargarPagina}=await import('../dist/relieve.js'),modulos=[await import('../dist/campinObra.js'),await import('../dist/campinBarrio.js')]
const {floor,hypot,max,min}=Math,de=(x,z)=>floor((x+128)/256)+'_'+floor((z+243)/256)
const datos={},abrir=async id=>{
 if(id in datos)return datos[id]
 let f;for(const k of ['urbana/','','norte/'])f??=await readFile(new URL('ciudad/'+k+id+'.bin',base)).catch(()=>undefined);if(!f)return datos[id]=null
 const d=JSON.parse(gunzipSync(f));for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);for(const z of d[2])z[1]=z[1].map(q=>[q[0]/10,q[1]/10]);for(const p of d[3]){p[0]/=10;p[1]/=10};return datos[id]=d
}
const aVia=async(x,z)=>{let m=99;const [i,j]=de(x,z).split('_').map(Number);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const v of (await abrir((i+a)+'_'+(j+b)))?.[0]??[]){if(v[6])continue;for(let k=1;k<v[3].length;k++){const [p,q]=[v[3][k-1],v[3][k]],u=q[0]-p[0],w=q[1]-p[1],t=max(0,min(1,((x-p[0])*u+(z-p[1])*w)/(u*u+w*w||1)));m=min(m,hypot(x-p[0]-u*t,z-p[1]-w*t)-v[0]/100)}}return m}
let celdas=0,choques=0
for(const m of modulos)for(const id of m.celdasObra??m.celdasBarrio??[]){
 const d=await abrir(id);if(!d)continue
 const [i,j]=id.split('_').map(Number);for(const a of [-1,0,1])for(const b of [-1,0,1])await cargarPagina(i*256+a*150,j*256-115+b*150).catch(()=>{})
 m.arboladoOnce?.(id,d);celdas++
 const peso=[0,0,0],bajo=[]
 for(const n of [0,1,2]){
  const punto=(x,y,z)=>{assert.ok([x,y,z].every(Number.isFinite),'vértice roto en '+id);assert.ok(y>-7&&y<75,'pieza hundida o flotando en '+id+': '+[x,y,z].map(v=>v.toFixed(1)));if(n===2&&y>.35&&y<2.2)bajo.push([x,z])}
  const b={g:{},face(_m,p){assert.ok(p.length===3||p.length===4);peso[n]+=p.length-2;for(const q of p)punto(...q)},box(_m,_c,x,y,z,w,h,l,a=0){peso[n]+=12;for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]])for(const e of [-1,1])punto(x+(u*w*Math.cos(a)-v*l*Math.sin(a))/2,y+e*h/2,z+(u*w*Math.sin(a)+v*l*Math.cos(a))/2)},rod(_m,_c,p,q,_r,_s,l=6){peso[n]+=l*2;punto(...p);punto(...q)}}
  for(const _ of m.dibujar(b,{id,i,j},n,d,altura,T,{}));
 }
 if(process.env.VER)console.log(id,peso.join(' / '))
 assert.ok(peso[0]<=peso[1]&&peso[1]<=peso[2],'de lejos pesa más en '+id)
 for(const [x,z] of bajo){const v=await aVia(x,z);assert.ok(v>-.6,'algo a la altura del cuerpo en la calzada '+[x.toFixed(1),z.toFixed(1)]+' '+v.toFixed(2))}
 m.murosInstitucionales?.(id,(x,z,w,f)=>{assert.ok([x,z,w,f].every(Number.isFinite)&&de(x,z)===id,'choque en otra celda');choques++})
 for(const [x,z] of d[3])assert.ok(!m.estorba?.(x,z),'árbol donde no va '+[x,z])
}
assert.ok(globalThis.quietos>60,'faltan carros en el parqueadero: '+globalThis.quietos)
assert.ok(choques>80,'faltan choques: '+choques)
// La obra: nada del estadio viejo ni de los clubes queda dentro, y por sus dos puertas cabe un carro.
{
 const {lote,dentro,murosInstitucionales}=modulos[0],muros=[];for(const id of modulos[0].celdasObra)murosInstitucionales(id,(...q)=>muros.push(q))
 for(const id of modulos[0].celdasObra)for(const p of (await abrir(id))?.[1]??[]){const x=p[3].reduce((s,q)=>s+q[0],0)/p[3].length,z=p[3].reduce((s,q)=>s+q[1],0)/p[3].length;assert.ok(!dentro(lote,x,z),'edificio viejo en la obra '+p[0])}
 for(const [x,z] of [[-896,4108],[-792,4230.3]])assert.ok(muros.every(([a,b,w,f])=>hypot(a-x,b-z)>max(w,f)/2+1.6),'puerta de la obra tapada '+[x,z])
}
console.log(`Sitios de El Campín: ${celdas} celdas, ${choques} choques`)
