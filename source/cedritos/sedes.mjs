// Pone en dist/sedes.js las celdas que pide cedritos.js. Correr después de cambiar sus datos: node source/cedritos/sedes.mjs
import {readFile,writeFile} from 'node:fs/promises'
const p=new URL('../../dist/sedes.js',import.meta.url),{celdasCedritos}=await import('../../dist/cedritos.js'),s=await readFile(p,'utf8')
const n=s.replace(/enCeldas\('[^']*'\)(,\(\)=>import\('\.\/cedritos\.js'\))/,(_,r)=>`enCeldas('${celdasCedritos.join(' ')}')${r}`)
await writeFile(p,n);console.log(celdasCedritos.length,'celdas')
