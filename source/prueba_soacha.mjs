// node source/prueba_soacha.mjs [--detalle]
// Soacha, fase 1: empate del relieve, calles continuas, edificios fuera de la calzada y con la fachada a la calle, pasos elevados y peso por celda.
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {paginaUrbana,sectorUrbano} from '../dist/urbana.js'
import {altura,cargarPagina,cargarRelieve} from '../dist/relieve.js'
import {tablerosSoacha,calzadasSoacha} from '../dist/soachaVial.js'
import {calzadasDistritales} from '../dist/operacionTM.js'
import {calzadasFaltantes} from '../dist/recorridosTM.js'
import {invasionTM} from '../dist/carrilTM.js'
import {preparar} from './prueba_carga.mjs'
const {abs,floor,hypot,max,min}=Math,raiz=new URL('../',import.meta.url),detalle=process.argv.includes('--detalle')
const json=r=>JSON.parse(readFileSync(new URL(r,raiz))),gz=r=>JSON.parse(gunzipSync(readFileSync(new URL(r,raiz))))
const nuevas=json('source/soacha/datos/celdas.json'),borde=json('source/soacha/datos/celdas_borde.json'),ruta=id=>'dist/ciudad/urbana/'+id+'.bin'
const guardadas=new Map(),abrir=id=>guardadas.get(id)??guardadas.set(id,gz(ruta(id))).get(id),esNueva=new Set(nuevas.map(c=>c.join('_')))
globalThis.fetch=async r=>new Response(readFileSync(new URL('dist/'+r,raiz)))
await cargarRelieve()
for(let u=-16;u<=-11;u++)for(let v=18;v<=22;v++)if(paginaUrbana(u,v))await cargarPagina(u*768,v*768-115)

// 1. Relieve. En el lindero con lo que ya había no hay escalón, y adentro coincide con las cotas que relieve.py no usó.
let salto=0,donde
for(const [i,j] of nuevas)for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
 if(esNueva.has((i+a)+'_'+(j+b))||!sectorUrbano(i+a,j+b))continue
 for(let k=-120;k<=120;k+=8){
  const x=i*256+a*128+(b?k:0),z=j*256-115+b*128+(a?k:0)
  // Quiebre de la pendiente al cruzar: lo que se aparta de la recta entre 24 m antes y 24 m después.
  const s=abs(altura(x,z)-(altura(x-a*24,z-b*24)+altura(x+a*24,z+b*24))/2);if(s>salto)salto=s,donde=[x,z]
 }
}
assert.ok(salto<1.1,'escalón de '+salto.toFixed(2)+' m en el lindero, '+donde)
const {createHash}=await import('node:crypto'),error=[]
for(const [x,z,h] of gz('source/soacha/datos/cotas.json.gz').puntos){
 if(BigInt('0x'+createHash('md5').update(x+','+z).digest('hex'))%7n)continue
 const X=x/10,Z=z/10,i=floor((X+128)/256),j=floor((Z+243)/256)
 let libre=esNueva.has(i+'_'+j);for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]])if(!esNueva.has((i+a)+'_'+(j+b))&&sectorUrbano(i+a,j+b))libre=false
 if(libre)error.push(abs(altura(X,Z)-h+2550))
}
error.sort((a,b)=>a-b);const media=error.reduce((s,e)=>s+e,0)/error.length
assert.ok(error.length>80&&media<.7&&error[floor(error.length*.95)]<2,'relieve lejos de las cotas: '+media.toFixed(2))

// 2. Calles. Lo que llega al lindero de una cuadra sigue en la vecina, y la Autopista Sur no se corta en ningún sentido.
const cortes=[],cabos=id=>abrir(id)[0].flatMap(v=>[v[3][0],v[3].at(-1)])
for(const [i,j] of nuevas){
 const x0=(i*256-128)*10,z0=(j*256-243)*10
 for(const v of abrir(i+'_'+j)[0])for(const [x,z] of [v[3][0],v[3].at(-1)])for(const [a,b,toca] of [[-1,0,abs(x-x0)<2],[1,0,abs(x-x0-2560)<2],[0,-1,abs(z-z0)<2],[0,1,abs(z-z0-2560)<2]])
  if(toca&&sectorUrbano(i+a,j+b)&&!cabos((i+a)+'_'+(j+b)).some(q=>hypot(q[0]-x,q[1]-z)<12))cortes.push([v[2],x/10,z/10])
}
assert.ok(cortes.length<=12,'calles cortadas en el lindero: '+cortes.length+' '+cortes.slice(0,9).join(' · '))
const autopista=[...nuevas.map(c=>c.join('_')),'-35_58','-36_58'].flatMap(id=>abrir(id)[0].filter(v=>v[2]==='Autopista Sur').map(v=>v[3].map(p=>p.map(q=>q/10))))
for(const sentido of [1,-1]){
 // De cada tramo se pasa al que empieza donde termina; tiene que llegar de un lado al otro.
 const inicio=sentido>0?p=>p[0]>-8960&&p[1]<14800:p=>p[1]>17160,fin=sentido>0?p=>p[1]>17160:p=>p[0]>-8960&&p[1]<14800
 const cola=autopista.filter(l=>inicio(l[0])),vistos=new Set(cola);let llega=false
 while(cola.length){const l=cola.pop();if(fin(l.at(-1))){llega=true;break}for(const q of autopista)if(!vistos.has(q)&&hypot(q[0][0]-l.at(-1)[0],q[0][1]-l.at(-1)[1])<1.5){vistos.add(q);cola.push(q)}}
 assert.ok(llega,'la Autopista Sur se corta '+(sentido>0?'hacia San Mateo':'hacia Bogotá'))
}
assert.ok(!('afuera' in await import('../dist/autopistaSur.js')),'volvieron las bodegas inventadas de después del límite')

// 3. Edificios: ninguno se mete en una calzada, y las cuadras del lado de Soacha ya no están vacías.
let edificios=0;const enVia=[]
const tramo=(x,z,a,b)=>{const u=b[0]-a[0],v=b[1]-a[1],t=max(0,min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)));return hypot(x-a[0]-u*t,z-a[1]-v*t)}
for(const [i,j] of [...nuevas,...borde]){
 const d=abrir(i+'_'+j),propios=d[1].filter(e=>e[0]>=2200000000+8000*4096&&e[0]<2200000000+8200*4096);edificios+=propios.length
 for(const e of propios)for(let k=0;k<e[3].length;k++){
  const [x,z]=e[3][k],q=e[3][(k+1)%e[3].length]
  for(const v of d[0])if(v.length<7)for(let n=1;n<v[3].length;n++)for(const [X,Z] of [[x,z],[(x+q[0])/2,(z+q[1])/2]])if(tramo(X,Z,v[3][n-1],v[3][n])<v[0]/10-1.5)enVia.push([v[2],X/10,Z/10])
 }
}
assert.ok(edificios>18000,'faltan edificios: '+edificios);assert.equal(enVia.length,0,'edificios en la calzada: '+enVia.slice(0,6).join(' · '))
for(const [i,j] of borde)assert.ok(abrir(i+'_'+j)[1].length>20,'cuadra vacía en el borde '+i+'_'+j)
// La fachada mira a la calle más importante que la casa tiene a la vista. Las filas y los bloques de conjunto se visten por todos los lados.
const dentro=(r,x,z)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,d]=r[j];if(b>z!==d>z&&x<(c-a)*(z-b)/(d-b)+a)s=!s}return s}
const area=r=>abs(r.reduce((s,[x,z],k)=>{const [X,Z]=r[(k+1)%r.length];return s+x*Z-X*z},0))/200
let miran=0;const deLado=[]
for(const [i,j] of nuevas.filter((_,k)=>k%6===0)){
 const cerca=[-1,0,1].flatMap(a=>[-1,0,1].map(b=>(i+a)+'_'+(j+b))).filter(id=>sectorUrbano(...id.split('_').map(Number))).map(abrir)
 const calles=cerca.flatMap(d=>d[0].filter(v=>v.length<7)),casas=cerca.flatMap(d=>d[1].map(e=>[e[3],min(...e[3].map(p=>p[0])),max(...e[3].map(p=>p[0])),min(...e[3].map(p=>p[1])),max(...e[3].map(p=>p[1]))]))
 for(const e of abrir(i+'_'+j)[1]){
  if(e[2]===6||e[1]>1&&area(e[3])>190)continue
  const ve=[]
  e[3].forEach(([x,z],k)=>{
   const [X,Z]=e[3][(k+1)%e[3].length],L=hypot(X-x,Z-z),mx=(x+X)/2,mz=(z+Z)/2;if(L<24.5)return
   for(const v of calles)for(let n=1;n<v[3].length;n++){
    const [a,b]=v[3][n-1],u=v[3][n][0]-a,w=v[3][n][1]-b,t=max(0,min(1,((mx-a)*u+(mz-b)*w)/(u*u+w*w||1))),px=a+u*t-mx,pz=b+w*t-mz,D=hypot(px,pz)
    if(D>255||D<5||(Z-z)*px-(X-x)*pz<=.72*L*D)continue
    let tapa=false;for(let q=6;q<D&&!tapa;q+=8){const cx=mx+px*q/D,cz=mz+pz*q/D;tapa=casas.some(c=>cx>c[1]&&cx<c[2]&&cz>c[3]&&cz<c[4]&&dentro(c[0],cx,cz))}
    if(!tapa)ve.push([v[1]*1e4+v[0],e[4].includes(k)])
   }
  })
  if(!ve.length)continue
  miran++;const m=max(...ve.map(v=>v[0]));if(!ve.some(v=>v[0]===m&&v[1]))deLado.push(e[3][0].map(q=>q/10))
 }
}
assert.ok(miran>1200&&deLado.length<miran*.01,'casas con un muro ciego hacia su calle principal: '+deLado.length+' de '+miran+' '+deLado.slice(0,5).join(' · '))
// El archivo de edificios sólo lleva pisos y contorno.
for(const [id,l] of Object.entries(gz('source/soacha/datos/edificios.json.gz')))for(const e of l)assert.ok(e.length===2&&Number.isInteger(e[0])&&e[1].every(p=>p.length===2&&p.every(Number.isInteger)),id)

// Las plazoletas llevan piso completo y no sólo el borde: junto a la Autopista el resto quedaba en pasto.
const adentro=(x,z,r)=>{let s=false;for(let a=0,c=r.length-1;a<r.length;c=a++)if((r[a][1]>z)!==(r[c][1]>z)&&x<(r[c][0]-r[a][0])*(z-r[a][1])/(r[c][1]-r[a][1])+r[a][0])s=!s;return s}
const adoquin=(x,z)=>abrir(floor((x+128)/256)+'_'+floor((z+243)/256))[2].some(q=>q[2]==='adoquin'&&adentro(x*10,z*10,q[1]))
for(const [n,x,z] of [['Mercurio',-10325,16449],['Mercurio',-10340,16470],['Ventura Terreros',-9660,15976],['Terreros',-10060,16080],['Unisur',-10513,16898]])assert.ok(adoquin(x,z),'plazoleta sin piso en '+n+' '+[x,z])
assert.ok(!adoquin(-10337,16430),'la jardinera de Mercurio quedó tapada')

// 4. Pasos elevados: 4,6 m libres sobre la Autopista Sur y rampas de menos del 9,5 %.
const {tableros}=await import('../dist/viaductos.js');let libre=1e9,rampa=0
assert.equal(tablerosSoacha.filter(t=>/^Avenida Calle/.test(t[0])).length,4);assert.ok(tablerosSoacha.filter(t=>t[9]==='losa').length>=8,'faltan puentes sobre la quebrada y el río')
for(const t of tableros.filter(t=>/^Avenida Calle (31|38)$/.test(t[1])&&t[7][0][1]>15800&&t[7][0][0]<-9500)){
 const p=t[7].map(([x,z,h])=>[x,z,altura(x,z)+h])
 for(let k=1;k<p.length;k++){
  const [a,b]=[p[k-1],p[k]];rampa=max(rampa,abs(b[2]-a[2])/hypot(b[0]-a[0],b[1]-a[1]))
  for(const l of autopista)for(let n=1;n<l.length;n++)if(tramo((a[0]+b[0])/2,(a[1]+b[1])/2,l[n-1],l[n])<5.2)libre=min(libre,(a[2]+b[2])/2-.83-altura((a[0]+b[0])/2,(a[1]+b[1])/2))
 }
}
assert.ok(libre>4.6&&libre<20,'gálibo '+libre.toFixed(2));assert.ok(rampa<.095,'rampa '+rampa.toFixed(3))
// La losa de TransMilenio la ponen tres archivos: recorridosTM.js por donde pasa un bus, operacionTM.js hasta La Despensa y
// soachaVial.js lo demás. Entre todos cubren cada carril de OSM, sin huecos en los empalmes ni dos losas en el mismo sitio.
const deOtros=[...calzadasFaltantes,...calzadasDistritales].map(q=>q[0]).filter(l=>l.some(([x,z])=>x<-8600&&z>14400))
const alEje=(x,z)=>{let m=1e9;for(const l of deOtros)for(let k=1;k<l.length;k++)m=min(m,tramo(x,z,l[k-1],l[k]));return m}
const cadaMetro=(l,f)=>{for(let k=1;k<l.length;k++){const [a,b]=[l[k-1],l[k]],L=hypot(b[0]-a[0],b[1]-a[1]);for(let s=.5;s<L;s++)f(a[0]+(b[0]-a[0])*s/L,a[1]+(b[1]-a[1])*s/L)}}
const enJuego=(lon,lat)=>{const a=(lon+74.0526848)*110954,b=(lat-4.6771797)*110585;return [.889*a-.4579*b,-.4579*a-.889*b]} // source/urbana/base.py
let ejeTM=0;const huecosTM=[]
for(const e of gz('source/soacha/datos/osm.json.gz')){
 if(e.tipo!=='w'||e.tags.name!=='TransMilenio'||e.tags.highway!=='service'||e.tags.layer?.startsWith('-'))continue
 let hueco=[]
 // Frente a una estación el bus va corrido hasta dos metros del eje de OSM: ese hueco empieza y termina en la misma losa.
 const cerrar=()=>{if(hueco.length&&(hueco.some(([,,d])=>d>3.4)||hueco[0][2]>2||hueco.at(-1)[2]>2))huecosTM.push(hueco[0].slice(0,2).map(Math.round)+' '+hueco.length+' m');hueco=[]}
 cadaMetro(e.g.map(p=>enJuego(...p)),(x,z)=>{ejeTM++;if(invasionTM(x,z))cerrar();else hueco.push([x,z,alEje(x,z)])});cerrar()
}
assert.ok(ejeTM>6500&&!huecosTM.length,'carril de TransMilenio sin losa: '+huecosTM.join(' · '))
for(const [l,c] of calzadasSoacha){let doble=0;cadaMetro(l,(x,z)=>{if(alEje(x,z)<1.4)doble++});assert.ok(l.length>1&&c===1&&doble<3,'losa doble de '+doble+' m en '+l[0])}

// 5. Peso: archivos, triángulos y mallas contra las cuadras vecinas de Bosa.
const kb=l=>l.reduce((s,id)=>s+statSync(new URL(ruta(id),raiz)).size,0)/1024/l.length
const bosa=[];for(let i=-44;i<=-35;i++)for(let j=46;j<=55;j++)bosa.push(i+'_'+j)
// Las casas se arman de verdad; de sus láminas sólo hace falta el tamaño.
globalThis.createImageBitmap??=async()=>({width:2048,height:16384,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const pesan=[kb(nuevas.map(c=>c.join('_'))),kb(bosa)];assert.ok(pesan[0]<pesan[1]*1.25,'KB por celda '+pesan)
const {construirSector,limpiar}=await preparar(false),antes=globalThis.requestAnimationFrame;globalThis.requestAnimationFrame=f=>setImmediate(f)
const contar=async(ids,n)=>{let t=0,m=0;for(const id of ids){const g=await construirSector(id,n);g.traverse(o=>{if(!o.geometry)return;m++;t+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);o.geometry.dispose()})}return [Math.round(t/ids.length),+(m/ids.length).toFixed(1)]}
try{
 // Las más llenas de cada lado, que son las que cuestan; con --detalle, muchas más.
 const llenas=(l,n)=>[...l].sort((a,b)=>abrir(b)[1].length-abrir(a)[1].length).filter((_,k)=>k%(detalle?3:9)===0).slice(0,n),N=detalle?12:2
 for(const n of detalle?[2,1,0]:[2,1]){
  const s=await contar(llenas(nuevas.map(c=>c.join('_')),N),n),b=await contar(llenas(bosa,N),n)
  console.log({nivel:n,soacha:s,bosa:b});assert.ok(s[0]<b[0]*1.25&&s[1]<b[1]*1.25,'nivel '+n+': Soacha pesa '+s+' y Bosa '+b)
 }
}finally{if(antes)globalThis.requestAnimationFrame=antes;else delete globalThis.requestAnimationFrame;await limpiar()}
console.log({celdas:nuevas.length,edificios,miran,deLado:deLado.length,salto:+salto.toFixed(2),cotas:error.length,errorMedio:+media.toFixed(2),cortes:cortes.length,libre:+libre.toFixed(2),rampa:+rampa.toFixed(3),kbPorCelda:pesan.map(v=>+v.toFixed(1))})
