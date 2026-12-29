// Corre los patios de dist/kennedyParquesDatos.js hacia adentro donde pisaban una calzada. Va después de datos.py.
//   python3 source/kennedy/datos.py && node source/kennedy/ajustar.mjs
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
const D=new URL('../../dist/',import.meta.url),f=new URL('kennedyParquesDatos.js',D),datos=await import(f),{patios}=datos
const HOLGURA=1.9,{hypot,max,min,ceil}=Math,vias=[]
for(let i=-31;i<=-23;i++)for(let j=37;j<=53;j++){const c=new URL(`ciudad/urbana/${i}_${j}.bin`,D);if(existsSync(c))for(const v of JSON.parse(gunzipSync(readFileSync(c)))[0])for(let k=1;k<v[3].length;k++)vias.push([...v[3][k-1],...v[3][k]].map(q=>q/10).concat(v[0]/100))}
// Punto más cercano de cualquier calzada, con lo que falta para la holgura.
function falta([x,z]){let m=0,s=null;for(const [a,b,c,d,w] of vias){const u=c-a,v=d-b,t=max(0,min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1))),X=x-a-u*t,Z=z-b-v*t,l=hypot(X,Z),e=w+HOLGURA-l;if(e>m){m=e;s=[X/(l||1),Z/(l||1)]}}return s&&[m,s]}
const partir=r=>r.flatMap((a,i)=>{const b=r[(i+1)%r.length],n=ceil(hypot(a[0]-b[0],a[1]-b[1])/5)||1;return Array.from({length:n},(_,k)=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])})
const recto=(p,a,b)=>{const u=b[0]-a[0],v=b[1]-a[1],l=hypot(u,v);return l<.01?hypot(p[0]-a[0],p[1]-a[1]):Math.abs((p[0]-a[0])*v-(p[1]-a[1])*u)/l}
const simple=(l,e)=>{let m=0,k=0;for(let i=1;i<l.length-1;i++){const d=recto(l[i],l[0],l.at(-1));if(d>m){m=d;k=i}}return m<e?[l[0],l.at(-1)]:[...simple(l.slice(0,k+1),e).slice(0,-1),...simple(l.slice(k),e)]}
let corridos=0
const sale=patios.map(([t,r])=>{
 const centro=[0,1].map(k=>r.reduce((s,p)=>s+p[k],0)/r.length),p=partir(r).map(a=>{
  let q=[...a];for(let n=0;n<60;n++){const g=falta(q);if(!g)break
   // Alejarse de la vía, pero siempre hacia adentro del patio.
   let [e,[u,v]]=g;if(u*(centro[0]-q[0])+v*(centro[1]-q[1])<0){const l=hypot(centro[0]-q[0],centro[1]-q[1]);u=(centro[0]-q[0])/l;v=(centro[1]-q[1])/l;e=1}
   q=[q[0]+u*(e+.05),q[1]+v*(e+.05)]}
  if(hypot(q[0]-a[0],q[1]-a[1])>.1)corridos++
  return q})
 const h=p.length>>1;return [t,[...simple(p.slice(0,h+1),.35).slice(0,-1),...simple([...p.slice(h),p[0]],.35).slice(0,-1)].map(a=>a.map(v=>+v.toFixed(1)))]
})
// Los árboles que caen en una calzada o pegados a ella no se siembran.
const copas=['copasAlameda','copas','villaCopas','copasMacarena','copasPatios'].map(k=>[k,datos[k].filter(p=>(falta(p)?.[0]??0)<.9)])
let texto=readFileSync(f,'utf8');for(const [k,l] of copas)texto=texto.replace(new RegExp('export const '+k+'=.*\\n'),()=>'export const '+k+'='+JSON.stringify(l)+'\n')
writeFileSync(f,texto.replace(/export const patios=.*\n/,()=>'export const patios='+JSON.stringify(sale)+'\n'))
// Bloques de la Supermanzana 2 y de las células de Timiza: los predios de cuatro pisos o más dentro de esos patios.
const en=(x,z,r)=>{let d=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i][1]>z)!==(r[j][1]>z)&&x<(r[j][0]-r[i][0])*(z-r[i][1])/(r[j][1]-r[i][1])+r[i][0])d=!d;return d}
const verdes=sale.filter(p=>!p[0]).map(p=>p[1]),bloques={super2:[],timiza:[]}
for(let i=-31;i<=-23;i++)for(let j=37;j<=53;j++){const c=new URL(`ciudad/urbana/${i}_${j}.bin`,D);if(existsSync(c))for(const p of JSON.parse(gunzipSync(readFileSync(c)))[1])if(p[1]>=4){
 const r=p[3].map(q=>[q[0]/10,q[1]/10]),x=r.reduce((s,q)=>s+q[0],0)/r.length,z=r.reduce((s,q)=>s+q[1],0)/r.length,k=verdes.findIndex(v=>en(x,z,v)||r.filter(q=>en(...q,v)).length>r.length*.4);if(k===0)bloques.super2.push(p[0]);else if(k>0&&k<5)bloques.timiza.push(p[0])}}
texto=readFileSync(f,'utf8').replace(/export const bloques=.*\n/,'')+'export const bloques='+JSON.stringify(bloques)+'\n';writeFileSync(f,texto)
console.log('puntos corridos',corridos,'bloques',bloques.super2.length,bloques.timiza.length)
