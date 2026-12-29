// Lleva el horizonte de 48 m (el terreno que se ve más allá de las cuadras cargadas) a la cota ya corregida de las páginas, sólo en las
// celdas de celdas.json: node source/guaymaralNorte/horizonte.mjs && node source/versionar_celdas.mjs      idempotente
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {leerPaginas,leerMatriz,guardarMatriz,CIUDAD,N} from '../paginas_mdt.mjs'
const W=701,H=1056,ruta=join(CIUDAD,'urbana/horizonte.bin'),h=leerMatriz(ruta,W,H),mias=new Set(JSON.parse(readFileSync(new URL('./celdas.json',import.meta.url))).relieve),P=new Map(leerPaginas().map(p=>[p.u+'_'+p.v,p.q]))
let n=0,mayor=0
for(let j=0;j<H;j++)for(let i=0;i<W;i++){
 const x=(i-400)*48,z=(j-432)*48;if(!mias.has(Math.floor((x+128)/256)+'_'+Math.floor((z+243)/256)))continue
 const u=Math.round(x/768),v=Math.round((z+115)/768),q=P.get(u+'_'+v);if(!q)continue
 const a=Math.round(x/8+51-96*u),b=Math.round((z+115)/8+51-96*v),c=Math.floor(2*q[b*N+a]/40+1e-6)
 if(c!==h[j*W+i]){n++;mayor=Math.max(mayor,Math.abs(c-h[j*W+i])/2);h[j*W+i]=c}
}
guardarMatriz(ruta,h,W,H);console.log('nodos',n,'mayor cambio',mayor,'m')
