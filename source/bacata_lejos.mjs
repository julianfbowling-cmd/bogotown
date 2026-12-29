// Versión lejana del BD Bacatá, sin abrir el juego: pasa su nivel medio (dist/bacata.js) al formato de la captura de torres_lejos.mjs
// y rehace las dos filas de torresAltasDatos.js, que son la silueta de más allá de 6 km.
//   node source/bacata_lejos.mjs <carpeta vacía>; node source/torres_lejos.mjs cambiar <carpeta>; node source/al_dia.mjs
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import * as T from '../dist/three.module.min.js'
import {dibujar,CORRE,mundo,cajas,gradas,PREDIO,ALTO_SUR,ALTO_NORTE} from '../dist/bacata.js'
import {altura,cargarPagina} from '../dist/relieve.js'
const dist=new URL('../dist/',import.meta.url),traer=globalThis.fetch
globalThis.fetch=async p=>new Response(await readFile(new URL(String(p).split('?')[0],dist)))
for(let x=1840;x<=2000;x+=40)for(let z=7900;z<=8060;z+=40)await cargarPagina(x,z)
globalThis.fetch=traer
const partes={},c=new T.Color(),a=new T.Vector3(),u=new T.Vector3(),w=new T.Vector3();let tris=0,alto=0
const b={face(m,p,color,uv=[0,0,1,0,1,1,0,1]){
 // Lo que no asoma de lejos: la planta baja, la plazoleta y lo menudo del andén.
 const P=p.map(([x,y,z])=>[x,y+altura(x,z),z]),sube=Math.max(...p.map(q=>q[1]));if(sube<7)return
 a.set(...P[0]);u.set(...P[1]).sub(a);w.set(...P[2]).sub(a);u.cross(w).normalize();c.set(color)
 const q=partes[m]??={v:[],i:[]},k=q.v.length/11
 P.forEach((v,i)=>q.v.push(...v,u.x,u.y,u.z,c.r,c.g,c.b,uv[i*2]??0,uv[i*2+1]??0))
 for(let i=1;i<P.length-1;i++){q.i.push(k,k+i,k+i+1);tris++}
 alto=Math.max(alto,sube)
}}
for(const _ of dibujar(b,{id:'7_32'},1,null,altura,T,{env:new T.CubeTexture()}));
const carpeta=process.argv[2];await mkdir(carpeta,{recursive:true})
await writeFile(join(carpeta,PREDIO+'.json'),JSON.stringify({id:PREDIO,tris,alto,partes}))
console.log('triángulos',tris,'alto',alto.toFixed(1),Object.keys(partes).join(' '))

// Silueta de más allá de 6 km: prismas de arriba hacia abajo.
const archivo=new URL('torresAltasDatos.js',dist),texto=await readFile(archivo,'utf8')
const fila=(x,z,rasgo,color,niveles)=>JSON.stringify([PREDIO,2,46,x,z,rasgo,color,niveles.map(([y,u0,v0,u1,v1])=>[y,[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].flatMap(p=>{const [X,Z]=mundo(p[0]+CORRE,p[1]);return [Math.round(X-x),Math.round(Z-z)]})])])
const sur=fila(1931,8004,1,0x8b9c9b,[[ALTO_SUR,54,43.7,63.6,61],...cajas.slice(0,6).reverse().map(([,y,u])=>[y,u,43.7,63.6,61]),[14,12.3,42.2,67,63.4]])
const norte=fila(1930,7960,0,0xa09c92,[[ALTO_NORTE,40.5,-3.4,57.2,19],[134,40.5,-3.4,58.4,33],...gradas.map(([u,y])=>[y,u,-3.4,58.4,33]),[14,-1.5,-4.5,61,42.2]])
let n=0;const nuevo=texto.replace(/\[2220615188,2,46,(?:[^\[\]]|\[(?:[^\[\]]|\[(?:[^\[\]]|\[[^\[\]]*\])*\])*\])*\]/g,()=>[sur,norte][n++])
if(n!==2)throw Error('torresAltasDatos.js: se esperaban dos filas del predio y hay '+n)
await writeFile(archivo,nuevo)
