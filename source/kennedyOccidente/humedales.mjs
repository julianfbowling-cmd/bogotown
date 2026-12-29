// node source/kennedyOccidente/humedales.mjs [--ver carpeta]   (unos segundos; escribe dist/kennedyOccidenteAgua.js)
// Orillas de los humedales El Burro, La Vaca y La Vaca Sur. El agua del mapa venía pintada sobre la ladera, inclinada y con
// picos. Aquí cada espejo es plano: la orilla es la curva de nivel del relieve a la cota del agua, dentro del contorno que se ve en
// la aérea, y se suaviza. Contornos: OpenStreetMap (ODbL), cotejados con la aérea.
import {readFile,writeFile} from 'node:fs/promises'
const D=new URL('../../dist/',import.meta.url)
globalThis.fetch=async p=>new Response(await readFile(new URL(String(p).split('?')[0].replace(/^\.\//,''),D)))
const {altura,cargarPagina}=await import('../../dist/relieve.js')
const {floor,ceil,min,max,hypot,round}=Math
// marca: hasta dónde puede haber agua; nivel: cota del espejo, en metros del juego.
export const cuerpos=[
 {n:'El Burro, laguna',nivel:-8.3,marca:[[-7960,8372],[-7930,8352],[-7880,8352],[-7800,8352],[-7740,8375],[-7690,8398],[-7645,8408],[-7612,8430],[-7618,8480],[-7640,8510],[-7690,8545],[-7730,8536],[-7775,8536],[-7815,8524],[-7850,8496],[-7880,8458],[-7920,8420],[-7960,8398]]},
 {n:'El Burro, brazo norte',nivel:-6.6,marca:[[-8110,8262],[-8075,8240],[-8040,8246],[-7990,8272],[-7985,8312],[-8040,8318],[-8095,8312]]},
 {n:'El Burro, occidente',nivel:-10.9,marca:[[-8385,8165],[-8330,8150],[-8250,8165],[-8205,8215],[-8200,8262],[-8225,8280],[-8290,8262],[-8345,8232]]},
 {n:'La Vaca',nivel:-5.4,marca:[[-8522,10262],[-8470,10256],[-8420,10268],[-8370,10278],[-8310,10282],[-8262,10300],[-8232,10330],[-8205,10352],[-8200,10372],[-8250,10373],[-8300,10358],[-8360,10336],[-8420,10322],[-8470,10318],[-8522,10312]]},
 {n:'La Vaca Sur',nivel:-5.1,marca:[[-8632,10880],[-8600,10884],[-8560,10900],[-8520,10922],[-8480,10950],[-8430,10972],[-8398,10996],[-8396,11030],[-8420,11042],[-8450,11020],[-8480,10992],[-8512,10962],[-8550,10950],[-8590,10934],[-8630,10920]]}
]
const dentro=(r,x,z)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,e]=r[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)s=!s}return s}
const aBorde=(r,x,z)=>r.reduce((m,[a,b],i)=>{const [c,e]=r[(i+1)%r.length],u=c-a,v=e-b,t=max(0,min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));return min(m,hypot(x-a-u*t,z-b-v*t))},1e9)
const area=r=>r.reduce((s,[x,z],i)=>{const [u,v]=r[(i+1)%r.length];return s+x*v-u*z},0)/2
export async function orillas({nivel,marca},P=4){
 const X=marca.map(p=>p[0]),Z=marca.map(p=>p[1]),x0=floor(min(...X)/P)*P-P,z0=floor(min(...Z)/P)*P-P,N=ceil((max(...X)-x0)/P)+2,M=ceil((max(...Z)-z0)/P)+2
 for(let x=x0;x<=x0+N*P;x+=100)for(let z=z0;z<=z0+M*P;z+=100)await cargarPagina(x,z)
 // Hondura bajo el espejo; fuera de la marca sube como una orilla, para que el corte no sea recto.
 const g=[];for(let i=0;i<=N;i++){g.push([]);for(let j=0;j<=M;j++){const x=x0+i*P,z=z0+j*P,d=dentro(marca,x,z)?aBorde(marca,x,z):-aBorde(marca,x,z);g[i].push(min(nivel-altura(x,z),d*.16))}}
 // Cuadros marchantes: segmentos con el agua a la izquierda, después se encadenan.
 const seg=new Map(),k=p=>p[2]
 for(let i=0;i<N;i++)for(let j=0;j<M;j++){
  const c=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]],v=c.map(([a,b])=>g[a][b]),cortes=[]
  for(let e=0;e<4;e++){const a=v[e],b=v[(e+1)%4];if(a>0!==b>0){const t=a/(a-b),[p,q]=[c[e],c[(e+1)%4]];cortes.push([[x0+(p[0]+(q[0]-p[0])*t)*P,z0+(p[1]+(q[1]-p[1])*t)*P,min(p[0],q[0])+'_'+min(p[1],q[1])+(p[0]===q[0]?'v':'h')],a>0])}}
  if(cortes.length===2){const [s,f]=cortes[0][1]?cortes:[cortes[1],cortes[0]];seg.set(k(s[0]),[s[0],f[0]])}
  else if(cortes.length===4)for(const [a,b] of [[0,1],[2,3]]){const [s,f]=cortes[a][1]?[cortes[a],cortes[b]]:[cortes[b],cortes[a]];seg.set(k(s[0]),[s[0],f[0]])}
 }
 const anillos=[];while(seg.size){const r=[];let [c]=seg.keys();while(seg.has(c)){const [p,q]=seg.get(c);seg.delete(c);r.push(p);c=k(q)}if(r.length>5)anillos.push(r)}
 return anillos.filter(r=>Math.abs(area(r))>260).map(r=>{
  // Se quita uno de cada dos puntos y se redondea dos veces.
  let q=r.filter((_,i)=>i%2===0);for(let n=0;n<2;n++)q=q.flatMap((p,i)=>{const u=q[(i+1)%q.length];return [[p[0]*.75+u[0]*.25,p[1]*.75+u[1]*.25],[p[0]*.25+u[0]*.75,p[1]*.25+u[1]*.75]]})
  q=q.filter((p,i)=>i%2===0);if(area(q)<0)q.reverse()
  return q.map(([x,z])=>[round(x*10)/10,round(z*10)/10])
 })
}
// Con --hondura cuenta en cuánto queda el suelo de afuera por debajo del espejo: si es mucho, el agua se vería como una losa.
if(process.argv[2]==='--hondura'){for(const c of cuerpos)for(const nivel of [0,.3,.6,.9,1.2].map(d=>c.nivel-d)){const a=await orillas({...c,nivel}),h=[];for(const p of a)p.forEach(([x,z],i)=>{const [u,v]=p[(i+1)%p.length],l=hypot(u-x,v-z)||1;h.push(nivel-altura(x+(v-z)/l*4,z-(u-x)/l*4))});h.sort((x,y)=>x-y);console.log(c.n,nivel.toFixed(2),a.map(p=>Math.round(Math.abs(area(p)))).join('+'),'m² · peor',h.at(-1)?.toFixed(2),'· con más de 0,4:',h.length&&Math.round(h.filter(v=>v>.4).length/h.length*100)+'%')};process.exit(0)}
if(import.meta.url==='file://'+process.argv[1]){
 const l=[];for(const c of cuerpos){const a=await orillas(c);console.log(c.n,a.map(r=>Math.round(Math.abs(area(r)))+' m² '+r.length+' puntos').join(' · '));for(const p of a)l.push({nivel:c.nivel,p})}
 await writeFile(new URL('kennedyOccidenteAgua.js',D),`// Generado por source/kennedyOccidente/humedales.mjs. No editar a mano.\n// Espejos de El Burro, La Vaca y La Vaca Sur: cota del agua y orilla en metros del juego. Contorno: OpenStreetMap (ODbL).\nexport const espejos=${JSON.stringify(l)}\n`)
}
