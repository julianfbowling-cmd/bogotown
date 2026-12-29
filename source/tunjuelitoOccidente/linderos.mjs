// Linderos de OpenStreetMap (ODbL) de los predios de esta zona, en metros del juego.
//   node source/tunjuelitoOccidente/linderos.mjs <volcado de Overpass con out geom tags>   escribe osm_linderos.json
import {readFileSync,writeFileSync} from 'node:fs'
const pedidos={venecia:'IED Venecia',piloto:'IED Instituto Técnico Industrial Piloto',redonda:'Colegio Nuestra Señora de Fátima',salmona:'Colegio Rogelio Salmona I.E.D',cedid:'Colegio CEDID Ciudad Bolívar',argentina:'IED Ciudad Bolívar Argentina - Sede A',lara:'IED Rodrigo Lara Bonilla Sede A',arborizadora:'IED Arborizadora Alta',paraiso:'IED El Paraíso de Manuela Beltran Sede A',laguna:'TransMilenio - Patio Laguna',colmotores:'Colmotores',ensamble:'Planta de Ensamble y Pintura',venecia2:'IED Venecia - Sede B',ensueno:'IED El Ensueño',policia:'Estación de Policía Ciudad Bolívar'}
const E=JSON.parse(readFileSync(process.argv[2],'utf8')).elements,o={}
for(const [k,n] of Object.entries(pedidos)){
 const e=E.find(e=>e.tags?.name===n&&(e.geometry||e.members));if(!e){console.log('falta',n);continue}
 const g=e.geometry??e.members.find(m=>m.role==='outer').geometry
 o[k]=g.map(q=>{const a=(q.lon+74.0526848)*110954,b=(q.lat-4.6771797)*110585;return [+(.889*a-.4579*b).toFixed(1),+(-.4579*a-.889*b).toFixed(1)]});if(o[k].at(-1)+''===o[k][0]+'')o[k].pop()
}
writeFileSync(new URL('osm_linderos.json',import.meta.url),JSON.stringify(o)+'\n');for(const k in o)console.log(k,JSON.stringify(o[k]))
