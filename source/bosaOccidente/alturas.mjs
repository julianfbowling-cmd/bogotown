// El catastro da a la portería, al salón y al parqueadero de un conjunto los pisos de su torre, y salían como edificios de vidrio de 20
// pisos. Corrige pisos y uso en dist/ciudad/urbana. Idempotente; se corre después de bajar las celdas de nuevo.
//   node source/bosaOccidente/alturas.mjs
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
const D=new URL('../../dist/ciudad/urbana/',import.meta.url).pathname
// celda -> {predio: [pisos, uso]}. Uso 1, vivienda. Mirados en la aérea o en la planta del conjunto.
const celdas={
 // Torres de apartamentos de nueve pisos que figuraban como oficinas.
 '-41_45':{2202080771:[9,1]},'-42_45':{2201781870:[9,1]},
 // Parqueaderos y salones de dos pisos al pie de las torres.
 '-43_43':{2201487014:[2,1]},'-43_44':{2201491375:[2,1]},'-48_56':{2200508181:[2,1]},
 '-44_47':{2201237263:[2,1],2201237266:[1,1],2201237268:[1,1],2201237270:[1,1]},'-44_50':{2201249728:[2,1],2201249729:[1,1],2201249730:[1,1]},
 // Porterías y salones de un piso.
 '-43_48':{2201507373:[1,1],2201507376:[1,1]},'-43_52':{2201523725:[1,1],2201523726:[1,1]},'-43_53':{2201527990:[1,1],2201527996:[1,1]},
 '-45_47':{2201015891:[1,1],2201015892:[1,1],2201015895:[1,1]},'-47_49':{2200639103:[1,1]}
}
let n=0
for(const id in celdas){
 const f=D+id+'.bin',d=JSON.parse(gunzipSync(readFileSync(f)));let m=0
 for(const p of d[1]){const q=celdas[id][p[0]];if(!q)continue;if(p[1]!==q[0]||p[2]!==q[1]){[p[1],p[2]]=q;m++}delete celdas[id][p[0]]}
 if(Object.keys(celdas[id]).length)throw Error('Falta en '+id+': '+Object.keys(celdas[id]))
 if(m){const b=gzipSync(Buffer.from(JSON.stringify(d)),{level:9});b[9]=255;writeFileSync(f,b);n+=m}
}
console.log(n,'predios corregidos')
