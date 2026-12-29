// Catastro da a la portería y al salón de un conjunto los pisos de su torre, y a varias torres de apartamentos el uso de oficina: salían
// de vidrio gris. Corrige pisos y uso en dist/ciudad/urbana según alturas.json (celda -> predio -> [pisos, uso]; uso 1, vivienda). Los
// pisos de las torres de la Calle 17 Sur con Carrera 30: © colaboradores de OpenStreetMap (ODbL). Idempotente.
//   node source/narino/alturas.mjs
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
const D=new URL('../../dist/ciudad/urbana/',import.meta.url).pathname,celdas=JSON.parse(readFileSync(new URL('alturas.json',import.meta.url)))
let n=0
for(const id in celdas){
 const f=D+id+'.bin',d=JSON.parse(gunzipSync(readFileSync(f)));let m=0
 for(const p of d[1]){const q=celdas[id][p[0]];if(!q)continue;if(p[1]!==q[0]||p[2]!==q[1]){[p[1],p[2]]=q;m++}delete celdas[id][p[0]]}
 if(Object.keys(celdas[id]).length)throw Error('Falta en '+id+': '+Object.keys(celdas[id]))
 if(m){const b=gzipSync(Buffer.from(JSON.stringify(d)),{level:9});b[9]=255;writeFileSync(f,b);n+=m}
}
console.log(n,'predios corregidos')
