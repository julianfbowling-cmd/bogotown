// Pasa a caras planas las vitrinas de vitrinas.mjs, las palabras de los tableros de dist/narinoComercio.js, las más comunes del resto de la ciudad y los dibujos de oficio, para
// que lamina.py los pinte en una sola lámina.   node source/narino/gremios/dibujar.mjs <salida.json>
import {writeFileSync} from 'node:fs'
import {palabra,dibujos} from './trazos.mjs'
import {propias,azar} from './vitrinas.mjs'
const {oficiosComercio}=await import('../../../dist/narinoComercio.js'),W=2.7,H=2.3
const conG=g=>{for(let i=1;;i++)if(Math.floor(azar(i,71)*97)===g)return i}
const vitrinas=[]
for(const o in propias)if(o!=='lanas')for(const [v,g] of [1,8].entries()){
 const caras=[],b={face:(m,p,c)=>caras.push([p.reduce((s,q)=>s+q[2],0)/p.length,c,p.map(([s,y])=>[+(W-s).toFixed(4),+(H-y).toFixed(4)])])}
 propias[o]({b,P:(s,y,z)=>[s,y,z],n:2,col:c=>c,poner(){}},W/2,0,0,W,H,conG(g))
 vitrinas.push([o+v,caras.map((q,i)=>[...q,i]).sort((a,b)=>a[0]-b[0]||a[3]-b[3]).map(([,c,p])=>[c,p])])
}
// Las que más se repiten en los tableros del resto de la ciudad: así allá tampoco se dibujan trazo por trazo.
const deLaCiudad=['MODA','ASADERO','TECNOLOGÍA','UÑAS Y CEJAS','TODO HOGAR','MINIMERCADO','DESAYUNOS','BICICLETAS','ÚTILES','COMIDAS RÁPIDAS','TORNILLOS','POLLO ASADO','LUBRICANTES','PAN Y CAFÉ','MASCOTAS','LICORES','LA ESQUINA','LAVASECO','VIDRIOS','TORTAS','UÑAS']
const palabras=[...new Set([...Object.values(oficiosComercio).flatMap(o=>o.slice(3)),...deLaCiudad])].map((t,i)=>{const {ancho,trazos}=palabra(t,[.2,.25,.3,.22][i%4],i%5===2?.2:0);return [t,ancho,trazos]})
const iconos=[...new Set(Object.values(oficiosComercio).map(o=>o[2]))].map(k=>[k,dibujos[k].map(([p,t])=>[t,p])])
writeFileSync(process.argv[2],JSON.stringify({W,H,vitrinas,palabras,iconos}));console.log(vitrinas.length,'vitrinas',palabras.length,'palabras',iconos.length,'dibujos')
