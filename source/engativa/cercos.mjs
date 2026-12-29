// Reja, portones y casetas de los conjuntos cerrados de Engativá occidental y Gran Granada.
//   node source/engativa/cercos.mjs && node source/predios/cerramientos.mjs
// Lindero y puertas: conjuntos.json (OpenStreetMap). Cada línea se corre hacia adentro hasta soltar el andén y se corta donde
// un edificio hace de frente o cruza una vía. Escribe source/predios/cerramientos/engativa.json.
import {readFileSync,writeFileSync} from 'node:fs'
import {que,meter,area,azar,aCalle,medio,abrir,celdaDe,ignora} from './lugar.mjs'
import {sitios} from '../../dist/engativaSitiosDatos.js'
const AQUI=new URL('.',import.meta.url).pathname
const conjuntos=JSON.parse(readFileSync(AQUI+'conjuntos.json','utf8')),r2=v=>Math.round(v*10)/10
// Colegios, hospital y patio de buses de engativaSitiosDatos.js: reja propia, con la puerta donde se ve en la aérea.
const propios={abel:[[-9396,319,1]],lucila:[],tomas:[],pista:[],emaus:[],patioBuses:[]}
for(const s of sitios)for(const q of s.quita)ignora.add(q)
for(const s of sitios)if(propios[s.id])conjuntos.push({nombre:s.id,muro:0,sitio:s.id,p:[...s.lindero,s.lindero[0]],g:propios[s.id]})
const largo=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const rejas=[['#1b1d1f','#b7b2a6',.32],['#1b1d1f','#b7b2a6',.32],['#1b1d1f','#a5654c',.5],['#23262a','#c9c4b6',.42],['#2a5742','#b7b2a6',.3],['#2a5742','#a5654c',.5],['#d5d7d3','#b7b2a6',.32]]
const tramos=[],porterias=[],sinSalida=[];let metros=0
for(const [n,c] of conjuntos.entries()){
 const base=c.p.slice(0,-1).filter((q,i,l)=>largo(q,l[(i+1)%l.length])>.3),s=Math.round(base[0][0]*7+base[0][1]*3)
 // Muestras cada metro del anillo corrido; la mejor corrida es la que menos pisa el espacio público.
 const medir=d=>{const r=meter(base,d),m=[];let malas=0
  for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],l=largo(a,b),k=Math.max(1,Math.round(l));for(let j=0;j<k;j++){const p=[a[0]+(b[0]-a[0])*(j+.5)/k,a[1]+(b[1]-a[1])*(j+.5)/k],q=que(p),calle=q.has('via')||q.has('anden')||q.has('ciclorruta');if(calle)malas++;m.push({p,a:[a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k],b:[a[0]+(b[0]-a[0])*(j+1)/k,a[1]+(b[1]-a[1])*(j+1)/k],esquina:j===k-1,no:calle||!abrir(celdaDe(p))||q.has('edificio')||q.has('peatonal')})}}
  return {d,m,nota:malas+d*2.5,signo:Math.sign(area(r))===Math.sign(area(base))}}
 const {m}=[.25,.8,1.4,2,2.7,3.4].map(medir).filter(o=>o.signo).sort((a,b)=>a.nota-b.nota)[0],N=m.length
 // Corridas libres de más de 2,5 m, en anillo.
 const corridas=[];let desde=m.findIndex(o=>o.no)
 if(desde<0)corridas.push({cerrada:true,l:m})
 else for(let k=0,act=[];k<=N;k++){const o=m[(desde+k)%N];if(o.no||k===N){if(act.length>2)corridas.push({l:act});act=[]}else act.push(o)}
 if(!corridas.length)continue
 const [color,zocalo,altoZocalo]=rejas[Math.floor(azar(s,1)*rejas.length)],alto=[2.2,2.4,2.5][Math.floor(azar(s,2)*3)]
 const estilo=c.sitio==='patioBuses'?{tipo:'malla-eslabonada',alto:2.6,color:'#9aa09f',zocalo:'#b7b2a6',altoZocalo:.3}:c.muro?{tipo:'muro-ladrillo',alto:2.4,color:'#b0705a'}:{tipo:'reja-zocalo',alto,color,zocalo,altoZocalo}
 // En Gran Granada casi toda reja lleva por dentro un seto podado.
 const seto=!c.muro&&!c.sitio&&medio(base)[1]<0&&azar(s,6)<.75?{seto:{alto:1.5,fondo:.7}}:{}
 // Puertas reales sobre la corrida libre más cercana. Sin puertas en el mapa: una hacia la calle.
 const libre=corridas.flatMap(o=>o.l.map((q,i)=>({q,o,i,lejos:o.cerrada?99:Math.min(i,o.l.length-1-i)})))
 const cerca=(p,margen,max)=>libre.filter(e=>e.lejos>=margen&&largo(e.q.p,p)<max).sort((a,b)=>largo(a.q.p,p)-largo(b.q.p,p))[0]
 const puestas=[]
 for(const [x,z,carro] of c.g){
  const e=(carro?cerca([x,z],4,9):null)??cerca([x,z],2,9);if(!e||puestas.some(p=>largo(p.p,e.q.p)<8))continue
  puestas.push({p:e.q.p,carro:carro&&e.lejos>=4})
 }
 if(!puestas.length){const e=libre.filter(e=>e.lejos>=4).sort((a,b)=>aCalle(a.q.p)-aCalle(b.q.p))[0]??libre.sort((a,b)=>b.lejos-a.lejos)[0];if(e&&e.lejos>=2)puestas.push({p:e.q.p,carro:e.lejos>=4});else sinSalida.push(c.nombre)}
 // Una sola caseta por conjunto, donde quepa adentro sin tocar un bloque.
 let caseta=false;const dentro=medio(base)
 for(const g of puestas){
  const o={x:r2(g.p[0]),z:r2(g.p[1]),ancho:g.carro?5:1.5,hojas:g.carro?'corrediza':'batientes',pilares:.3}
  if(!caseta&&g.carro){
   const i=m.findIndex(q=>q.p===g.p),u=[m[i].b[0]-m[i].a[0],m[i].b[1]-m[i].a[1]],l=Math.hypot(...u)||1,t=[u[0]/l,u[1]/l],sg=Math.sign(area(base)),v=[-t[1]*sg,t[0]*sg]
   for(const [lado,q] of [['derecha',-sg],['izquierda',sg]]){const o2=[g.p[0]+t[0]*q*4.6+v[0]*2.5,g.p[1]+t[1]*q*4.6+v[1]*2.5];if(!que(o2,1.7).size){o.caseta=lado;o.colorCaseta=['#d6d0c0','#b98a6e','#cfd2ce'][Math.floor(azar(s,4)*3)];caseta=true;break}}
  }
  porterias.push(o)
 }
 for(const o of corridas){
  const p=[o.l[0].a];for(const q of o.l)if(q.esquina)p.push(q.b);if(!o.cerrada&&largo(p.at(-1),o.l.at(-1).b)>.05)p.push(o.l.at(-1).b)
  metros+=o.l.length;tramos.push({...estilo,...seto,amplio:2,vanoLejos:8,...o.cerrada?{cerrado:true}:{},dentro:dentro.map(r2),puntos:p.map(q=>q.map(r2))})
 }
}
writeFileSync(new URL('../predios/cerramientos/engativa.json',import.meta.url),JSON.stringify({predio:'Conjuntos de Engativá occidental',fuente:'Linderos y puertas de OpenStreetMap; estilo de reja según lo que se ve en la calle',tramos,porterias})+'\n')
console.log(conjuntos.length+' conjuntos, '+tramos.length+' tramos, '+metros+' m, '+porterias.length+' puertas, '+porterias.filter(p=>p.caseta).length+' casetas; sin salida: '+(sinSalida.join(', ')||'ninguno'))
