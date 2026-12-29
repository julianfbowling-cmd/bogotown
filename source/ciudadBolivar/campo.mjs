// Rellena en dist/bolivarCampo.js las celdas donde manda su suelo y el contorno de los colegios de OpenStreetMap.
//   node source/ciudadBolivar/campo.mjs
import {readFileSync,writeFileSync} from 'node:fs'
import {abrir} from './lugar.mjs'
const C=JSON.parse(readFileSync(new URL('celdas.json',import.meta.url))),colegios=JSON.parse(readFileSync(new URL('colegios.json',import.meta.url))),f=new URL('../../dist/bolivarCampo.js',import.meta.url)
let s=readFileSync(f,'utf8');const celdas=[...C,'-18_68'].filter(id=>abrir(id)).sort()
s=s.replace(/export const colegios=.*\n/,'export const colegios='+JSON.stringify(colegios)+'\n').replace(/export const celdasCampo='[^']*'/,`export const celdasCampo='${celdas.join(' ')}'`)
writeFileSync(f,s)
const g=new URL('../../dist/sedes.js',import.meta.url);let t=readFileSync(g,'utf8');const linea=` [enCeldas('${celdas.join(' ')}'),()=>import('./bolivarCampo.js'),'dibujar'],\n`
if(t.includes("'./bolivarCampo.js'"))t=t.replace(/ \[enCeldas\('[^']*'\),\(\)=>import\('\.\/bolivarCampo\.js'\),'dibujar'\],\n/,linea);else t=t.replace(' // Escaleras de barrio de Ciudad Bolívar',' // Canteras, monte y lagunas de Ciudad Bolívar (source/ciudadBolivar/campo.mjs).\n'+linea+' // Escaleras de barrio de Ciudad Bolívar')
writeFileSync(g,t);console.log(celdas.length,'celdas,',colegios.length,'colegios')
