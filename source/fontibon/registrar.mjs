// Escribe en dist/sedes.js las celdas de los módulos de Fontibón.   node source/fontibon/registrar.mjs
// El módulo se carga dentro de la prueba de carga: importa Three por el mapa del navegador.
import {readFileSync,writeFileSync} from 'node:fs'
globalThis.createImageBitmap??=async()=>({width:2048,height:2048,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const {preparar}=await import('../prueba_carga.mjs'),{cargar,limpiar}=await preparar(false)
const f=new URL('../../dist/sedes.js',import.meta.url),S=await cargar('fontibonSitios'),H=await cargar('fontibonHumedales'),R=await cargar('fontibonRonda'),mias=new Set(JSON.parse(readFileSync(new URL('celdas.json',import.meta.url))))
let s=readFileSync(f,'utf8')
for(const [m,celdas,nota] of [['fontibonSitios',S.celdasSitios,'Plaza de mercado, hospital, colegios, cementerio, parques y torres de Fontibón y Modelia.'],['fontibonHumedales',H.celdasHumedales??[],'Humedales Meandro del Say y Capellanía.'],['fontibonRonda',R.celdasRonda,'Ronda del río Bogotá, prados, patios y buses quietos del Portal El Dorado.']]){
 const fuera=celdas.filter(c=>!mias.has(c));if(fuera.length)console.log(m,'fuera de la ficha:',fuera.join(' '))
 const l=` [enCeldas('${celdas.join(' ')}'),()=>import('./${m}.js'),'dibujar'],\n`,v=new RegExp(` \\[enCeldas\\('[^']*'\\),\\(\\)=>import\\('\\./${m}\\.js'\\),'dibujar'\\],\\n`)
 if(v.test(s))s=s.replace(v,()=>l);else s=s.replace(" // Iglesias de los pueblos con su plaza",()=>` // ${nota}\n${l} // Iglesias de los pueblos con su plaza`)
 console.log(m,celdas.length)
}
writeFileSync(f,s);limpiar?.();process.exit(0)
