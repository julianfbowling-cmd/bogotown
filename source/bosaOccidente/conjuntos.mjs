// Lindero y cubierta de cada conjunto para vestir igual todos sus bloques (dist/bosaOccidenteRecetas.js).
//   node source/bosaOccidente/conjuntos.mjs && python3 source/bosaOccidente/recetas.py
// cubiertas.json: tono de cubierta visto en la aérea de cada conjunto, por su primer vértice; lo que no está es gris.
import {readFileSync,writeFileSync} from 'node:fs'
import {abrir,celdaDe,dentro,medio,aTramo} from './lugar.mjs'
const AQUI=new URL('.',import.meta.url).pathname,leer=f=>JSON.parse(readFileSync(AQUI+f,'utf8'))
const lista=leer('conjuntos.json'),tonos=leer('cubiertas.json'),clases=['gris','claro','oscuro','azul','rojo'],filas=[],celdas=new Set()
for(const c of lista){
 let p=c.p.slice(0,-1)
 for(let i=0;i<p.length&&p.length>4;)if(aTramo(p[i],p[(i+p.length-1)%p.length],p[(i+1)%p.length])<.6)p.splice(i,1);else i++
 const [i,j]=celdaDe(medio(p)).split('_').map(Number);let hay=false
 for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const e of abrir((i+a)+'_'+(j+b))?.edificios??[])if(dentro(medio(e.p),p)){hay=true;celdas.add((i+a)+'_'+(j+b))}
 if(hay)filas.push([clases.indexOf(tonos[c.p[0].join(',')]??'gris'),...p.flat().map(Math.round)])
}
writeFileSync(new URL('../../dist/bosaOccidenteConjuntos.js',import.meta.url),`// Generado por source/bosaOccidente/conjuntos.mjs. Linderos: © colaboradores de OpenStreetMap (ODbL).
// Conjuntos cerrados del occidente de Bosa: tono de cubierta (0 gris, 1 claro, 2 oscuro, 3 azul, 4 rojo) y lindero x,z,x,z…
export const conjuntos=[
${filas.map(f=>JSON.stringify(f)).join(',\n')}
]
`)
// También las celdas donde sólo cae un pasillo de parqueo.
for(const [,p] of leer('pasillos.json'))for(let i=1;i<p.length;i++)celdas.add(celdaDe(medio([p[i-1],p[i]])))
writeFileSync(AQUI+'celdasConjuntos.json',JSON.stringify([...celdas].sort())+'\n')
console.log(filas.length+' conjuntos con edificios en '+celdas.size+' celdas')
