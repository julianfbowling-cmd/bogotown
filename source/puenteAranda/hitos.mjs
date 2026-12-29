// Tanques del terminal de combustibles y de la planta de aceites, y paseo del río Fucha. Escribe dist/puenteArandaHitosDatos.js.
//   node source/puenteAranda/hitos.mjs
import {readFileSync,writeFileSync} from 'node:fs'
import {abrir,medio,area,aTramo,celdaDe,que} from './lugar.mjs'
const D=new URL('../../dist/',import.meta.url),red=v=>Math.round(v*100)/100
// Centros y radios: © colaboradores de OpenStreetMap (ODbL). [x, z, radio, alto, color]
const B='#e9e9e4',G='#4d6b52',N='#3b4245',P='#c9cbc8',terminal=[[-2906,6618,4.7,9,B],[-2828,6681,10.9,12.5,B],[-2770,6662,4.7,11,B],[-3009,6695,7.3,12,B],[-2824,6616,4.7,8,B],[-3025,6686,4.7,10,B],[-2954,6710,4.7,10,B],[-2799,6655,4.7,11,B],[-2843,6647,7.3,12,B],[-2784,6677,7.3,12,B],[-2949,6687,10.9,12.5,B],[-2934,6652,10.9,12.5,B],[-2782,6619,10.9,12.5,B],[-2986,6700,7.3,12,B],[-2850,6667,4.7,10,B],[-2974,6676,4.7,8,B],[-2934,6716,4.7,11,B],[-2822,6650,7.3,12,B],[-2785,6658,4.7,11,B],[-2834,6601,7.3,11,B],[-2896,6667,5.6,6,G],[-2891,6686,5.6,6,G],[-2919,6580,5.9,8,N]]
const aceite=[[-1916,9084,6.2,13,P],[-1928,9091,6.2,13,P],[-1872,9173,6.2,13,P],[-1889,9179,6.2,14,P],[-1884,9162,6.2,14,P],[-1879,9146,6.2,13,P],[-1782,9327,6.2,9,B],[-1855,9115,2.3,10,P],[-1860,9118,2.3,10,P],[-1865,9120,2.3,10,P],[-1862,9113,2.3,10,P],[-1867,9116,2.3,10,P],[-1866,9109,2.3,10,P],[-1905,9084,2.3,11,P],[-1907,9079,2.3,11,P],[-1937,9096,2.3,11,P],[-1940,9090,2.3,11,P]]
const silos=[[-3661.5,6510.5],[-3657.4,6509.4],[-3653.3,6508.3],[-3649.2,6507.2],[-3675,6558],[-3671,6557],[-3667,6556],[-3663,6555]].map(([x,z])=>[x,z,1.9,15,'#6fa04c'])
// Cada tanque se queda con el número del predio que dibujaba una caja en su sitio; el que no tenía, con uno nuevo.
const libres=new Map(),fuera=[],origen=new Set();const cs=new Set([...terminal,...aceite,...silos].flatMap(([x,z])=>[-1,0,1].flatMap(a=>[-1,0,1].map(b=>celdaDe([x+a*20,z+b*20])))))
for(const c of cs)for(const e of abrir(c)?.edificios??[])libres.set(e.id,{...e,celda:c,m:medio(e.p),A:Math.abs(area(e.p))})
let nuevo=2999720001;const tanques=[]
for(const [k,[x,z,r,h,c]] of [...terminal,...aceite,...silos].entries()){
 let id=null,m=r*.8+1.5;for(const e of libres.values()){const d=Math.hypot(e.m[0]-x,e.m[1]-z);if(d<m&&e.A<Math.PI*r*r*2.2){m=d;id=e.id}}
 if(id){origen.add(libres.get(id).celda);libres.delete(id)}tanques.push([id??nuevo++,x,z,r,h,c,k<terminal.length?0:k<terminal.length+aceite.length?1:2])
}
// Medios tanques y casetas que quedan debajo de otro tanque sobran.
for(const e of libres.values())if(e.A<140&&tanques.some(([,x,z,r])=>Math.hypot(e.m[0]-x,e.m[1]-z)<r+1)){fuera.push(e.id);origen.add(e.celda)}
// Paseo del Fucha: la ciclorruta de la orilla occidental, de la Calle 3 Sur a la carrilera, en orden.
const piezas=[];for(const c of ['-16_37','-16_38','-15_38','-15_39','-14_39'])for(const z of abrir(c).zonas)if(z.t===7&&z.p.length>1&&z.p.every(([x,y])=>y>9440&&Math.min(...[[-4115,9485],[-4051,9588],[-3990,9673],[-3941,9741],[-3899,9797],[-3845,9838],[-3772,9874],[-3712,9901],[-3637,9937]].map(q=>Math.hypot(q[0]-x,q[1]-y)))<62))piezas.push(z.p)
const linea=piezas.shift().slice();for(let s=true;s;){s=false;for(let i=0;i<piezas.length;i++){let p=piezas[i];const j=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<1.5;if(j(linea.at(-1),p[0]))linea.push(...p.slice(1));else if(j(linea.at(-1),p.at(-1)))linea.push(...p.slice(0,-1).reverse());else if(j(linea[0],p.at(-1)))linea.unshift(...p.slice(0,-1));else if(j(linea[0],p[0]))linea.unshift(...p.slice(1).reverse());else continue;piezas.splice(i,1);s=true;break}}
const paseo=[],faroles=[],bancas=[];let l=0
for(let i=1;i<linea.length;i++){const [a,b]=[linea[i-1],linea[i]],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(L/6)),u=(b[0]-a[0])/L,v=(b[1]-a[1])/L
 for(let k=0;k<n;k++){const p=t=>[a[0]+(b[0]-a[0])*t/n,a[1]+(b[1]-a[1])*t/n],[q,r]=[p(k),p(k+1)],m=[(q[0]+r[0])/2,(q[1]+r[1])/2]
  for(const g of [1,-1]){const o=[m[0]-v*g*2.32,m[1]+u*g*2.32],h=que(o,1.15);if(!h.has('via')&&!h.has('edificio'))paseo.push([q[0]-v*g*2.32,q[1]+u*g*2.32,r[0]-v*g*2.32,r[1]+u*g*2.32].map(red))}
  l+=L/n;const paso=Math.floor(l/24),antes=Math.floor((l-L/n)/24);if(paso>antes){const g=paso%2?1:-1,f=[m[0]-v*g*4,m[1]+u*g*4],h=que(f,.8);if(!h.has('via')&&!h.has('edificio')){(paso%3?faroles:bancas).push([...f,Math.atan2(v,u)+(g>0?Math.PI:0)].map(red));if(paso%3===0)faroles.push([m[0]+v*g*4,m[1]-u*g*4,Math.atan2(v,u)].map(red))}}}}
writeFileSync(new URL('puenteArandaHitosDatos.js',D),`// Lo escribe source/puenteAranda/hitos.mjs. Tanques y senderos: © colaboradores de OpenStreetMap (ODbL).
// [predio, x, z, radio, alto, color, sitio]: 0 terminal de combustibles, 1 planta de aceites, 2 planta de concreto
export const tanques=${JSON.stringify(tanques)}
export const sobran=${JSON.stringify(fuera)}
// Celdas de donde salieron esos predios.
export const origen=${JSON.stringify([...origen].sort())}
// Franjas de ladrillo a los lados de la ciclorruta del Fucha, faroles y bancas [x, z, giro]
export const paseo=${JSON.stringify(paseo)}
export const faroles=${JSON.stringify(faroles)}
export const bancas=${JSON.stringify(bancas)}
`)
console.log(tanques.length,'tanques',tanques.filter(t=>t[0]>2999720000).length,'nuevos',fuera.length,'sobran',Math.round(l),'m de paseo',paseo.length,faroles.length,bancas.length)
