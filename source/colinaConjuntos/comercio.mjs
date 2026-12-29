// Calles comerciales de Prado Veraniego, Canódromo, Ciudad Jardín, Las Villas y Victoria Norte: escribe dist/colinaComercioDatos.js con el
// trazo de las cuadras donde Catastro registra locales, y dist/colinaGente.js con la gente y los puestos de sus andenes y de los parques.
//   node source/colinaConjuntos/comercio.mjs (después de parques.mjs) && python3 source/colinaConjuntos/recetas.py      (método de source/bosaOccidente/comercio.mjs)
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {abrir,aTramo,que,celdaDe,azar,dentro} from './lugar.mjs'
const base=new URL('../../',import.meta.url).pathname,C=JSON.parse(readFileSync(base+'source/colinaConjuntos/celdas.json')),mias=new Set(C)
export const calles={cl129:'Calle 129',cr49:'Carrera 49',cr59:'Carrera 59',cl145:'Calle 145',cr46:'Carrera 46',cl131:'Calle 131',cr45a:'Carrera 45A'}
// Estas llevan sus locales aparte (diecinueve.py): aquí sólo se les pone la gente.
const aparte={cr19:'Avenida Carrera 19',cl140:'Calle 140'}
const CERCA=70,MINIMO=5,red=v=>Math.round(v*10)/10,J=JSON.stringify
const vias={},locales=[]
for(const id of C){
 const d=abrir(id);if(!d)continue
 for(const v of d.vias)if(!v.nivel)(vias[v.nombre]??=[]).push(v)
 const f=base+'source/casas/datos/'+id+'.json';if(!existsSync(f))continue
 const fichas=JSON.parse(readFileSync(f));for(const e of d.edificios)if(fichas[e.id]?.[4])locales.push([0,1].map(k=>e.p.reduce((s,p)=>s+p[k],0)/e.p.length))
}
const ejes={},anchos={},{locales:suLocal}=await import(base+'dist/colinaCedritosDatos.js'),conLocal=[]
for(const id of C)for(const e of abrir(id)?.edificios??[])if(suLocal[e.id])conLocal.push(e.p[0])
for(const [k,nombre] of Object.entries({...calles,...aparte})){
 const l=[];for(const v of vias[nombre]??[])for(let i=1;i<v.p.length;i++){const [a,b]=[v.p[i-1],v.p[i]],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/12)),q=t=>[a[0]+(b[0]-a[0])*t/n,a[1]+(b[1]-a[1])*t/n];for(let j=0;j<n;j++)l.push([q(j),q(j+1)])}
 const suyos=locales.filter(p=>l.some(([a,b])=>aTramo(p,a,b)<19))
 const van=l.filter(([a,b])=>{const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;return mias.has(celdaDe([x,z]))&&suyos.filter(p=>Math.hypot(p[0]-x,p[1]-z)<CERCA).length>=(k in aparte?0:MINIMO)&&(!(k in aparte)||conLocal.some(c=>Math.hypot(c[0]-x,c[1]-z)<80))})
 const junto=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<.6,lineas=[];let quedan=van.slice()
 while(quedan.length){const o=quedan.shift().slice();for(let s=true;s;){s=false;for(let i=0;i<quedan.length;i++){const [a,b]=quedan[i];if(junto(o.at(-1),a))o.push(b);else if(junto(o.at(-1),b))o.push(a);else if(junto(o[0],a))o.unshift(b);else if(junto(o[0],b))o.unshift(a);else continue;quedan.splice(i,1);s=true;break}}lineas.push(o)}
 ejes[k]=lineas.filter(o=>o.length>4).map(o=>{const r=[o[0]];for(let i=1;i<o.length-1;i++)if(aTramo(o[i],r.at(-1),o[i+1])>.08)r.push(o[i]);r.push(o.at(-1));return r.map(p=>p.map(red))})
 anchos[k]=(vias[nombre]??[]).map(v=>v.w).sort((a,b)=>a-b)[(vias[nombre]??[]).length>>1]
}
const arbol=([x,z],r)=>{const [i,j]=celdaDe([x,z]).split('_').map(Number);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const t of abrir((i+a)+'_'+(j+b))?.arboles??[])if(Math.hypot(t[0]-x,t[1]-z)<r)return true;return false}
const libre=(p,m=.5)=>{const q=que(p,m);return !q.has('via')&&!q.has('edificio')&&!q.has('ciclorruta')&&!arbol(p,.7)}
const recorrer=(o,paso,f,desde=0)=>{let s=desde;for(let i=1,l=0;i<o.length;i++){const [a,b]=[o[i-1],o[i]],h=Math.hypot(b[0]-a[0],b[1]-a[1]),u=(b[0]-a[0])/h,v=(b[1]-a[1])/h;while(s<l+h){f([a[0]+u*(s-l),a[1]+v*(s-l)],u,v,s);s+=paso}l+=h}}
const caminan=[],quietos=[],puestos=[],lejos=(l,p,r)=>l.every(q=>Math.hypot(q[0]-p[0],q[1]-p[1])>r)
for(const k in ejes)for(const o of ejes[k])for(const g of [1,-1]){
 const lado=(p,u,v,s,d)=>[p[0]+u*s-v*g*d,p[1]+v*s+u*g*d],w=anchos[k]
 recorrer(o,48,(p,u,v)=>{for(const d of [2.1,1.7,1.4,2.6]){const r=[0,4,8,12,16].map(t=>lado(p,u,v,t,w+d));if(r.every(q=>libre(q))&&lejos(caminan,r[0],14)){caminan.push([...r[0],...r[4]].map(red));break}}},g>0?6:27)
 recorrer(o,58,(p,u,v)=>{for(const d of [2.4,1.9,1.5]){const a=lado(p,u,v,0,w+d),b=lado(p,u,v,.95,w+d);if(libre(a)&&libre(b)&&lejos(quietos,a,14)){quietos.push([...a,...b].map(red),[...b,...a].map(red));break}}},g>0?33:12)
 recorrer(o,80,(p,u,v)=>{for(const d of [1.3,1.7]){const a=lado(p,u,v,0,w+d);if(libre(a,.4)&&lejos(puestos,a,30)){puestos.push(a.map(red));break}}},g>0?20:55)
}
// Parques: en el pasto, los senderos y las plazoletas, fuera de canchas y muebles (dist/colinaParquesDatos.js). [x, z, radio, pasean, charlan]
const {gente:sitios,canchas}=JSON.parse(readFileSync(base+'source/colinaConjuntos/gente.json')),{muebles}=await import(base+'dist/colinaParquesDatos.js')
const estorba=(x,z)=>muebles.some(([,a,b])=>Math.hypot(a-x,b-z)<2)||canchas.some(r=>dentro([x,z],r))
const enParque=p=>libre(p,.6)&&!que(p,.4).has('anden')&&!estorba(...p),pasean=[],charlan=[]
for(const [x,z,R,n,m] of sitios){
 let a=0,b=0;for(let i=0;i<900&&(a<n||b<m);i++){
  const t=azar(x+i*.37,1)*6.283,r=R*Math.sqrt(azar(z+i*.71,2)),p=[x+r*Math.cos(t),z+r*Math.sin(t)],g=azar(i+x,5)*6.283
  if(a<n){const q=[0,.25,.5,.75,1].map(k=>[p[0]+k*15*Math.cos(g),p[1]+k*15*Math.sin(g)]);if(q.every(enParque)&&lejos(pasean,p,7)&&lejos(charlan,p,3)){pasean.push([...q[0],...q[4]].map(red));a++;continue}}
  if(b<m){const q=[p[0]+.95*Math.cos(g),p[1]+.95*Math.sin(g)];if(enParque(p)&&enParque(q)&&lejos(charlan,p,7)&&lejos(pasean,p,3)){charlan.push([...p,...q].map(red),[...q,...p].map(red));b++}}
 }
 if(a<n||b<m)console.log('sitio con poco campo',x,z,a+'/'+n,b+'/'+m)
}
const TOPE=22,van={},cupo=(l,de)=>{const r=[];for(let i=0;i<l.length;i+=de){const c=celdaDe(l[i]);if(mias.has(c)&&(van[c]??0)+de<=TOPE){van[c]=(van[c]??0)+de;r.push(...l.slice(i,i+de))}}return r}
const P=cupo(pasean,1),H=cupo(charlan,2),W=cupo(caminan,1),Q=cupo(quietos,2)
writeFileSync(base+'dist/colinaComercioDatos.js',`// Lo escribe source/colinaConjuntos/comercio.mjs. Trazo de las calles: © colaboradores de OpenStreetMap (ODbL); locales: Catastro.
export const ejes=${J(Object.fromEntries(Object.entries(ejes).filter(([k])=>k in calles)))}
`)
writeFileSync(base+'dist/colinaGente.js',`// Lo escribe source/colinaConjuntos/comercio.mjs: gente de las calles comerciales y los parques alrededor de Colina Campestre. La mueve
// vendedores.js, con su tope de personas a la vez. Todos adultos.
const modelos=['hombre07','mujer14','oficina06','mujer05','hombre17','oficinaf04','mujer07','hombre20']
// Van y vuelven.
const caminan=${J([...W,...P])}
// Quieto en (x,z) mirando hacia (X,Z): parejas que conversan.
const quietos=${J([...Q,...H])}
export const genteColina=[...caminan.map((r,i)=>({x:r[0],z:r[1],a:0,modelo:modelos[i%8],ruta:r})),...quietos.map(([x,z,X,Z],i)=>({x,z,a:Math.atan2(X-x,Z-z),modelo:modelos[(i*3+1)%8]}))]
// Tinto, fruta y dulces: vendedores.js los acomoda en el andén más cercano.
export const puestosColina=${J(puestos)}.map(([x,z])=>({x,z,cat:'comercial'}))
`)
const celdas=new Set();for(const k in calles)for(const o of ejes[k])recorrer(o,4,(p,u,v)=>{for(const d of [-12,0,12])celdas.add(celdaDe([p[0]-v*d,p[1]+u*d]))})
writeFileSync(base+'source/colinaConjuntos/celdasComercio.json',J([...celdas].filter(c=>mias.has(c)).sort())+'\n')
for(const k in ejes)console.log(k,ejes[k].length,'tramos',Math.round(ejes[k].reduce((s,o)=>s+o.reduce((t,p,i)=>i?t+Math.hypot(p[0]-o[i-1][0],p[1]-o[i-1][1]):0,0),0)),'m, medio ancho',anchos[k])
console.log(W.length,'caminan',Q.length,'quietos',P.length,'pasean',H.length,'charlan',puestos.length,'puestos',celdas.size,'celdas')
