// Recorta de OpenStreetMap (ODbL) lo que hace falta para las celdas que faltaban y los conjuntos sin edificios.
//   node source/bosaOccidente/bajarCeldas.mjs <respuesta de Overpass.json> ...
// Deja celdas_osm.json.gz: por elemento, id, etiquetas que usa sectores.py y anillo en longitud y latitud. Sin teléfonos ni correos.
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {aJuego} from '../vacios/aerea.mjs'
import {huecos,vacias} from './celdasNuevas.mjs'
const zona=new Set([...huecos,...vacias]),utiles=/^(highway|name|oneway|lanes|service|access|junction|tunnel|bridge|building|building:levels|landuse|leisure|natural|waterway|amenity|sport|surface|barrier)$/
const vistos=new Map()
for(const f of process.argv.slice(2))for(const e of JSON.parse(readFileSync(f,'utf8')).elements){
 const g=e.type==='way'?e.geometry:e.type==='node'?[e]:null;if(!g||!e.tags||vistos.has(e.type+e.id))continue
 const q=g.map(p=>aJuego(p.lon,p.lat)),X=q.map(p=>p[0]),Z=q.map(p=>p[1]),i0=Math.floor((Math.min(...X)+112)/256),i1=Math.floor((Math.max(...X)+144)/256),j0=Math.floor((Math.min(...Z)+227)/256),j1=Math.floor((Math.max(...Z)+259)/256)
 let toca=false;for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)if(zona.has(i+'_'+j))toca=true
 if(!toca)continue
 const t=Object.fromEntries(Object.entries(e.tags).filter(([k])=>utiles.test(k)));if(Object.keys(t).some(k=>k!=='name'))vistos.set(e.type+e.id,[e.type[0],e.id,t,g.map(p=>[+p.lon.toFixed(7),+p.lat.toFixed(7)])])
}
writeFileSync(new URL('./celdas_osm.json.gz',import.meta.url),gzipSync('[\n'+[...vistos.values()].sort((a,b)=>a[1]-b[1]).map(e=>JSON.stringify(e)).join(',\n')+'\n]\n',{level:9}))
console.log(vistos.size+' elementos')
