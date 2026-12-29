// Lotes que salían en concreto liso y en la aérea son prado, monte o tierra: busca los puntos sin zona, vía ni edificio que se conectan
// con cada semilla y traza su contorno. Escribe dist/rafaelUribePrados.js, por celda.
//   node source/rafaelUribe/prados.mjs
import {writeFileSync,readFileSync} from 'node:fs'
import {abrir,aTramo,celdaDe,dentro} from './lugar.mjs'
const {sitios}=await import('../../dist/rafaelUribeDatos.js'),{max,min,hypot,round,floor}=Math,r1=v=>round(v*10)/10
const mias=new Set(JSON.parse(readFileSync(new URL('celdas.json',import.meta.url))))
// [x, z, radio, piso]: mirados uno por uno en la aérea.
const semillas=[[-701,14635,120,'pasto'],[72,14554,80,'pasto'],[-317,14602,70,'pasto'],[-226,14832,70,'pasto'],[-708,13099,60,'pasto'],[-747,14900,70,'pasto'],[-122,14854,110,'recebo'],[-2139,11904,50,'pasto'],[85,15033,60,'pasto'],[-351,13853,70,'pasto'],[-463,13867,60,'pasto'],[-2224,11483,60,'pasto'],[-413,14954,50,'pasto'],[-1093,14395,40,'pasto'],[-590,14875,40,'pasto'],[-426,14515,60,'pasto'],[-292,14092,70,'pasto'],[-763,14168,50,'pasto'],[-763,14246,50,'pasto'],[-2295,12455,60,'recebo'],[-779,14783,40,'pasto'],[-406,14839,45,'pasto'],[-504,14847,40,'pasto'],[-599,14812,45,'pasto']]
const D=(x,z)=>{const [i,j]=celdaDe([x,z]).split('_').map(Number),r=[];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const d=abrir((i+a)+'_'+(j+b));if(d)r.push(d)}return r}
const P=2,salida={};let total=0
const libre=(p,m)=>{for(const d of D(...p)){
 if(d.zonas.some(q=>q.p.length>3&&q.t<=5&&dentro(p,q.p)))return false
 if(d.vias.some(v=>v.p.slice(1).some((b,k)=>aTramo(p,v.p[k],b)<v.w+3.4+m)))return false
 if(d.edificios.some(e=>dentro(p,e.p)||e.p.some((a,k)=>aTramo(p,a,e.p[(k+1)%e.p.length])<.6+m)))return false}
 return !sitios.some(s=>dentro(p,s.lindero))}
for(const [x0,z0,R,piso] of semillas){
 // Relleno por cuadros de 2 m, sin salirse de la celda: cada celda lleva su pedazo.
 const L=new Map(),K=(i,j)=>i+','+j,i0=round(x0/P),j0=round(z0/P);let cola=[];for(let r=0;r<14&&!cola.length;r++)for(let a=-r;a<=r&&!cola.length;a++)for(let b=-r;b<=r;b++)if(libre([(i0+a)*P,(j0+b)*P],1.5)){cola=[[i0+a,j0+b]];break}
 if(!cola.length){console.log('sin campo',x0,z0);continue}
 L.set(K(...cola[0]),cola[0]);while(cola.length){const [i,j]=cola.pop();for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const q=[i+a,j+b],k=K(...q);if(L.has(k)||hypot(q[0]*P-x0,q[1]*P-z0)>R)continue;if(!libre([q[0]*P,q[1]*P],.4))continue;L.set(k,q);cola.push(q)}}
 for(const c of new Set([...L.values()].map(q=>celdaDe([q[0]*P,q[1]*P])))){
  if(!mias.has(c))continue
  const S=new Set([...L].filter(([,q])=>celdaDe([q[0]*P,q[1]*P])===c).map(e=>e[0])),lados=new Map()
  // Lados del borde, con el cuadro a la derecha; se encadenan por sus puntas.
  for(const k of S){const [i,j]=k.split(',').map(Number);for(const [a,b,p,q] of [[0,-1,[i,j],[i+1,j]],[1,0,[i+1,j],[i+1,j+1]],[0,1,[i+1,j+1],[i,j+1]],[-1,0,[i,j+1],[i,j]]])if(!S.has(K(i+a,j+b))){const e=p.join();(lados.get(e)??lados.set(e,[]).get(e)).push(q)}}
  while(lados.size){
   const ini=lados.keys().next().value,r=[ini.split(',').map(Number)];let k=ini;for(;;){const l=lados.get(k);if(!l)break;const q=l.pop();if(!l.length)lados.delete(k);k=q.join();if(k===ini)break;r.push(q)}
   const A=r.reduce((s,[a,b],i)=>{const [e,f]=r[(i+1)%r.length];return s+a*f-e*b},0)/2*P*P;if(A<60)continue
   // Simplifica: quita puntos que quedan a menos de 1,3 m de la cuerda.
   const q=r.map(([a,b])=>[(a-.5)*P,(b-.5)*P]),dp=l=>{if(l.length<3)return l;let m=0,n=0;for(let i=1;i<l.length-1;i++){const d=aTramo(l[i],l[0],l.at(-1));if(d>m){m=d;n=i}}return m<1.3?[l[0],l.at(-1)]:[...dp(l.slice(0,n+1)).slice(0,-1),...dp(l.slice(n))]},h=q.length>>1,s=[...dp(q.slice(0,h+1)).slice(0,-1),...dp([...q.slice(h),q[0]]).slice(0,-1)]
   if(s.length>3){(salida[c]??=[]).push([piso,s.map(p=>p.map(r1))]);total+=A}
  }
 }
}
writeFileSync(new URL('../../dist/rafaelUribePrados.js',import.meta.url),'// Lo escribe source/rafaelUribe/prados.mjs: lotes de prado, monte o tierra que salían en concreto. Por celda: [piso, contorno].\nexport const pradosUribe={\n'+Object.entries(salida).map(([c,l])=>JSON.stringify(c)+':'+JSON.stringify(l)).join(',\n')+'\n}\n')
console.log(Object.keys(salida).length+' celdas',Object.values(salida).flat().length+' lotes',round(total)+' m²')
