// Pone en dist/sedes.js las celdas de rafaelUribe.js.   node source/rafaelUribe/sedes.mjs
import {readFileSync,writeFileSync} from 'node:fs'
const f=new URL('../../dist/sedes.js',import.meta.url),{celdasUribe}=await import('../../dist/rafaelUribe.js'),mias=new Set(JSON.parse(readFileSync(new URL('celdas.json',import.meta.url))))
const s=readFileSync(f,'utf8');writeFileSync(f,s.replace(/enCeldas\('[^']*'\),\(\)=>import\('\.\/rafaelUribe\.js'\)/,`enCeldas('${celdasUribe.join(' ')}'),()=>import('./rafaelUribe.js')`))
console.log(celdasUribe.length+' celdas; fuera de la ficha:',celdasUribe.filter(c=>!mias.has(c)).join(' ')||'ninguna')
