// node source/prueba_genteZonas.mjs
// Cada persona y cada puesto de una zona caben en la caja con que genteZonas.js decide cuándo traerlos: quien quede afuera saldría tarde.
import assert from 'node:assert/strict'
import {zonasGente} from '../dist/genteZonas.js'
const {min,max,floor,ceil}=Math
let gente=0,puestos=0
for(const [x0,z0,x1,z1,cargar,g,p] of zonasGente){
 const m=await cargar(),de=String(cargar).match(/\.\/(\w+)\.js/)[1];for(const n of [g,p])assert.ok(!n||Array.isArray(m[n]),de+' no trae '+n)
 const q=[...(m[g]??[]).flatMap(f=>[[f.x,f.z],...f.ruta?[f.ruta.slice(0,2),f.ruta.slice(2)]:[]]),...(m[p]??[]).map(f=>[f.x,f.z])],X=q.map(e=>e[0]),Z=q.map(e=>e[1])
 const caja=[floor(min(...X)),floor(min(...Z)),ceil(max(...X)),ceil(max(...Z))]
 assert.ok(q.length&&x0<=caja[0]&&z0<=caja[1]&&x1>=caja[2]&&z1>=caja[3],de+' se sale de su caja: va ['+caja+']')
 gente+=(m[g]??[]).length;puestos+=(m[p]??[]).length
}
console.log(`Gente por zonas: ${zonasGente.length} zonas, ${gente} personas, ${puestos} puestos`)
