// Gente de los sitios de Antonio Nariño: quien pasea por los parques y la ronda del Fucha, quien conversa en la plaza de la estrella o
// frente a las iglesias, y los compradores de la plaza de Santander. Escribe dist/narinoSitiosGente.js.
//   node source/narino/gente.mjs      Se corre después de comercio.mjs.
import {writeFileSync} from 'node:fs'
import {que,azar,abrir,celdaDe,aTramo} from './lugar.mjs'
const {muebles,luces,rejaRosada}=await import('../../dist/narinoSitios.js'),{puestos,caminan,quietos}=await import('../../dist/narinoComercioDatos.js'),C=new Set(JSON.parse((await import('node:fs')).readFileSync(new URL('celdas.json',import.meta.url))))
const arboles=([x,z],r)=>{const [i,j]=celdaDe([x,z]).split('_').map(Number);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const t of abrir((i+a)+'_'+(j+b))?.arboles??[])if(Math.hypot(t[0]-x,t[1]-z)<r)return true;return false}
const cosas=[...luces,...muebles.map(m=>[m[1],m[2]]),...puestos],red=v=>Math.round(v*10)/10
// El agua del Fucha no está en las piezas de lugar.mjs: se descarta lo que cae en un cauce del mapa.
const agua=([x,z])=>{const [i,j]=celdaDe([x,z]).split('_').map(Number);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const q of abrir((i+a)+'_'+(j+b))?.zonas??[])if([3,9,10].includes(q.t)&&q.p.some((p,k)=>k&&aTramo([x,z],q.p[k-1],p)<7))return true;return false}
const libre=(p,m=.5)=>{const q=que(p,m);return C.has(celdaDe(p))&&!q.has('via')&&!q.has('edificio')&&!agua(p)&&!arboles(p,.8)&&!cosas.some(([x,z])=>Math.hypot(p[0]-x,p[1]-z)<1.7)&&!rejaRosada.some((r,i)=>i&&aTramo(p,rejaRosada[i-1],r)<.8)},lejos=(l,p,r)=>l.every(q=>Math.hypot(q[0]-p[0],q[1]-p[1])>r)
const paseo=[],charla=[]
const ruta=(a,b)=>{if([0,.25,.5,.75,1].every(t=>libre([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]))&&lejos(paseo,a,4)&&lejos(caminan,a,3)){paseo.push([...a,...b].map(red));return true}}
// [x, z, radio, pasean, parejas]
for(const [x,z,R,n,m] of [[-570,10124,13,3,4],[-640,10112,22,3,1],[354,10704,18,3,3],[1183,10742,20,4,4],[-658,11240,22,4,4],[-349,11354,7,2,2],[752,11384,45,6,4],[330,11190,40,3,2],[-640,11930,60,5,4],[-516,10640,34,4,3],[905,10925,18,3,2]]){let a=0,b=0;for(let i=0;i<900&&(a<n||b<m);i++){const t=azar(x+i*.37,1)*6.283,r=R*Math.sqrt(azar(z+i*.71,2)),p=[x+r*Math.cos(t),z+r*Math.sin(t)],g=azar(i+x,5)*6.283,l=Math.min(11,R*.8)
 if(a<n&&ruta(p,[p[0]+l*Math.cos(g),p[1]+l*Math.sin(g)])){a++;continue}
 if(b<m){const q=[p[0]+.95*Math.cos(g),p[1]+.95*Math.sin(g)];if(libre(p)&&libre(q)&&lejos(charla,p,5)&&lejos(paseo,p,2)&&lejos(quietos,p,3)){charla.push([...p,...q].map(red),[...q,...p].map(red));b++}}}}
// Compradores bajo la marquesina de la plaza de Santander: caminan frente a los locales y se paran a mirar.
const L=[[-1457.4,11423.9],[-1509.5,11476.9],[-1554.5,11432.7]]
for(let k=1;k<3;k++){const [a,b]=[L[k-1],L[k]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=(b[0]-a[0])/l,v=(b[1]-a[1])/l,fuera=[1,-1].find(g=>{const q=[a[0]+u*l/2-v*g*2,a[1]+v*l/2+u*g*2];return Math.hypot(q[0]+1500,q[1]-11436)>Math.hypot(a[0]+u*l/2+1500,a[1]+v*l/2-11436)}),Q=(t,o)=>[a[0]+u*t-v*fuera*o,a[1]+v*t+u*fuera*o]
 for(let t=4;t<l-9;t+=9){const i=Math.round(t/9);if(i%2)paseo.push([...Q(t,1.9),...Q(t+7,1.9)].map(red));else{const q=Q(t,1.7);charla.push([...q,...Q(t,.2)].map(red));if(i%4===0)charla.push([...Q(t+.9,1.75),...q].map(red))}}}
writeFileSync(new URL('../../dist/narinoSitiosGente.js',import.meta.url),`// Lo escribe source/narino/gente.mjs. paseo: va y vuelve de (x,z) a (X,Z). charla: quieto en (x,z) mirando hacia (X,Z).
export const paseo=${JSON.stringify(paseo)}
export const charla=${JSON.stringify(charla)}
`)
console.log(paseo.length,'pasean',charla.length,'quietos')
