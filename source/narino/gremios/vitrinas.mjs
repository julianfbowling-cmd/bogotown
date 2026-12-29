// Vitrinas y dibujos de oficio que faltaban para el Restrepo, el Policarpa y la Primero de Mayo: estantes de zapatos, pieles colgadas,
// telas en rollo, cortinas, botones, bares, salas, colchones, motos, cascos y gafas. Todo es dibujo propio, en caras planas pegadas a la
// fachada; dibujar.mjs las pasa a la lámina carpinteria-gremios.webp.
import {dibujos} from './trazos.mjs'
const {max,min,floor,round,cos,sin,PI}=Math,L4=[0,0,0,1,1,1,1,0]
export const azar=(a,k)=>{const h=Math.imul(a^k*7919,0x9e3779b1)>>>0;return ((Math.imul(h^h>>>15,0x85ebca6b)^h>>>13)>>>0)/4294967296}
const giro=p=>p.reduce((s,[a,b],i)=>{const [c,d]=p[(i+1)%p.length];return s+a*d-b*c},0)
const bola=(x,y,r,s=r,n=8)=>Array.from({length:n},(_,i)=>[x+cos(i/n*2*PI)*r,y+sin(i/n*2*PI)*s]),rect=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]]
const abanico=p=>{const r=[];for(let j=1;j<p.length-1;j+=2)r.push([p[0],p[j],p[j+1],...p[j+2]?[p[j+2]]:[]]);return r}
// ---------- Dibujos del tablero, en un cuadro de 1 x 1: 0 color del detalle, 1 el de la letra, 2 el del fondo ----------
const nuevos={
 zapato:[[[[0,.18],[.98,.18],[1,.32],[0,.32]],1],[[[.02,.34],[.98,.34],[.94,.48],[.6,.6],[.02,.62]],0],[[[.02,.6],[.46,.6],[.4,.86],[.04,.86]],0],[[[.42,.6],[.56,.56],[.6,.62],[.46,.68]],2]],
 suela:[[[[.3,.04],[.52,.0],[.66,.16],[.62,.44],[.36,.46],[.22,.24]],0],[[[.34,.5],[.64,.48],[.8,.72],[.72,.96],[.46,1],[.3,.8]],0],[bola(.52,.76,.12),1]],
 piel:[[[[.08,.94],[.3,.82],[.7,.82],[.92,.94],[.84,.6],[.92,.2],[.68,.28],[.5,.04],[.32,.28],[.08,.2],[.16,.6]],0]],
 rollo:[[rect(.12,.1,.34,.9),0],[rect(.4,.1,.62,.9),1],[rect(.68,.1,.9,.9),0],[bola(.23,.9,.11,.07),2],[bola(.51,.9,.11,.07),2],[bola(.79,.9,.11,.07),2]],
 boton:[[bola(.5,.5,.48,.48,12),0],[bola(.36,.62,.08),2],[bola(.64,.62,.08),2],[bola(.36,.36,.08),2],[bola(.64,.36,.08),2]],
 jarra:[[rect(.14,.04,.66,.74),0],[rect(.66,.2,.92,.3),0],[rect(.66,.54,.92,.64),0],[rect(.82,.2,.92,.64),0],[bola(.26,.82,.16,.14),1],[bola(.44,.88,.17,.13),1],[bola(.6,.8,.14,.13),1]],
 sofa:[[rect(.14,.4,.86,.84),1],[rect(.0,.16,.18,.6),0],[rect(.82,.16,1,.6),0],[rect(.14,.18,.86,.44),0],[rect(.06,.06,.14,.16),1],[rect(.86,.06,.94,.16),1]],
 moto:[[bola(.18,.28,.18,.24,10),1],[bola(.82,.28,.18,.24,10),1],[bola(.18,.28,.08,.11),2],[bola(.82,.28,.08,.11),2],[[[.2,.3],[.46,.3],[.62,.62],[.24,.62]],0],[[[.06,.62],[.42,.62],[.4,.74],[.04,.72]],1],[[[.7,.94],[.62,.94],[.76,.3],[.84,.3]],1],[[[.44,.6],[.7,.62],[.66,.8],[.48,.78]],0]],
 gafas:[[bola(.24,.46,.24,.26,12),1],[bola(.76,.46,.24,.26,12),1],[bola(.24,.46,.17,.19,12),0],[bola(.76,.46,.17,.19,12),0],[rect(.42,.46,.58,.56),1]]
}
for(const k in nuevos)dibujos[k]??=nuevos[k].flatMap(([p,t],i)=>abanico(giro(p)<0?p.slice().reverse():p).map(q=>[q,t,i]))
// ---------- Lápiz: s a lo largo de la fachada, y sobre el andén, capa hacia afuera ----------
const colores=new Map()
function lapiz({b,P,col,n,poner},s,y,o,w,H,id){
 const c=h=>{let v=colores.get(h);if(!v)colores.set(h,v=col(h));return v},s0=s-w/2,s1=s+w/2,z=k=>o+.012+k*.009
 const r=(a,e,l,t,h,k=0,m='solid')=>b.face(m,[P(a,l,z(k)),P(a,t,z(k)),P(e,t,z(k)),P(e,l,z(k))],c(h),m==='solid'?undefined:L4)
 const p=(q,h,k=0)=>{for(const f of abanico(giro(q)>0?q.slice().reverse():q))b.face('solid',f.map(([u,v])=>P(u,v,z(k))),c(h))}
 const ovalo=(u,v,a,e,h,k=0,N=8)=>p(bola(u,v,a,e,N),h,k)
 return {r,p,ovalo,s0,s1,w,y,H,n,id,poner,o:z(1),g:floor(azar(id,71)*97)}
}
// Fondo del local, techo con luz, marco y cortina recogida.
const cuarto=(k,fondo,piso='#8a8276',luz='#fff2d2')=>{
 const {s0,s1,y,H}=k;k.r(s0,s1,y,y+H,fondo);if(k.n<2)return
 k.p([[s0,y],[s1,y],[s1-.22,y+.34],[s0+.22,y+.34]],piso,.3);k.r(s0+.2,s1-.2,y+H-.24,y+H-.18,luz,.4,'warm')
}
const marco=(k,c='#a9adad')=>{if(k.n<2)return;const {s0,s1,y,H}=k;k.r(s0,s1,y+H-.13,y+H,c,3.4);k.r(s0,s0+.05,y,y+H,c,3.4);k.r(s1-.05,s1,y,y+H,c,3.4)}
const CUERO=['#8a5230','#5a3423','#b27a45','#2b2624','#c49a66','#6f2f28'],TELA=['#c23b4a','#2f6fae','#e2b23c','#3f8f62','#7b4a96','#e07a3a','#e9e4d6','#2b2f45','#d86a92','#56a7ae','#a8c65a','#7a2a35']
const hacer=f=>(c,s,y,o,w,H,id)=>f(lapiz(c,s,y,o,w,H,id))
function zapato(k,s,y,e,c,capa,lado){// uno solo, de perfil: suela, empeine y talón
 k.r(s-e,s+e,y,y+e*.24,'#e4ddd0',capa);k.p([[s-e*lado,y+e*.24],[s+e*lado,y+e*.24],[s+e*.86*lado,y+e*.62],[s+e*.1*lado,y+e*.9],[s-e*.1*lado,y+e*1.3],[s-e*.96*lado,y+e*1.3]],c,capa)}
export const propias={
 calzado:hacer(k=>{
  const {s0,s1,s,w,y,H,g}=k,claro=g%3===1,m=(s0+s1)/2;cuarto(k,claro?'#e7dfd0':g%3?'#3a302b':'#2a2c30')
  if(k.n<2){for(let j=0;j<3;j++)k.r(s0+.15,s1-.15,y+.6+j*.45,y+.78+j*.45,CUERO[(j+g)%6],.5);return}
  if(g%3===0){// pared llena, del estante al piso
   k.poner('ca_zapatos',m-w*.235,y+.24,k.o,w*.45,H-.6);k.poner('ca_zapatos',m+w*.235,y+.24,k.o,w*.45,H-.6);k.r(m-.03,m+.03,y+.2,y+H-.3,'#d8d2c4',1.4)
  }else for(let j=0;j<4;j++){// repisas con pares grandes
   const h=y+.52+j*.4;k.r(s0+.12,s1-.12,h-.035,h,claro?'#b98f5e':'#d8d2c4',.8);const q=floor((w-.3)/.36);for(let i=0;i<q;i++)zapato(k,s0+.33+i*(w-.66)/max(1,q-1),h,.135,claro?CUERO[(i*2+j+g)%6]:['#e8e6e0','#c2413c','#2f5f9c','#d8b23f','#2b2624','#7a8a4a'][(i+j*2+g)%6],1.2,(j+g)%2?1:-1)
  }
  k.r(s0+.1,s0+w*.38,y,y+.44,claro?'#8a6a48':'#6d6a66',2);k.r(s0+.06,s0+w*.4,y+.44,y+.5,'#d9d4c8',2.2);marco(k)}),
 insumos:hacer(k=>{const {s0,s1,w,y,g}=k;cuarto(k,'#4b433b');const n=k.n<2?3:floor(w/.3)
  for(let j=0;j<3;j++){const h=y+.72+j*.44;k.r(s0+.1,s1-.1,h-.04,h,'#a98a62',.6);for(let i=0;i<n;i++){const e=s0+.26+i*(w-.52)/(n-1);if(j===1&&k.n===2){k.p([[e-.05,h],[e+.05,h],[e+.07,h+.12],[e+.03,h+.18],[e+.06,h+.32],[e-.05,h+.32],[e-.04,h+.18],[e-.07,h+.12]],['#d9b98a','#b98f5e'][(i+g)%2],1)}else k.r(e-.11,e+.11,h,h+.24+((i*3+j)%3)*.03,['#c9402f','#d8b23f','#2f5f9c','#e4e0d4','#3f7a55'][(i*2+j+g)%5],1)}}
  for(let i=0;i<n;i++)k.r(s0+.1+i*(w-.2)/n,s0+.06+(i+1)*(w-.2)/n,y+.04,y+.5,CUERO[(i+g)%6],1.6);marco(k)}),
 cueros:hacer(k=>{const {s0,s1,w,y,H,g}=k,n=max(3,round(w/.52)),e=(w-.2)/n;cuarto(k,'#3b332c');k.r(s0+.06,s1-.06,y+H-.3,y+H-.26,'#9b9d9d',.6)
  for(let i=0;i<n;i++){const s=s0+.1+(i+.5)*e,a=e*.44,t=CUERO[(i*2+g)%6],h=y+H-.28;if((i+g)%3===2&&k.n===2){for(const v of [0,.62]){k.r(s-a*.8,s+a*.8,h-.62-v,h-.22-v,t,1);k.r(s-a*.8,s+a*.8,h-.38-v,h-.22-v,CUERO[(i*2+g+1)%6],1.3);k.p([[s-a*.5,h-.22-v],[s-a*.4,h-.22-v],[s+.02,h-.02-v],[s-.02,h-.02-v]],t,1);k.p([[s+a*.4,h-.22-v],[s+a*.5,h-.22-v],[s+.02,h-.02-v],[s-.02,h-.02-v]],t,1)}}
   else k.p([[s-a,h],[s+a,h],[s+a*.78,h-.4],[s+a,h-.95],[s+a*.4,h-1.22],[s-a*.3,h-1.26],[s-a*.95,h-1],[s-a*.76,h-.4]],t,1)}
  if(k.n===2)for(let i=0,m=floor(w/.27);i<m;i++)for(const j of [0,1])if(j===0||i<m-1){const x=s0+.18+i*(w-.36)/(m-1)+j*.13;k.ovalo(x,y+.16+j*.22,.125,.125,CUERO[(i+j*3+g+1)%6],1.7+j*.2);k.ovalo(x,y+.16+j*.22,.04,.04,'#e4d6bc',2.1+j*.2,6)}marco(k)}),
 telas:hacer(k=>{const {s0,s1,w,y,H,g}=k,n=k.n<2?5:floor((w-.1)/.21);cuarto(k,'#d9d3c6')
  // Rollos de pie, cada uno con su sombra y su boca; arriba, los acostados.
  for(let i=0;i<n;i++){const a=s0+.06+i*(w-.12)/n,e=a+(w-.12)/n-.015,t=TELA[(i*5+g+floor(i/4))%12],h=H*(.6+azar(k.id,90+i)*.16);k.r(a,e,y+.08,y+h,t,1);if(k.n===2){k.r(e-(e-a)*.3,e,y+.08,y+h,'#2a2630',1.05);k.r(e-(e-a)*.24,e,y+.08,y+h,t,1.12);k.ovalo((a+e)/2,y+h,(e-a)/2,.045,'#efe8d8',1.25,6)}}
  if(k.n===2){for(let i=0,m=floor(w/.3);i<m;i++){const s=s0+.2+i*(w-.4)/(m-1);k.ovalo(s,y+H-.36,.12,.12,TELA[(i*7+g+3)%12],1.4);k.ovalo(s,y+H-.36,.035,.035,'#efe8d8',1.7,6)}
   k.r(s0+.2,s0+w*.58,y,y+.62,'#9a7650',2.2);for(let i=0;i<4;i++)k.r(s0+.26+i*(w*.38-.12)/4,s0+.2+(i+1)*(w*.38-.12)/4,y+.62,y+.72+(i*3+g)%3*.05,TELA[(i*3+g+5)%12],2.3)}marco(k)}),
 cortinas:hacer(k=>{const {s0,s1,w,y,H,g}=k,n=k.n<2?3:4,e=(w-.16)/n;cuarto(k,'#efe9dc');k.r(s0+.05,s1-.05,y+H-.32,y+H-.27,'#a9853f',1)
  for(let i=0;i<n;i++){const a=s0+.08+i*e,t=TELA[(i*4+g)%12],h=y+H-.3;k.p([[a+.02,h],[a+e-.02,h],[a+e*.66,y+.95],[a+e*.9,y+.12],[a+.04,y+.12],[a+.02,y+.95]],t,1.1);if(k.n===2){for(const f of [.2,.42])k.r(a+e*f,a+e*f+.02,y+.14,h-.02,'#2c2830',1.2);k.r(a+e*.02,a+e*.66,y+.9,y+.99,'#d9b45a',1.4)}}marco(k)}),
 merceria:hacer(k=>{const {s0,s1,w,y,g}=k;cuarto(k,'#6d6158');const n=k.n<2?5:floor(w/.2)
  for(let j=0;j<(k.n<2?3:5);j++){const h=y+.72+j*.27;k.r(s0+.1,s1-.1,h-.03,h,'#e6e0d2',.7);for(let i=0;i<n;i++){const a=s0+.13+i*(w-.26)/n;k.r(a,a+(w-.26)/n-.035,h+.01,h+.2,TELA[(i*3+j*5+g)%12],1)}}
  k.r(s0+.06,s1-.06,y,y+.5,'#d8d2c4',1.8);k.r(s0+.06,s1-.06,y+.5,y+.66,'#9cb8c2',1.8);if(k.n===2)for(let i=0;i<n;i++)k.ovalo(s0+.2+i*(w-.4)/(n-1),y+.57,.045,.045,TELA[(i*5+g)%12],2,6);marco(k)}),
 bar:hacer(k=>{const {s0,s1,w,y,H,g}=k,neon=['#ff5c8a','#5ad1e8','#ffc24a','#8cf08a'][g%4];cuarto(k,g%2?'#2b1f22':'#1f2228','#3a322e',neon)
  k.r(s0+.24,s1-.24,y+1,y+1.92,'#4a3226',.6);if(k.n<2){k.r(s0+.3,s1-.3,y+1.4,y+1.46,neon,.9,'warm');return}
  for(const h of [1.1,1.5]){k.r(s0+.26,s1-.26,y+h-.03,y+h,neon,.9,'warm');for(let i=0,m=floor((w-.6)/.13);i<m;i++){const s=s0+.34+i*.13,t=['#6f3a1c','#3f6a3a','#d9b45a','#a83a34','#dfe4e2'][(i*3+g+round(h*5))%5];k.r(s-.032,s+.032,y+h,y+h+.2,t,1.1);k.r(s-.013,s+.013,y+h+.2,y+h+.29,t,1.1)}}
  k.r(s0+.12,s1-.5,y,y+.86,g%2?'#6b4128':'#55392b',1.7);k.r(s0+.06,s1-.44,y+.86,y+.93,'#c79a5a',1.9)
  for(let i=0;i<3;i++){const s=s0+.42+i*(w-1.1)/2.4;k.r(s-.015,s+.015,y+.06,y+.58,'#b9bcbd',2.4);k.r(s-.14,s+.14,y+.58,y+.66,'#8f2a30',2.5);k.r(s-.1,s+.1,y+.03,y+.07,'#b9bcbd',2.4)}
  for(let i=0;i<3;i++){const s=s0+w*(i+.7)/3.4;k.r(s-.008,s+.008,y+H-.42,y+H-.2,'#4a4a4c',2);k.ovalo(s,y+H-.46,.09,.06,'#ffe2a0',2.1,6)}
  // Puerta de vaivén a un lado y marco oscuro.
  k.r(s1-.42,s1-.06,y+.5,y+1.3,'#7a4a2c',2.6);for(let i=0;i<4;i++)k.r(s1-.38,s1-.1,y+.58+i*.18,y+.68+i*.18,'#55321f',2.8);marco(k,'#17181a')}),
 muebles:hacer(k=>{const {s0,s1,w,y,g}=k,t=['#7a2f34','#4a6a86','#a98f6a','#5d6b4a','#3b3d42','#b8683a'][g%6],u=['#e4dac4','#d8b45a','#8fa6b4'][g%3],a=s0+.16,e=s0+w*.72;cuarto(k,g%2?'#e9e1d2':'#d8dcd8','#a5835c')
  // Sala: espaldar, asiento, brazos, cojines y mesa; al lado, un comedor o una lámpara.
  k.r(a+.1,e-.1,y+.42,y+.98,t,1);k.r(a,e,y+.2,y+.52,t,1.6);if(k.n<2)return
  for(const f of [0,.5])k.r(a+.16+(e-a-.3)*f,a+.12+(e-a-.3)*(f+.5),y+.44,y+.58,t,1.9);k.r(a+.14,e-.14,y+.42,y+.445,'#2b2624',2)
  for(const s of [a,e-.16])k.r(s,s+.16,y+.18,y+.7,t,2.1);k.r(a,e,y+.17,y+.2,'#2b2624',2.1);for(const s of [a+.06,e-.12])k.r(s,s+.06,y+.06,y+.18,'#5a3d28',2.1)
  for(const f of [.2,.72]){const s=a+(e-a)*f;k.p([[s-.15,y+.56],[s+.13,y+.54],[s+.16,y+.84],[s-.12,y+.86]],u,2.2)}
  k.r(a+.3,e-.3,y+.26,y+.31,'#8a5a34',2.7);for(const s of [a+.36,e-.4])k.r(s,s+.05,y+.02,y+.26,'#6b4429',2.7)
  if(g%2){k.r(e+.06,s1-.1,y+.72,y+.78,'#7a4f30',1.6);k.r(e+.2,e+.26,y+.1,y+.72,'#6b4429',1.5);k.r(s1-.3,s1-.24,y+.1,y+.72,'#6b4429',1.5);for(const s of [e+.12,s1-.34])k.r(s,s+.2,y+.78,y+1.3,'#8a5a34',1.2)}
  else{const s=(e+s1)/2;k.r(s-.015,s+.015,y+.1,y+1.35,'#4a4a4c',1.4);k.p([[s-.24,y+1.32],[s+.24,y+1.32],[s+.15,y+1.66],[s-.15,y+1.66]],'#f3e2b4',1.6)}
  k.r(a+.3,a+.95,y+1.24,y+1.68,'#6b4a30',.7);k.r(a+.35,a+.9,y+1.29,y+1.63,['#7fa3b0','#c78a5a','#8aa07a'][g%3],.9);marco(k,'#5a4a3c')}),
 colchones:hacer(k=>{const {s0,s1,w,y,g}=k,t=['#6f8fb0','#a86a72','#b99a6a'][g%3];cuarto(k,'#dfe3e2','#b29a78')
  k.r(s0+.16,s0+w*.62,y+.62,y+1.24,['#5a3d2b','#8a8f94','#e6dcc8'][g%3],1);k.r(s0+.16,s0+w*.62,y+.3,y+.66,'#f2f1ec',1.5);k.r(s0+.16,s0+w*.62,y+.12,y+.34,t,1.8);if(k.n<2)return
  for(const f of [.24,.44])k.p([[s0+w*f-.2,y+.62],[s0+w*f+.2,y+.62],[s0+w*f+.17,y+.82],[s0+w*f-.17,y+.82]],'#fbfaf6',1.9);k.r(s0+.16,s0+w*.62,y+.46,y+.49,'#b9c2c4',2)
  for(let i=0;i<4;i++){const a=s0+w*.67+i*w*.075;k.p([[a,y+.08],[a+w*.065,y+.08],[a+w*.065+.05,y+1.78],[a+.05,y+1.78]],i%2?'#e9e7e0':t,1.2+i*.2)}marco(k,'#7c8286')}),
 motos:hacer(k=>{const {s0,s1,w,y,H,g}=k,T=['#c2312c','#1f4f9c','#e0a62c','#2b2d30','#d8dad8','#d9601f'];cuarto(k,g%2?'#eceae4':'#55595c','#6f7376','#ffffff')
  if(k.n===2)for(let i=0,m=floor(w/.42);i<m;i++){const s=s0+.3+i*(w-.6)/max(1,m-1);k.ovalo(s,y+H-.56,.13,.14,T[(i*2+g+1)%6],.9);k.r(s-.1,s+.03,y+H-.62,y+H-.53,'#1b1d20',1.1)}
  const m=w>2.6?2:1,K0=k;for(let i=0;i<m;i++){const s=s0+w*(i+.5)/m+(i?-.06:.02),e=.52,q=y+.1,X=v=>s+(v-s)*.84,Y=v=>q+(v-q)*.84,k={...K0,r:(a,b,l,t,...z)=>K0.r(X(a),X(b),Y(l),Y(t),...z),p:(l,...z)=>K0.p(l.map(([a,b])=>[X(a),Y(b)]),...z),ovalo:(a,b,c,d,...z)=>K0.ovalo(X(a),Y(b),c*.84,d*.84,...z)},t=T[(i*2+g)%6],K=i*.8+1.4
   for(const v of [-e,e]){k.ovalo(s+v,q+.24,.25,.25,'#1b1c1e',K,10);if(k.n===2)k.ovalo(s+v,q+.24,.13,.13,'#a9adae',K+.15,8)}
   k.p([[s-.3,q+.26],[s+.18,q+.26],[s+.3,q+.6],[s-.34,q+.6]],'#54585b',K+.2);k.p([[s-.06,q+.56],[s+.34,q+.58],[s+.26,q+.82],[s,q+.8]],t,K+.35);k.p([[s-.62,q+.62],[s-.04,q+.6],[s-.02,q+.74],[s-.66,q+.76]],'#232527',K+.3);if(k.n<2)continue
   k.p([[s+e-.03,q+.24],[s+e+.04,q+.24],[s+.34,q+1],[s+.27,q+1]],'#b9bcbd',K+.4);k.r(s+.18,s+.36,q+.98,q+1.03,'#232527',K+.45);k.ovalo(s+.4,q+.82,.07,.08,'#fff2c8',K+.5,6);k.p([[s-.72,q+.7],[s-.5,q+.7],[s-.44,q+.54],[s-.62,q+.5]],t,K+.4);k.r(s-.5,s,q+.14,q+.2,'#b9bcbd',K+.45)}marco(k)}),
 cascos:hacer(k=>{const {s0,s1,w,y,g}=k,T=['#c2312c','#1f4f9c','#e0a62c','#2b2d30','#e4e4e0','#3f8f62'];cuarto(k,'#3a3d42','#6f7376','#ffffff');const m=floor(w/(k.n<2?.8:.44))
  for(let j=0;j<4;j++){const h=y+.34+j*.42;k.r(s0+.1,s1-.1,h-.03,h,'#c9ccce',.7);if(k.n===2||j%2)for(let i=0;i<m;i++){const s=s0+.32+i*(w-.64)/max(1,m-1),t=T[(i*2+j+g)%6];k.ovalo(s,h+.16,.155,.16,t,1);if(k.n===2){k.p([[s-.15,h+.12],[s+.05,h+.12],[s+.06,h+.23],[s-.14,h+.24]],'#14161a',1.2);k.r(s-.02,s+.14,h+.25,h+.28,'#f2f0ea',1.2)}}}marco(k)}),
 optica:hacer(k=>{const {s0,s1,w,y,g}=k;cuarto(k,'#f1f3f2','#b9b4aa','#ffffff');const m=k.n<2?0:floor((w-.4)/.36)
  for(let j=0;j<3;j++){const h=y+1.02+j*.32;k.r(s0+.12,s1-.12,h-.08,h-.06,'#b3c0c4',.7);for(let i=0;i<m;i++){const s=s0+.36+i*(w-.72)/max(1,m-1),t=['#23262a','#7a3a2c','#2f4f7a','#a8853f'][(i+j+g)%4];for(const e of [-.065,.065]){k.r(s+e-.054,s+e+.054,h-.04,h+.036,t,1);k.r(s+e-.038,s+e+.038,h-.026,h+.022,'#cfe0e4',1.2)}k.r(s-.02,s+.02,h,h+.014,t,1.2)}}
  k.r(s0+.06,s1-.06,y,y+.5,['#27508c','#2b8f9c','#8a2f63'][g%3],1.6);k.r(s0+.06,s1-.06,y+.5,y+.76,'#a8c4cc',1.6);marco(k)})
}
propias.lanas=propias.merceria
