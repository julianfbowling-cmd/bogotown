// Muros de contención de la ladera: donde el terreno sube de una vez detrás del andén y no hay casa, un muro bajo de concreto, con
// pintas a trechos, como los de la Diagonal 73C Sur. Escribe source/predios/cerramientos/tunjuelitoOccidente-contencion.json.
//   node source/tunjuelitoOccidente/contencion.mjs        después de escaleras.mjs y antes de cerramientos.mjs
import {readFileSync,writeFileSync} from 'node:fs'
import {leerCelda} from '../parques/comun.mjs'
globalThis.fetch=async r=>new Response(readFileSync(new URL(String(r).split('?')[0],new URL('../../dist/',import.meta.url))))
const {altura,cargarPagina}=await import('../../dist/relieve.js'),{sitios}=await import('../../dist/tunjuelitoOccidenteDatos.js'),{escaleras}=await import('../../dist/tunjuelitoOccidenteEscalerasDatos.js'),{celdasCasas}=await import('../../dist/casasIndice.js')
const {hypot,min,max,round,floor,ceil,abs}=Math,r1=v=>round(v*10)/10,mias=JSON.parse(readFileSync(new URL('celdas.json',import.meta.url))).filter(id=>/ladera/.test(celdasCasas.get(id)?.[1]))
const datos=new Map(),leer=id=>{if(!datos.has(id)){const d=leerCelda(id);datos.set(id,d&&{vias:d[0].filter(v=>!v[6]).map(v=>[v[0]/100,v[3].map(q=>[q[0]/10,q[1]/10])]),predios:d[1].map(p=>p[3].map(q=>[q[0]/10,q[1]/10])),sendas:d[2].filter(z=>z[0]>=6&&z[0]<=8).map(z=>z[1].map(q=>[q[0]/10,q[1]/10])),canchas:d[2].filter(z=>z[0]===4).map(z=>z[1].map(q=>[q[0]/10,q[1]/10]))})}return datos.get(id)}
const cerca=(x,z)=>[-1,0,1].flatMap(a=>[-1,0,1].map(b=>leer((floor((x+128)/256)+a)+'_'+(floor((z+243)/256)+b)))).filter(Boolean)
const seg=(x,z,a,b)=>{const u=b[0]-a[0],v=b[1]-a[1],t=max(0,min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)));return hypot(x-a[0]-u*t,z-a[1]-v*t)}
const dl=(l,x,z,cierra)=>{let m=99;for(let i=cierra?0:1;i<l.length;i++)m=min(m,seg(x,z,l[(i||l.length)-1],l[i]));return m}
const dentro=(r,x,z)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,d]=r[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)s=!s}return s}
const pasos=Object.values(escaleras).flat().map(([w,...q])=>[w,Array.from({length:q.length/2},(_,i)=>[q[2*i],q[2*i+1]])])
const libre=(x,z)=>cerca(x,z).every(d=>d.vias.every(([w,l])=>dl(l,x,z)>w+2.75)&&d.predios.every(p=>!dentro(p,x,z)&&dl(p,x,z,true)>1.6)&&d.sendas.every(l=>dl(l,x,z)>2.2)&&d.canchas.every(l=>!dentro(l,x,z)&&dl(l,x,z,true)>2))&&pasos.every(([w,l])=>dl(l,x,z)>w/2+1.3)&&sitios.every(s=>!dentro(s.lindero,x,z)&&dl(s.lindero,x,z,true)>1.5)
const tramos=[],hechos=[];let metros=0
for(const id of mias){
 const [i,j]=id.split('_').map(Number);for(const a of [-1,0,1])for(const b of [-1,0,1])await cargarPagina(i*256+a*150,j*256-115+b*150).catch(()=>{})
 for(const [w,l] of leer(id).vias)for(const g of [-1,1]){
  let q=[],altos=[];const cierra=()=>{
   if(q.length>2){const L=q.slice(1).reduce((s,p,k)=>s+hypot(p[0]-q[k][0],p[1]-q[k][1]),0);if(L>=9&&L<400&&q.every(p=>hechos.every(h=>hypot(h[0]-p[0],h[1]-p[1])>4))){
    const m=altos.reduce((s,v)=>s+v,0)/altos.length,k=tramos.length;hechos.push(...q);metros+=L
    // Se dejan los puntos justos: uno cada tres, y siempre las puntas.
    tramos.push({tipo:'muro-concreto',nombre:'contención',puntos:q.filter((_,n)=>n%3===0||n===q.length-1).map(p=>p.map(r1)),alto:+min(1.5,max(.8,.55+m*.28)).toFixed(1),color:['#b3aea2','#a9a79f','#bdb6a4','#9fa39c'][k%4],ligero:true,amplio:2,...(k%3===1?{grafiti:true}:{}),...(k%4===2?{maleza:true}:{}),dentro:dentroDe(q)})}}
   q=[];altos=[]}
  let lado;const dentroDe=p=>{const k=p.length>>1;return [r1(lado[k][0]),r1(lado[k][1])]}
  lado=[]
  for(let k=1;k<l.length;k++){const a=l[k-1],b=l[k],L=hypot(b[0]-a[0],b[1]-a[1]);if(L<.5)continue;const u=(b[0]-a[0])/L,v=(b[1]-a[1])/L
   for(let s=0;s<L;s+=2.4){
    const P=o=>[a[0]+u*s-v*g*o,a[1]+v*s+u*g*o],p=P(w+3.35),t=P(w+7.5),sube=altura(...t)-altura(...p)
    if(celdaDe(...p)!==id&&!mias.includes(celdaDe(...p))||sube<.95||!libre(...p)||cerca(...t).some(d=>d.predios.some(r=>dentro(r,...t))||d.vias.some(([W,m])=>dl(m,...t)<W+1))){cierra();lado=[];continue}
    if(q.length&&hypot(p[0]-q.at(-1)[0],p[1]-q.at(-1)[1])>4.5){cierra();lado=[]}
    q.push(p);altos.push(sube);lado.push(t)
   }}
  cierra();lado=[]
 }
}
function celdaDe(x,z){return floor((x+128)/256)+'_'+floor((z+243)/256)}
writeFileSync(new URL('../predios/cerramientos/tunjuelitoOccidente-contencion.json',import.meta.url),JSON.stringify({predio:'Muros de contención de la ladera',fuente:'Donde el relieve sube detrás del andén y no hay casa; el tipo de muro, mirado en la calle.',dentro:tramos[0].dentro,tramos,porterias:[]}))
console.log(tramos.length,'muros,',round(metros),'m')
