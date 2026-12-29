// Trazo de las calles de comercio del sur de Usme: las cuadras donde Catastro registra locales a los lados. Escribe dist/usmeSurEjes.js y
// deja en dist/sedes.js las celdas que cargan las vitrinas de oficio.
//   node source/usmeSur/comercio.mjs        Se corre antes de datos.mjs, que pone la gente y los puestos.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {celdasZona} from '../../dist/usmeSurCeldas.js'
const B=new URL('../../',import.meta.url),{hypot,max,min,ceil,floor,round}=Math,red=v=>round(v*10)/10
const calles={k6e:['Carrera 6 Este',15],c91:['Calle 91 Sur',15],ac14:['Avenida Carrera 14',22],k9a:['Carrera 9A',15],c81:['Calle 81 Sur',15],k13:['Carrera 13',15],c93:['Calle 93 Sur',15],k14l:['Carrera 14L',15]}
const CERCA=60,MINIMO=7,vias={},locales=[]
for(const id of celdasZona){
 const a=new URL('dist/ciudad/urbana/'+id+'.bin',B);if(!existsSync(a))continue
 const d=JSON.parse(gunzipSync(readFileSync(a))),f=new URL('source/casas/datos/'+id+'.json',B),F=existsSync(f)?JSON.parse(readFileSync(f)):{}
 for(const v of d[0])if(!v[6])(vias[v[2]]??=[]).push(v[3].map(p=>p.map(q=>q/10)))
 for(const e of d[1])if(F[e[0]]?.[4])locales.push([0,1].map(k=>e[3].reduce((s,p)=>s+p[k],0)/e[3].length/10))
}
const aTramo=([x,z],[a,b],[c,d])=>{const u=c-a,v=d-b,t=max(0,min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));return hypot(x-a-u*t,z-b-v*t)},ejes={}
for(const [k,[nombre,ancho]] of Object.entries(calles)){
 // Cuadras cortadas cada 12 m como mucho; quedan las que tienen locales a los lados.
 const l=[];for(const p of vias[nombre]??[])for(let i=1;i<p.length;i++){const [a,b]=[p[i-1],p[i]],n=max(1,ceil(hypot(b[0]-a[0],b[1]-a[1])/12)),q=t=>[a[0]+(b[0]-a[0])*t/n,a[1]+(b[1]-a[1])*t/n];for(let j=0;j<n;j++)if(hypot(q(j)[0]-q(j+1)[0],q(j)[1]-q(j+1)[1])>.05)l.push([q(j),q(j+1)])}
 const suyos=locales.filter(p=>l.some(([a,b])=>aTramo(p,a,b)<ancho+4)),van=l.filter(([a,b])=>suyos.filter(p=>hypot(p[0]-(a[0]+b[0])/2,p[1]-(a[1]+b[1])/2)<CERCA).length>=MINIMO)
 // Se empatan por las puntas en líneas largas.
 const junto=(p,q)=>hypot(p[0]-q[0],p[1]-q[1])<.6,lineas=[],quedan=van.slice()
 while(quedan.length){const o=quedan.shift().slice();for(let s=true;s;){s=false;for(let i=0;i<quedan.length;i++){const [a,b]=quedan[i];if(junto(o.at(-1),a))o.push(b);else if(junto(o.at(-1),b))o.push(a);else if(junto(o[0],a))o.unshift(b);else if(junto(o[0],b))o.unshift(a);else continue;quedan.splice(i,1);s=true;break}}lineas.push(o)}
 ejes[k]=lineas.filter(o=>o.length>3).map(o=>{const r=[o[0]];for(let i=1;i<o.length-1;i++)if(aTramo(o[i],r.at(-1),o[i+1])>.08)r.push(o[i]);r.push(o.at(-1));return r.map(p=>p.map(red))})
 console.log(k,nombre,ejes[k].length,'tramos',round(ejes[k].reduce((s,o)=>s+o.reduce((t,p,i)=>i?t+hypot(p[0]-o[i-1][0],p[1]-o[i-1][1]):0,0),0)),'m')
}
writeFileSync(new URL('dist/usmeSurEjes.js',B),`// Lo escribe source/usmeSur/comercio.mjs. Trazo de las calles: © colaboradores de OpenStreetMap (ODbL); locales: Catastro.\nexport const ejes=${JSON.stringify(ejes)}\n`)
const zona=new Set(celdasZona),c=new Set();for(const k in ejes)for(const o of ejes[k])for(let i=1;i<o.length;i++){const [a,b]=[o[i-1],o[i]],L=hypot(b[0]-a[0],b[1]-a[1])||1,u=(b[0]-a[0])/L,v=(b[1]-a[1])/L;for(let s=0;s<=L;s+=4)for(const d of [-20,0,20]){const id=floor((a[0]+u*s-v*d+128)/256)+'_'+floor((a[1]+v*s+u*d+243)/256);if(zona.has(id))c.add(id)}}
const p=new URL('dist/sedes.js',B),s=readFileSync(p,'utf8'),t=s.replace(/enCeldas\('[^']*'\),\(\)=>import\('\.\/usmeSurVitrinas\.js'\)/,`enCeldas('${[...c].sort().join(' ')}'),()=>import('./usmeSurVitrinas.js')`)
if(t!==s)writeFileSync(p,t);console.log(c.size,'celdas con vitrinas')
