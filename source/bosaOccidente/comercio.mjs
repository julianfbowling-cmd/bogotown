// Calles comerciales de El Porvenir, El Recreo, Atalayas y alrededores: escribe dist/bosaOccidenteComercioDatos.js con el trazo de las
// cuadras donde Catastro registra locales y con la gente, los puestos y los bolardos de sus andenes.
//   node source/bosaOccidente/comercio.mjs        Se corre después de celdas.py y antes de recetas.py.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {abrir,aTramo,que,celdaDe,azar,dentro} from './lugar.mjs'
const base=new URL('../../',import.meta.url).pathname,C=JSON.parse(readFileSync(base+'source/bosaOccidente/celdas.json'))
export const calles={cr88c:'Carrera 88C',cl61a:'Calle 61A Sur',cl57:'Calle 57 Sur',cl51:'Calle 51 Sur',cl70:'Calle 70 Sur',cr98c:'Carrera 98C',cl80:'Calle 80 Sur',cr87:'Carrera 87'}
const CERCA=70,MINIMO=8,red=v=>Math.round(v*10)/10
const vias={},locales=[]
for(const id of C){
 const d=abrir(id);if(!d)continue
 for(const v of d.vias)if(!v.nivel)(vias[v.nombre]??=[]).push(v)
 const f=base+'source/casas/datos/'+id+'.json';if(!existsSync(f))continue
 const fichas=JSON.parse(readFileSync(f));for(const e of d.edificios)if(fichas[e.id]?.[4])locales.push([0,1].map(k=>e.p.reduce((s,p)=>s+p[k],0)/e.p.length))
}
const ejes={},anchos={}
for(const k in calles){
 // Cuadras cortadas cada 12 m como mucho; quedan las que tienen locales a los lados.
 const l=[];for(const v of vias[calles[k]]??[])for(let i=1;i<v.p.length;i++){const [a,b]=[v.p[i-1],v.p[i]],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/12)),q=t=>[a[0]+(b[0]-a[0])*t/n,a[1]+(b[1]-a[1])*t/n];for(let j=0;j<n;j++)l.push([q(j),q(j+1)])}
 const suyos=locales.filter(p=>l.some(([a,b])=>aTramo(p,a,b)<17))
 const van=l.filter(([a,b])=>{const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;return suyos.filter(p=>Math.hypot(p[0]-x,p[1]-z)<CERCA).length>=MINIMO})
 // Se empatan por las puntas en líneas largas.
 const junto=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<.6,lineas=[];let quedan=van.slice()
 while(quedan.length){const o=quedan.shift().slice();for(let s=true;s;){s=false;for(let i=0;i<quedan.length;i++){const [a,b]=quedan[i];if(junto(o.at(-1),a))o.push(b);else if(junto(o.at(-1),b))o.push(a);else if(junto(o[0],a))o.unshift(b);else if(junto(o[0],b))o.unshift(a);else continue;quedan.splice(i,1);s=true;break}}lineas.push(o)}
 ejes[k]=lineas.filter(o=>o.length>3).map(o=>{// sin puntos de sobra en las rectas
  const r=[o[0]];for(let i=1;i<o.length-1;i++)if(aTramo(o[i],r.at(-1),o[i+1])>.08)r.push(o[i]);r.push(o.at(-1));return r.map(p=>p.map(red))})
 anchos[k]=(vias[calles[k]]??[])[0]?.w??3.6
}
// ---------- Andenes: gente, puestos y bolardos ----------
const arbol=([x,z],r)=>{const [i,j]=celdaDe([x,z]).split('_').map(Number);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const t of abrir((i+a)+'_'+(j+b))?.arboles??[])if(Math.hypot(t[0]-x,t[1]-z)<r)return true;return false}
const libre=(p,m=.5)=>{const q=que(p,m);return !q.has('via')&&!q.has('edificio')&&!q.has('ciclorruta')&&!arbol(p,.7)}
const recorrer=(o,paso,f,desde=0)=>{let s=desde;for(let i=1,l=0;i<o.length;i++){const [a,b]=[o[i-1],o[i]],h=Math.hypot(b[0]-a[0],b[1]-a[1]),u=(b[0]-a[0])/h,v=(b[1]-a[1])/h;while(s<l+h){f([a[0]+u*(s-l),a[1]+v*(s-l)],u,v,s);s+=paso}l+=h}}
const caminan=[],quietos=[],puestos=[],bolardos=[],cuantos={},lejos=(l,p,r)=>l.every(q=>Math.hypot(q[0]-p[0],q[1]-p[1])>r)
for(const k in ejes)for(const o of ejes[k])for(const g of [1,-1]){
 const lado=(p,u,v,s,d)=>[p[0]+u*s-v*g*d,p[1]+v*s+u*g*d],w=anchos[k]
 recorrer(o,44,(p,u,v,s)=>{for(const d of [2.1,1.7,1.4,2.6]){const r=[0,4,8,12,16].map(t=>lado(p,u,v,t,w+d));if(r.every(q=>libre(q))&&lejos(caminan,r[0],14)){caminan.push([...r[0],...r[4]].map(red));break}}},g>0?6:27)
 recorrer(o,52,(p,u,v,s)=>{for(const d of [2.4,1.9,1.5]){const a=lado(p,u,v,0,w+d),b=lado(p,u,v,.95,w+d);if(libre(a)&&libre(b)&&lejos(quietos,a,14)){quietos.push([...a,...b].map(red),[...b,...a].map(red));break}}},g>0?33:12)
 recorrer(o,70,(p,u,v,s)=>{for(const d of [1.3,1.7]){const a=lado(p,u,v,0,w+d);if(libre(a,.4)&&lejos(puestos,a,30)){puestos.push(a.map(red));break}}},g>0?20:55)
 // Bolardos de los andenes anchos de la Calle 57 y de la Carrera 87, en el borde y con el paso de las esquinas libre.
 if(k==='cl57'||k==='cr87')recorrer(o,5.2,(p,u,v,s)=>{const a=lado(p,u,v,0,w+.62);if(libre(a,.3)&&libre(lado(p,u,v,0,w+2),.3)&&lejos(bolardos,a,2)&&azar(a[0],3)<.8)bolardos.push(a.map(red))},3)
}
// ---------- Plaza San Juan Diego y parques: en los senderos, el pasto y las plazoletas, fuera de canchas, pistas y muebles ----------
const {parques}=await import(base+'dist/bosaOccidenteDatos.js'),{parques:porvenir}=await import(base+'dist/bosaOccidenteParquesDatos.js').catch(()=>({parques:[]}))
const estorbos=[...parques,...porvenir].flatMap(q=>[q.pista?.cordon??q.pista?.fuera,...(q.canchas??[]).map(c=>c[1]),...(q.lomas??[])].filter(Boolean)),cosas=[...parques,...porvenir].flatMap(q=>[...(q.modulos??[]).map(m=>[m[0],m[1],4.6]),...['juegos','gym','bancas','postes','bici','cestas'].flatMap(k=>(q[k]??[]).map(m=>[m[0],m[1],1.7])),...(q.gradas??[]).flatMap(({p:[a,b]})=>[0,.25,.5,.75,1].map(t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,4]))])
const sitios=[[-12367,11938,26,8,6],[-12290,11995,20,3,3],[-12810,11708,62,5,4],[-11785,11640,45,5,4],[-11519,14365,70,5,4],[-11346,10651,48,6,4],[-11237,10727,34,6,5],[-11095,10844,62,6,4],[-11580,10784,48,4,3],[-11506,11333,40,4,3],[-11715,13435,60,5,4],[-12394,12551,40,4,3]]
const enParque=p=>libre(p,.6)&&!que(p,.4).has('anden')&&!estorbos.some(r=>dentro(p,r))&&!cosas.some(([x,z,r])=>Math.hypot(p[0]-x,p[1]-z)<r),pasean=[],charlan=[]
for(const [x,z,R,n,m] of sitios){
 let a=0,b=0;for(let i=0;i<900&&(a<n||b<m);i++){
  const t=azar(x+i*.37,1)*6.283,r=R*Math.sqrt(azar(z+i*.71,2)),p=[x+r*Math.cos(t),z+r*Math.sin(t)],g=azar(i+x,5)*6.283
  if(a<n){const q=[0,.25,.5,.75,1].map(k=>[p[0]+k*15*Math.cos(g),p[1]+k*15*Math.sin(g)]);if(q.every(enParque)&&lejos(pasean,p,7)&&lejos(charlan,p,3)){pasean.push([...q[0],...q[4]].map(red));a++;continue}}
  if(b<m){const q=[p[0]+.95*Math.cos(g),p[1]+.95*Math.sin(g)];if(enParque(p)&&enParque(q)&&lejos(charlan,p,7)&&lejos(pasean,p,3)){charlan.push([...p,...q].map(red),[...q,...p].map(red));b++}}
 }
 if(a<n||b<m)console.log('sitio con poco campo',x,z,a+'/'+n,b+'/'+m)
}
// Tope por celda: sobran los últimos de cada calle; los de la plaza y los parques van primero.
const TOPE=24,van={}
const cupo=(l,de)=>{const r=[];for(let i=0;i<l.length;i+=de){const c=celdaDe(l[i]);if((van[c]??0)+de<=TOPE){van[c]=(van[c]??0)+de;r.push(...l.slice(i,i+de))}}return r}
const paseanVan=cupo(pasean,1),charlanVan=cupo(charlan,2),caminanVan=cupo(caminan,1),quietosVan=cupo(quietos,2)
const J=JSON.stringify
writeFileSync(base+'dist/bosaOccidenteComercioDatos.js',`// Lo escribe source/bosaOccidente/comercio.mjs. Trazo de las calles: © colaboradores de OpenStreetMap (ODbL); locales: Catastro.
export const ejes=${J(ejes)}
// Van y vuelven por el andén.
export const caminan=${J(caminanVan)}
// Quieto en (x,z) mirando hacia (X,Z): parejas que conversan.
export const quietos=${J(quietosVan)}
// Lo mismo en la plaza San Juan Diego y en los parques.
export const pasean=${J(paseanVan)}
export const charlan=${J(charlanVan)}
export const puestos=${J(puestos)}
export const bolardos=${J(bolardos)}
`)
// Celdas que tocan estas calles: recetas.py les pone la receta con comercio.
const celdas=new Set();for(const k in ejes)for(const o of ejes[k])recorrer(o,4,(p,u,v)=>{for(const d of [-12,0,12])celdas.add(celdaDe([p[0]-v*d,p[1]+u*d]))})
writeFileSync(base+'source/bosaOccidente/celdasComercio.json',J([...celdas].filter(c=>C.includes(c)).sort())+'\n')
for(const k in ejes)console.log(k,ejes[k].length,'tramos',Math.round(ejes[k].reduce((s,o)=>s+o.reduce((t,p,i)=>i?t+Math.hypot(p[0]-o[i-1][0],p[1]-o[i-1][1]):0,0),0)),'m')
console.log(caminanVan.length,'caminan',quietosVan.length,'quietos',paseanVan.length,'pasean',charlanVan.length,'charlan',puestos.length,'puestos',bolardos.length,'bolardos',celdas.size,'celdas')
// ---------- Celdas de bosaOccidenteParques.js en dist/sedes.js ----------
{
 const nocache='?'+Date.now(),{parques:Q,alameda,canales}=await import(base+'dist/bosaOccidenteParquesDatos.js'+nocache),s=readFileSync(base+'dist/sedes.js','utf8'),m=r=>[0,1].map(k=>r.reduce((s,p)=>s+p[k],0)/r.length)
 const suelos=Q.flatMap(q=>[q.pista?.fuera,q.damero?.ring,...(q.pisos??[]).map(p=>p[0]),...(q.canchas??[]).map(c=>c[1]),...(q.lomas??[])].filter(Boolean))
 const c=new Set(['-44_55','-45_55',...Object.values(alameda).flatMap(o=>Object.keys(o)),...Q.map(q=>celdaDe(q.centro)),...suelos.flat().map(celdaDe),...suelos.map(m).map(celdaDe),...bolardos.map(celdaDe),...canales.flatMap(q=>q.p.slice(1).flatMap((b,i)=>[0,.25,.5,.75,1].map(t=>celdaDe([q.p[i][0]+(b[0]-q.p[i][0])*t,q.p[i][1]+(b[1]-q.p[i][1])*t]))))])
 const t=s.replace(/ \[enCeldas\('[^']*'\),\(\)=>import\('\.\/bosaOccidenteParques\.js'\)/,` [enCeldas('${[...c].sort().join(' ')}'),()=>import('./bosaOccidenteParques.js')`);if(t!==s)writeFileSync(base+'dist/sedes.js',t)
 console.log(c.size,'celdas con alameda, parques o bolardos')
}
