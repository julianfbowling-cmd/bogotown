// node source/kennedyOriente/calles.mjs   (unos segundos; escribe dist/kennedyOrienteCalles.js)
// Ejes de las ocho calles comerciales, y la gente y los puestos de esas calles, del estadio de Techo y de los parques del oriente de Kennedy. Cada persona
// queda donde se puede caminar: fuera de la calzada, sin muros, árboles ni puestos encima, y con tope por celda. Repetible.
// Ejes, andenes y parques: OpenStreetMap (ODbL).
import {readFile,writeFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
const salida=new URL('../../dist/kennedyOrienteCalles.js',import.meta.url)
const {hypot,round,floor,min,max,atan2,sin,abs,PI}=Math,r1=v=>round(v*10)/10
// Celdas por filas: [i, j0, j1].
const zona=[[-16,45,47],[-17,44,48],[-18,42,49],[-19,41,50],[-20,39,51],[-21,37,52],[-22,37,53],[-23,38,54],[-24,43,55],[-25,48,55],[-26,54,54]]
const mias=zona.flatMap(([i,a,b])=>Array.from({length:b-a+1},(_,k)=>i+'_'+(a+k)))
// Nombre de la vía en los datos y caja [x0,x1,z0,z1] del tramo con comercio.
const nombres={cr52c:['Carrera 52C',[-4120,-3960,11270,12060]],mayo:['Avenida Calle 26 Sur',[-5400,-4480,10200,10560]],cl8:['Calle 8 Sur',[-5410,-4990,9950,10220]],cr71d:['Carrera 71D',[-5520,-5330,9860,10175]],cr69b:['Carrera 69B',[-5330,-4860,10250,10900]],
 cl45:['Calle 45 Sur',[-6470,-5730,12190,12340]],cl57b:['Calle 57B Sur',[-6350,-5990,12600,12920]],cr68d:['Carrera 68D',[-4580,-4430,11015,11765]]}
const datos={};for(const id of mias)datos[id]=JSON.parse(gunzipSync(await readFile(new URL('../../dist/ciudad/urbana/'+id+'.bin',import.meta.url))))
const ejes={}
for(const k in nombres){const l=[];for(const id of mias)for(const v of datos[id][0])if(!v[6]&&nombres[k][0]===v[2])for(let i=1;i<v[3].length;i++){const s=[...v[3][i-1],...v[3][i]].map(q=>q/10),[a,b,c,d]=nombres[k][1],mx=(s[0]+s[2])/2,mz=(s[1]+s[3])/2;if(mx>a&&mx<b&&mz>c&&mz<d&&hypot(s[2]-s[0],s[3]-s[1])>.5)l.push([...s,v[0]/100])}ejes[k]=l}
await writeFile(salida,`export const ejes=${JSON.stringify(ejes)},gente=[],puestos=[]\n`)
const {cargarCelda,espacio}=await import('../peatones/comun.mjs')
for(const id of mias)await cargarCelda(...id.split('_').map(Number))
const {vestirComercio}=await import('../../dist/kennedyOrienteComercio.js')
const libre=(x,z,m=.45,v=.5)=>espacio.fueraCalzada(x,z,v)&&!espacio.bloqueo(x,z,m,null,false)
const suerte=(a,b,k=0)=>{const h=sin(a*12.9898+b*78.233+k*37.719)*43758.5453;return h-floor(h)}
const celda=(x,z)=>floor((x+128)/256)+'_'+floor((z+243)/256),TOPE={calle:9,parque:6,puesto:3},cuenta={}
const cabe=(que,x,z)=>{const k=que+celda(x,z);if((cuenta[k]??=0)>=TOPE[que])return false;cuenta[k]++;return true}
const gente=[],puestos=[],lejos=(x,z,d)=>gente.every(g=>hypot(g[0]-x,g[1]-z)>d&&(g.length<4||g[4]||hypot(g[2]-x,g[3]-z)>d))
const camino=(a,b,m=.45)=>{const n=max(2,round(hypot(b[0]-a[0],b[1]-a[1])));for(let i=0;i<=n;i++)if(!libre(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,m,.35))return false;return true}
// --- Calles: sólo frente a casas que se visten de comercio. Del eje se camina hacia afuera hasta el andén.
const fichas={},{bloqueDe}=await import('../../dist/casasIndice.js');for(const id of mias){const k=bloqueDe(id);if(k&&!fichas[k])fichas[k]=JSON.parse(await readFile(new URL('../../dist/ciudad/casas/'+k+'.json',import.meta.url)))}
const frentes=[];for(const id of mias)for(const p of datos[id][1]){const q={B:{},comercio:fichas[bloqueDe(id)]?.[id]?.[p[0]]?.[4]??0},ring=p[3].map(e=>[e[0]/10,e[1]/10]);vestirComercio(q,{r:()=>.3,predio:[p[0],p[1],p[2],ring]});if(q.calle&&q.comercio)frentes.push([ring.reduce((s,e)=>s+e[0]/ring.length,0),ring.reduce((s,e)=>s+e[1]/ring.length,0)])}
const conComercio=(x,z)=>{let n=0;for(const [a,b] of frentes)if(abs(a-x)<26&&abs(b-z)<26)n++;return n}
for(const k in ejes)for(const [x0,z0,x1,z1,w] of ejes[k]){
 const L=hypot(x1-x0,z1-z0),u=(x1-x0)/L,v=(z1-z0)/L
 for(let s=6;s<L-4;s+=7)for(const l of [1,-1]){
  const x=x0+u*s,z=z0+v*s,h=suerte(x,z,l),P=(o,t=0)=>[x+u*t-v*l*o,z+v*t+u*l*o]
  if(conComercio(x,z)<5)continue
  const o=[w+1.1,w+1.5,w+.8].find(q=>libre(...P(q)));if(!o)continue
  if(h<.34){const a=P(o,-10),b=P(o,10);if(camino(a,b)&&lejos(...P(o),13)&&cabe('calle',...P(o)))gente.push([...a,...b].map(r1))}
  else if(h<.6){const a=P(o,-.45),b=P(o,.45);if(libre(...a)&&libre(...b)&&lejos(...P(o),9)&&cabe('calle',...a)&&cabe('calle',...b))gente.push([...a.map(r1),...b.map(r1),1],[...b.map(r1),...a.map(r1),1])}
  else if(h>.9){const p=P(o);if(puestos.every(q=>hypot(q[0]-p[0],q[1]-p[1])>30)&&lejos(...p,3)&&cabe('puesto',...p))puestos.push(p.map(r1))}
 }
}
const enCalles=gente.length
// Ventas de siempre: la esquina de la Calle 8 Sur con la 71D, frente a la Plaza, y las taquillas de Techo.
for(const [x,z] of [[-5332,10169],[-5322,10160],[-5400,10168],[-5310,10150],[-5388,10000],[-5380,9962],[-5583,9488],[-5588,9508]]){let ya=false;for(let r=0;r<5&&!ya;r+=.8)for(let t=0;t<8&&!ya;t++){const p=[x+r*Math.cos(t*PI/4),z+r*sin(t*PI/4)];if(libre(...p,.6)&&puestos.every(q=>hypot(q[0]-p[0],q[1]-p[1])>6)){puestos.push(p.map(r1));ya=true}}}
// --- Estadio, plazas y canchas: [centro x, z, radio, caminan, conversan]. Se prueban puntos del círculo hasta completar.
const lugares=[[-5588,9462,26,3,2],[-5584,9499,7,0,2],[-5482,9499,8,1,1],[-5420,9489,34,4,1],[-5530,9500,16,2,1],[-5055,10224,24,4,1],[-5085,10258,12,1,1],[-4754,11225,6,2,0],[-4855,11225,9,2,1],[-4870,11255,30,2,1],[-4905,11300,28,2,1],[-4786,10737,30,4,1],[-4554,10980,24,3,1],[-4590,11080,22,2,1],
 [-6196,13574,9,2,1],[-6205,13545,20,2,1],[-4240,11392,22,3,2],[-6169,11412,8,1,2],[-5402,10772,10,1,1],[-5355,10710,24,3,1],[-5345,10670,14,2,1],[-5830,10112,14,2,2],[-5763,9990,40,3,2],[-5322,12210,24,2,1],[-6165,12510,30,2,1],[-5783,11825,34,3,1]]
for(const [cx,cz,R,anda,habla] of lugares){
 let a=0,h=0
 for(let i=0;i<90&&(a<anda||h<habla);i++){
  const t=suerte(cx,cz,i)*2*PI,d=R*Math.sqrt(suerte(cz,cx,i+.5)),g=suerte(cx+i,cz)*2*PI,x=cx+d*Math.cos(t),z=cz+d*sin(t),u=Math.cos(g),v=sin(g)
  if(a<anda){const l=min(9,R*.7),A=[x-u*l,z-v*l],B=[x+u*l,z+v*l];if(hypot(A[0]-cx,A[1]-cz)<R*1.3&&hypot(B[0]-cx,B[1]-cz)<R*1.3&&camino(A,B,.45)&&lejos(x,z,3.5)&&cabe('parque',x,z)){gente.push([...A,...B].map(r1));a++}}
  else{const A=[x,z],B=[x+u*.95,z+v*.95];if(libre(...A)&&libre(...B)&&lejos(x,z,4)&&cabe('parque',...A)&&cabe('parque',...B)){gente.push([...A.map(r1),...B.map(r1),1],[...B.map(r1),...A.map(r1),1]);h++}}
 }
}
// --- Parques: por los senderos, y parejas conversando a la orilla.
for(const id of mias)for(const [t,r] of datos[id][2])if(t===6&&r.length>1)for(let i=1;i<r.length;i++){
 const [a,b]=[r[i-1],r[i]].map(p=>[p[0]/10,p[1]/10]),L=hypot(b[0]-a[0],b[1]-a[1]);if(L<9)continue
 const m=[(a[0]+b[0])/2,(a[1]+b[1])/2],verde=datos[id][2].some(([q,p])=>q===1&&p.length>2&&dentro(p,m[0]*10,m[1]*10));if(!verde||celda(...m)!==id)continue
 const h=suerte(...m),e=min(1,26/L),A=[m[0]+(a[0]-m[0])*e,m[1]+(a[1]-m[1])*e],B=[m[0]+(b[0]-m[0])*e,m[1]+(b[1]-m[1])*e]
 if(h<.62){if(camino(A,B,.4)&&lejos(...m,16)&&cabe('parque',...m))gente.push([...A,...B].map(r1))}
 else{const u=-(b[1]-a[1])/L*1.6,v=(b[0]-a[0])/L*1.6,p=[m[0]+u,m[1]+v],q=[p[0]+(b[0]-a[0])/L*.9,p[1]+(b[1]-a[1])/L*.9];if(libre(...p)&&libre(...q)&&lejos(...p,16)&&cabe('parque',...p)&&cabe('parque',...q))gente.push([...p.map(r1),...q.map(r1),1],[...q.map(r1),...p.map(r1),1])}
}
function dentro(r,x,z){let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,e]=r[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)s=!s}return s}
await writeFile(salida,`// Generado por source/kennedyOriente/calles.mjs. No editar a mano. © colaboradores de OpenStreetMap (ODbL).
// Tramos de las calles comerciales: x0, z0, x1, z1 y medio ancho de la calzada.
export const ejes=${JSON.stringify(ejes)}
// Gente: con cuatro números camina de ida y vuelta; con cinco, está de pie mirando hacia el segundo punto.
export const gente=${JSON.stringify(gente)}
// Puestos ambulantes que acomoda vendedores.js.
export const puestos=${JSON.stringify(puestos)}
`)
console.log(frentes.length,'casas de comercio ·',enCalles,'personas en las calles ·',gente.length-enCalles,'en el estadio y los parques ·',puestos.length,'puestos');process.exit(0)
