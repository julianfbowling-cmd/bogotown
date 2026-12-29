// Manchas de concreto entre el pasto de Tunjuelito: la ronda del río, el canal San Carlos y los separadores.
//   node source/parqueTunal/bordes.mjs [--ver]
// OpenStreetMap trae esos prados en pedazos y entre uno y otro salía el concreto por defecto. Se rellena de pasto
// sólo el hueco rodeado casi todo de verde; el que toca casas, plazas o andenes se queda. Es idempotente.
import {readFileSync} from 'node:fs'
import {Rejilla,leerCelda,escribirCelda} from '../parques/comun.mjs'
const ETIQUETA='borde',ver=process.argv.includes('--ver')
const ids=(await import('./celdas.mjs')).celdas
const datos=new Map(ids.map(id=>[id,leerCelda(id)]).filter(q=>q[1]))
for(const d of datos.values())d[2]=d[2].filter(z=>z[3]!==ETIQUETA)
// Los prados grandes de la ronda van como 'prado': la losa base de cada bloque repite el pasto y no asoma en el talud.
const area=r=>Math.abs(r.reduce((s,[a,b],k)=>{const [c,d]=r[(k+1)%r.length];return s+a*d-c*b},0))/200
for(const [id,d] of datos)if(/^-1[0-3]_(59|6[0-3])$|^-9_6[12]$|^-8_61$|^-7_61$|^-6_61$/.test(id))for(const z of d[2])if(z[0]===1&&z[2]==null&&z[3]==null&&area(z[1])>700)z[2]='prado'
const R=new Rejilla([...datos.keys()],2),G=R.g,m=r=>r.map(([x,z])=>[x/10,z/10])
for(const id of datos.keys()){const [i,j]=id.split('_').map(Number);for(let z=0;z<128;z++)for(let x=0;x<128;x++)G[((j-R.j0)*128+z)*R.W+(i-R.i0)*128+x]=8}
const pon=(v,si)=>k=>{if(G[k]&&(!si||si(G[k])))G[k]=v}
for(const d of datos.values())for(const [t,r,malla] of d[2])if(t<=5&&malla!=='mapa')R.poligono([m(r)],pon(t<=2?4:t===3?5:6))
for(const d of datos.values())for(const [t,r] of d[2])if(t>=6)R.banda(m(r),t>8?3:1.6,pon(t>8?5:4,v=>v===8))
for(const d of datos.values())for(const e of d[1])R.poligono([m(e[3])],pon(3))
for(const d of datos.values())for(const v of d[0]){R.banda(m(v[3]),v[0]/100+3,pon(2,v=>v===8));R.banda(m(v[3]),v[0]/100,pon(1))}
const visto=new Uint8Array(G.length),M=R.nueva();let n=0,suma=0
for(let k0=0;k0<G.length;k0++){
 if(G[k0]!==8||visto[k0])continue
 const pila=[k0],celdas=[];visto[k0]=1;let verde=0,duro=0
 while(pila.length){
  const k=pila.pop();celdas.push(k)
  for(const q of [k-1,k+1,k-R.W,k+R.W]){if(q<0||q>=G.length)continue;const g=G[q];if(g===8){if(!visto[q]){visto[q]=1;pila.push(q)}}else if(g===4||g===5)verde++;else if(g===3||g===6)duro+=2;else if(g===2)duro+=.35}
 }
 const area=celdas.length*4;if(area<12||area>9000||verde/(verde+duro)<.62)continue
 for(const k of celdas)M.g[k]=1;n++;suma+=area
 if(ver&&area>150)console.log(R.centro(celdas[celdas.length>>1]).map(Math.round).join(','),area,(verde/(verde+duro)).toFixed(2))
}
// Un metro de traslapo con el prado vecino, para que no quede una costura.
M.g=M.dilatar_(M.g,1)
let cambios=0,zonas=0
for(const [id,d] of datos){for(const r of M.contornos(id,10,.9)){d[2].push([1,r,null,ETIQUETA]);zonas++}cambios+=escribirCelda(id,d)}
console.log(n,'huecos',Math.round(suma),'m2',zonas,'zonas; celdas que cambian',cambios)
