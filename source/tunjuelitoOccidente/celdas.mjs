// Pone en dist/sedes.js las celdas de los módulos del occidente de Tunjuelito. Correr después de predios.py y escaleras.mjs.
import {readFileSync,writeFileSync} from 'node:fs'
const F=new URL('../../dist/sedes.js',import.meta.url)
const modulos=[['tunjuelitoOccidente',(await import('../../dist/tunjuelitoOccidente.js')).celdasZona,'Venecia, Colmotores, Madelena, Candelaria La Nueva y Sierra Morena (source/tunjuelitoOccidente).'],['tunjuelitoOccidenteEscaleras',(await import('../../dist/tunjuelitoOccidenteEscaleras.js')).celdasEscaleras,'Escaleras de la ladera, de Candelaria La Nueva a Potosí.']]
let l=readFileSync(F,'utf8').split('\n').filter(q=>!modulos.some(([m,,n])=>q.includes(`import('./${m}.js')`)||q===' // '+n))
const k=l.findIndex(q=>q.includes("import('./autopistaSur.js')"));l.splice(k+1,0,...modulos.flatMap(([m,c,n])=>[' // '+n,` [enCeldas('${[...c].sort().join(' ')}'),()=>import('./${m}.js'),'dibujar'],`]))
writeFileSync(F,l.join('\n'));for(const [m,c] of modulos)console.log(m,c.length,'celdas')
