// Colegios, plaza y parques del occidente de Bosa. Escribe dist/bosaOccidenteDatos.js y las rejas de los colegios.
//   node source/bosaOccidente/colegios.mjs && node source/predios/cerramientos.mjs
// Huellas de Catastro (las de las celdas); linderos, puertas y canchas de OpenStreetMap (sitios.json); lo demás, trazado mirando
// la aérea en el marco de cada sitio: M=[x,z, dirección] con u a lo largo y v a la izquierda de u en planta.
import {readFileSync,writeFileSync} from 'node:fs'
import {abrir,celdaDe,que,area,medio} from './lugar.mjs'
const sitios=JSON.parse(readFileSync(new URL('./sitios.json',import.meta.url),'utf8'))
const r1=v=>Math.round(v*10)/10,red=p=>p.map(r1)
const LAD='#b0664a',CLARO='#e6e7e4',ZINC='#b9bcbc',CONC='#a9a8a1',PLAZA='#b98572',BLANCO='#eceeed'
const predios=new Map();for(const id of JSON.parse(readFileSync(new URL('./celdas.json',import.meta.url),'utf8')))for(const e of abrir(id)?.edificios??[])predios.set(e.id,e.p)
const campus=[],cercas=[],portones=[]
class Sitio{
 constructor(id,[x,z,dx,dz],lindero,extra={}){
  const l=Math.hypot(dx,dz);this.c=dx/l;this.s=dz/l;this.o=[x,z]
  this.d={id,lindero:lindero.map(red),quita:[],calles:[],edificios:[],pisos:[],canchas:[],anillos:[],techos:[],vias:[],bahias:[],buses:[],arboles:[],extras:[],puertas:[],...extra}
  this.d.calles=[[...this.d.lindero,this.d.lindero[0]]];campus.push(this.d)
 }
 P=(u,v)=>red([this.o[0]+u*this.c-v*this.s,this.o[1]+u*this.s+v*this.c])
 R=(u0,u1,v0,v1)=>[this.P(u0,v0),this.P(u1,v0),this.P(u1,v1),this.P(u0,v1)]
 L=p=>p.map(q=>this.P(...q))
 predio=id=>{const p=predios.get(id);if(!p)throw Error('Sin predio '+id);return p.map(red)}
 quita(...ids){for(const id of ids)this.predio(id);this.d.quita.push(...ids);return this}
 // Edificio: contorno del mundo, alto, pisos y lo que haga falta (v fachada, c muro, tc cubierta, t tipo de cubierta).
 ed(p,h,q=1,o={}){this.ult=red(medio(p));this.d.edificios.push({p:p.map(red),h,q,t:'plana',v:'cinta',c:LAD,tc:CLARO,alcance:90,...o});return this}
 circulo=([u,v],r,n=14)=>Array.from({length:n},(_,i)=>this.P(u+r*Math.cos(i*2*Math.PI/n),v+r*Math.sin(i*2*Math.PI/n)))
 piso(m,p,c){this.d.pisos.push([m,p.map(red),c]);return this}
 cancha(t,p){this.d.canchas.push([t,p.map(red)]);return this}
 // Pieza propia de dist/bosaOccidentePiezas.js; se apoya en el último edificio puesto.
 x(t,p,o={}){this.d.extras.push({t,p:p.map(red),base:this.ult,...o});return this}
 ar(h,k,...l){for(const q of l)this.d.arboles.push([...this.P(...q),h,k]);return this}
 fila(h,k,paso,...l){for(let i=1;i<l.length;i++){const [a,b]=[l[i-1],l[i]],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/paso));for(let j=0;j<n;j++)this.ar(h,k,[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n])}return this}
 // Reja del lindero entero, con sus portones. Los tramos que tapa un edificio propio se quitan solos.
 cerca(o,puertas){
  const p=this.d.lindero,s=Math.sign(area(p)),pts=[]
  for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l));for(let j=0;j<n;j++){const t=(j+.5)/n,m=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],q=que(m);pts.push({a:[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n],b:[a[0]+(b[0]-a[0])*(j+1)/n,a[1]+(b[1]-a[1])*(j+1)/n],esq:j===n-1,no:q.has('via')||q.has('edificio')||q.has('ciclorruta')||!abrir(celdaDe(m))})}}
  const N=pts.length,d0=pts.findIndex(q=>q.no),dentro=red(o.dentro??medio(p));delete o.dentro
  const pon=l=>{const r=[l[0].a];for(const q of l)if(q.esq)r.push(q.b);if(!l[l.length-1].esq)r.push(l.at(-1).b);cercas.push({...o,...(l.length===N?{cerrado:true}:{}),dentro,puntos:r.map(red)})}
  if(d0<0)pon(pts);else for(let k=0,act=[];k<=N;k++){const q=pts[(d0+k)%N];if(q.no||k===N){if(act.length>3)pon(act);act=[]}else act.push(q)}
  // Cada puerta cae en el tramo de reja más cercano que la deje abrir entera.
  for(const [q,w,e={}] of puertas){
   const m=Math.ceil(w/2)+1,sirve=pts.map((t,i)=>({t,i})).filter(({i})=>Array.from({length:2*m+1},(_,j)=>pts[(i+j-m+N)%N]).every(t=>!t.no)).map(({t})=>{const c=[(t.a[0]+t.b[0])/2,(t.a[1]+t.b[1])/2];return {c,d:Math.hypot(c[0]-q[0],c[1]-q[1])}}).sort((a,b)=>a.d-b.d)[0]
   if(!sirve||sirve.d>25){console.log('sin puerta',this.d.id,red(q),sirve?.d.toFixed(0));continue}
   const [x,z]=red(sirve.c);portones.push({x,z,ancho:w,hojas:w>4?'corrediza':'batientes',pilares:.35,...e});this.d.puertas.push([x,z,w])
  }
  return this
 }
}
const MALLA={tipo:'malla-eslabonada',alto:2.6,color:'#3b4a42',colorPoste:'#2f3a35',altoZocalo:.25,amplio:2,vanoLejos:9},REJA={tipo:'reja-zocalo',alto:2.5,color:'#23272a',zocalo:'#b7b2a6',altoZocalo:.35,amplio:2,vanoLejos:9}
const nudo=(id,k)=>sitios[id].g[k]

// ---------------------------------------------------------------- Ciudadela Educativa de Bosa, Calle 52 Sur con Carrera 97C
{
 const s=new Sitio('ciudadela',[-11414.4,10438.6,-45,61.7],sitios.ciudadela.p),{P,R,L}=s
 s.quita(2200991232,2200991233,2200991234,2200991235,2200991236,2200991237,2200991238,2201212437,2201216513)
 const nave=(u0,u1,v0,v1)=>{
  const r=R(u0,u1,v0,v1),m=(v0+v1)/2
  s.ed(R(u0+.6,u1-.6,m-5,m+5),11.4,1,{v:'ciego',c:'#8f9496',tc:'#a3a9ac',t:'curva',flecha:.16,hastial:'#8f9496'});s.ed(r,10,3,{v:'cinta',c:'#b9b4a4',tc:'#e9ebea',paso:1.9})
  for(const v of [v0,v1])s.x('columnata',v===v0?[P(u0,v),P(u1,v)]:[P(u1,v),P(u0,v)],{h:10,q:3,fuera:P((u0+u1)/2,v+(v===v0?-9:9))})
  for(const [i,v] of [v0,v1].entries())s.x('faldon',[P(u0-1,v),P(u1+1,v)],{y:9.9,sale:1.6,fuera:P((u0+u1)/2,v+(i?9:-9)),c:'#d9dcdb'})
 }
 nave(0,77.6,-.6,34);nave(-.8,77,-46.2,-11.2)
 // Bloque de la calle y biblioteca: paño de ladrillo con el nombre y barras crema.
 s.ed(R(-14.7,25.4,-103.7,-72),10.6,3,{c:'#b9b4a4',tc:'#dcdedb'});s.ed(R(-14.7,-1.2,-72,-28.5),10.6,3,{c:'#b9b4a4',tc:'#c3c5c2'})
 s.x('columnata',[P(-14.7,-44.5),P(-14.7,-103.7)],{h:10.6,q:3,fuera:P(-24,-70)});s.x('pañoLadrillo',[P(-14.7,-28.5),P(-14.7,-44.5)],{h:10.6,fuera:P(-24,-36),lineas:[['BOGOTÁ',0,5.4,.62,3.4,'#33251f'],['Ciudadela Educativa',0,4.35,.5,6,'#33251f'],['de Bosa',0,3.6,.5,2.5,'#33251f']]})
 s.x('faldon',[P(-14.7,-28.2),P(-14.7,-104)],{y:10.5,sale:1.4,fuera:P(-24,-70),c:'#c9cbc8'})
 // Jardines: dos pabellones con lomo y su rotonda.
 for(const [u0,u1,v0,v1,g] of [[31,53.6,64,95.3,[60.4,85.4]],[30.2,52.7,-106,-74.8,[60.9,-98.4]]]){
  s.ed(R(u0,u1,v0,v1),6.6,2,{c:'#c9c4b4',tc:'#e9ebea',paso:2.4});s.ed(R(u0+7,u1-7,v0+4,v1-4),8,1,{v:'ciego',c:'#9da2a3',tc:'#aeb3b4',t:'curva',flecha:.16,hastial:'#9da2a3'});s.ed(s.circulo(g,5),3.3,1,{tc:'#c7c9c4'})
 }
 for(const id of [2200991232,2200991233,2200991235])s.ed(s.predio(id),6.4,2,{c:'#d8d6cc',tc:'#eef0ef',v:'aulas'})
 s.piso('paving',L([[2,35.5],[76,35.5],[76,55],[56,62],[4,62]]),PLAZA).piso('paving',L([[28,-72],[80,-72],[80,-48],[4,-48],[4,-70]]),PLAZA).piso('paving',R(-13.8,-1.6,-27.6,34),PLAZA).piso('paving',R(-1.6,77,-10.6,-1.2),'#c3a997').piso('solid',R(54,64,-72,-50),'#9fa09a')
 for(const [u0,u1,v0,v1] of [[8,30,-68,-52],[34,56,-68,-52]])s.cancha('colegio',R(u0,u1,v0,v1))
 s.cancha('futbol',[[-11530.3,10389.7],[-11502.9,10353.3],[-11555.1,10314.6],[-11582.4,10351]])
 s.fila(8,1,13,[-17,-96],[-17,-46]).fila(9,2,14,[6,70],[24,92]).fila(7,3,12,[60,66],[82,66]).ar(7,1,[84,-40],[84,-20],[83,10],[83,30],[10,58],[66,-86],[66,-100])
 s.cerca({...MALLA,retiro:1.1},[[P(-20.7,-19),7],[P(-17.9,-58),1.6],[nudo('ciudadela',0),5]])
}

// ---------------------------------------------------------------- Colegio Bicentenario de la Independencia, junto al río
{
 const s=new Sitio('bicentenario',[-11875.7,13773.6,88.2,-43],sitios.bicentenario.p),{P,R,L}=s
 s.quita(2200847877)
 const luna=s.predio(2200847877)
 s.ed(luna,11.6,3,{v:'ciego',c:'#454b4d',tc:'#aebdc0',propio:1});s.x('medialuna',[P(0,0),P(98,0)],{ring:luna,centro:P(51,27),h:11.6,base:4.1,patios:[[P(51,24),11.5,20.5,.12],[P(21.5,19.5),4.6,9,.1],[P(77,24),8.2,10,0]],techo:'#aebdc0',piso:'#b9764f'})
 // Patios de atrás: cancha morada y cancha sintética.
 s.cancha('azul',[[-11864.8,13729],[-11852.3,13753.7],[-11838,13746.5],[-11850.4,13721.8]]);s.cancha('sintetica',[[-11836.7,13722.6],[-11826.7,13743.7],[-11814.3,13737.8],[-11824.4,13716.7]])
 s.piso('paving',L([[27,55],[36,59.5],[56,65.5],[71,65.2],[82,62],[88,64],[70,76],[45,86],[36,84],[33,74]]),'#c08a6c').piso('road',L([[106,17],[122,24],[118,50],[100,58],[97,51],[105,38]]),'#77787a').piso('paving',L([[-6,14],[-1,14],[8,33],[20,48],[26,55],[22,60],[6,44],[-6,26]]),'#c59478')
 s.x('postes',[P(40,70),P(68,72)],{l:[P(40,72),P(54,76),P(68,72)].map(red)})
 s.ar(6,2,[92,60],[104,8],[112,14],[-8,6]).cerca({...REJA,alto:2.3},[[P(58,70),6],[nudo('bicentenario',0),4]])
}
// Jardín infantil redondo de al lado: tambor blanco con patio central.
{
 const c=[-11823,13850],s=new Sitio('jardinRedondo',[...c,1,0],Array.from({length:14},(_,i)=>[c[0]+24*Math.cos(i*Math.PI/7),c[1]+24*Math.sin(i*Math.PI/7)])),{P}=s
 s.quita(2200852037,2200847878)
 const ring=Array.from({length:22},(_,i)=>P(20.4*Math.cos(i*Math.PI/11),20.4*Math.sin(i*Math.PI/11)))
 s.ed(ring,4.6,1,{v:'ciego',c:'#4c5254',tc:'#d3d4cc',propio:1});s.x('medialuna',[P(-3,0),P(3,0)],{ring,centro:P(0,0),h:4.6,base:.5,patios:[[P(-3,-4),6.2,6.2,0],[P(9,2),2.6,2.6,0],[P(3,10),3,3,0]],techo:'#d3d4cc',piso:'#9db48c',aletas:'#e6e3d8'})
}

// ---------------------------------------------------------------- Colegio Leonardo Posada Pedraza, Carrera 92
{
 const s=new Sitio('posada',[-12118.4,12422.7,30,-25],sitios.posada.p),{P,R,L}=s,O={c:LAD,tc:'#e4e6e4',paso:2.6}
 s.quita(2200639091,2200639092)
 // Espina inclinada y cuatro alas; el nombre queda sobre la plazoleta de la Carrera 92.
 s.ed(L([[-3.3,-18.7],[.6,-19.5],[21.6,-10.4],[9.2,8.7],[-1.5,24],[-13.8,14.7],[-16.6,3],[0,0]]),9,2,{...O,tc:'#cfd1ce'})
 s.ed(L([[-13.8,14.7],[-1.5,24],[-50.3,92.1],[-61.8,84.1]]),7.6,2,{...O});s.ed(L([[9.6,8.6],[39.8,3.3],[38.7,-1.2],[59.9,-9.3],[61.4,-.6],[58.4,10.8],[.7,21.2]]),7.2,2,{...O})
 for(const p of [[[-11.5,38.2],[36.6,29.5],[38,40.4],[-21.1,51]],[[-27.5,59.7],[19.8,51.1],[22,61.8],[-37,72.5]],[[-43.1,80.7],[1.2,72.8],[6.4,83.1],[-51.2,93.4]]])s.ed(L(p),7.2,2,{...O})
 for(const [u,v] of [[43.5,35],[27.5,56.5],[12,77.5]])s.ed(R(u-5.4,u+5.4,v-5,v+5),9.4,2,{c:'#d9b23c',tc:'#8c8e8c',v:'aulas'})
 s.ult=red(medio(L([[-3.3,-18.7],[.6,-19.5],[21.6,-10.4],[9.2,8.7],[-1.5,24],[-13.8,14.7],[-16.6,3],[0,0]])));s.x('visera',[P(-3.3,-18.7),P(0,0)],{fondo:16,y0:9.2,y1:12.6,cf:'#d8a92f',c:'#cfd1ce',fuera:P(-14,-12)})
 s.ed(s.predio(2200639092),8.6,1,{v:'alta',c:LAD,tc:'#dfe0da'})
 s.piso('paving',L([[-20,-17],[-4,-19],[-17,1],[-15,13],[-35,8],[-44,-3]]),PLAZA).piso('paving',L([[-14,18],[-24,30],[-60,79],[-88,60],[-84,48],[-66,42],[-32,31],[-30,12]]),PLAZA).piso('paving',L([[42,18],[62,14],[64,40],[52,72],[22,86],[14,84],[34,66],[34,60],[50,40]]),PLAZA)
 s.cancha('asfalto',[[-12042.2,12404.2],[-12023.2,12419.7],[-12032.5,12430.8],[-12051.1,12415.5]]).cancha('asfalto',[[-12040.8,12428],[-12021.8,12443.5],[-12031.1,12454.6],[-12049.8,12439.2]])
 s.fila(9,1,12,[-20,102],[40,88]).fila(8,2,13,[66,0],[70,60]).ar(10,1,[14,-24],[24,-26],[44,-20],[-80,30],[-78,10])
 s.cerca({...MALLA,seto:{alto:1.9,fondo:.7},vanoLejos:12},[[P(-31,-16),6],[nudo('posada',0),4]])
}

// ---------------------------------------------------------------- Colegio Carlos Pizarro Leongómez, junto al Hospital de Bosa
{
 const s=new Sitio('pizarro',[-12882.1,11841.2,-44,36],sitios.pizarro.p),{P,R,L}=s,O={c:'#cbbf9f',tc:'#e6e8e6',paso:2.2}
 s.quita(2200233473)
 // Aulas en damero: pabellones altos de por medio con patios y corredores bajos.
 const planta=s.predio(2200233473).map(([x,z])=>[(x-s.o[0])*s.c+(z-s.o[1])*s.s,(z-s.o[1])*s.c-(x-s.o[0])*s.s]),en=(u,v)=>{let d=false;for(let i=0,j=planta.length-1;i<planta.length;j=i++){const [a,b]=planta[i],[c,e]=planta[j];if((b>v)!==(e>v)&&u<(c-a)*(v-b)/(e-b)+a)d=!d}return d}
 const D=10.6
 for(let i=0;i<8;i++)for(let j=0;j<5;j++){const u=1.5+i*D*1.0,v=-27+j*D;if(!en(u+D/2,v+D/2)&&!en(u+D/2+2.5,v+D/2+1))continue;if((i+j)%2===0)s.ed(R(u,u+D,v,v+D),7.4,2,{...O});else if((i*3+j)%4)s.ed(R(u+2.4,u+D-2.4,v-.1,v+D+.1),3.6,1,{...O,tc:'#8f8f88',v:'portico'})}
 s.ed(R(6,37,33.5,56),8.6,2,{...O,tc:'#eceeed'});s.ed(R(37.4,72,37,54),6.6,2,{...O,tc:'#9a8a6c'});s.ed(R(62.6,75,54.4,61),7.4,2,{...O});s.ed(s.circulo([81.6,19.8],5.4),4.4,1,{...O})
 s.piso('paving',L([[88,22],[96,30],[92,44],[80,38],[76,28]]),PLAZA).piso('paving',R(8,62,56.4,63),'#b3a894')
 s.fila(9,0,12,[4,-34],[80,-36]).fila(10,1,13,[-6,-20],[-4,40]).ar(8,2,[90,-8],[92,8],[20,64],[46,65],[70,64])
 s.cerca({...MALLA},[[P(89,33),5],[P(95,-6),1.6]])
}
// Coliseo cubierto y canchas de la otra sede.
{
 const s=new Sitio('pizarroCancha',[-12882.1,11841.2,-44,36],sitios.pizarroCancha.p),{R,L,P}=s
 s.quita(2200229376);s.ed(L([[-10.9,76.1],[-39.5,82.8],[-45.6,56],[-17,49.4]]),8.4,1,{v:'alta',c:LAD,tc:'#c9d3d6',t:'curva',flecha:.13,franjas:1,hastial:'#b9bcbc'})
 s.cancha('asfalto',L([[-50,55],[-55.5,78],[-72,74],[-66.5,51]])).cancha('asfalto',L([[-18,47.4],[-24,22],[-40,26],[-34,51]]))
 s.cerca({...MALLA,retiro:2.8},[[P(-8,60),4]])
}

// ---------------------------------------------------------------- Colegio Kimy Pernía Domicó, San Bernardino
{
 const s=new Sitio('pernia',[-12467.7,13295.2,-46,-38.5],sitios.pernia.p),{P,R,L}=s,T={c:LAD,tc:'#b8402f',t:'aguas',v:'aulas'},M={h:6.8,colores:['#d9622b','#2f5fae','#e0b02e','#3d8a57']}
 s.quita(2200352490)
 for(const [u0,u1] of [[0,16],[20,36],[40,56]]){s.ed(R(u0,u1,-21,0),6.8,2,{...T});s.x('marcos',[P(u1,0),P(u0,0)],{...M,fuera:P(28,9)})}
 s.ed(R(60,110.6,-22,0),8.4,1,{...T,v:'alta',tc:'#b03c2e'}).x('marcos',[P(110.6,0),P(60,0)],{...M,h:8.4,fuera:P(85,9)})
 for(const [v0,v1] of [[-40,-29.6],[-59.8,-49.6],[-79,-69.4]]){s.ed(R(-11,51.8,v0,v1),7,2,{...T});s.x('marcos',[P(51.8,v1),P(-11,v1)],{...M,h:7,fuera:P(20,v1+5)})}
 s.ed(R(56,114,-70.2,-59.6),7,2,{...T}).x('marcos',[P(114,-59.6),P(56,-59.6)],{...M,h:7,fuera:P(85,-50)})
 for(const [u0,u1,v0,v1] of [[-17.4,-11.1,-49,-40.2],[-17.4,-11.1,-68.6,-59.9],[51.8,56,-79,-21.5]])s.ed(R(u0,u1,v0,v1),7.2,2,{c:CONC,tc:'#cfcfc8',v:'cinta'});s.ed(R(60,108,-59.4,-55.6),3.4,1,{c:CONC,tc:'#c9c9c2',v:'portico'})
 s.piso('paving',R(56.4,112,-55.4,-22.4),'#a9a89c').cancha('asfalto',R(114,134,-46,-30)).cancha('asfalto',R(114,134,-64,-48)).cancha('futsalRoja',R(66,82,-92,-82))
 for(const v of [-25.5,-44.7,-64.6])s.fila(5,2,11,[-6,v],[46,v]);s.fila(8,1,12,[2,6],[100,6]).ar(7,3,[-26,-10],[-24,-30],[-26,-56],[-22,-76])
 s.x('ajedrez',[P(60,-50),P(68,-50)],{l:R(58,68,-54,-44)})
 s.cerca({...MALLA,color:'#2f7a5c',colorPoste:'#2f7a5c'},[[P(54,4.5),6],[P(-19,-52),1.6]])
}

// ---------------------------------------------------------------- Colegio Alfonso Reyes Echandía, Calle 77 Sur
{
 const s=new Sitio('reyes',[-11484.3,13544.9,50.3,70.3],sitios.reyes.p),{P,R,L}=s,G='#6b7072',W='#eef0ef'
 s.quita(2201040451,2201044486)
 s.ed(R(-29.8,-3.4,-39.4,5.3),9.2,2,{v:'cinta',c:G,tc:W,paso:2});s.ed(R(-29.8,-9,-64.6,-44),9.2,2,{v:'cinta',c:G,tc:W,paso:2});s.ed(R(-26,-9,-44,-39.4),6,2,{c:CONC,tc:'#b9bcbb'})
 s.ed(R(-29.8,-14.8,17.3,21.8),9.2,2,{c:CONC,tc:'#c3c5c3'});s.ed(R(-14.8,-3.2,5.4,31),5,1,{c:CONC,tc:'#b5b4ac'})
 s.ed(R(-2,86.6,20,31),10,3,{c:'#8b8f90',tc:W,paso:2});s.ed(R(-2,86.6,0,11),10,3,{c:'#8b8f90',tc:W,paso:2})
 for(const u of [20,42,66])s.ed(R(u,u+5,11,20),7,2,{c:CONC,tc:'#a9aca9',v:'cinta'})
 s.ed(R(60.6,86.2,-36.8,-11.8),8.6,1,{v:'alta',c:'#8b8f90',tc:W,t:'curva',flecha:.09});s.ed(s.circulo([76,-44],5.2),4,1,{c:'#c9a878',tc:'#c9a878'})
 // Volúmenes de vidrio con techo inclinado y canto rojo sobre la plazoleta.
 for(const [v0,v1] of [[-39.4,-22],[-21,5.3],[-64.6,-44]])s.ult=red(v0<-60?P(-19.4,-54.3):P(-16.6,-17)),s.x('visera',[P(-29.8,v1),P(-29.8,v0)],{fondo:15,y0:9.3,y1:12.2,cf:'#a83a2f',c:W,fuera:P(-40,(v0+v1)/2)})
 s.cancha('azul',[[-11457.4,13526.1],[-11443.7,13546],[-11433.4,13539],[-11447,13519.1]]).cancha('azul',[[-11430.1,13565.1],[-11421.1,13559.2],[-11432.9,13541.3],[-11441.9,13547.3]])
 s.cancha('futsalVerde',[[-11425,13642.5],[-11438.7,13624.6],[-11456,13637.5],[-11442.3,13655.4]]).cancha('azul',[[-11401,13624.4],[-11414.7,13606.5],[-11431.9,13619.4],[-11418.3,13637.3]])
 s.piso('paving',R(-52,-30.4,-66,34),'#b98a6c').piso('paving',R(-3,26,-31,-1),PLAZA)
 for(let i=0;i<11;i++)s.piso('solid',R(-50+(i*7)%17,-45.4+(i*7)%17,-62+i*8.6,-57.6+i*8.6),i%3?'#d9a93a':'#c9632f')
 s.fila(7,2,9,[30,-26],[56,-26]).fila(8,1,12,[0,35],[84,35]).ar(6,3,[70,-50],[84,-44])
 s.cerca({...REJA},[[P(-29.9,11.5),6],[nudo('reyes',0),4]])
}

// ---------------------------------------------------------------- Colegio Francisco Socarrás, Calle 69 Sur
{
 const s=new Sitio('socarras',[-11526.9,12153.1,100,-96],sitios.socarras.p),{P,R,L}=s,C={c:'#c5c2b8',tc:'#bfc0ba',paso:2.2}
 s.quita(2201019954,2201019955,2201019956,2201019957,2201019958,2201019959,2201019960,2201241088)
 s.ed(R(-9.8,4.6,134.6,137.4),3.4,1,{...C,v:'portico'})
 // Lucernarios blancos, uno por salón.
 s.ed(R(-20.4,-10,-1,136),7,2,{...C}).x('cajas',[P(-15.2,4),P(-15.2,134)],{n:16,w:7.6,d:5,y:7,h:1.7,c:'#f0f1ef'});s.ed(R(2,20,0,49),7,2,{...C}).x('cajas',[P(11,3),P(11,47)],{n:6,w:13,d:4.6,y:7,h:1.7,c:'#f0f1ef'});s.ed(R(5,21,75,134.4),7,2,{...C}).x('cajas',[P(9.4,78),P(9.4,98)],{n:3,w:7,d:5,y:7,h:1.7,c:'#f0f1ef'});s.x('cajas',[P(9.4,105),P(9.4,125)],{n:3,w:7,d:5,y:7,h:1.7,c:'#f0f1ef'})
 for(const v of [16.5,44,71.5,99])s.ed(R(-27.5,-20.4,v,v+9),3.4,1,{c:'#c96a3f',tc:'#c4683d',v:'aulas'})
 for(const [i,v] of [0,27.5,52,76.5,104].entries())s.piso('solid',R(-9.4,i%2?1:1.6,v+1,v+23),i%2?'#b5603c':'#c29a6f')
 s.piso('paving',R(5,20,49.6,74.6),'#c9c6bb').piso('paving',R(-9.6,21.6,138.4,165),PLAZA).cancha('futsalRoja',R(-7,19,140,163))
 s.ed(L([[-14,137.2],[-1.7,140],[-1,229.2],[-11,232]]),8.4,2,{...C,tc:'#b4b3aa'});s.ed(R(4.8,22,166.4,203),9.4,1,{v:'alta',c:'#c5c2b8',tc:'#f0f1ef'});s.ed(R(22.4,33.6,157,204),4,1,{...C,v:'aulas'})
 s.piso('solid',R(20.6,35.6,-18,34),'#b3aea6');for(const v of [-16,1,18])s.cancha('colegio',R(21.4,34.8,v,v+15))
 s.fila(7,1,12,[40,4],[40,60]).fila(8,2,12,[-30,30],[-30,120]).ar(6,3,[30,112],[30,126],[28,140])
 s.cerca({...MALLA},[[P(-14,-16),5],[P(6,233),6],[P(-20.8,150),3]])
}

// ---------------------------------------------------------------- Colegios de Parques de Bogotá, Calle 85 Sur
{
 const s=new Sitio('parquesBogota',[-13090.2,13133.3,-51,64],[...sitios.parquesBogota.p]),{P,R,L}=s,O={c:LAD,lad:1,tc:'#f0f1ef',paso:2.2}
 s.quita(2200118791,2200118792,2200176140,2200176141)
 s.ed(R(0,82,-.2,8.6),10.4,3,{...O});s.ed(R(0,82,8.8,19.8),10.4,3,{...O});s.ed(R(69,86,20,29.4),8,1,{...O,v:'alta'});s.ed(R(82.2,100,9.6,29.4),9,1,{...O,v:'alta'});s.ed(R(103,115.6,9.5,29.3),7,2,{...O});s.ed(R(-9.8,0,10,26),4,1,{...O,tc:'#8d9296',v:'esquina'})
 for(const [u0,u1,v0,v1] of [[125.6,134,2.6,18],[134.4,144,-.4,14],[144.4,151.4,8.4,23.8],[129,143.6,18.3,26]])s.ed(R(u0,u1,v0,v1),4,1,{...O,v:'aulas'})
 for(const p of [[[-13137,13149.8],[-13155.9,13134.8],[-13164.9,13146.1],[-13146,13161.1]],[[-13125.3,13135.8],[-13144.2,13120.7],[-13153.3,13132],[-13134.3,13147]],[[-13113.3,13121.3],[-13132.2,13106.3],[-13141.3,13117.6],[-13122.3,13132.6]]])s.cancha('sintetica',p)
 s.piso('paving',R(84,124,-1,9),'#c9b9a0').piso('paving',R(116,125,9,34),'#c9b9a0')
 s.fila(6,2,12,[88,36],[124,38]).ar(6,1,[130,34],[142,32]).cerca({...REJA,alto:2.4},[[P(118,-1.2),5],[P(-9.9,30),4]])
}
{
 const s=new Sitio('laurel',[-13090.2,13133.3,-51,64],sitios.laurel.p),{P,R,L}=s,O={c:LAD,lad:1,tc:'#f0f1ef',paso:2.2}
 s.quita(2200118788,2200118789,2200118790,2200176139)
 s.ed(s.predio(2200118789),10.2,3,{...O});s.ed(R(41,67,96,114.3),8.6,1,{...O,v:'alta'});s.ed(R(25.8,40.6,96.1,114.4),4.4,1,{...O,tc:'#7d8285'});s.ed(s.predio(2200118790),4,1,{...O,v:'esquina'})
 for(const p of [[[14.7,91.8],[18.8,107.3],[13.3,108.7],[8.5,92]],[[14.7,114.2],[5,117],[-1,98],[8,95]],[[-.4,112],[-7.4,108.5],[-13,89.3],[-5,87.2]],[[13.6,88],[10.7,77.3],[28.8,72.3],[32.9,86.8]]])s.ed(L(p),4.4,1,{...O,v:'aulas'})
 for(const p of [[[-13248.3,13142.6],[-13229.5,13158],[-13220.8,13147.5],[-13239.6,13132.1]],[[-13237.1,13128.8],[-13218.3,13143.7],[-13210,13133.5],[-13228.9,13118.5]]])s.cancha('sintetica',p)
 s.piso('solid',L([[-2,54],[40,50.5],[72,51.5],[100,44.5],[104,47],[102,51.5],[78,57.5],[112,56],[138,60.5],[139,65],[134,67],[108,62],[72,61],[38,59],[-2,60]]),'#b0564a').piso('paving',L([[2,66],[40,66],[44,92],[22,95],[34,86],[30,71],[8,76],[4,84]]),'#c9b48f')
 s.ar(6,2,[120,48],[128,50],[60,46],[44,44],[150,60]).cerca({...REJA,alto:2.4},[[P(-4,72),5],[P(160,60),4]])
}

// ---------------------------------------------------------------- Plaza San Juan Diego, El Recreo
{
 const s=new Sitio('plaza',[-12383.2,11873,57.6,39.4],[]),{P,R,L}=s
 s.d.lindero=[P(-2,-2),P(77,-2),P(77,24),P(-2,24)].map(red);s.d.calles=[[P(-3,60),P(78,60)],[P(80,-6),P(80,40)],[P(-6,-6),P(-6,40)]];s.quita(2200471062)
 // Centro comercial: largo, de ladrillo, con puntas curvas, vidrio azul en las esquinas y cubierta en arco.
 const largo=[[9,0],[66,0],[75.4,4.6],[75.2,20],[8,20],[3.4,17.6],[.8,13.6],[.4,8.4],[2.8,3.2]]
 s.ed(L(largo),11.4,3,{c:LAD,lad:1,tc:'#4f82cf',paso:3});s.x('arcoAzul',[P(0,10),P(75.4,10)],{y:11.4,ancho:20.6,alza:2.6,c:'#5585cc',fuera:P(38,40)})
 s.x('esquinaVidrio',[P(75.2,20),P(75.4,4.6)],{h:11.2,fuera:P(84,12)});s.x('esquinaVidrio',[P(66,20),P(75.2,20)],{h:11.2,fuera:P(70,30)});s.x('esquinaVidrio',[P(8,20),P(17,20)],{h:11.2,fuera:P(12,30)});s.x('locales',[P(66,20),P(17,20)],{fuera:P(40,30)})
}
{
 const s=new Sitio('parroquia',[-12383.2,11873,57.6,39.4],[]),{P,R,L}=s,PI='#b98f68'
 s.d.lindero=[P(127,-2),P(184,-2),P(184,27),P(127,27)].map(red);s.d.calles=[[P(126,40),P(186,40)],[P(122,-4),P(122,40)]];s.quita(2200471063)
 s.ed(R(163.4,181,.4,24.6),5,1,{v:'aulas',c:PI,tc:'#a9aaa4'});s.ed(R(129.4,136.8,13.6,21),17,1,{v:'ciego',c:PI,tc:'#a3745a',t:'piramide',cima:2.4,liso:1})
 s.x('torre',[P(129.4,21),P(136.8,21)],{h:17,l:R(129.4,136.8,13.6,21),c:PI});s.ed(R(137,163,.4,24),6.6,1,{v:'ciego',c:PI,tc:'#e9eae6',t:'aguas'});s.x('naveParroquia',[P(137,24),P(163,24)],{h:6.6,fuera:P(150,34)});s.x('naveParroquia',[P(137,.4),P(137,13)],{h:6.6,fuera:P(128,6),puerta:1})
}
// ---------------------------------------------------------------- Parques: pistas de patinaje, juegos sobre piso de color y canchas
const juego=(x,z,a,b)=>[x,z,a,b]
const P0=(x,z,e,n)=>red([x+.889*e-.4579*n,z-.4579*e-.889*n]) // corrido en metros al oriente y al norte
const parques=[
 // Patinódromo de El Recreo: óvalo azul con cordón blanco, junto al canal, y cancha sintética con malla.
 {id:'recreo',centro:[-12810,11708],pista:{cordon:sitios.pistaRecreo.cordon,fuera:sitios.pistaRecreo.fuera,dentro:sitios.pistaRecreo.dentro,via:6,c:'#3f74cf',c2:'#2f5fc0',aros:[[-24,-6],[-24,6],[-12,-6],[-12,6],[0,-6],[0,6],[12,-6],[12,6],[24,0]].map(([u,v])=>[...red([-12810+u*.875+v*.485,11708-u*.485+v*.875]),3])},
  gradas:[{p:[P0(-12810,11705,-29,-5),P0(-12810,11705,-21,-23)]}],bancas:[P0(-12810,11705,-36,20),P0(-12810,11705,24,30),P0(-12810,11705,30,2),P0(-12810,11705,36,-24)]},
 {id:'recreoCancha',centro:[-12731,11600.7],canchas:[['sintetica',sitios.canchaRecreo]]},
 // Parque Santiago de las Atalayas: pista azul, juegos sobre piso claro con lunares de color y canchas.
 {id:'atalayas',centro:[-11785,11640],pista:{fuera:sitios.pistaAtalayas.fuera,dentro:sitios.pistaAtalayas.dentro,via:3,c:'#3a64b4',c2:'#2c4f9f',aros:[]},
  pisos:[[[[-11797.5,11661.9],[-11787.1,11630.3],[-11754.8,11648.8],[-11753.9,11654.1],[-11755.3,11661.7],[-11761.7,11666.2]],'#cfd3cb']],
  manchas:[[-11768,11655,5,'#5fa3b8'],[-11768,11655,2.6,'#e3d9c2'],[-11781,11651,4.6,'#d9a24c'],[-11781,11651,2.2,'#e3d9c2'],[-11790,11658,3,'#c0707c'],[-11784,11641,3.2,'#6f9f7a'],[-11761,11652,2.4,'#c0707c']],
  canchas:[['azul',[[-11727.7,11582.7],[-11722.4,11612.2],[-11705.1,11609],[-11710.4,11579.5]]],['futsalVerde',[[-11765.9,11591.7],[-11760.6,11621.3],[-11743.3,11618.1],[-11748.6,11588.6]]]],
  juegos:[juego(-11769,11656,.6,0),juego(-11782,11650,-.4,1),juego(-11789,11657,1.2,2)],bancas:[[-11776,11664.5],[-11793,11666],[-11752,11663],[-11801,11640]],gym:[[-11760,11647.5],[-11757,11650.5]]},
 // Parque Zonal La Esperanza: trote rojizo, pista azul, cancha sintética, juegos y zona de patinaje en concreto.
 {id:'esperanza',centro:[-11519,14365],vecinas:['-45_56'],trote:sitios.esperanza.trote,pista:{cordon:sitios.esperanza.cordon,fuera:sitios.esperanza.fuera,dentro:sitios.esperanza.dentro,via:2.6,c:'#4a86cf',c2:'#3a72bd',aros:[[-11534.5,14376,2.4],[-11538,14369,2.4],[-11531.5,14382.5,2.4]]},
  pisos:[[sitios.esperanza.patinaje,'#d2cbb9'],[sitios.esperanza.gimnasio,'#3f6fb0'],[sitios.esperanza.infantil,'#dcbcb0']],
  manchas:[[-11553,14401,4.6,'#d4567a'],[-11553,14401,2.2,'#f0c7d0'],[-11554.5,14389,3.4,'#8f7fb0'],[-11555,14378,2.6,'#7fae8a'],[-11548,14395,2.6,'#e3a54a'],[-11552.5,14411,3,'#7fae8a'],[-11556.5,14371,1.8,'#e3a54a']],
  modulos:[[-11500,14403,7,2.2,.45,.35],[-11512,14404,5,5,.35,.1],[-11491,14394,2,6,.5,.2],[-11505,14392,6,1.2,.4,-.2]],canchas:[['sintetica',sitios.esperanza.cancha]],
  gradas:[{p:[[-11523,14353.5],[-11530,14367]]},{p:[[-11514.5,14371],[-11521,14384]]}],
  juegos:[juego(-11553,14400,.4,0),juego(-11554.5,14389,1.4,1),juego(-11552.5,14411,-.3,2)],bancas:[[-11543,14404],[-11547,14412],[-11560.6,14384],[-11497,14319],[-11513,14314]],gym:[[-11480,14341],[-11482.5,14335],[-11485.5,14329],[-11479,14348]]}
]
{
 // Plaza San Juan Diego, en el marco del centro comercial: luminarias altas de dos brazos, bancas largas de concreto, bancas y
 // cicloparqueadero junto a la calle, y materas con árbol.
 const M=new Sitio('_',[-12383.2,11873,57.6,39.4],[[0,0],[1,0],[0,1]]),A=Math.atan2(39.4,57.6);campus.pop();const {P}=M
 parques.push({id:'sanJuanDiego',centro:P(50,45),postes:[[24,33],[44,33],[64,33],[30,58],[52,58],[72,55],[128,38],[150,44],[168,52]].map(q=>P(...q)),rumbo:r1(A),
  modulos:[[39,44],[46,56],[58,46],[63,62],[140,50],[156,56]].map(([u,v])=>[...P(u,v),7.5,.55,.45,Math.round((A+(u%2?.14:0))*100)/100]),
  bancas:[P(34,28),P(56,28),P(70,30),P(26,66),P(146,36),P(160,38)],bici:[P(74,40),P(74,44)],cestas:[P(44,36),P(66,36),P(150,40)]})
}
for(const [r,n] of [[sitios.canchaRecreo,[-12731,11600.7]],[sitios.esperanza.cancha,[-11500.8,14353.1]]]){
 const f=[...r].map(q=>{const l=Math.hypot(q[0]-n[0],q[1]-n[1]);return red([q[0]+(q[0]-n[0])/l*1.2,q[1]+(q[1]-n[1])/l*1.2])}),m=[(f[1][0]+f[2][0])/2,(f[1][1]+f[2][1])/2]
 cercas.push({tipo:'malla-eslabonada',alto:4.6,color:'#4d5a52',colorPoste:'#3c4741',altoZocalo:.12,amplio:2,vanoLejos:9,cerrado:true,dentro:n,puntos:f});portones.push({x:r1(m[0]),z:r1(m[1]),ancho:1.8,hojas:'batientes',pilares:false,alto:2.2})
}
writeFileSync(new URL('../../dist/bosaOccidenteDatos.js',import.meta.url),'// Generado por source/bosaOccidente/colegios.mjs. Linderos y canchas: © colaboradores de OpenStreetMap (ODbL). Huellas: Catastro de Bogotá (CC BY 4.0).\nexport const campus=[\n'+campus.map(c=>JSON.stringify(c)).join(',\n')+'\n]\nexport const parques='+JSON.stringify(parques)+'\n')
writeFileSync(new URL('../predios/cerramientos/bosaOccidente-colegios.json',import.meta.url),JSON.stringify({predio:'Colegios del occidente de Bosa',fuente:'Linderos y puertas de OpenStreetMap; malla o reja según lo que se ve en la calle',tramos:cercas,porterias:portones})+'\n')
console.log(campus.length+' sitios, '+campus.reduce((s,c)=>s+c.edificios.length,0)+' edificios, '+cercas.length+' tramos, '+portones.length+' puertas')
