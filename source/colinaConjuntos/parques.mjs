// Zonas de juegos y gimnasios al aire libre de los parques alrededor de Colina Campestre -> dist/colinaParquesDatos.js
//   node source/colinaConjuntos/parques.mjs && node source/colinaConjuntos/comercio.mjs
// parques.json: contornos de zonas de juegos y gimnasios y parques con nombre, de OpenStreetMap (ODbL), en metros del juego.
import {readFileSync,writeFileSync} from 'node:fs'
import {que,celdaDe,dentro,area,azar,abrir,aTramo} from './lugar.mjs'
const base=new URL('../../',import.meta.url).pathname,O=JSON.parse(readFileSync(base+'source/colinaConjuntos/parques.json')),mias=new Set(JSON.parse(readFileSync(base+'source/colinaConjuntos/celdas.json')))
const M=JSON.parse(readFileSync(base+'source/colinaConjuntos/muros.json')),L=JSON.parse(readFileSync(base+'source/colinaConjuntos/hechos.json')),red=v=>Math.round(v*10)/10
const pisos=[],muebles=[],tonos=['#4f86a8','#c9694a','#5f9a68','#d0a044']
const cabe=(p,m)=>{const q=que(p,m);return !q.has('via')&&!q.has('edificio')&&!q.has('ciclorruta')&&!q.has('anden')&&mias.has(celdaDe(p))&&!L.some(([x,z,r])=>Math.hypot(x-p[0],z-p[1])<r)}
const pon=(t,x,z,a,v,r)=>{if(!cabe([x,z],r)||muebles.some(m=>Math.hypot(m[1]-x,m[2]-z)<r+1.1))return false;muebles.push([t,red(x),red(z),red(a),v]);return true}
let k=0
for(const {t,p} of O.zonas){
 const q=p.slice(0,-1),A=Math.abs(area(q)),c=[0,1].map(i=>(Math.min(...q.map(v=>v[i]))+Math.max(...q.map(v=>v[i])))/2)
 if(A<20||A>1400||!cabe(c,1)||!q.every(v=>cabe(v,-.4)))continue
 // El lado más largo da el rumbo.
 let g=0,m=0;q.forEach((a,i)=>{const b=q[(i+1)%q.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>m){m=l;g=Math.atan2(b[1]-a[1],b[0]-a[0])}})
 const u=Math.cos(g),v=Math.sin(g),en=(s,o)=>[c[0]+u*s-v*o,c[1]+v*s+u*o],n=muebles.length,R=Math.sqrt(A)/2
 const lista=t==='gym'?[['gym',0],['gym',1],['gym',2],['gym',3]]:A>120?[['juego',0],['juego',1],['juego',2]]:[['juego',k%3],['juego',(k+1)%3]]
 lista.forEach(([w,j],i)=>{const [x,z]=en((i-(lista.length-1)/2)*Math.min(4.6,2*R/lista.length+.6),i%2?.9:-.9);if(dentro([x,z],q))pon(w,x,z,g+(i%2?.4:-.3),j,1.4)})
 if(muebles.length===n)continue
 pisos.push([q.map(e=>e.map(red)),t==='gym'?'#8f8a80':tonos[k++%4]])
 // Bancas alrededor, mirando a los juegos.
 for(const s of [0,1,2,3]){const a=g+Math.PI/4+s*Math.PI/2,r=R+2.6,x=c[0]+Math.cos(a)*r,z=c[1]+Math.sin(a)*r;if(s%2===0||A>120)pon('banca',x,z,a+Math.PI/2,(k+s)%6,.8)}
}
// Mesas de picnic y gente en los parques con nombre: más donde el parque es más grande.
const gente=[]
for(const {n,p} of O.parques){
 const q=p,A=Math.abs(area(q));if(A<1800)continue
 const x0=Math.min(...q.map(v=>v[0])),x1=Math.max(...q.map(v=>v[0])),z0=Math.min(...q.map(v=>v[1])),z1=Math.max(...q.map(v=>v[1])),c=[(x0+x1)/2,(z0+z1)/2]
 let m=0;for(let i=0;i<60&&m<Math.min(4,A/4000);i++){const x=x0+(x1-x0)*azar(i+c[0],1),z=z0+(z1-z0)*azar(i+c[1],2);if(dentro([x,z],q)&&!que([x,z],1.2).size&&pon('mesa',x,z,azar(i,3)*3,i%4,1.6))m++}
 gente.push([red(c[0]),red(c[1]),red(Math.min(75,Math.sqrt(A)/1.9)),Math.min(5,1+Math.round(A/6000)),Math.min(4,1+Math.round(A/7000))])
}
const canchas=[...mias].flatMap(id=>(abrir(id)?.zonas??[]).filter(z=>z.t===4&&z.p.length>2).map(z=>z.p.map(v=>v.map(red))))
writeFileSync(base+'dist/colinaParquesDatos.js',`// Lo escribe source/colinaConjuntos/parques.mjs. Contornos: © colaboradores de OpenStreetMap (ODbL).
// Piso de caucho o de gravilla: [contorno, color].
export const pisos=${JSON.stringify(pisos)}
// [tipo, x, z, giro, variante], como en parques.js.
export const muebles=${JSON.stringify(muebles)}
`)
writeFileSync(base+'source/colinaConjuntos/gente.json',JSON.stringify({gente,canchas})+'\n')
console.log(pisos.length,'zonas,',muebles.length,'muebles,',gente.length,'parques con gente')
