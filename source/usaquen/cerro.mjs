// Trazado de la subida a los cerros desde la Calle 119: la vía del Club La Aguadora, el carreteable que da la vuelta por el
// bosque y la trocha hacia el mirador. © colaboradores de OpenStreetMap (ODbL).   node source/usaquen/cerro.mjs <sendas.json>
import {readFileSync,writeFileSync} from 'node:fs'
const l=JSON.parse(readFileSync(process.argv[2])),{hypot,round}=Math
const cerca=(p,q)=>hypot(p[0]-q[0],p[1]-q[1])<3,via=(a,b)=>l.find(w=>w.r.length>1&&(cerca(w.r[0],a)&&cerca(w.r.at(-1),b))).r
const ralo=r=>r.filter((p,i)=>!i||i===r.length-1||hypot(p[0]-r[i-1][0],p[1]-r[i-1][1])>2.5).map(p=>p.map(v=>round(v*10)/10))
const club=ralo(via([1782.3,-2930.7],[2830.9,-2592])),vuelta=ralo([...via([2590.3,-2598.2],[2440.8,-2783.5]),...via([2440.8,-2783.5],[2598.2,-2944]).slice(1)])
const k=via([2624.6,-2942.2],[3550.8,-3123.8]),trocha=ralo([[2598.2,-2944],...k.filter(p=>p[1]>-3050&&p[0]<2890)])

const fin=trocha.at(-1),corte=club.findIndex(p=>p[0]>=2590)
writeFileSync(new URL('../../dist/usaquenCerroDatos.js',import.meta.url),`// Generado por source/usaquen/cerro.mjs. No editar a mano. © colaboradores de OpenStreetMap (ODbL).
// [ancho, piso, trazado]. asfalto: la vía del club; destapado: carreteable; tierra: trocha.
export const caminos=${JSON.stringify([[5,'asfalto',club.slice(0,corte+1)],[4.4,'destapado',club.slice(corte)],[3.4,'destapado',vuelta],[1.7,'tierra',trocha]])}
export const fin=${JSON.stringify(fin)}
`);console.log(club.length,vuelta.length,trocha.length,fin)
