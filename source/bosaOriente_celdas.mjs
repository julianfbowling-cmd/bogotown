// Escribe en sedes.js las celdas de bosaOriente.js.  node source/bosaOriente_celdas.mjs
import {readFile,writeFile} from 'node:fs/promises'
const dist=new URL('../dist/',import.meta.url);globalThis.fetch=async r=>new Response(await readFile(new URL(String(r).split('?')[0],dist)))
const {celdasBosaOriente:l}=await import('../dist/bosaOriente.js'),f=new URL('sedes.js',dist);let s=await readFile(f,'utf8')
const linea=" [enCeldas('"+l.join(' ')+"'),()=>import('./bosaOriente.js'),'dibujar'],",vieja=/^ \[enCeldas\('[^']*'\),\(\)=>import\('\.\/bosaOriente\.js'\),'dibujar'\],$/m
if(vieja.test(s))s=s.replace(vieja,()=>linea);else{const i=s.indexOf(" // Avenida Ciudad de Cali, de Suba a Bosa.");if(i<0)throw Error('sedes.js cambió');s=s.slice(0,i)+' // Oriente de Bosa, La Estancia y Perdomo: cementerio, tanques, fábricas, parques, iglesia y colegio.\n'+linea+'\n'+s.slice(i)}
await writeFile(f,s);console.log(l.length+' celdas');process.exit(0)
