// Colegios, parques, plaza de mercado, iglesias y patios de Ciudad Bolívar. Los contornos están medidos sobre la aérea o salen del
// predio de Catastro ({lote}); escribe dist/bolivarDatos.js y suma a `quita` los predios viejos que quedan debajo de cada cuerpo.
//   node source/ciudadBolivar/sitios.mjs
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {abrir,celdaDe,dentro,area,medio,que,aTramo} from './lugar.mjs'
const C=new Set(JSON.parse(readFileSync(new URL('celdas.json',import.meta.url)))),lotes=new Map([...C].flatMap(id=>(abrir(id)?.edificios??[]).map(e=>[e.id,{...e,celda:id}])))
const L=id=>{if(!lotes.has(id))throw Error('no existe el predio '+id);return lotes.get(id).p}
const caja=(x,z,l,w,a=0)=>[[-l,-w],[l,-w],[l,w],[-l,w]].map(([s,d])=>[x+(s*Math.cos(a)-d*Math.sin(a))/2,z+(s*Math.sin(a)+d*Math.cos(a))/2])
const LADRILLO='#b0603f',CREMA='#d6cdb9',GRIS='#a9a8a0'
export const sitios=[
 {id:'mercado',nombre:'Plaza de Mercado Los Luceros',cuerpos:[{lote:2215798468,H:9,filas:2,muro:'#e4e4df',mat:'concretoFoto',ante:.2,columnas:'#b9bab4',franja:'#5f9a72',marco:'#8d948f',cubierta:['rayas','#4f8a62','#ece6d2',4.4],letrero:['PLAZA LOS LUCEROS','#2f6b45',4.9]}]},
 {id:'lucero',nombre:'Colegio Nuestra Señora del Lucero',cuerpos:[
  {lote:2215798309,H:8.5,filas:2,muro:'#dedbd2',mat:'concretoFoto',techo:'#8f918c',franja:'#a8573f'},{lote:2215798300,H:6.4,filas:2,muro:LADRILLO,techo:'#4a4d4e',columnas:'#8d5038'},{lote:2215798310,H:6,filas:2,muro:LADRILLO,techo:'#6a6c69'},{lote:2215798301,H:4.6,filas:1,muro:LADRILLO,techo:null,cubierta:['sierra','#6d706d','#575a58',6]}]},
 {id:'bosco',nombre:'Centro Juan Bosco Obrero',cuerpos:[
  {lote:2215036634,H:6.5,filas:2,muro:'#c9c5b8',mat:'concretoFoto',techo:null,cubierta:['dosAguas','#8f9594','#7f8584',2.2]},{lote:2215036635,H:9,filas:3,muro:'#e3e2dc',mat:'concretoFoto',techo:'#dcdcd6',franja:'#27508c'},
  {lote:2215040654,H:7.5,filas:1,muro:'#c9c5b8',mat:'concretoFoto',techo:null,cubierta:['boveda','#2a4fa8','#2a4fa8',3.4],letrero:['CENTRO JUAN BOSCO OBRERO','#27508c',4.6]},
  {lote:2215040662,H:5.2,filas:1,muro:LADRILLO,techo:null,cubierta:['sierra','#a7acaa','#8c918f',6.4]},{lote:2215040664,H:5.6,filas:2,muro:LADRILLO,techo:null,cubierta:['dosAguas','#a3a8a6','#929795',1.8]},{lote:2215040661,H:4.6,filas:1,muro:LADRILLO,techo:'#8fa6b8'},{lote:2215040663,H:5,filas:1,muro:LADRILLO,techo:'#3f78b8'},{lote:2215040653,H:5,filas:2,muro:CREMA,techo:'#a3a8a6'},{lote:2215036636,H:4,filas:1,muro:LADRILLO,techo:'#8f9594'},{lote:2215036638,H:5,filas:1,muro:CREMA,techo:'#3f6fa8'}],
  aljibe:{lote:2215036633},canchas:[[caja(-2650,17955,26,14,-1.2),'#b5583f','#7f8f86'],[caja(-2690,17922,30,17,-.35),'#a9a69d']]},
 {id:'suiza',nombre:'Colegio Confederación Suiza',cuerpos:[
  ...[2214647354,2214647355,2214647356,2214647358,2214647359,2214647360,2214647361].map(lote=>({lote,H:lote===2214647355||lote===2214647354?6.2:4.4,filas:lote===2214647355||lote===2214647354?2:1,muro:'#a9583c',techo:null,marco:'#d9d0bd',cubierta:['pabellones','#b9643f','#a5532f',2.1]}))],
  canchas:[[caja(-2926,17597,32,17,-.55),'#a9a69d'],[caja(-2871,17620,24,15,-.95),'#2f55a5']]},
 {id:'domingo',nombre:'Centro Integrado Santo Domingo',cuerpos:[{lote:2214270770,H:7,filas:2,muro:LADRILLO,techo:'#5b5f60',columnas:'#c9c2b0',letrero:['SANTO DOMINGO','#e9e4d6',4.7]},{lote:2214274698,H:8,filas:1,muro:'#d9d8d2',mat:'concretoFoto',techo:null,cubierta:['boveda','#dfe1de','#d2d5d2',2.6]},{lote:2214647357,H:6.2,filas:2,muro:'#d9d5c6',techo:null,cubierta:['dosAguas','#a8c4bd','#93afa8',1.8]},{lote:2214647364,H:6.5,filas:1,muro:'#b9b6ab',techo:null,cubierta:['dosAguas','#2f55a5','#2a4a92',2]}]},
 {id:'fanny',nombre:'Colegio Fanny Mikey',cuerpos:[{lote:2213824382,H:7.6,filas:2,muro:LADRILLO,techo:'#a8a69d',ante:.7,franja:'#a9a79e',columnas:'#a9a79e',letrero:['COLEGIO FANNY MIKEY','#efe9da',5.3]}],
  bovedas:[[caja(-3462,17644,13,10,.35),'#3f9a63'],[caja(-3452,17660,20,13,.35),'#3f9a63'],[caja(-3420,17676,26,14,.35),'#3f9a63'],[caja(-3407,17655,10,10,.35),'#4fa871'],[caja(-3425,17643,10,10,.35),'#4fa871']],canchas:[[caja(-3388,17605.5,25,13,.5),'#8f918d']]},
 {id:'vargas',nombre:'Colegio José María Vargas Vila',cuerpos:[{lote:2212460151,H:10.6,filas:3,muro:'#dddbd3',mat:'concretoFoto',techo:'#e2e2de',ante:.6,franja:'#8a8f8f',columnas:'#c4703f',letrero:['COLEGIO JOSE MARIA VARGAS VILA','#8a3a2a',8.1]}],canchas:[[caja(-4024,18757,24,15,1.75),'#a9a69d'],[caja(-4030,18792,26,16,1.75),'#a9a69d']]},
 {id:'tesoro',nombre:'Colegio El Tesoro de la Cumbre',quita:[2215437939,2215437943,2215437940,2215437941,2215437942],cuerpos:[
  {p:[[-2400,18805],[-2350.5,18816.8],[-2360,18847],[-2404,18837]],H:8.4,filas:2,muro:'#e4e3de',mat:'concretoFoto',techo:null,cubierta:['rayas','#eceae4','#7b8a8f',10.6,'l']},
  {p:[[-2349.8,18817],[-2313.5,18826],[-2321,18856],[-2357,18848]],H:8.4,filas:2,muro:'#a86a52',techo:null,cubierta:['rayas','#d9b04a','#a04a38',4,'l'],letrero:['EL TESORO DE LA CUMBRE','#f1ead8',5.4]},
  {p:[[-2401,18873],[-2359.5,18883],[-2364.6,18902.4],[-2401.3,18891]],H:7.4,filas:2,muro:'#e4e3de',mat:'concretoFoto',techo:'#e6e5e0',franja:'#b9553a'}],canchas:[[[[-2387,18854.5],[-2365,18859.5],[-2367,18872],[-2390,18866.5]],'#4a7f9a']]},
 {id:'joya',nombre:'Colegio Don Bosco La Joya',quita:[2215822848],cuerpos:[
  {p:[[-2092,18430.6],[-1993,18428],[-1985.6,18443],[-2086.5,18444]],H:6.4,filas:2,muro:LADRILLO,techo:null,cubierta:['sierra','#9fd2bb','#7fb49c',8.2]},{p:[[-2070,18450],[-2041,18445.5],[-2041,18480],[-2068,18480.5]],H:6.4,filas:2,muro:LADRILLO,techo:'#a7bdb4',columnas:'#c9c2b0'},
  {p:[[-2067.5,18485],[-2039.5,18485],[-2039.5,18497],[-2067.5,18496.4]],H:5,filas:1,muro:'#c9a04a',techo:null,cubierta:['rayas','#d9b04a','#ece6d2',4,'l']}],canchas:[[[[-2036,18452],[-2017,18452],[-2017,18476],[-2036,18476]],'#a9a69d']]},
 {id:'calasanz',nombre:'Colegio Calasanz Buenavista',quita:[2216199696],cuerpos:[
  {p:[[-1675.7,17845.6],[-1658.8,17851],[-1695,17924],[-1706.6,17919.5]],H:8,filas:2,muro:'#cfcabb',mat:'concretoFoto',techo:'#c9cac5',franja:'#7f8a90',letrero:['COLEGIO CALASANZ','#2f4a6a',5.6]},{p:[[-1711,17854.6],[-1684,17846],[-1680.4,17854.6],[-1716.5,17869]],H:6.8,filas:2,muro:LADRILLO,techo:'#aeb6bd'},{p:[[-1721.6,17879.6],[-1694,17871],[-1691.5,17878],[-1723.6,17892]],H:6.8,filas:2,muro:LADRILLO,techo:'#aeb6bd'},
  {p:Array.from({length:14},(_,i)=>[-1656+15.4*Math.cos(i*Math.PI/7),17902.5+15.4*Math.sin(i*Math.PI/7)]),H:7.6,filas:2,muro:'#d9d6cc',mat:'concretoFoto',techo:'#d4d5d1',ante:.3},{p:[[-1730.6,17906],[-1707.6,17898.5],[-1705.4,17911.8],[-1724.4,17922]],H:6.4,filas:1,muro:LADRILLO,techo:'#c9cac5'}],
  canchas:[[[[-1763.5,17882],[-1747.4,17874],[-1739.5,17895.5],[-1755.5,17903]],'#b5b2a8'],[[[-1754.5,17905.5],[-1738.6,17898],[-1731.5,17918],[-1745.5,17927.5]],'#b5b2a8']]},
 {id:'garcia',nombre:'Colegio Antonio García',quita:[2216195903,2216195904,2216195905,2216195906],cuerpos:[
  {p:[[-1886.7,17457.5],[-1841,17441.5],[-1833.4,17462],[-1879.8,17477.4]],H:7.6,filas:2,muro:LADRILLO,techo:'#b9bbb5',columnas:'#c9c2b0',letrero:['COLEGIO ANTONIO GARCIA','#efe9da',5]},{p:[[-1871.8,17479.5],[-1845.4,17467.4],[-1833,17490.5],[-1855.7,17498.4]],H:7.6,filas:1,muro:LADRILLO,techo:null,cubierta:['rayas','#4a7fc4','#a9c4e0',5,'l']},
  ...[[1170,1060,17],[1300,1085,16],[1350,1070,10],[1367,1101,10],[1068,1168,14],[1115,1172,15],[1098,1238,12],[1220,1178,17],[1150,1312,13],[1194,1312,13],[1308,998,16]].map(([a,b,l])=>({p:caja(-1900+(a-1132)*.2296,17400+(b-1000)*.2296,l,l*.8,-.42),H:6.6,filas:2,muro:LADRILLO,techo:'#4a82cf',ante:.25}))],
  canchas:[[caja(-1908,17499,36,30,-.42),'#7d8286']]},
 {id:'rojas',nombre:'Colegio José Jaime Rojas',quita:[2215048786,2215048788,2214663702],cuerpos:[{p:[[-2700,18453.6],[-2681.7,18443],[-2671.8,18465.8],[-2692.6,18473]],H:7,filas:2,muro:LADRILLO,techo:null,cubierta:['dosAguas','#b8ddd8','#a3c9c4',1.5]},{p:[[-2715,18488.7],[-2671,18472.2],[-2667.4,18479.6],[-2709.4,18498.5]],H:5.4,filas:1,muro:'#c9c5b8',techo:null,cubierta:['dosAguas','#2f7a4f','#286a44',1.6]},{lote:2214663702,H:5.6,filas:2,muro:LADRILLO,techo:'#5b5f60'}],canchas:[[[[-2734,18490],[-2727.5,18483.5],[-2716,18496],[-2722,18503.5]],'#b5b2a8']]},
 {id:'silvia',nombre:'Iglesia Santa Silvia',quita:[2215048705,2215044670],cuerpos:[{p:[[-2635.8,18446],[-2614,18462],[-2623,18477.4],[-2643,18455]],H:6.6,filas:1,muro:'#c7a98a',techo:null,w:1.1,h:2.6,h0:2,paso:3.6,cubierta:['dosAguas','#4a4f52','#3f4447',4.6],cruz:true,entero:1},{p:[[-2663,18446],[-2638.6,18428.5],[-2633,18437],[-2654,18453.6]],H:4.6,filas:1,muro:'#c7a98a',techo:null,cubierta:['dosAguas','#565b5d','#4a4f52',1.8],entero:1}],torre:[[-2632.4,18442.6],3.2,13]},
 {id:'reina',nombre:'Parroquia Santa María Reina',cuerpos:[{lote:2214622938,H:8,filas:1,muro:LADRILLO,techo:null,w:1.1,h:3,h0:2.4,paso:3.8,cubierta:['dosAguas','#a82f2c','#96302c',3.6],cruz:true,entero:1}]},
 {id:'edificio',nombre:'Edificio comercial de la Carrera 17F',cuerpos:[{lote:2215798313,H:12.4,filas:4,muro:'#e2e1dc',mat:'concretoFoto',techo:'#4a4d4f',franja:'#9a9d9b',columnas:'#c9322d',w:2.4,h:1.7}]},
 {id:'cade',nombre:'SuperCADE Manitas',cuerpos:[{p:[[-3275,17413],[-3262,17405.5],[-3246.5,17430],[-3257,17437.5]],H:8.6,filas:2,muro:'#b9b7af',mat:'concretoFoto',techo:'#a9aaa5',franja:'#8d8f8c',w:2.4,letrero:['SUPERCADE MANITAS','#8a2a2c',4.2]}]},
 {id:'patio',nombre:'Patio de buses de La Alameda',cuerpos:[{lote:2216187392,H:8,filas:2,muro:'#d2d3ce',mat:'concretoFoto',techo:'#dedfda'},{lote:2216187393,H:8.5,filas:1,muro:'#d2d3ce',mat:'concretoFoto',techo:null,cubierta:['dosAguas','#e9e9e4','#dcdcd6',1.6]},{lote:2216187395,H:6.5,filas:2,muro:'#c3c4bf',mat:'concretoFoto',techo:'#d0cfc8'}],
  asfalto:[[-1981,17084],[-1962,17060],[-1924,17009],[-1902,16988],[-1880,16967],[-1856,16934],[-1826,16934],[-1819,17004],[-1834,17040],[-1858,17076],[-1880,17104],[-1908,17138],[-1936,17128]],
  buses:[[-1972,17073,.835,19],[-1960.5,17062.6,.835,18],[-1949,17052,.835,18],[-1937.5,17041.6,.835,17],[-1926,17031,.835,10],[-1855,17010,1.1,4],[-1832,16975,1.35,6]]}
]
// ---------- Parques ----------
export const parques=[
 {id:'illimani',nombre:'Parque Illimaní',lindero:[[-4199,18160],[-4136,18158],[-4118,18290],[-4150,18330],[-4182,18380],[-4205,18430],[-4214,18505],[-4300,18512],[-4300,18380],[-4262,18330],[-4222,18300],[-4196,18270]],
  pisos:[[[[-4190,18263],[-4137,18254],[-4126,18262],[-4121,18284],[-4128,18301],[-4160,18302],[-4190,18294],[-4197,18278]],'#b9745c'],
   // Media luna azul con su franja amarilla, y las tres islas de juegos.
   [[[-4190,18363],[-4190,18351],[-4183,18340],[-4172,18334],[-4158,18334],[-4148,18340],[-4167,18353]],'#476a9c','caucho'],[[[-4181,18340.5],[-4175,18336],[-4166,18351.5],[-4172,18355]],'#d8bd62','caucho'],
   [[[-4238,18365],[-4248,18373],[-4257,18391],[-4250,18399],[-4237,18391]],'#7f86a8','caucho'],[[[-4248,18408],[-4255,18413],[-4275,18443],[-4268,18448],[-4252,18426]],'#a9b0b4','caucho'],[[[-4222,18450],[-4230,18453],[-4239,18490],[-4236,18507],[-4226,18499],[-4222,18471]],'#6f7fb8','caucho'],[[[-4229,18462],[-4233,18470],[-4231,18482],[-4226,18474]],'#c98a9a','caucho']],
  senderos:[[6.4,[[-4122,18303],[-4142,18327],[-4166,18356],[-4182,18387],[-4201,18416],[-4209,18450],[-4216,18502]]],[4.2,[[-4150,18300],[-4200,18306],[-4229,18324],[-4237,18348],[-4236,18380],[-4246,18402],[-4263,18432],[-4273,18470],[-4274,18504]]],[3.6,[[-4192,18296],[-4222,18305],[-4248,18328],[-4266,18352],[-4280,18384],[-4289,18420],[-4288,18446]]],[2.6,[[-4236,18391],[-4208,18385],[-4183,18380]],'#c3c0b6']],
  juegos:[[-4245,18379,.4],[-4243,18388,2.2],[-4259,18421,1],[-4266,18434,2.4],[-4231,18492,.3],[-4229,18477,1.7]],gym:[[-4255,18416,.8],[-4270,18441,2.6]],reja:[[-4194,18162],[-4137,18160],[-4128,18249],[-4187.5,18260]],luces:[[-4202,18180],[-4197,18240],[-4133,18176],[-4126,18236]],campo:[-4164,18210],porton:[-4160,18255],carteles:[[-4128,18276,.2],[-4205,18432,1.2]]},
 {id:'mirador',nombre:'Parque Mirador Illimaní',lindero:[[-4214,17430],[-4190,17431],[-4150,17447],[-4118,17465],[-4095,17488],[-4087,17510],[-4090,17532],[-4097,17560],[-4112,17554],[-4150,17545],[-4182,17538],[-4199,17533],[-4202,17510],[-4207,17480]],
  pisos:[[[[-4211,17437],[-4190,17436],[-4168,17442],[-4149,17451],[-4120,17468],[-4098,17490],[-4091,17510],[-4093,17530],[-4101,17549],[-4112,17546],[-4150,17539],[-4182,17532],[-4197,17528],[-4200,17508],[-4205,17480]],'#e2ddd0','losa'],
   [[[-4193,17452],[-4181,17445],[-4170,17452],[-4176,17466],[-4189,17464]],'#7f9fc8','caucho'],[[[-4198,17471],[-4190,17467],[-4185,17476],[-4182,17485],[-4193,17488]],'#c88fa8','caucho'],[[[-4131,17471],[-4119,17467],[-4104,17484],[-4099,17500],[-4110,17500],[-4121,17493]],'#8f9493','caucho'],[[[-4126,17476],[-4119,17473],[-4111,17483],[-4117,17489]],'#6f7475','caucho'],[[[-4156,17469],[-4139,17465],[-4131,17494],[-4148,17499]],'#3f7a48','caucho']],
  prados:[[[-4146,17512],[-4128,17506],[-4122,17520],[-4140,17526]],[[-4118,17512],[-4106,17508],[-4106,17524],[-4114,17528]]],
  juegos:[[-4183,17454,.9],[-4176,17457,2.6],[-4191,17477,1.4]],gym:[[-4163,17455,.5],[-4159,17457,2]],reja:[[-4157,17468],[-4139,17464],[-4130,17494],[-4148,17500]],luces:[[-4160,17466],[-4128,17497],[-4186,17490],[-4158,17517]],campo:[-4148,17486],porton:[-4152,17499],baranda:[[-4211,17434],[-4190,17433],[-4167,17439],[-4148,17448],[-4118,17465.5],[-4096,17488.5],[-4088.5,17510],[-4090.5,17531]],senderos:[],carteles:[[-4104,17543,2.6]]}
]
// Plazoletas de adoquín de las estaciones del cable.
export const plazas=[[[-3213,16773],[-3189,16773],[-3197.5,16792],[-3201.5,16791.5],[-3208,16785]],[[-3262,17454],[-3248,17450],[-3245,17452],[-3235,17471],[-3214,17455],[-3206,17456],[-3219,17477.5]]]
// ---------- Salida ----------
// En la ladera un edificio largo se parte en terrazas, como están hechos estos colegios: cada una baja menos de cuatro metros.
globalThis.fetch=async p=>{const f=new URL('../../dist/'+String(p).split('?')[0].replace(/^\.\//,''),import.meta.url);if(!existsSync(f))throw Error('falta '+f);return new Response(readFileSync(f))}
const {altura,cargarPagina}=await import('../../dist/relieve.js')
async function terrazas({entero,...c}){
 if(entero)return [c]
 const m=medio(c.p);for(const a of [-60,0,60])for(const b of [-60,0,60])await cargarPagina(m[0]+a,m[1]+b)
 const h=c.p.map(q=>altura(...q)),cae=Math.max(...h)-Math.min(...h);if(cae<4.6)return [c]
 const gx=(altura(m[0]+20,m[1])-altura(m[0]-20,m[1])),gz=(altura(m[0],m[1]+20)-altura(m[0],m[1]-20)),l=Math.hypot(gx,gz),u=[gx/l,gz/l],S=c.p.map(q=>q[0]*u[0]+q[1]*u[1]),a=Math.min(...S),b=Math.max(...S),n=Math.min(Math.ceil(cae/3.6),Math.max(1,Math.floor((b-a)/9)));if(n<2)return [c]
 const corta=(p,lim,g)=>{const o=[];for(let i=0,j=p.length-1;i<p.length;j=i++){const A=(p[j][0]*u[0]+p[j][1]*u[1]-lim)*g,B=(p[i][0]*u[0]+p[i][1]*u[1]-lim)*g;if(A<=0!==B<=0){const t=A/(A-B);o.push([p[j][0]+(p[i][0]-p[j][0])*t,p[j][1]+(p[i][1]-p[j][1])*t])}if(B<=0)o.push(p[i])}return o}
 const r=[];for(let i=0;i<n;i++){const q=corta(corta(c.p,a+(b-a)*(i+1)/n,1),a+(b-a)*i/n,-1).filter((v,k,l)=>Math.hypot(v[0]-l[(k+1)%l.length][0],v[1]-l[(k+1)%l.length][1])>.25);if(q.length>2&&area(q.map(v=>v))!==0&&Math.abs(area(q))>25)r.push({...c,p:q,terraza:1})}
 return r
}
const red=v=>Math.round(v*10)/10,R=p=>p.map(q=>q.map(red)),fallas=[]
const salida=[];for(const s of sitios){
 const quita=new Set(s.quita??[]),cuerpos=[];for(const {lote,p,...o} of s.cuerpos){if(lote)quita.add(lote);for(const c of await terrazas({...o,p:p??L(lote)}))cuerpos.push({...c,p:R(c.p)})}
 // Predios viejos debajo de un cuerpo: se quitan si más de la cuarta parte queda tapada; si es menos, se avisa.
 for(const c of cuerpos)for(const [id,e] of lotes){if(quita.has(id)||Math.hypot(e.p[0][0]-c.p[0][0],e.p[0][1]-c.p[0][1])>130)continue;let n=0,m=0;const xs=e.p.map(q=>q[0]),zs=e.p.map(q=>q[1]);for(let i=.5;i<12;i++)for(let j=.5;j<12;j++){const q=[Math.min(...xs)+(Math.max(...xs)-Math.min(...xs))*i/12,Math.min(...zs)+(Math.max(...zs)-Math.min(...zs))*j/12];if(dentro(q,e.p)){m++;if(dentro(q,c.p))n++}}if(n>m*.25)quita.add(id);else if(n)fallas.push(`${s.id}: el predio ${id} asoma ${(n/m*100).toFixed(0)}% bajo un cuerpo`)}
 for(const c of cuerpos)for(let i=0;i<c.p.length;i++){const a=c.p[i],b=c.p[(i+1)%c.p.length];for(let t=0;t<1;t+=.1){const q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];if(que(q,0).has('via')){fallas.push(s.id+': un cuerpo pisa la calzada en '+q.map(Math.round));break}}}
 // Punto de la calle más cercano a cada cuerpo: hacia allá van la puerta y el letrero.
 for(const c of cuerpos){const m=medio(c.p),[i,j]=celdaDe(m).split('_').map(Number);let d=1e9;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const v of abrir((i+a)+'_'+(j+b))?.vias??[])if(v.nombre!=='Vía de servicio')for(let k=1;k<v.p.length;k++)for(let t=0;t<=1;t+=.1){const q=[0,1].map(e=>v.p[k-1][e]+(v.p[k][e]-v.p[k-1][e])*t),h=Math.min(...c.p.map(w=>Math.hypot(w[0]-q[0],w[1]-q[1])));if(h<d){d=h;c.calle=q.map(red)}}}
 // El letrero va en una sola terraza: la que queda más cerca de su calle.
 {const l=cuerpos.filter(c=>c.letrero&&c.terraza);if(l.length){const f=c=>Math.min(...c.p.map(q=>Math.hypot(q[0]-c.calle[0],q[1]-c.calle[1]))),m=l.reduce((a,c)=>f(c)<f(a)?c:a);for(const c of l)if(c!==m)delete c.letrero}}
 for(const c of cuerpos)delete c.terraza
 let buses;if(s.buses)buses=s.buses.flatMap(([x,z,a,n])=>Array.from({length:n},(_,i)=>[red(x+Math.cos(a)*3.35*i),red(z+Math.sin(a)*3.35*i),+(a-Math.PI/2).toFixed(3)])).filter(([x,z,a],i,l)=>[-5,-2.5,0,2.5,5].every(t=>{const q=[x+Math.cos(a)*t,z+Math.sin(a)*t];return !que(q,1.4).has('via')&&!cuerpos.some(c=>dentro(q,c.p))&&dentro(q,s.asfalto)})&&!l.slice(0,i).some(q=>Math.hypot(q[0]-x,q[1]-z)<3&&false))
 salida.push({id:s.id,nombre:s.nombre,celda:celdaDe(medio(cuerpos[0].p)),quita:[...quita].sort(),cuerpos,...s.canchas&&{canchas:s.canchas.map(([p,...c])=>[R(p),...c])},...s.bovedas&&{bovedas:s.bovedas.map(([p,c])=>[R(p),c])},...s.aljibe&&{aljibe:R(L(s.aljibe.lote))},...s.torre&&{torre:s.torre},...s.asfalto&&{asfalto:s.asfalto},...buses&&{buses}})
}
for(const s of salida)if(s.aljibe)s.quita.push(2215036633)
// Lo que queda sobre un parque sin ser de él.
for(const q of parques)for(const [p] of q.pisos)for(const [id,e] of lotes)if(Math.hypot(e.p[0][0]-p[0][0],e.p[0][1]-p[0][1])<90&&e.p.some(v=>dentro(v,p)))fallas.push(`${q.id}: un piso toca el predio ${id}`)
for(const p of plazas)for(let i=0;i<p.length;i++)for(let t=0;t<1;t+=.1){const a=p[i],b=p[(i+1)%p.length],q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];if(que(q,.3).has('via'))fallas.push('plazoleta sobre la calzada en '+q.map(Math.round))}
writeFileSync(new URL('../../dist/bolivarDatos.js',import.meta.url),`// Lo escribe source/ciudadBolivar/sitios.mjs. Contornos medidos sobre la aérea y predios de Catastro.
export const sitios=[
${salida.map(s=>JSON.stringify(s)).join(',\n')}
]
export const parques=[
${parques.map(s=>JSON.stringify(s)).join(',\n')}
]
export const plazas=${JSON.stringify(plazas)}
`)
console.log(salida.map(s=>`${s.id} ${s.celda} ${s.cuerpos.length} cuerpos, quita ${s.quita.length}${s.buses?', '+s.buses.length+' buses':''}`).join('\n'));console.log(fallas.join('\n'))
