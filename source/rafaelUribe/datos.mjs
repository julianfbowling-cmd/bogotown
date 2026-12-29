// Rafael Uribe Uribe: cementerio, iglesias, parques, glorietas, cantera, Alcaldía y colegios. Junta los trazos de osm.json (OpenStreetMap,
// ODbL), las huellas de Catastro que ya están en las celdas y lo medido sobre la aérea, y escribe dist/rafaelUribeDatos.js.
//   node source/rafaelUribe/datos.mjs
import {readFileSync,writeFileSync} from 'node:fs'
import {leerCelda} from '../parques/comun.mjs'
const {hypot,round,min,max,floor,ceil,abs}=Math
const osm=JSON.parse(readFileSync(new URL('osm.json',import.meta.url))),r1=v=>round(v*10)/10
const via=id=>{const p=osm[id].map(q=>q.map(r1));return hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.5?p.slice(0,-1):p}
// Vista aérea norte arriba (source/vacios/aerea.mjs): centro y medio lado, 1024 píxeles; da puntos del juego.
const V=(x0,z0,h)=>(...l)=>l.map(([u,v])=>{const a=(u-512)*h/512,b=(512-v)*h/512;return [r1(x0+.889*a-.4579*b),r1(z0-.4579*a-.889*b)]})
const lu=V(-1480,13580,230),vm=V(-2133,11700,220),po=V(-1800,13000,200),cl=V(-2690,12980,160),ce=V(-2002,11921,165),al=V(-1190,12570,160),sj=V(-1330,14090,160),ig=V(-2300,12800,160),ch=V(-850,14520,350),co=V(-1100,12150,230),lz=V(-560,13150,200),ho=V(30,13180,180)
const LAD='#a9583d',GRIS='#8d8d88',OSCURO='#5c5d5e',CREMA='#d8cdb4',CLARO='#e3dcc6',AZUL='#3a66ab',AZULC='#5f97cf',LADR='#b26a50',ASF='#55575a',SINT='#2f5230',PLACA='#a9a79f',BLANCO='#ecebe6',TIERRA='#f3e6cb'
const e=(p,h,q,t,v,c,tc,x={})=>({p,h,q,t,v,c,tc,...x})
// Colegio con las huellas de OpenStreetMap: todas del mismo muro; las cubiertas, una por huella o una para todas.
const deOsm=(ids,h,q,v,c,tc,t='plana')=>ids.map((id,i)=>e(via(id),[h].flat()[i%[h].flat().length],[q].flat()[i%[q].flat().length],t,v,c,[tc].flat()[i%[tc].flat().length]))
// Sólo el pedazo que cae en las celdas de la zona: al norte de z=13069,5 y al oriente de x=127,5 es de San Cristóbal.
const corte=r=>[[0,-1,127.5],[1,1,13069.5]].reduce((q,[k,s,v])=>q.flatMap((a,i)=>{const b=q[(i+1)%q.length],d=s*(a[k]-v),e=s*(b[k]-v),o=d>=0?[a]:[];if(d>=0!==e>=0){const t=d/(d-e);o.push([r1(a[0]+(b[0]-a[0])*t),r1(a[1]+(b[1]-a[1])*t)])}return o}),r)
// Centro y radio medidos en las calzadas del mapa.
const aro=(x,z,r)=>Array.from({length:18},(_,i)=>[r1(x+r*Math.cos(i*Math.PI/9)),r1(z+r*Math.sin(i*Math.PI/9))])
const sitios=[
// ---------- Cementerio del Sur ----------
{id:'cementerio',lindero:ce([238,430],[300,385],[440,300],[520,250],[560,212],[640,200],[714,215],[705,330],[692,440],[680,560],[653,765],[620,773],[540,762],[470,744],[455,735],[400,700],[378,682],[345,690],[275,702],[200,687],[208,600]),
 quitaEn:[ce([238,430],[300,385],[440,300],[520,250],[560,212],[640,200],[714,215],[692,440],[653,765],[540,765],[470,748],[400,705],[345,692],[275,706],[198,690],[206,600])],
 edificios:[e(ce([455,345],[545,352],[522,490],[440,480]),6.4,1,'teja','alta','#dfdcd2','#c4c5bb',{panteon:true}),e(ce([588,362],[678,375],[652,512],[562,500]),6.4,1,'teja','alta','#dfdcd2','#c4c5bb',{panteon:true}),
  e(ce([434,520],[656,566],[650,592],[424,556]),5.4,1,'aguas','alta','#dfdcd2','#aeb3ad',{panteon:true}),e(ce([426,598],[644,642],[640,672],[408,624]),5.4,1,'aguas','alta','#dfdcd2','#aeb3ad',{panteon:true}),
  e(ce([540,364],[574,369],[552,490],[531,487]),3,1,'plana','ciego','#d5d1c6','#8b8a83',{nichos:true}),e(ce([430,572],[640,612],[638,619],[428,580]),2.6,1,'plana','ciego','#d5d1c6','#9a988f',{nichos:true}),
  ...[[452,658],[500,668],[538,676],[574,681],[612,686]].map(([x,y],i)=>e(ce([x,y],[x+25,y+4],[x+13,y+62],[x-11,y+58]),2.7,1,'plana','ciego','#d5d1c6',i%2?'#96948b':'#b5b2a7',{nichos:true})),
  ...[[228,540,40],[226,566,40],[224,596,46],[216,625,100],[210,660,80]].map(([x,y,w],i)=>e(ce([x,y],[x+w,y+w*.17],[x+w-4,y+12+w*.17],[x-4,y+12]),2.4,1,'plana','ciego','#cfcbbf',i%2?'#a5a298':'#8f8d84',{nichos:true})),
  ...[[[386,372],[346,379]],[[344,380],[316,397]],[[314,399],[298,422]],[[286,512],[290,550]],[[291,553],[312,586]],[[314,588],[346,606]]].map(([[a,b],[c,d]],i)=>{const l=hypot(c-a,d-b),x=(d-b)/l*7,y=-(c-a)/l*7;return e(ce([a-x,b-y],[c-x,d-y],[c+x,d+y],[a+x,b+y]),3,1,'plana','ciego','#d9d5ca',i%2?'#8f8d84':'#a5a298',{nichos:true})}),
  e(ce([282,458],[356,472],[348,502],[276,490]),4.6,1,'plana','capilla','#e4e1d8','#c9c7bd'),
  e(ce([556,228],[600,236],[610,280],[630,294],[602,326],[558,314]),4.2,1,'plana','aulas','#dcd6c6','#a3a7a6'),e(ce([650,232],[664,235],[656,276],[642,273]),3.2,1,'plana','ciego','#dcd6c6','#e3e4e0')],
 pisos:[['cement',ce([386,470],[414,508],[412,560],[405,640],[420,684],[392,690],[368,676],[352,640],[376,600],[390,540]),'#8f8f8b'],['cement',ce([412,325],[700,350],[694,372],[546,350],[410,340]),'#8f8f8b'],['cement',ce([680,380],[697,382],[668,744],[650,752]),'#8f8f8b']],
 senderos:[[3,LADR,ce([258,520],[262,556],[282,596],[322,626],[362,634])],[2.6,LADR,ce([466,502],[640,532])],[3,LADR,ce([412,642],[640,684])]],
 filas:[[ce([412,350],[404,470])[0],ce([412,350],[404,470])[1],7,4],[...ce([470,508],[650,540]),8,4],[...ce([440,320],[540,335]),9,4],[...ce([392,500],[398,640]),9,2]]},
// ---------- El Claret: iglesia, colegio y las cuatro islas de la glorieta ----------
{id:'claret',lindero:cl([165,292],[245,272],[318,245],[440,212],[490,205],[545,338],[592,460],[640,562],[597,630],[400,500],[290,400],[200,330]),quitaEn:[cl([165,292],[245,272],[318,245],[440,212],[490,205],[545,338],[592,460],[640,562],[597,630],[400,500],[290,400],[200,330])],
 edificios:[e(cl([490,418],[611,499],[574,574],[434,482]),9.5,1,'aguas','ciego',LAD,'#5f605d',{templo:'claret',lad:true}),e(cl([426,488],[440,480],[566,573],[552,592]),4,1,'plana','aulas',LAD,LADR,{lad:true}),
  e(cl([425,262],[498,292],[438,366],[392,334]),9,2,'aguas','aulas',CLARO,AZUL),e(cl([446,212],[490,207],[512,262],[500,288],[446,258]),7,2,'plana','aulas',CLARO,'#4f86c9'),e(cl([318,246],[442,216],[446,236],[324,268]),4.4,1,'plana','aulas',CLARO,'#2f52a8'),e(cl([520,284],[538,336],[490,404],[478,392],[520,338],[506,300]),7,2,'plana','aulas',CLARO,'#4f86c9'),
  e(cl([204,302],[250,280],[306,336],[278,384]),6.6,1,'curva','alta','#d3cdbf','#77756e'),e(cl([306,366],[380,402],[352,442],[284,392]),5,1,'plana','aulas',CLARO,'#6f6e69')],
 pisos:[['cement',cl([252,280],[318,262],[392,330],[420,370],[380,400],[306,340]),PLACA],['paving',cl([574,574],[614,516],[638,562],[597,626],[556,596]),LADR]],canchas:[['azul',cl([360,272],[414,262],[422,294],[366,304])],['azul',cl([328,332],[394,362],[362,398],[308,364])]],puertas:[]},
{id:'islaA',lindero:cl([606,672],[648,606],[668,602],[738,742],[728,762],[640,786],[606,792],[600,742]),pisos:[],senderos:[[2.6,'#c4bfb2',cl([640,640],[660,700],[700,752])],[2.4,'#c4bfb2',cl([612,770],[650,730],[690,690])]],bosque:[11,7]},
{id:'islaB',lindero:cl([726,588],[800,600],[904,668],[900,694],[790,730],[764,700],[738,632]),pisos:[['paving',cl([728,592],[800,604],[830,640],[812,660],[770,650],[740,636]),LADR]],edificios:[e(cl([836,630],[880,650],[868,680],[824,658]),3.6,1,'plana','aulas','#c9c4b6','#8d9294')],bosque:[8,8]},
{id:'islaC',lindero:cl([606,832],[660,812],[736,802],[812,962],[800,992],[760,980],[620,900]),pisos:[['paving',cl([608,888],[660,878],[660,910],[730,962],[786,900],[810,962],[800,990],[760,978],[622,898]),LADR]],canchas:[['asfalto',cl([704,842],[776,898],[736,956],[664,888])]],infantil:[cl([776,958])[0]]},
{id:'islaD',lindero:cl([818,802],[902,764],[940,802],[930,850],[872,924],[852,908]),pisos:[['paving',cl([832,846],[916,826],[920,860],[890,880],[836,866]),LADR]],canchas:[['asfalto',cl([818,800],[904,780],[916,818],[832,842])]]},
// ---------- Glorieta del Inglés ----------
{id:'ingles',lindero:aro(-2306,12768,18.4),pisos:[['paving',aro(-2306,12768,17.6),'#8f8a86']],glorieta:[-2306,12767]},
// ---------- Parque Zonal Villa Mayor ----------
{id:'villaMayor',claro:true,lindero:vm([525,40],[590,38],[700,70],[780,150],[782,200],[760,380],[742,560],[735,660],[640,720],[585,770],[360,905],[380,800],[400,700],[440,560],[455,430],[480,280],[510,130]),
 edificios:[e(vm([546,670],[575,674],[570,698],[545,694]),3.6,1,'plana','aulas','#d9d6cb','#eceeec')],
 pisos:[['paving',vm([538,46],[570,44],[588,216],[520,292],[556,548],[582,546],[572,640],[566,696],[560,730],[506,722],[500,640],[508,600],[450,596],[444,574],[534,548],[492,296],[556,214]),LADR],['cement',vm([448,566],[540,552],[576,590],[570,668],[552,630],[524,628],[502,664],[504,602],[452,592]),'#b7b4aa'],['paving',vm([506,732],[560,736],[596,748],[590,768],[498,812],[492,800]),LADR]],
 senderos:[[2.2,'#a9a59a',vm([575,80],[640,92],[690,130],[704,190],[704,240],[736,300],[728,360],[704,396],[716,440],[700,510],[680,560],[682,620],[650,670],[610,688])],[3,LADR,vm([600,38],[700,78],[776,150],[780,200],[758,380],[740,560],[730,650],[640,712])],[3.4,LADR,vm([376,912],[440,870],[492,830])]],
 filas:[[...vm([700,120],[706,240]),8,1],[...vm([742,300],[722,420]),8,1],[...vm([724,430],[690,560]),8,1],[...vm([690,580],[640,690]),8,1],[...vm([540,70],[570,200]),12,3],[...vm([520,320],[552,540]),14,3]],palmas:[[640,150],[590,308],[588,405],[565,440],[604,560],[620,620],[660,340],[690,330],[560,470]].map(q=>vm(q)[0])},
{id:'canchasVM',claro:true,quitaEn:[vm([222,374],[362,356],[400,566],[260,590])],lindero:vm([0,410],[68,400],[222,370],[362,350],[400,335],[425,350],[430,480],[425,560],[400,580],[0,640]),
 pisos:[['solid',vm([222,374],[362,356],[400,566],[260,590]),SINT],['paving',vm([72,404],[84,490],[92,552],[120,566],[160,586],[126,620],[0,640],[0,604],[100,588],[82,552]),LADR],['cement',vm([150,490],[196,486],[212,564],[164,572]),'#e2e0d8']],
 canchas:[['juego',vm([222,374],[362,356],[400,566],[260,590])],['azul',vm([84,412],[138,406],[146,488],[90,494])],['asfalto',vm([144,406],[192,400],[198,482],[152,488])],['asfalto',vm([92,498],[146,492],[134,562],[108,556])],['futsalRoja',vm([388,380],[416,376],[420,430],[392,434])]],infantil:[vm([410,474])[0]]},
// ---------- Quiroga: polideportivo y colegios de la Carrera 24 ----------
{id:'poli',lindero:po([524,522],[560,500],[700,470],[725,440],[760,520],[800,530],[805,600],[850,720],[742,752],[584,824],[530,640],[495,530]),
 pisos:[['solid',po([505,530],[540,524],[545,590],[512,592]),'#b8963f'],['solid',po([518,600],[565,592],[568,620],[526,632]),'#b5483a'],['cement',po([600,522],[680,502],[690,540],[612,562]),'#dddad0'],['cement',po([712,572],[800,556],[850,724],[762,752]),ASF],['cement',po([540,648],[606,638],[655,780],[588,800]),'#a7a69e']],
 edificios:[e(po([610,664],[694,636],[728,754],[654,780]),8,1,'aguas','alta',LAD,'#a8442f',{lad:true})],
 anillos:[[po([586,520],[606,506],[688,484],[708,496],[708,524],[694,548],[610,578],[582,572],[574,546]),5,'#a9402f',4]],
 canchas:[['voley',po([512,536],[536,532],[541,586],[517,590])],['asfalto',po([546,656],[602,646],[618,694],[562,706])],['asfalto',po([566,712],[620,700],[646,770],[590,786])]],infantil:[po([762,524])[0]],filas:[[...po([570,500],[560,590]),7,2],[...po([600,490],[700,460]),8,2],[...po([536,652],[584,810]),10,1]]},
{id:'campoQuiroga',lindero:po([716,268],[902,226],[942,470],[800,514],[742,440]),pisos:[],canchas:[],arcos:[po([800,266],[812,300])[0],po([872,470],[880,480])[0]],filas:[[...po([915,240],[945,460]),9,2],[...po([720,262],[900,218]),10,2]]},
{id:'gonzaga',lindero:po([430,350],[540,318],[684,262],[712,340],[742,432],[610,470],[482,528],[440,420]),quitaEn:[po([430,350],[540,318],[684,262],[712,340],[742,432],[610,470],[482,528],[440,420])],
 edificios:[e(po([432,354],[524,324],[530,350],[440,382]),7,2,'plana','aulas',CLARO,'#2a48b5'),e(po([444,392],[552,380],[556,414],[456,446]),7.4,2,'plana','aulas',CLARO,AZUL),e(po([470,446],[560,424],[572,466],[482,500]),7,2,'plana','aulas',CLARO,'#6f6c66'),e(po([482,502],[704,436],[708,450],[486,524]),4.6,1,'plana','aulas',CLARO,AZUL),e(po([608,290],[640,282],[648,346],[628,354]),7,2,'plana','aulas',CLARO,'#2a48b5'),e(po([666,264],[684,262],[730,430],[712,438]),7,2,'plana','aulas',CLARO,AZUL),e(po([640,284],[664,270],[676,342],[650,346]),7,2,'plana','aulas',CLARO,OSCURO)],
 pisos:[['cement',po([556,384],[636,362],[652,436],[576,452]),'#33498f'],['solid',po([638,360],[684,350],[698,430],[656,438]),SINT]],canchas:[['azul',po([562,386],[632,368],[638,402],[572,420])],['voley',po([574,424],[640,406],[646,432],[580,448])],['juego',po([638,360],[684,350],[698,430],[656,438])]]},
{id:'bravoPaez',lindero:via('w41121362'),edificios:deOsm(['w1301869923','w1373716818','w1373716819'],[7.4,7.4,7.4],2,'cinta',LAD,'#75756f'),pisos:[['cement',po([804,596],[930,560],[950,640],[838,664]),'#85837c']],canchas:[['asfalto',po([842,590],[872,582],[890,640],[858,648])],['asfalto',po([884,578],[914,570],[930,628],[900,636])]]},
{id:'restrepoMillan',lindero:via('w39800514'),quita:[2216126178],edificios:deOsm(['w1373716842','w1373716843','w1373716844'],[4.6,5,4.4],1,'aulas',LAD,['#6d6c68','#6d6c68',AZULC]).concat(e(po([330,770],[400,752],[410,790],[345,816]),7.4,1,'curva','alta','#d9d6cb',BLANCO)),pisos:[['cement',po([225,828],[336,808],[362,882],[240,900]),'#605e59']],canchas:[['asfalto',po([250,836],[330,822],[344,870],[262,886])]]},
// ---------- Alcaldía Local, colegios y clínica de la Calle 32 Sur ----------
{id:'alcaldia',lindero:al([200,300],[340,230],[392,410],[426,498],[280,548],[214,400]),quitaEn:[al([208,335],[345,305],[392,440],[424,498],[280,548])],
 edificios:[e(al([210,342],[262,326],[330,515],[284,530]),7.2,2,'plana','cinta','#96583f','#d2bd7a',{lad:true}),e(al([302,342],[350,330],[384,442],[352,452]),7.2,2,'plana','cinta','#96583f','#d2a85e',{lad:true}),e(al([320,470],[380,452],[396,494],[332,512]),4.4,1,'plana','cinta','#96583f','#cfa07a',{lad:true})],
 pisos:[['cement',al([196,300],[338,242],[346,300],[214,332]),'#8b8b88'],['paving',al([252,560],[420,500],[428,520],[262,582]),LADR]],bahias:[[al([200,306])[0],al([318,262])[0]]],portico:al([206,420],[196,400])},
{id:'caycedo',quita:[2216871428],lindero:al([266,592],[470,524],[520,660],[312,708]),quitaEn:[al([266,592],[470,524],[520,660],[312,708])],
 edificios:[e(al([266,592],[312,578],[352,690],[310,700]),7.2,2,'plana','aulas',CLARO,'#2440c0'),e(al([312,578],[392,556],[400,594],[326,626]),7.2,2,'plana','aulas',CLARO,'#2f62d0'),e(al([398,554],[470,528],[498,610],[428,636]),7.8,2,'plana','aulas',CLARO,'#3f78d8'),e(al([394,682],[510,634],[522,660],[398,702]),4.4,1,'plana','aulas',CLARO,'#55534f')],
 pisos:[['cement',al([330,628],[402,598],[424,640],[500,616],[506,634],[394,678],[352,686]),'#c9c4b8']],canchas:[['asfalto',al([360,640],[420,616],[434,646],[374,670])]]},
{id:'ignacio',lindero:al([352,232],[480,200],[620,226],[648,352],[430,440],[410,400]),quitaEn:[al([352,232],[480,200],[620,226],[648,352],[430,440],[410,400])],
 edificios:[e(al([500,288],[616,258],[640,320],[524,356]),9,1,'aguas','capilla',LAD,'#5f605d',{lad:true,templo:'ignacio'}),e(al([356,232],[440,204],[456,290],[382,316]),7,2,'plana','aulas',LAD,'#5a5a57',{lad:true}),e(al([458,212],[498,202],[512,272],[472,284]),7,2,'plana','aulas',LAD,'#5a5a57',{lad:true}),e(al([440,402],[650,338],[654,352],[446,430]),6.8,2,'plana','aulas',LAD,'#63625e',{lad:true})],
 pisos:[['cement',al([388,318],[460,298],[498,392],[418,416]),'#c4bfb3'],['paving',al([624,228],[640,226],[664,300],[650,332],[634,280]),'#b9663c']],canchas:[['azul',al([410,330],[456,318],[480,386],[436,398])]]},
{id:'polideportivo32',lindero:al([490,430],[640,378],[690,500],[640,600],[552,632],[520,560]),quitaEn:[al([555,412],[645,382],[688,480],[602,524])],
 edificios:[e(al([558,412],[644,384],[688,480],[602,520]),8.4,1,'curva','alta','#d3d0c6','#f1f1ee',{flecha:.1})],
 pisos:[['cement',al([500,426],[526,418],[548,428],[578,520],[568,546],[546,548],[528,530],[494,446]),'#e0ddd2'],['cement',al([528,576],[620,542],[646,594],[552,632]),'#5f5f5d']],canchas:[['asfalto',al([530,578],[618,546],[642,592],[554,628])]]},
{id:'holguin',lindero:via('w24038291'),edificios:deOsm(['w1538844589','w1538844590','w1538844591','w1538844593','w1538844594','w1538844595','w1538844596','w1538844587','w1538844588'],[4.6,4.6,4.4,4.6,4.6,4.6,6.4,3.4,3.4],1,'aulas','#d9d0b8',['#5f8fd0','#5f8fd0','#4f86c9','#dcd8c6','#dcd8c6','#dcd8c6','#4f86c9','#8fa4b8','#8fa4b8']),pisos:[],canchas:[]},
// ---------- Santa Lucía: el tanque y su bosque, el colegio, el CADE y los parques ----------
{id:'tanque',lindero:via('w1396726672'),pisos:[['cement',lu([22,566],[84,530],[262,792],[200,862]),'#77756e'],['old',lu([152,560],[200,556],[236,614],[300,690],[352,722],[372,762],[420,772],[480,776],[640,768],[680,716],[640,704],[700,690],[740,680],[716,700],[690,752],[640,784],[560,790],[560,880],[500,910],[390,912],[330,890],[352,800],[330,740],[300,710],[230,622],[156,586]),TIERRA]],
 edificios:[e(lu([490,828],[522,828],[524,862],[490,864]),4.2,1,'plana','alta','#c9d0b0','#9cba4e')],bosque:[9,14,true],tapa:[lu([22,566],[84,530],[262,792],[200,862])]},
{id:'lucia',lindero:via('w24038285'),edificios:deOsm(['w233575889','w233575893','w233575894','w233575895','w233575898','w233575904','w233575905','w233575906','w739117945'],[4.8,4.8,4.8,5.2,4.8,4.4,4.8,6.6,4.8],1,'aulas',CREMA,['#d5d9da','#dfe2e2','#cfd4d5']),pisos:[],canchas:[['asfalto',lu([904,474],[930,462],[976,506],[952,534])]]},
{id:'parqueLucia',quitaEn:[lu([744,622],[838,604],[982,640],[958,716],[824,680],[750,696])],lindero:lu([740,620],[840,602],[1004,640],[1000,722],[950,742],[752,784],[742,700]),pisos:[['solid',lu([846,608],[982,640],[958,716],[824,680]),SINT],['paving',lu([744,622],[838,604],[846,608],[824,680],[806,694],[750,696]),LADR]],canchas:[['juego',lu([846,608],[982,640],[958,716],[824,680])]],infantil:[lu([796,650])[0]]},
{id:'cade',lindero:lu([170,300],[336,254],[392,280],[470,560],[380,636],[355,520],[320,460],[210,370]),quitaEn:[lu([170,300],[336,254],[380,270],[400,400],[460,540],[380,636],[352,520],[310,460],[210,370])],
 edificios:[e(lu([180,290],[272,268],[300,366],[276,374],[254,300],[186,318]),7,2,'plana','aulas',LAD,'#6fb7dc'),e(lu([276,268],[332,258],[344,304],[288,318]),7,1,'plana','alta','#d5d3ca','#c9cbc8'),e(lu([310,356],[372,342],[378,356],[316,372]),4.4,1,'plana','aulas',LAD,'#6fb7dc'),e(lu([350,532],[452,502],[464,546],[362,576]),6.6,2,'plana','cinta',LAD,'#4a4a48',{lad:true}),e(lu([330,460],[356,466],[366,512],[346,520]),4,1,'plana','aulas',LAD,'#5a5957')],
 pisos:[['cement',lu([306,318],[366,310],[370,340],[312,354]),'#b8543c'],['cement',lu([350,300],[392,290],[420,400],[452,498],[360,524],[368,470],[330,440],[300,390],[374,362]),'#8d8b86'],['cement',lu([362,584],[462,554],[474,580],[380,632]),ASF]],canchas:[['futsalRoja',lu([306,318],[366,310],[370,340],[312,354])]]},
// ---------- San Judas Tadeo, San José y Reino de Holanda ----------
{id:'judas',lindero:sj([330,538],[440,538],[520,556],[490,660],[320,612]),quitaEn:[sj([330,538],[440,538],[520,556],[490,660],[320,612])],
 edificios:[e(sj([424,560],[508,560],[490,650],[420,634],[404,600]),8.6,1,'plana','ciego',LAD,'#5f665c',{lad:true,templo:'judas'}),e(sj([332,560],[404,566],[404,600],[420,634],[322,612]),6.6,2,'plana','aulas',LAD,'#77756f',{lad:true})],pisos:[['cement',sj([350,540],[424,544],[420,560],[352,556]),'#b9b2a2']]},
{id:'sanJose',lindero:via('w740855377'),quitaEn:[via('w740855377'),sj([238,480],[345,525],[262,680],[180,640])],edificios:[e(sj([244,518],[262,488],[326,524],[338,540],[262,670],[186,640],[204,610],[254,630],[300,546]),9.4,3,'plana','cinta','#e4e0d4',BLANCO)],pisos:[['cement',sj([248,528],[296,546],[252,626],[208,606]),'#4f5a52']]},
{id:'holanda',quita:[2216896281],lindero:via('w741040469'),quitaEn:[via('w741040469'),sj([262,820],[352,836],[352,890],[290,872])],edificios:[e(sj([298,864],[340,900],[336,908],[308,920],[298,940],[290,972],[234,944],[236,894]),9.6,3,'plana','cinta',CLARO,'#2336b8'),e(sj([275,834],[290,818],[352,846],[348,876],[338,888]),7,2,'plana','aulas',CLARO,BLANCO)],pisos:[['cement',sj([204,874],[230,872],[232,964],[202,962]),'#4f7a58']],canchas:[['futsalVerde',sj([206,876],[229,874],[231,962],[204,960])]]},
{id:'canchaJudas',lindero:sj([420,400],[545,404],[528,522],[402,494]),pisos:[],canchas:[['asfalto',sj([424,404],[472,406],[462,500],[412,490])],['asfalto',sj([484,408],[540,412],[526,512],[476,502])]]},
// ---------- Colegios de la Avenida Primero de Mayo y la Calle 30 Sur ----------
{id:'bartolome',lindero:via('w642708384'),edificios:deOsm(['w1013162176','w1013162177','w1013162178','w1013162179','w1013162180','w1013162181','w1013162182','w1013162183'],[5.2,5.2,5.2,5.2,6.2,4.6,4.6,4.6],1,'aulas','#dcd8cc',BLANCO),pisos:[],canchas:[]},
{id:'sanPablo',lindero:via('w655270830'),edificios:deOsm(['w1013162146','w1013162147','w1013162148','w1013162149','w1013162150','w1013162151','w1013162152'],[9.4,7,7,9.4,7,7,6.6],[3,2,2,3,2,2,2],'cinta',CLARO,[AZUL,'#4f86c9','#6a6966','#5a78c8','#8d9294','#6a6966','#5f5e5b']),pisos:[['cement',co([180,386],[244,384],[246,470],[182,472]),'#4d4d4b'],['solid',co([256,380],[312,328],[362,440],[352,472],[282,482]),SINT]],canchas:[['asfalto',co([188,404],[242,404],[242,448],[188,448])]]},
{id:'sopena',lindero:via('w655270832'),edificios:deOsm(['w1013162159','w1013162160','w1013162161','w1013162162'],[5,4.6,5,4.6],1,'aulas',LAD,['#6d6a66','#8a5a52','#6d6a66','#77716a']),pisos:[],canchas:[['asfalto',co([438,328],[462,322],[466,374],[442,378])]]},
{id:'mesa',lindero:via('w642708447'),quita:[2217969471,2217969472,2217969473],
 edificios:[e(lz([344,668],[364,658],[396,716],[374,730]),4.6,1,'plana','aulas',CLARO,'#2338b8'),e(lz([358,772],[410,740],[438,806],[390,816]),6.4,1,'plana','alta',CLARO,'#2030b0'),e(lz([398,722],[432,712],[470,790],[440,800]),4.6,1,'plana','aulas',CLARO,'#3f66c4'),e(lz([442,800],[470,782],[512,846],[484,866]),4.6,1,'plana','aulas',CLARO,'#3f66c4'),e(lz([470,764],[500,752],[542,828],[512,846]),4.6,1,'plana','aulas',CLARO,'#2f52b8'),e(lz([512,848],[532,838],[578,914],[556,928]),4.6,1,'plana','aulas',CLARO,'#2f52b8'),e(lz([474,888],[500,870],[548,926],[520,950]),6,1,'plana','alta',CLARO,'#2030b0'),e(lz([290,696],[318,684],[330,704],[298,714]),3.6,1,'plana','aulas',CLARO,'#2f52b8')],
 pisos:[['cement',lz([330,828],[372,842],[350,918],[306,896]),'#b9b7af'],['cement',lz([392,850],[450,874],[426,948],[364,926]),'#b9b7af'],['cement',lz([512,740],[540,722],[620,860],[640,900],[612,910]),'#b5b1a6']],canchas:[['asfalto',lz([332,832],[368,844],[348,914],[310,896])],['asfalto',lz([394,854],[446,876],[424,942],[368,922])]]},
// ---------- Hospital San Carlos (el monte que lo rodea) y Cementerio Hebreo del Sur ----------
{id:'hospital',lindero:corte(via('w738588719')),pisos:[['road',ho([380,328],[466,324],[452,548],[372,552]),'#8d8f92'],['road',ho([150,286],[368,262],[372,326],[270,372],[140,340]),'#8d8f92']],bosque:[12,14,true]},
{id:'hebreo',lindero:via('w642708409'),pisos:[],lapidas:true},
{id:'libertador',lindero:via('w645778721'),edificios:deOsm(['w1018299140','w1018299141','w1018299142','w1018299143','w1018299144','w1018299145'],[7.2,7.2,4.4,4.4,5.4,4.4],[2,2,1,1,1,1],'aulas',CLARO,['#7fa04e','#a5583f','#3a66ab','#9fb3c4','#7fa04e','#9fb3c4']),pisos:[],canchas:[]}
]
// ---------- Lo que sale de las celdas ----------
const celdaDe=(x,z)=>floor((x+128)/256)+'_'+floor((z+243)/256)
const dentro=(r,x,z)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,d]=r[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)s=!s}return s}
const celdas=new Map(),leer=id=>{if(!celdas.has(id)){const d=leerCelda(id);if(d)for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);celdas.set(id,d)}return celdas.get(id)}
const medio=r=>[0,1].map(k=>r.reduce((s,p)=>s+p[k],0)/r.length),aSeg=([x,z],a,b)=>{const u=b[0]-a[0],v=b[1]-a[1],t=max(0,min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)));return hypot(x-a[0]-u*t,z-a[1]-v*t)}
const area=p=>abs(p.reduce((t,a,i)=>{const b=p[(i+1)%p.length];return t+a[0]*b[1]-b[0]*a[1]},0))/2
const h=(a,b)=>{const v=Math.sin(a*12.9898+b*78.233)*43758.5453;return v-floor(v)}
const mias=new Set(JSON.parse(readFileSync(new URL('celdas.json',import.meta.url)))),avisos=[]
for(const s of sitios){
 for(const k of ['edificios','pisos','canchas','senderos','quita','puertas','bahias','anillos','arboles'])s[k]??=[]
 const X=s.lindero.map(p=>p[0]),Z=s.lindero.map(p=>p[1]),ids=new Set();for(let x=min(...X)-40;x<=max(...X)+40+64;x+=64)for(let z=min(...Z)-40;z<=max(...Z)+40+64;z+=64)ids.add(celdaDe(x,z))
 const q=new Set(s.quita);s.calles=[]
 s.pisos=s.pisos.map(([m,p,c])=>m!=='paving'&&m!=='old'&&s.canchas.some(q=>!['juego','futbol'].includes(q[0])&&[...q[1],medio(q[1])].some(a=>dentro(p,...a)))?['paving',p,c]:[m,p,c])
 const D=[...ids].map(leer).filter(Boolean)
 for(const d of D){
  for(const p of d[1]){const c=medio(p[3]);if((s.quitaEn??[]).some(r=>dentro(r,...c))||s.edificios.some(b=>dentro(b.p,...c)||p[3].some(a=>dentro(b.p,...a))&&dentro(s.lindero,...c)))q.add(p[0])}
  for(const v of d[0]){if(v[2]==='Vía de servicio')continue;const l=v[3];if(l.slice(1).some((b,i)=>s.lindero.some(p=>aSeg(p,l[i],b)<22)))s.calles.push(l)}
 }
 // Un edificio nuevo no puede pisar la calzada (se corre hasta tres metros hacia adentro) ni una casa que se queda.
 const calzadas=D.flatMap(d=>d[0]).filter(v=>!v[6]&&!(v[2]==='Vía de servicio'&&v[3].every(p=>dentro(s.lindero,...p))))
 for(const b of s.edificios)for(let t=0;t<16;t++){
  let peor=0,dx=0,dz=0
  for(const a of b.p.flatMap((a,i)=>{const c=b.p[(i+1)%b.p.length];return [a,[(a[0]+c[0])/2,(a[1]+c[1])/2],[a[0]*.75+c[0]*.25,a[1]*.75+c[1]*.25],[a[0]*.25+c[0]*.75,a[1]*.25+c[1]*.75]]}))for(const v of calzadas)for(let i=1;i<v[3].length;i++){const [p,q]=[v[3][i-1],v[3][i]],u=q[0]-p[0],w=q[1]-p[1],k=max(0,min(1,((a[0]-p[0])*u+(a[1]-p[1])*w)/(u*u+w*w||1))),x=p[0]+u*k,z=p[1]+w*k,l=hypot(a[0]-x,a[1]-z),f=v[0]/100+1.5-l;if(f>peor){peor=f;const c=medio(b.p),m=hypot(c[0]-x,c[1]-z)||1;dx=(c[0]-x)/m;dz=(c[1]-z)/m}}
  if(peor<.05)break
  if(t>7){const c=medio(b.p);b.p=b.p.map(p=>p.map((v,i)=>r1(c[i]+(v-c[i])*.96)));continue}
  b.p=b.p.map(([x,z])=>[r1(x+dx*min(.5,peor+.1)),r1(z+dz*min(.5,peor+.1))])
 }
 // Pisos y canchas: cada esquina que caiga a menos de medio metro de la calzada se mete hacia el centro.
 const aCalzada=a=>calzadas.reduce((m,v)=>v[3].slice(1).reduce((n,b,i)=>min(n,aSeg(a,v[3][i],b)-v[0]/100),m),99)
 for(const q of [...s.pisos,...s.canchas]){const c=medio(q[1]);q[1]=q[1].flatMap((a,i)=>{const b=q[1][(i+1)%q[1].length],n=q[1].length>4||s.canchas.includes(q)?1:max(1,ceil(hypot(b[0]-a[0],b[1]-a[1])/8));return Array.from({length:s.canchas.includes(q)?1:max(1,ceil(hypot(b[0]-a[0],b[1]-a[1])/9))},(_,k,l=max(1,ceil(hypot(b[0]-a[0],b[1]-a[1])/9)))=>s.canchas.includes(q)?a:[a[0]+(b[0]-a[0])*k/l,a[1]+(b[1]-a[1])*k/l])})
  if(s.canchas.includes(q)){for(let t=0;t<12&&q[1].some(a=>aCalzada(a)<.5);t++)q[1]=q[1].map(p=>p.map((v,i)=>r1(c[i]+(v-c[i])*.97)))}
  else{q[1]=q[1].map(a=>{for(let t=0;t<40&&aCalzada(a)<.6;t++){const l=hypot(c[0]-a[0],c[1]-a[1])||1;a=[a[0]+(c[0]-a[0])/l*.3,a[1]+(c[1]-a[1])/l*.3]}return a.map(r1)});q[1]=q[1].filter((a,i,l)=>{const p=l.at(i-1),n=l[(i+1)%l.length];return hypot(a[0]-p[0],a[1]-p[1])>.15&&aSeg(a,p,n)>.05})}
 }
 const puntos=b=>b.p.flatMap((a,i)=>{const c=b.p[(i+1)%b.p.length],n=ceil(hypot(c[0]-a[0],c[1]-a[1])/2);return Array.from({length:n},(_,k)=>[a[0]+(c[0]-a[0])*k/n,a[1]+(c[1]-a[1])*k/n])})
 for(const b of s.edificios)for(let t=0;t<6;t++){const P=puntos(b);if(!D.some(d=>d[1].some(p=>!q.has(p[0])&&P.some(a=>dentro(p[3],...a)&&p[3].every((c,i)=>aSeg(a,c,p[3][(i+1)%p[3].length])>.8)))))break;const c=medio(b.p);b.p=b.p.map(p=>p.map((v,i)=>r1(c[i]+(v-c[i])*.97)))}
 for(const b of s.edificios)for(const d of D){
  const P=b.p.flatMap((a,i)=>{const c=b.p[(i+1)%b.p.length],n=ceil(hypot(c[0]-a[0],c[1]-a[1])/2);return Array.from({length:n},(_,k)=>[a[0]+(c[0]-a[0])*k/n,a[1]+(c[1]-a[1])*k/n])})
  for(const v of d[0])if(!v[6]&&!(v[2]==='Vía de servicio'&&v[3].every(p=>dentro(s.lindero,...p)))&&P.some(p=>v[3].slice(1).some((k,i)=>aSeg(p,v[3][i],k)<v[0]/100+.3)))avisos.push(s.id+' edificio sobre '+v[2]+' '+medio(b.p).map(round))
  for(const p of d[1])if(!q.has(p[0])&&P.some(a=>dentro(p[3],...a)&&p[3].every((c,i)=>aSeg(a,c,p[3][(i+1)%p[3].length])>.8)))avisos.push(s.id+' edificio sobre predio '+p[0]+' '+medio(b.p).map(round))
 }
 s.quita=[...q].sort();delete s.quitaEn
 for(const b of [...s.edificios.map(b=>b.p),...s.pisos.map(p=>p[1]),...s.canchas.map(p=>p[1])])if(!mias.has(celdaDe(...medio(b))))avisos.push(s.id+' fuera de la ficha '+medio(b).map(round))
 // Árboles: hileras y bosques, fuera de pisos, canchas, edificios, senderos y calles.
 const libre=(p,m=1.6)=>dentro(s.lindero,...p)&&!s.edificios.some(b=>dentro(b.p,...p)||b.p.some((a,i)=>aSeg(p,a,b.p[(i+1)%b.p.length])<2))&&![...s.pisos,...s.canchas].some(c=>dentro(c[1],...p))&&!s.senderos.some(([w,,l])=>l.slice(1).some((b,i)=>aSeg(p,l[i],b)<w/2+m))&&!D.some(d=>d[0].some(v=>v[3].slice(1).some((b,i)=>aSeg(p,v[3][i],b)<v[0]/100+2.4)))&&!s.anillos.some(([r])=>dentro(r,...p))&&!D.some(d=>d[1].some(c=>!q.has(c[0])&&(dentro(c[3],...p)||c[3].some((a,i)=>aSeg(p,a,c[3][(i+1)%c[3].length])<3))))
 for(const [a,b,paso,tipo] of s.filas??[]){const n=round(hypot(b[0]-a[0],b[1]-a[1])/paso);for(let i=0;i<=n;i++){const p=[r1(a[0]+(b[0]-a[0])*i/n),r1(a[1]+(b[1]-a[1])*i/n)];if(libre(p,.6))s.arboles.push([...p,round((tipo===4?9:tipo===1?4:7)+3*h(...p)),tipo])}}
 for(const p of s.palmas??[])if(libre(p,.6))s.arboles.push([...p,7,3])
 if(s.bosque){const [paso,alto,monte]=s.bosque;for(let x=min(...X);x<max(...X);x+=paso)for(let z=min(...Z);z<max(...Z);z+=paso){const p=[r1(x+paso*.7*(h(x,z)-.5)),r1(z+paso*.7*(h(z,x)-.5))];if(!libre(p)||h(p[0],p[1])<.16)continue;s.arboles.push([...p,round(alto*(.7+.5*h(p[1],p[0]))),monte?(h(p[0]+3,p[1])<.7?2:4):round(4*h(p[0]+5,p[1]))])}}
 delete s.filas;delete s.bosque;delete s.palmas;delete s.lapidas
}
const extra=o=>sitios.filter(s=>s[o]).map(s=>{const v=s[o];delete s[o];return v})
// Las torres sueltas se corren hacia su iglesia hasta librar el andén.
const retirar=(q,id)=>{const c=medio(sitios.find(s=>s.id===id).edificios[0].p),V=[...celdas.values()].filter(Boolean).flatMap(d=>d[0]).filter(v=>!v[6]);for(let t=0;t<40&&q.some(a=>V.some(v=>v[3].slice(1).some((b,i)=>aSeg(a,v[3][i],b)<v[0]/100+2)));t++){const m=medio(q),l=hypot(c[0]-m[0],c[1]-m[1]);q=q.map(a=>[r1(a[0]+(c[0]-m[0])/l*.4),r1(a[1]+(c[1]-m[1])/l*.4)])}return q}
const infantiles=extra('infantil').flat(),glorietas=extra('glorieta'),arcos=extra('arcos').flat(),portico=extra('portico')[0],tapas=extra('tapa').flat()
const torres={claret:retirar(cl([538,536],[552,530],[560,546],[546,553]),'claret'),judas:retirar(sj([420,524],[437,528],[433,546],[416,542]),'judas')}
// Portada del Cementerio del Sur: dos galerías de arcos en punta que abren en ángulo desde la entrada, y el muro blanco que da la vuelta.
const portada={alas:[ce([276,697],[346,684]),ce([398,692],[422,722],[460,736])],puerta:ce([352,672],[388,674]),muro:ce([276,701],[214,687],[207,676],[208,600],[238,430],[300,385],[440,300],[520,250],[560,212],[640,200],[714,215],[705,330],[692,440],[680,560],[653,765],[620,773],[540,762],[470,744],[462,738])}
// Cantera de Chircales: tierra pelada en terrazas, la quebrada y los hornos que quedan.
// Tumbas del Cementerio Hebreo: hileras de losas claras, del ancho del triángulo, con un paso cada tres.
const lapidas=[];{const l=sitios.find(s=>s.id==='hebreo').lindero,[a,b]=[l[0],l[2]],L=hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/L,(b[1]-a[1])/L];for(let f=4,n=0;f<90;f+=2.6,n++)for(let t=3;t<L-2;t+=1.55){if(n%4===3)continue;for(const g of [1,-1]){const p=[a[0]+u[0]*t-u[1]*f*g,a[1]+u[1]*t+u[0]*f*g];if(dentro(l,...p)&&!l.some((q,i)=>aSeg(p,q,l[(i+1)%l.length])<1.6))lapidas.push(p.map(r1))}}}
const cantera={suelos:[ch([92,480],[110,400],[150,370],[230,330],[290,250],[330,262],[380,290],[470,330],[545,385],[540,500],[470,515],[400,500],[370,470],[300,470],[240,500],[270,560],[240,640],[200,672],[150,690],[90,720],[60,700],[70,560])],terrazas:[ch([320,440],[345,390],[400,358],[470,355]),ch([330,452],[356,404],[410,372],[478,372]),ch([310,425],[335,372],[395,345],[440,350]),ch([484,392],[500,440],[512,470]),ch([496,388],[514,430],[526,470]),ch([140,520],[128,580],[146,650]),ch([160,540],[170,600],[205,660]),ch([20,680],[32,740],[50,790]),ch([34,670],[46,730],[62,780])],caminos:[ch([300,120],[350,190],[430,250],[510,300],[545,330],[590,410],[640,510],[700,600],[770,710]),ch([540,300],[560,275],[620,265],[700,290],[770,300])]}
// Los caminos de la cantera se callan donde ya hay una calle del mapa.
{for(const r of [...cantera.suelos,...cantera.caminos])for(const [x,z] of r)for(const [u,v] of [[0,0],[60,0],[-60,0],[0,60],[0,-60]])leer(celdaDe(x+u,z+v))
 const V=[...celdas.values()].filter(Boolean).flatMap(d=>d[0]),lejos=p=>V.every(v=>v[3].slice(1).every((b,i)=>aSeg(p,v[3][i],b)>v[0]/100+2.6)),P=[...celdas.values()].filter(Boolean).flatMap(d=>d[1])
 cantera.caminos=cantera.caminos.flatMap(l=>{const o=[[]];for(let i=1;i<l.length;i++){const [a,b]=[l[i-1],l[i]],n=ceil(hypot(b[0]-a[0],b[1]-a[1])/4);for(let k=0;k<=n;k++){const p=[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n];if(lejos(p)&&!P.some(e=>dentro(e[3],...p)||e[3].some((c,j)=>aSeg(p,c,e[3][(j+1)%e[3].length])<2.4)))o.at(-1).push(p.map(r1));else if(o.at(-1).length)o.push([])}}return o.filter(t=>t.length>3)})}
if(process.env.VER)console.log([...new Set(avisos)].join('\n'))
const J=JSON.stringify
writeFileSync(new URL('../../dist/rafaelUribeDatos.js',import.meta.url),`// Generado por source/rafaelUribe/datos.mjs. Linderos y huellas: © colaboradores de OpenStreetMap (ODbL) y Catastro; lo demás, medido sobre la aérea.
export const sitios=[
${sitios.map(s=>J(s)).join(',\n')}
]
export const infantiles=${J(infantiles)},glorietas=${J(glorietas)},arcos=${J(arcos)},portico=${J(portico)},tapas=${J(tapas)}
export const lapidas=${J(lapidas)},rumboLapidas=${r1(Math.atan2(sitios.find(s=>s.id==='hebreo').lindero[2][1]-sitios.find(s=>s.id==='hebreo').lindero[0][1],sitios.find(s=>s.id==='hebreo').lindero[2][0]-sitios.find(s=>s.id==='hebreo').lindero[0][0])*100)/100}\nexport const torres=${J(torres)},portada=${J(portada)},cantera=${J(cantera)}
`)
console.log(sitios.length+' sitios',sitios.reduce((n,s)=>n+s.edificios.length,0)+' edificios',sitios.reduce((n,s)=>n+s.arboles.length,0)+' árboles',sitios.reduce((n,s)=>n+s.quita.length,0)+' predios reemplazados',new Set(avisos).size+' avisos')
// ---------- Rejas de los colegios, la Alcaldía y el polideportivo: van por el lindero donde no hay edificio ni calzada ----------
{
 const tramos=[],porterias=[],con={bravoPaez:'reja-zocalo',restrepoMillan:'reja-zocalo',alcaldia:'reja-zocalo',holguin:'reja-zocalo',lucia:'malla-eslabonada',bartolome:'reja-zocalo',mesa:'malla-eslabonada',poli:'reja-zocalo',campoQuiroga:'malla-eslabonada',baraya:'reja-zocalo',sopena:'reja-zocalo',libertador:'reja-zocalo'}
 for(const s of sitios){
  if(!con[s.id])continue
  const l=s.lindero,m=medio(l),D=[...new Set(l.map(p=>celdaDe(...p)))].map(leer).filter(Boolean),vias=D.flatMap(d=>d[0]).filter(v=>!v[6]),casas=D.flatMap(d=>d[1]).filter(p=>!s.quita.includes(p[0]))
  const bien=p=>!s.edificios.some(b=>dentro(b.p,...p)||b.p.some((a,i)=>aSeg(p,a,b.p[(i+1)%b.p.length])<.9))&&!vias.some(v=>v[3].slice(1).some((b,i)=>aSeg(p,v[3][i],b)<v[0]/100+1.6))&&!casas.some(c=>dentro(c[3],...p))
  let t=[];const suelta=()=>{if(t.length>3){const r=[t[0]];for(let i=1;i<t.length-1;i++)if(aSeg(t[i],r.at(-1),t[i+1])>.12)r.push(t[i]);r.push(t.at(-1));tramos.push({tipo:con[s.id],alto:2.5,color:con[s.id][0]==='m'?'#8a9189':'#30363a',altoZocalo:.45,amplio:true,ligero:true,retiro:.4,dentro:m.map(r1),puntos:r.map(p=>p.map(r1))})}t=[]}
  for(let i=0;i<l.length;i++){const a=l[i],b=l[(i+1)%l.length],n=max(1,ceil(hypot(b[0]-a[0],b[1]-a[1])/2));for(let k=0;k<n;k++){const p=[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n];if(bien(p)&&bien([a[0]+(b[0]-a[0])*(k+1)/n,a[1]+(b[1]-a[1])*(k+1)/n]))t.push(p);else suelta()}}
  suelta()
  // Portón en el punto del lindero más cercano a una calle con nombre, lejos de las esquinas.
  let mejor=null;for(const q of tramos.filter(q=>q.dentro[0]===r1(m[0])&&q.dentro[1]===r1(m[1])))for(let i=1;i<q.puntos.length;i++){const [a,b]=[q.puntos[i-1],q.puntos[i]],L=hypot(b[0]-a[0],b[1]-a[1]);if(L<12)continue;const p=[(a[0]+b[0])/2,(a[1]+b[1])/2],d=vias.filter(v=>v[2]!=='Vía de servicio').reduce((n,v)=>v[3].slice(1).reduce((k,c,j)=>min(k,aSeg(p,v[3][j],c)),n),99);if(!mejor||d<mejor[0])mejor=[d,p]}
  if(mejor)porterias.push({x:r1(mejor[1][0]),z:r1(mejor[1][1]),ancho:5,tipo:'porton',color:'#30363a'})
 }
 writeFileSync(new URL('../predios/cerramientos/rafaelUribe.json',import.meta.url),JSON.stringify({predio:'Colegios, Alcaldía y polideportivo de Rafael Uribe Uribe',fuente:'Linderos de OpenStreetMap; reja o malla supuesta donde no se alcanza a ver',tramos,porterias})+'\n')
 console.log(tramos.length+' tramos de reja, '+porterias.length+' portones')
}
