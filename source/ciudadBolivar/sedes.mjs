// Pone en dist/sedes.js las celdas de los módulos de Ciudad Bolívar.   node source/ciudadBolivar/sedes.mjs
import {readFileSync,writeFileSync,copyFileSync} from 'node:fs'
globalThis.fetch??=0
const g=new URL('../../dist/sedes.js',import.meta.url);let t=readFileSync(g,'utf8')
for(const [m,lista,nota] of [['bolivarSitios','celdasSitios','Plaza de mercado, colegios, iglesias, parques y ventas de Ciudad Bolívar (source/ciudadBolivar/sitios.mjs).'],['bolivarEscaleras','celdasEscaleras','Escaleras de barrio de Ciudad Bolívar (source/ciudadBolivar/escaleras.mjs).']]){
 const celdas=(await import('../../dist/'+m+'.js'))[lista],linea=` [enCeldas('${[...celdas].sort().join(' ')}'),()=>import('./${m}.js'),'dibujar'],\n`,viejo=new RegExp(` \\[enCeldas\\('[^']*'\\),\\(\\)=>import\\('\\./${m}\\.js'\\),'dibujar'\\],\\n`)
 t=viejo.test(t)?t.replace(viejo,()=>linea):t.replace(' // Bibliotecas El Tunal y El Tintal',()=>' // '+nota+'\n'+linea+' // Bibliotecas El Tunal y El Tintal')
 console.log(m,celdas.length)
}
writeFileSync(g,t)
