// Linderos, puertas y accesos de los conjuntos del occidente de Bosa, de OpenStreetMap (ODbL).
//   node source/bosaOccidente/bajar.mjs <respuestas de Overpass.json> ...
// La consulta, con la caja de la zona: way[highway]; nwr[barrier]; way[landuse=residential]; way[amenity=parking]; out geom.
// Guarda sólo geometría en metros del juego, nombre y clase de cerco; nada de teléfonos ni correos.
import {readFileSync,writeFileSync} from 'node:fs'
import {aJuego} from '../vacios/aerea.mjs'
const AQUI=new URL('.',import.meta.url).pathname
const zona=new Set(JSON.parse(readFileSync(AQUI+'celdas.json','utf8')))
const r1=v=>Math.round(v*10)/10,celda=([x,z])=>Math.floor((x+128)/256)+'_'+Math.floor((z+243)/256)
const medio=r=>[0,1].map(k=>r.reduce((s,p)=>s+p[k],0)/r.length)
const junto=(p,a,b)=>{const u=b[0]-a[0],v=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*u+(p[1]-a[1])*v)/(u*u+v*v||1)));return Math.hypot(p[0]-a[0]-t*u,p[1]-a[1]-t*v)}
const lista=process.argv.slice(2).flatMap(f=>JSON.parse(readFileSync(f,'utf8')).elements),vistos=new Set()
const linea=e=>e.geometry.map(p=>aJuego(p.lon,p.lat).map(r1))
const puertas=lista.filter(e=>e.type==='node'&&/gate/.test(e.tags?.barrier??'')).map(e=>aJuego(e.lon,e.lat).map(r1))
const vias=lista.filter(e=>e.type==='way'&&e.tags?.highway&&e.geometry).map(e=>({carro:/^(service|residential|unclassified|tertiary|living_street)$/.test(e.tags.highway),p:linea(e)}))
const bloques=lista.filter(e=>e.type==='way'&&e.tags?.building==='apartments'&&e.geometry).map(e=>medio(linea(e)))
const dentro=([x,z],r)=>{let d=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,e]=r[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)d=!d}return d},area=r=>Math.abs(r.reduce((s,[a,b],i)=>{const [c,d]=r[(i+1)%r.length];return s+a*d-c*b},0)/2)
const salen=[]
for(const e of lista){
 const t=e.tags??{};if(e.type!=='way'||!e.geometry||vistos.has(e.id))continue
 // Conjunto con nombre y cerco, o un muro cerrado que rodea bloques de apartamentos.
 const lote=t.landuse==='residential'&&(t.barrier||t.residential||t.name&&!/^Urbanización|Americas/.test(t.name)),muro=!t.landuse&&!t.amenity&&!t.leisure&&/^(wall|fence|yes)$/.test(t.barrier??'')
 if(!lote&&!muro)continue
 vistos.add(e.id)
 const p=linea(e);if(Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])>.2||!zona.has(celda(medio(p)))||celda(medio(p))==='-46_59')continue
 if(muro&&(area(p)<1500||area(p)>45000||bloques.filter(q=>dentro(q,p)).length<2))continue
 if(salen.some(c=>dentro(medio(p.slice(0,-1)),c.p)&&dentro(medio(c.p.slice(0,-1)),p)))continue
 const g=puertas.filter(q=>p.some((v,i)=>i&&junto(q,p[i-1],v)<.6)).map(q=>[...q,vias.some(v=>v.carro&&v.p.some((a,i)=>i&&junto(q,v.p[i-1],a)<.8))?1:0])
 salen.push({nombre:t.name??'',muro:/^(wall|muro)$/.test(t.barrier)?1:0,p,g})
}
salen.sort((a,b)=>a.p[0][0]-b.p[0][0]||a.p[0][1]-b.p[0][1])
writeFileSync(AQUI+'conjuntos.json','[\n'+salen.map(c=>JSON.stringify(c)).join(',\n')+'\n]\n')
console.log(salen.length+' conjuntos, '+salen.reduce((s,c)=>s+c.g.length,0)+' puertas, '+salen.filter(c=>!c.g.length).length+' sin puerta')
