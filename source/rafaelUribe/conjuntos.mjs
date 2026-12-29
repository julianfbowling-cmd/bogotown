// Conjuntos y supermanzanas de Rafael Uribe Uribe que Catastro trae como un solo predio y salían como bodega: su estilo, su lindero, el
// patio de parqueo entre las hileras, los cupos, el prado, los árboles y la reja. Escribe dist/rafaelUribeConjuntosDatos.js y su cerramiento.
//   node source/rafaelUribe/conjuntos.mjs
import {readFileSync,writeFileSync} from 'node:fs'
import {abrir,aTramo,celdaDe,dentro,medio,area,azar} from './lugar.mjs'
const {hypot,round,min,max,floor,ceil,abs}=Math,r1=v=>round(v*10)/10
// estilo: predios, mirados uno por uno sobre la aérea.
//   mayor: casas de dos pisos en vueltas alrededor de patios (Villa Mayor) · rojo: hileras con teja roja (Villa Mayor y Nueva Villa Mayor)
//   verde, oscuro y gris: bloques de ladrillo de tres pisos, por el color de su cubierta
const estilos={
 mayor:[2215319070,2215323146,2215323148,2215323149,2215323159,2215323166,2215323167,2215323171,2215323181,2215323182,2215323183,2215323184,2214938125,2214938130,2214938150,2214938151,2214938152,2214942236,2214942241,2214942249,2214942261,2214942281,2215327234,2215327235,2215327247,2215327269,2215327276,2215327280,2215327281,2215327289],
 rojo:[2214946309,2214946310,2214946313,2214946329,2214946330,2214950602,2214950603,2214565390,2214565392,2214565393,2214565446,2214565453,2214565454,2214565455,2214565456,2214569668,2214569682,2214569683,2214569684,2214569685,2214573648,2214184532,2214184533,2214184534,2214184535,2214184536,2214184537,2214184538,2214184540,2214184541,2214184542,2214184544,2214188592,2214188627,2214188628,2214188629,2214188630,2215327295,2215327302,2215327304,2215327305,2215331428,2215331429,2215331430,2215331431],
 verde:[2217641960,2217641961,2217641962,2217641963,2217641964,2217641968,2217641654,2218673698,2218673699,2218673703,2218673704,2218673706,2218673707],
 oscuro:[2217641965,2217641966,2218313218,2218317312,2218317313,2218317314,2215736935,2215736936],
 gris:[2218669653,2218669654,2217960979]}
const mias=new Set(JSON.parse(readFileSync(new URL('celdas.json',import.meta.url)))),de=new Map(Object.entries(estilos).flatMap(([k,l])=>l.map(id=>[id,k])))
const bloques=new Map();for(const c of mias)for(const e of abrir(c)?.edificios??[])if(de.has(e.id))bloques.set(e.id,{...e,c,m:medio(e.p),estilo:de.get(e.id)})
for(const id of de.keys())if(!bloques.has(id))throw Error('no está el predio '+id)
const alrededor=(x,z,R)=>{const s=new Set();for(let a=x-R;a<=x+R+255;a+=128)for(let b=z-R;b<=z+R+255;b+=128)s.add(celdaDe([min(a,x+R),min(b,z+R)]));return [...s].map(abrir).filter(Boolean)}
const L=230 // lado de la malla de un metro
const sitios=[],tramos=[],porterias=[],hechos=new Set()
const {sitios:otros}=await import('../../dist/rafaelUribeDatos.js')
function contornos(S){ // S: función (i,j) → dentro. Devuelve anillos en metros de malla; los huecos salen con área negativa.
 const lados=new Map(),K=(i,j)=>i*1000+j,pon=(p,q)=>{const k=K(...p);(lados.get(k)??lados.set(k,[]).get(k)).push(q)}
 for(const [i,j] of S.lista){if(!S.en(i,j-1))pon([i,j],[i+1,j]);if(!S.en(i+1,j))pon([i+1,j],[i+1,j+1]);if(!S.en(i,j+1))pon([i+1,j+1],[i,j+1]);if(!S.en(i-1,j))pon([i,j+1],[i,j])}
 const r=[];while(lados.size){const ini=lados.keys().next().value,l=[[floor(ini/1000),ini%1000]];let k=ini;for(;;){const v=lados.get(k);if(!v)break;const q=v.pop();if(!v.length)lados.delete(k);k=K(...q);if(k===ini)break;l.push(q)}r.push(l)}
 return r
}
const recta=(q,tol)=>{const dp=l=>{if(l.length<3)return l;let m=0,n=0;for(let i=1;i<l.length-1;i++){const d=aTramo(l[i],l[0],l.at(-1));if(d>m){m=d;n=i}}return m<tol?[l[0],l.at(-1)]:[...dp(l.slice(0,n+1)).slice(0,-1),...dp(l.slice(n))]};let h=0,b=0;q.forEach((p,i)=>{const d=hypot(p[0]-q[0][0],p[1]-q[0][1]);if(d>b){b=d;h=i}});return [...dp(q.slice(0,h+1)).slice(0,-1),...dp([...q.slice(h),q[0]]).slice(0,-1)]}
for(const B of [...bloques.values()].sort((a,b)=>abs(area(b.p))-abs(area(a.p)))){
 if(hechos.has(B.id))continue
 const X=floor(B.m[0]-L/2),Z=floor(B.m[1]-L/2),D=alrededor(...B.m,L/2+10),N=()=>new Uint8Array(L*L),en=(i,j)=>i>=0&&j>=0&&i<L&&j<L
 const calle=N(),edif=N(),cerca=N(),propio=N(),zona=N(),andenes=N()
 const franja=(M,a,b,w)=>{for(let i=max(0,floor(min(a[0],b[0])-w-X));i<=min(L-1,ceil(max(a[0],b[0])+w-X));i++)for(let j=max(0,floor(min(a[1],b[1])-w-Z));j<=min(L-1,ceil(max(a[1],b[1])+w-Z));j++)if(aTramo([X+i+.5,Z+j+.5],a,b)<w)M[i*L+j]=1}
 const poli=(M,p)=>{const xs=p.map(q=>q[0]),zs=p.map(q=>q[1]);for(let i=max(0,floor(min(...xs)-X));i<=min(L-1,ceil(max(...xs)-X));i++)for(let j=max(0,floor(min(...zs)-Z));j<=min(L-1,ceil(max(...zs)-Z));j++)if(dentro([X+i+.5,Z+j+.5],p))M[i*L+j]=1}
 for(const d of D){
  for(const v of d.vias)if(!/servicio/i.test(v.nombre))for(let k=1;k<v.p.length;k++)franja(calle,v.p[k-1],v.p[k],v.w+3.5)
  for(const e of d.edificios){poli(edif,e.p);e.p.forEach((a,k)=>franja(cerca,a,e.p[(k+1)%e.p.length],1.2));if(de.get(e.id)===B.estilo&&!hechos.has(e.id)){e.p.forEach((a,k)=>franja(propio,a,e.p[(k+1)%e.p.length],B.estilo==='mayor'?17:13));poli(propio,e.p)}}
  for(const z of d.zonas)if(z.t>=6&&z.t<=8)for(let k=1;k<z.p.length;k++)franja(z.t===7?calle:zona,z.p[k-1],z.p[k],z.t===7?2.4:1.7)
  for(const p of d.andenes)for(let k=1;k<p.length;k++)franja(andenes,p[k-1],p[k],2.9)
  for(const z of d.zonas)if(z.p.length>3&&z.t<=5&&abs(area(z.p))>150)poli(zona,z.p)
 }
 for(const s of otros)if(s.lindero.some(p=>abs(p[0]-B.m[0])<L/2&&abs(p[1]-B.m[1])<L/2))poli(zona,s.lindero)
 const vale=(i,j)=>{const k=i*L+j;return !calle[k]&&(edif[k]||propio[k]&&!zona[k])}
 // Relleno desde el bloque.
 const R=N(),cola=[];B.p.forEach(p=>{const i=floor(p[0]+(B.m[0]-p[0])*.02-X),j=floor(p[1]+(B.m[1]-p[1])*.02-Z);for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)if(en(i+a,j+b)&&vale(i+a,j+b)&&!R[(i+a)*L+j+b]){R[(i+a)*L+j+b]=1;cola.push([i+a,j+b])}})
 while(cola.length){const [i,j]=cola.pop();for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const p=i+a,q=j+b;if(en(p,q)&&!R[p*L+q]&&vale(p,q)){R[p*L+q]=1;cola.push([p,q])}}}
 const suyos=[...bloques.values()].filter(b=>b.estilo===B.estilo&&!hechos.has(b.id)&&b.p.filter(p=>{const i=floor(p[0]+(b.m[0]-p[0])*.02-X),j=floor(p[1]+(b.m[1]-p[1])*.02-Z);return en(i,j)&&R[i*L+j]}).length>=b.p.length*.6)
 hechos.add(B.id);for(const b of suyos)hechos.add(b.id)
 // Patio: lo que admite un carro dando vuelta (apertura de tres metros); lo angosto queda en prado.
 const libre=N();for(let k=0;k<L*L;k++)libre[k]=R[k]&&!edif[k]&&!cerca[k]?1:0
 const disco=[];for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++)if(a*a+b*b<=9.5)disco.push([a,b])
 const patio=N();for(let i=3;i<L-3;i++)for(let j=3;j<L-3;j++)if(libre[i*L+j]&&disco.every(([a,b])=>libre[(i+a)*L+j+b]))for(const [a,b] of disco)patio[(i+a)*L+j+b]=1
 // En los conjuntos cerrados la franja de ocho metros contra la calle es antejardín, no parqueo.
 if(!['mayor','rojo'].includes(B.estilo)){const lejos=[];for(let a=-8;a<=8;a++)for(let b=-8;b<=8;b++)if(a*a+b*b<=64&&(a*a+b*b>40||a%3===0&&b%3===0))lejos.push([a,b]);for(let i=0;i<L;i++)for(let j=0;j<L;j++)if(patio[i*L+j]&&lejos.some(([a,b])=>en(i+a,j+b)&&calle[(i+a)*L+j+b]))patio[i*L+j]=0}
 const mia=(i,j)=>mias.has(celdaDe([X+i+.5,Z+j+.5])),lista=M=>{const l=[];for(let i=0;i<L;i++)for(let j=0;j<L;j++)if(M[i*L+j]&&mia(i,j))l.push([i,j]);return l}
 const anillo=l=>{const S=new Set(l.map(([i,j])=>i*L+j));return contornos({lista:l,en:(i,j)=>en(i,j)&&S.has(i*L+j)})},A=r=>r.reduce((s,[a,b],i)=>{const [c,d]=r[(i+1)%r.length];return s+a*d-c*b},0)/2,aM=r=>r.map(([a,b])=>[r1(X+a),r1(Z+b)])
 const borde=anillo(lista(R)).sort((a,b)=>abs(A(b))-abs(A(a)))[0];if(!borde)continue
 const lindero=recta(aM(borde),1.1),pisos=[]
 // El patio va en baldosas de 32 m alineadas con la celda, para que ningún contorno encierre un bloque.
 const baldosa=new Map();for(const [i,j] of lista(patio)){const x=X+i+.5,z=Z+j+.5,k=floor((x+128)/32)+'_'+floor((z+243)/32);(baldosa.get(k)??baldosa.set(k,[]).get(k)).push([i,j])}
 const parte=l=>{const r=anillo(l),hoy=r.filter(q=>abs(A(q))>12);if(hoy.some(q=>A(q)*A(hoy[0])<0)&&l.length>24){const v=l.map(p=>p[0]),w=l.map(p=>p[1]),e=max(...v)-min(...v)>=max(...w)-min(...w)?0:1,t=(max(...l.map(p=>p[e]))+min(...l.map(p=>p[e])))/2;return [...parte(l.filter(p=>p[e]<=t)),...parte(l.filter(p=>p[e]>t))]}return hoy}
 for(const l of baldosa.values())for(const r of parte(l)){const q=recta(aM(r),.8);if(q.length>2&&abs(area(q))>10)pisos.push(B.estilo==='mayor'||B.estilo==='rojo'?['cement',q,'#aba597']:['road',q,'#97989a'])}
 // Cupos en batería contra las fachadas largas que dan al patio, con su pasillo libre atrás.
 const bahias=[],usado=N(),cabe=(x,z,M=patio)=>{const i=floor(x-X),j=floor(z-Z);return en(i,j)&&M[i*L+j]};let cupos=0
 for(const d of D)for(const e of d.edificios)for(let k=0;k<e.p.length;k++){
  const [a,b]=[e.p[k],e.p[(k+1)%e.p.length]],l=hypot(b[0]-a[0],b[1]-a[1]);if(l<8||cupos>=64)continue
  const u=[(b[0]-a[0])/l,(b[1]-a[1])/l],g=dentro([(a[0]+b[0])/2+u[1]*.4,(a[1]+b[1])/2-u[0]*.4],e.p)?-1:1,n=[u[1]*g,-u[0]*g],P=(s,o)=>[a[0]+u[0]*s+n[0]*o,a[1]+u[1]*s+n[1]*o]
  let ini=null,fin=0;const cierra=()=>{if(ini!==null&&fin-ini>5.1){const p=P(ini,4.1),q=P(fin+.02,4.1);bahias.push([p.map(r1),q.map(r1)]);cupos+=floor((fin-ini)/2.6)}ini=null}
  for(let s=1;s+2.6<=l-.8;s+=2.6){
   const bien=[.2,1.3,2.4].every(t=>[1.7,3,4.4,6.4].every(o=>cabe(...P(s+t,o))&&!cabe(...P(s+t,o),usado))&&[7.8,9.2].every(o=>cabe(...P(s+t,o))&&!cabe(...P(s+t,o),usado)))&&mias.has(celdaDe(P(s+1.3,4.1)))
   if(!bien){cierra();continue}
   ini??=s;fin=s+2.6;for(let t=.2;t<2.6;t+=.6)for(let o=1.6;o<6.6;o+=.6){const [x,z]=P(s+t,o),i=floor(x-X),j=floor(z-Z);if(en(i,j))usado[i*L+j]=1}
  }
  cierra()
 }
 // Árboles en el prado angosto y en las esquinas.
 const arboles=[];for(const [i,j] of lista(libre))if(!patio[i*L+j]&&azar(X+i,Z+j)<.03&&arboles.length<26){const p=[X+i+.5,Z+j+.5];if([[2,0],[-2,0],[0,2],[0,-2]].every(([a,b])=>en(i+a,j+b)&&!edif[(i+a)*L+j+b]&&!calle[(i+a)*L+j+b])&&arboles.every(q=>hypot(q[0]-p[0],q[1]-p[1])>9))arboles.push([...p.map(r1),4+round(3*azar(p[0],3)),round(4*azar(p[1],5))])}
 const id='conjunto'+(sitios.length+1),calles=[]
 sitios.push({id,ligero:false,estilo:B.estilo,lindero,edificios:[],pisos,canchas:[],senderos:[],quita:[],puertas:[],bahias,anillos:[],arboles,calles})
 // Reja por el lindero donde hay calle al otro lado; en las casas que dan a la calle sólo se cierra la boca de cada patio.
 const cerrado=!['mayor','rojo'].includes(B.estilo),aire=cerrado?1.2:3.4,propios=tramos.length;let t=[]
 const junto=(x,z,r)=>{for(let a=-r;a<=r;a+=.8)for(let b=-r;b<=r;b+=.8)if(a*a+b*b<=r*r&&cabe(x+a,z+b,edif))return true;return false},daACalle=(x,z)=>[2,4,6].some(o=>[[o,0],[-o,0],[0,o],[0,-o]].some(([a,b])=>cabe(x+a,z+b,calle)||cabe(x+a,z+b,zona)||cabe(x+a,z+b,andenes)))
 const suelta=()=>{if(t.length>2){const r=[t[0]];for(let i=1;i<t.length-1;i++)if(aTramo(t[i],r.at(-1),t[i+1])>.35)r.push(t[i]);r.push(t.at(-1));const largo=r.slice(1).reduce((s,p,i)=>s+hypot(p[0]-r[i][0],p[1]-r[i][1]),0);if(largo>3)tramos.push({tipo:'reja-zocalo',alto:cerrado?2.4:2.2,color:B.estilo==='oscuro'?'#a5322c':'#d9dad6',zocalo:cerrado?'#9a5640':'#b9b4a8',altoZocalo:.5,amplio:true,ligero:true,dentro:B.m.map(r1),puntos:r.map(p=>p.map(r1)),largo,sitio:id})}t=[]}
 for(let i=0;i<lindero.length;i++){const a=lindero[i],b=lindero[(i+1)%lindero.length],n=max(1,ceil(hypot(b[0]-a[0],b[1]-a[1])));for(let k=0;k<=n;k++){const p=[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n];if(!junto(...p,aire)&&!cabe(...p,andenes)&&daACalle(...p)&&mias.has(celdaDe(p)))t.push(p);else suelta()}}
 suelta()
 // Un portón por patio: en cada boca que llega al asfalto; con caseta, el más ancho de los conjuntos cerrados.
 const bocas=tramos.slice(propios).map(q=>{let mejor=null,s=0;for(let i=1;i<q.puntos.length;i++){const [a,b]=[q.puntos[i-1],q.puntos[i]],l=hypot(b[0]-a[0],b[1]-a[1]);if(l>=6&&(!mejor||l>mejor[0])){const m=[(a[0]+b[0])/2,(a[1]+b[1])/2];let toca=false;let cerca=null;for(let r=1;r<(cerrado?15:9)&&!cerca;r+=.7)for(let g=0;g<6.3;g+=.3){const q=[m[0]+r*Math.cos(g),m[1]+r*Math.sin(g)];if(cabe(...q)&&[.3,.6,.9].every(t=>!cabe(m[0]+(q[0]-m[0])*t,m[1]+(q[1]-m[1])*t,edif))){cerca=[m[0]+(q[0]-m[0])*1.25,m[1]+(q[1]-m[1])*1.25];break}}toca=!!cerca;if(toca&&daACalle(...m))mejor=[l,m,cerca]}}return mejor}).filter(Boolean).sort((a,b)=>b[0]-a[0])
 for(const [k,[,m,q]] of bocas.slice(0,cerrado?2:6).entries()){if(cerrado)sitios.at(-1).senderos.push([4.6,'#97989a',[m.map(r1),q.map(r1)]]);porterias.push({x:r1(m[0]),z:r1(m[1]),ancho:4.6,tipo:'porton',color:B.estilo==='oscuro'?'#a5322c':'#6b6f70',...(cerrado&&!k?{caseta:true}:{})})}
}
for(const q of tramos){delete q.largo;delete q.sitio}
const J=JSON.stringify,porCelda={};for(const b of bloques.values())(porCelda[b.c]??={})[b.id]=b.estilo
// Las hileras de teja roja se ven de dos pisos desde la calle; Catastro cuenta el altillo como tercero.
const alturas={};for(const b of bloques.values())if(b.estilo==='rojo')(alturas[b.c]??={})[b.id]=[2,1]
writeFileSync(new URL('../../dist/rafaelUribeConjuntosDatos.js',import.meta.url),`// Lo escribe source/rafaelUribe/conjuntos.mjs. Huellas de Catastro; calzadas, © colaboradores de OpenStreetMap (ODbL); estilo, de la aérea.
export const bloques=${J(porCelda)}
export const alturas=${J(alturas)}
export const conjuntos=[
${sitios.map(s=>J(s)).join(',\n')}
]
`)
writeFileSync(new URL('../predios/cerramientos/rafaelUribe-conjuntos.json',import.meta.url),J({predio:'Conjuntos de Rafael Uribe Uribe',fuente:'Lindero calculado entre calzadas y casas; reja supuesta salvo la roja de la Calle 30 Sur',tramos,porterias})+'\n')
console.log(bloques.size+' bloques en '+sitios.length+' conjuntos',sitios.reduce((s,q)=>s+q.pisos.reduce((t,p)=>t+abs(area(p[1])),0),0).toFixed(0)+' m² de patio',sitios.reduce((s,q)=>s+q.bahias.reduce((t,[a,b])=>t+floor(hypot(b[0]-a[0],b[1]-a[1])/2.6),0),0)+' cupos',sitios.reduce((s,q)=>s+q.arboles.length,0)+' árboles',tramos.length+' tramos',porterias.length+' portones')
