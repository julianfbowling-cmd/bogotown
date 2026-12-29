// Parque Metropolitano El Tunal: suelo, lagos y árboles de las celdas y trazos de dist/parqueTunalDatos.js.
//   node source/parqueTunal/datos.mjs
// Lee osm.json (OpenStreetMap, ODbL) y arboles.json (censo del Jardín Botánico). En las celdas del parque:
//  1. Quita las zonas y los árboles que caen dentro del lindero, menos los senderos del borde.
//  2. Pone el prado con el lindero, los lagos y, sólo para el mapa y para no sembrar encima ('mapa'),
//     los senderos y las canchas: esos los dibuja parqueTunal.js.
//  3. Siembra los árboles del censo, sin tapar senderos, canchas ni edificios.
// Es idempotente.
import {readFileSync,writeFileSync} from 'node:fs'
import {aJuego,leerCelda,escribirCelda} from '../parques/comun.mjs'
const aqui=new URL('./',import.meta.url).pathname,leer=f=>JSON.parse(readFileSync(aqui+f,'utf8'))
const {hypot,round,min,max,abs,floor}=Math
const vias=new Map(leer('osm.json').vias.map(v=>[v.id,{...v,p:v.g.map(q=>aJuego(...q))}]))
const LINDERO=1377259992,ETIQUETA='tunal'
const cerrar=r=>hypot(r[0][0]-r.at(-1)[0],r[0][1]-r.at(-1)[1])<.5?r.slice(0,-1):r
const lindero=cerrar(vias.get(LINDERO).p)
// Tipo de piso y ancho en metros, medidos en la aérea. 0 gris del abanico, 1 concreto, 2 ladrillo, 3 asfalto.
const ANCHOS={2:{7.6:[700702787,700702796,700702788],4.6:[700694820,700702790,700702791,61129910,61129929,61129927,61129836,700702797,700702799,700702781,61129909,884207977],
  3:[700702785,641339131,641339132,641339133,61129939,61129886,1210851582,700702795,1000965850,1210851581,700702798,61129877,61129911]},
 3:{5.2:[61129838,398707525],5:[398707094],2.4:[1000965833]},
 1:{4.6:[884207976],2:[1378770818,61129842]},
 0:{1.7:[61129915,61129916,61129917,61129918,61129919,61129921,61129924,61129925,61129926,61129934,61129935,61129933,1378182200,1389210057]}}
const especial=new Map(Object.entries(ANCHOS).flatMap(([t,g])=>Object.entries(g).flatMap(([w,ids])=>ids.map(id=>[id,[+t,+w]]))))
// Pasos bajo techo, calzadas de servicio, pasillos de parqueadero y tramos que dibuja otro módulo.
const FUERA=new Set([1175164283,1175748411,1175748416,1175748417,1175748419,700694816,700694814,1020814347,1020823746,1021843428,700694826,641339128,700694808,232723006,232723007,232723003,700702800,700702801,700702802,1175748413,62115222,61129936])
const dentro=(r,x,z)=>{let s=false;for(let a=0,b=r.length-1;a<r.length;b=a++){const [xa,za]=r[a],[xb,zb]=r[b];if((za>z)!==(zb>z)&&x<(xb-xa)*(z-za)/(zb-za)+xa)s=!s}return s}
const distSeg=(x,z,[a,b],[c,d])=>{const dx=c-a,dz=d-b,l=dx*dx+dz*dz,t=l?max(0,min(1,((x-a)*dx+(z-b)*dz)/l)):0;return hypot(x-a-t*dx,z-b-t*dz)}
const distLinea=(l,x,z,anillo)=>{let m=1/0;for(let k=anillo?0:1;k<l.length;k++)m=min(m,distSeg(x,z,l[(k||l.length)-1],l[k]));return m}
const medio=r=>[r.reduce((s,p)=>s+p[0],0)/r.length,r.reduce((s,p)=>s+p[1],0)/r.length]
const area=r=>r.reduce((s,[a,b],k)=>{const [c,d]=r[(k+1)%r.length];return s+a*d-c*b},0)/2
const r1=v=>round(v*10)/10,pts=r=>r.map(q=>q.map(r1))
// La plaza de la biblioteca la dibuja hitosOccidente.js.
const biblioteca=([x,z])=>hypot(x+2316,z-14250)<85&&x>-2378||x>-2262
const celdas=[];for(let i=-13;i<=-9;i++)for(let j=55;j<=59;j++){const id=i+'_'+j,d=leerCelda(id);if(d)celdas.push({i,j,id,d,x0:i*256-128,z0:j*256-243})}
const calzadas=celdas.flatMap(c=>c.d[0]).filter(v=>!v[6]&&v[2]!=='Vía de servicio').map(v=>[v[0]/100,v[3].map(([x,z])=>[x/10,z/10])])
// El sendero termina en el bordillo: se quita lo que cae sobre una calzada de la calle.
function sinCalzada(l,w){
 const s=[];let r=null
 const ok=(x,z)=>!calzadas.some(([m,q])=>distLinea(q,x,z)<m+w/2+.35)
 for(let k=0;k<l.length;k++){
  const a=l[k],b=l[k+1]??a,L=hypot(b[0]-a[0],b[1]-a[1]),n=max(1,Math.ceil(L/1.5)),todo=Array.from({length:n+1},(_,i)=>ok(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n))
  if(todo.every(Boolean)){if(!r){r=[a];s.push(r)}if(L>.05)r.push(b);continue}
  for(let i=0;i<=n;i++){const p=[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n];if(!todo[i]){r=null;continue}if(!r){r=[p];s.push(r)}else if(hypot(p[0]-r.at(-1)[0],p[1]-r.at(-1)[1])>.05)r.push(p)}
 }
 return s.filter(q=>q.length>1&&q.reduce((t,p,i)=>i?t+hypot(p[0]-q[i-1][0],p[1]-q[i-1][1]):0,0)>2.5)
}
const caminos=[]
for(const v of vias.values()){
 if(!v.tags.highway||FUERA.has(v.id)||v.tags.highway==='corridor')continue
 const m=medio(v.p);if(biblioteca(m)&&!especial.has(v.id))continue
 const [t,w]=especial.get(v.id)??[1,2.2]
 for(const l of sinCalzada(v.p,w))caminos.push([t,w,pts(l)])
}
// Rectángulo de una cancha de cuatro puntas: centro, rumbo del largo, largo y ancho.
const caja=r=>{r=cerrar(r);const c=medio(r),a=hypot(r[1][0]-r[0][0],r[1][1]-r[0][1]),b=hypot(r[2][0]-r[1][0],r[2][1]-r[1][1]),[p,q]=a>=b?[r[0],r[1]]:[r[1],r[2]]
 return [r1(c[0]),r1(c[1]),+Math.atan2(q[1]-p[1],q[0]-p[0]).toFixed(4),r1(max(a,b)),r1(min(a,b))]}
// 'azul': básquet con las zonas pintadas de azul (mitad sur de la rueda norte); 'malla': las tres del centro.
const AZULES=new Set([61129894,61129898,61129899,61129901,61129900]),TRIPLES=new Set([61129895,61129896,61129897,61129856,61129859,61129866])
const canchas=[],SIN=new Set([1210851583,61129857,705645496])
for(const v of vias.values())if(v.tags.leisure==='pitch'&&!SIN.has(v.id))
 canchas.push([v.tags.sport==='soccer'?'sintetica':v.tags.sport==='tennis'?'tenis':AZULES.has(v.id)?'azul':TRIPLES.has(v.id)?'triple':'negra',...caja(v.p)])
const anillo=id=>pts(cerrar(vias.get(id).p))
// Trazos sin OSM, leídos en la aérea de 520 m y 1400 píxeles centrada en (cx,cz).
const aerea=(cx,cz,u,v)=>{const e=(u-700)*520/1400,n=(700-v)*520/1400;return [cx+.889*e-.4579*n,cz-.4579*e-.889*n]}
const bmx=[[470,468],[395,440],[330,425],[285,410],[250,402],[225,412],[215,435],[230,458],[270,468],[330,478],[395,490],[418,503],[418,522],[390,533],[330,525],[270,510],[225,498],[200,495],[192,510],[205,525],[250,535],[330,545],[400,550],[450,543],[490,525],[503,510],[498,490],[470,468]]
const datos={caminos,servicio:[62115222,61129936].map(id=>pts(vias.get(id).p)),canchas,atletismo:caja(vias.get(705645496).p),beisbol:anillo(61129857),
 patines:{pista:anillo(61129874),blanco:anillo(1210851583)},lotes:[anillo(61129876),anillo(62115192)],
 lagos:[1383375645,1383375648,1383375649].map(anillo),juegos:anillo(1000965835),ovalo:anillo(61129911),
 juegosChicos:[232723008,232723009,232723010,232723011,1593771255,1593771258,1593771259,1593771260,1593771261,1378770830,1378770831].map(anillo),
 bmx:bmx.map(q=>pts([aerea(-2720,14760,...q)])[0]),
 reja:[1373167433,1373167427,1373167426,1373167428,1373167429,1373167432].map(id=>pts(vias.get(id).p))}
const js=Object.entries(datos).map(([k,v])=>`export const ${k}=${JSON.stringify(v)}`).join('\n')
writeFileSync(new URL('../../dist/parqueTunalDatos.js',import.meta.url),'// Generado por source/parqueTunal/datos.mjs con datos de © colaboradores de OpenStreetMap (ODbL 1.0). No editar a mano.\n'+js+'\n')

// --- Celdas ---
function recortar(r,c){
 for(const [e,k,g] of [[0,c.x0,1],[0,c.x0+256,-1],[1,c.z0,1],[1,c.z0+256,-1]])r=r.flatMap((q,n)=>{
  const p=r[(n+r.length-1)%r.length],a=(p[e]-k)*g,b=(q[e]-k)*g,s=[]
  if(a*b<0){const t=a/(a-b);s.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}
  if(b>=0)s.push(q);return s})
 return r
}
// Tramos de una línea dentro de la celda.
function cortar(l,c){
 const s=[];let r=null
 for(let k=1;k<l.length;k++){
  let [a,b]=[l[k-1],l[k]],t0=0,t1=1
  for(const [e,m,g] of [[0,c.x0,1],[0,c.x0+256,-1],[1,c.z0,1],[1,c.z0+256,-1]]){const p=(a[e]-m)*g,q=(b[e]-m)*g;if(p<0&&q<0)t1=-1;else if(p*q<0){const t=p/(p-q);if(p<0)t0=max(t0,t);else t1=min(t1,t)}}
  if(t1<=t0){r=null;continue}
  const en=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
  if(!r||t0>0){r=[en(t0)];s.push(r)}
  r.push(en(t1));if(t1<1)r=null
 }
 return s.filter(q=>q.length>1)
}
const dm=r=>r.map(([x,z])=>[round(x*10),round(z*10)]).filter((q,k,l)=>!k||q[0]!==l[k-1][0]||q[1]!==l[k-1][1])
const giro=([x,z,a,L,W])=>{const u=Math.cos(a),v=Math.sin(a);return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([p,q])=>[x+p*L/2*u-q*W/2*v,z+p*L/2*v+q*W/2*u])}
const estadio=(()=>{const [x,z,a]=datos.atletismo,p=[];for(const l of [1,-1])for(let k=0;k<=12;k++){const g=l*-Math.PI/2+Math.PI*k/12,u=l*42.2+46.5*Math.cos(g),v=46.5*Math.sin(g);p.push([x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)])}return p})()
const ocupado=[...canchas.map(c=>giro(c.slice(1))),estadio,datos.beisbol,datos.patines.pista,...datos.lotes,datos.juegos]
const cefe=[[-2999.6,14784.1],[-3045.7,14825.5],[-3207.3,14645.5],[-3161.2,14604.1]],macizos=[cefe,...[61129937,61129932,641339135,233575897,233899495,700702788,233899489,233899490,233899491,233899492,1463826129,233575892,233575901,1593771254].map(anillo),datos.ovalo,
 ...celdas.flatMap(c=>c.d[1]).map(e=>e[3].map(([x,z])=>[x/10,z/10])).filter(r=>dentro(lindero,...medio(r)))]
const cerca=(r,x,z,m)=>dentro(r,x,z)||distLinea(r,x,z,true)<m
for(const c of celdas){
 const d=c.d,q=r=>r.map(([x,z])=>[x/10,z/10])
 d[2]=d[2].filter(z=>{
  if(z[2]===ETIQUETA||z[3]===ETIQUETA)return false
  if(z[0]>8)return true
  const r=q(z[1]),m=z[0]<6?medio(r):r[r.length>>1],[a,b]=z[0]<6?m:[(r[(r.length>>1)-1][0]+m[0])/2,(r[(r.length>>1)-1][1]+m[1])/2]
  if(!dentro(lindero,a,b)||biblioteca([a,b])&&z[0]>1)return true
  return z[0]>=6&&distLinea(lindero,a,b,true)<9
 })
 // Los del borde de la calle y los de la biblioteca se quedan.
 d[3]=d[3].filter(a=>a[5]!==ETIQUETA&&(!dentro(lindero,a[0]/10,a[1]/10)||biblioteca([a[0]/10,a[1]/10])))
 const pasto=dm(recortar(lindero,c));if(pasto.length>2&&abs(area(pasto))>3000)d[2].unshift([1,pasto,'prado',ETIQUETA])
 for(const l of datos.lagos){const r=dm(recortar(l,c));if(r.length>2&&abs(area(r))>300)d[2].push([3,r,'cobertura',ETIQUETA])}
 for(const o of ocupado){const r=dm(recortar(o,c));if(r.length>2&&abs(area(r))>200)d[2].push([5,r,'mapa',ETIQUETA])}
 for(const [t,w,l] of caminos)for(const r of cortar(l,c)){const p=dm(r);if(p.length>1)d[2].push([w>3.5||!t?7:6,p,'mapa',ETIQUETA])}
}
const PERFILES={1:['urapan'],2:['eucalipto'],3:['sauce'],4:['roble','nogal','cedro'],5:['caucho'],6:['acacia','leucaena','carbonero'],7:['liquidambar','estoraque'],8:['guayacan'],9:['magnolio','magnolia','eugenia','holly'],10:['yarumo','schefflera','pategallina'],11:['sangregao','higuerillo','drago'],12:['cerezo','aliso','arrayan','laurel','jazmin'],
 13:['cipres','tuya'],15:['araucaria','pino candelabro'],14:['pino','romeron'],16:['palma de cera','palma blanca'],17:['palma yuca','palmiche'],18:['chicala','chirlobirlo'],19:['fucsia','cayeno','siete cueros','abutilon'],20:['cajeto'],21:['falso pimiento'],22:['alcaparro','canafistula'],23:['sauco']}
const ascii=s=>s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g,'')
const perfil=n=>{const a=ascii(n);for(const k of [1,2,3,4,5,6,7,8,9,10,11,12,13,15,14,16,17,18,19,20,21,22,23])if(PERFILES[k].some(t=>a.includes(t)))return k;return 0}
const forma=(h,s)=>{const n=ascii(s),t=l=>l.some(k=>n.includes(k));return h<3?8:t(['palma','palmiche'])?6:t(['cipres','pino','araucaria'])?7:t(['eucalipto','urapan','sauce','chopo','alamo'])?4:t(['caucho','roble','guayacan','acacia','nogal'])?5:3}
const arboles=leer('arboles.json').arboles.map(([cod,lon,lat,h,n])=>{const [x,z]=aJuego(lon,lat);return {cod,x,z,h,n}}).filter(a=>a.h>=2).sort((a,b)=>b.h-a.h||a.cod-b.cod)
const TOPE=330,puestos=[];let fuera=0
for(const a of arboles){
 const c=celdas.find(c=>a.x>=c.x0&&a.x<c.x0+256&&a.z>=c.z0&&a.z<c.z0+256)
 if(!c||biblioteca([a.x,a.z])||!dentro(lindero,a.x,a.z)||c.d[3].length>=TOPE){fuera++;continue}
 const aire=max(.8,min(2.6,a.h*.16))
 if(caminos.some(([,w,l])=>distLinea(l,a.x,a.z)<w/2+aire*.6)||ocupado.some(o=>cerca(o,a.x,a.z,aire))||macizos.some(o=>cerca(o,a.x,a.z,aire+1))||datos.lagos.some(o=>cerca(o,a.x,a.z,1.5))
  ||c.d[0].some(v=>distLinea(v[3].map(([x,z])=>[x/10,z/10]),a.x,a.z)<v[0]/100+1.2)||c.d[2].some(z=>z[0]>=6&&z[0]<9&&z[2]!=='mapa'&&distLinea(z[1].map(([x,y])=>[x/10,y/10]),a.x,a.z)<2.4)
  ||puestos.some(([x,z,s])=>hypot(x-a.x,z-a.z)<min(3.4,1.2+a.h*.12)&&s)){fuera++;continue}
 c.d[3].push([round(a.x*10),round(a.z*10),min(26,round(a.h*2)/2),forma(a.h,a.n),perfil(a.n),ETIQUETA]);puestos.push([a.x,a.z,1])
}
let cambios=0;for(const c of celdas)cambios+=escribirCelda(c.id,c.d)
console.log('caminos',caminos.length,'canchas',canchas.length,'árboles',puestos.length,'sin puesto',fuera,'celdas que cambian',cambios)
console.log(celdas.map(c=>c.id+':'+c.d[3].length).join(' '))
