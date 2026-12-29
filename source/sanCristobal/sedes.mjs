// Pone en dist/sedes.js las celdas de los módulos de San Cristóbal.   node source/sanCristobal/sedes.mjs
import {readFileSync,writeFileSync} from 'node:fs'
const f=new URL('../../dist/sedes.js',import.meta.url);let s=readFileSync(f,'utf8')
for(const [m,l] of [['sanCristobal','celdasSanCristobal'],['cableSanCristobal','celdasCable'],['sanCristobalEscaleras','celdasEscaleras']]){const c=(await import('../../dist/'+m+'.js'))[l].join(' ');s=s.replace(new RegExp("enCeldas\\('[^']*'\\),\\(\\)=>import\\('\\./"+m+"\\.js'\\)"),`enCeldas('${c}'),()=>import('./${m}.js')`)}
writeFileSync(f,s)
