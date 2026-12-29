// Catastro da a la portería, al salón y al parqueadero de un conjunto los pisos de su torre, y a muchas torres de apartamentos el uso de
// oficina: salían de vidrio gris. Corrige pisos y uso en dist/ciudad/urbana según alturas.json (celda -> predio -> [pisos, uso]; uso 1,
// vivienda). También parte en tramos los costados de más de 100 m de las fábricas: la piel de los muros no alcanza a repetirse más.
// Idempotente.
//   node source/puenteAranda/alturas.mjs
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
const D=new URL('../../dist/ciudad/urbana/',import.meta.url).pathname,celdas=JSON.parse(readFileSync(new URL('alturas.json',import.meta.url)))
const guardar=(f,d)=>{const b=gzipSync(Buffer.from(JSON.stringify(d)),{level:9});b[9]=255;writeFileSync(f,b)}
const todas=JSON.parse(readFileSync(new URL('celdas.json',import.meta.url)))
let n=0,partidos=0
for(const id of todas){
 const f=D+id+'.bin';if(!existsSync(f))continue
 const d=JSON.parse(gunzipSync(readFileSync(f)));let m=0
 for(const p of d[1]){
  const r=p[3],largo=i=>Math.hypot(r[(i+1)%r.length][0]-r[i][0],r[(i+1)%r.length][1]-r[i][1])/10;if(p[1]>6||!r.some((_,i)=>largo(i)>100))continue
  const o=[],frentes=[];for(let i=0;i<r.length;i++){const k=Math.ceil(largo(i)/100),[a,b]=[r[i],r[(i+1)%r.length]];for(let j=0;j<k;j++){if(p[4].includes(i))frentes.push(o.length);o.push(j?[0,1].map(c=>Math.round(a[c]+(b[c]-a[c])*j/k)):a)}}
  p[3]=o;p[4]=frentes;m++
 }
 if(m){guardar(f,d);partidos+=m}
}
for(const id in celdas){
 const f=D+id+'.bin',d=JSON.parse(gunzipSync(readFileSync(f)));let m=0
 for(const p of d[1]){const q=celdas[id][p[0]];if(!q)continue;if(p[1]!==q[0]||p[2]!==q[1]){[p[1],p[2]]=q;m++}delete celdas[id][p[0]]}
 if(Object.keys(celdas[id]).length)throw Error('Falta en '+id+': '+Object.keys(celdas[id]))
 if(m){guardar(f,d);n+=m}
}
console.log(n,'predios corregidos',partidos,'fábricas partidas')
