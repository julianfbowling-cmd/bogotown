// node source/usmeSur/datos.mjs   (menos de un minuto; escribe dist/usmeSurCalleDatos.js)
// - ventas: puestos del andén donde caben, en las calles de comercio del sur de Usme: fuera de la calzada, sin tapar poste, puerta ni paso.
// - sinArcos: canchas del mapa donde los arcos quedarían en la calle o contra un muro.
// - arbolesFuera: árboles que caen dentro de un edificio de la cuadra vecina y salían por el techo; ciudad.js sólo mira los de su celda.
import {readFile,writeFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {spawnSync} from 'node:child_process'
const salida=new URL('../../dist/usmeSurCalleDatos.js',import.meta.url)
// Segunda vuelta, con los puestos ya escritos: a quién no le cabe el cuerpo donde le tocaría pararse o por donde caminaría.
if(process.argv[2]==='gente'){
 const {cargarCelda,espacio}=await import('../peatones/comun.mjs'),{candidatos,claveGente}=await import('../../dist/usmeSurGente.js'),listas=new Set()
 for(const q of candidatos){const id=Math.floor((q.x+128)/256)+'_'+Math.floor((q.z+243)/256);if(!listas.has(id)){listas.add(id);await cargarCelda(...id.split('_').map(Number))}}
 // En la cuesta una casa medio enterrada no choca entera: también se mira su contorno.
 const casas=new Map();for(const q of [...candidatos,...Object.values((await import('../../dist/usmeSurEjes.js')).ejes).flat(2).map(([x,z])=>({x,z}))])for(const a of [-1,0,1])for(const b of [-1,0,1]){const c=(Math.floor((q.x+128)/256)+a)+'_'+(Math.floor((q.z+243)/256)+b);if(!casas.has(c))casas.set(c,await readFile(new URL('../../dist/ciudad/urbana/'+c+'.bin',import.meta.url)).then(f=>JSON.parse(gunzipSync(f))[1].map(e=>e[3])).catch(()=>[]))}
 const enCasa=(x,z)=>{const c=Math.floor((x+128)/256),j=Math.floor((z+243)/256),X=x*10,Z=z*10;for(const a of [-1,0,1])for(const b of [-1,0,1])for(const r of casas.get((c+a)+'_'+(j+b))??[]){if(Math.abs(r[0][0]-X)>900||Math.abs(r[0][1]-Z)>900)continue;let d=false;for(let i=0,k=r.length-1;i<r.length;k=i++){const [p,q]=r[i],[u,v]=r[k];if((q>Z)!==(v>Z)&&X<(u-p)*(Z-q)/(v-q)+p)d=!d}if(d)return true}return false}
 const mal=(x,z)=>!espacio.fueraCalzada(x,z,.3)||espacio.bloqueo(x,z,.24,null,false)||enCasa(x,z)
 const sin=candidatos.filter(q=>{if(!q.ruta)return mal(q.x,q.z);const [a,b,c,d]=q.ruta;return Array.from({length:14},(_,i)=>i/13).some(t=>mal(a+(c-a)*t,b+(d-b)*t))}).map(claveGente)
 // Los que van y vienen y las parejas que conversan en las calles de comercio, con tope por cuadra.
 const {ejes}=await import('../../dist/usmeSurEjes.js'),TOPE=24,van={},caminan=[],quietos=[],id=(x,z)=>Math.floor((x+128)/256)+'_'+Math.floor((z+243)/256),r1=v=>Math.round(v*10)/10,lejos=(l,x,z,r)=>l.every(q=>Math.hypot(q[0]-x,q[1]-z)>r),fuera=new Set(sin)
 for(const q of candidatos)if(!fuera.has(claveGente(q))){const c=id(q.x,q.z);if((van[c]??0)>=TOPE)sin.push(claveGente(q));else van[c]=(van[c]??0)+1}
 for(const k in ejes)for(const o of ejes[k])for(const g of [1,-1])for(const [paso,ini,que] of [[46,g>0?6:28,0],[62,g>0?36:14,1]]){
  let s=ini,l=0
  for(let i=1;i<o.length;i++){
   const [a,b]=[o[i-1],o[i]],h=Math.hypot(b[0]-a[0],b[1]-a[1])||1,u=(b[0]-a[0])/h,v=(b[1]-a[1])/h
   for(;s<l+h;s+=paso){
    const P=(t,d)=>[a[0]+u*(s-l+t)-v*g*d,a[1]+v*(s-l+t)+u*g*d],c=id(...P(0,5));if((van[c]??0)>=TOPE-1)continue
    if(!listas.has(c)){listas.add(c);await cargarCelda(...c.split('_').map(Number))}
    for(const d of [5.7,5.3,5,6.2,6.8,7.6]){
     const p=que?[P(0,d),P(.95,d)]:[0,4,8,12,16].map(t=>P(t,d));if(p.some(q=>mal(...q))||!lejos(que?quietos:caminan,...p[0],14))continue
     if(que){quietos.push([...p[0],...p[1]].map(r1),[...p[1],...p[0]].map(r1));van[c]=(van[c]??0)+2}else{caminan.push([...p[0],...p[4]].map(r1));van[c]=(van[c]??0)+1}
     break}
   }
   l+=h
  }
 }
 let t=String(await readFile(salida)).replace(/export const sinGente=.*/,'export const sinGente='+JSON.stringify(sin)).replace(/\/\/ Van y vienen[^]*$/,'')
 await writeFile(salida,t+`// Van y vienen por el andén, [x, z, X, Z], y parejas que conversan: quieto en (x,z) mirando hacia (X,Z).\nexport const caminan=${JSON.stringify(caminan)}\nexport const quietos=${JSON.stringify(quietos)}\n`)
 console.log(candidatos.length-sin.length,'personas de',candidatos.length,'·',caminan.length,'caminan ·',quietos.length,'conversan · hasta',Math.max(...Object.values(van)),'por cuadra');process.exit(0)
}
// Se parte sin nada de lo propio: si no, los arcos y los puestos se estorbarían solos.
const {canchas}=await import('../../dist/canchasDatos.js')
await writeFile(salida,`export const arbolesFuera={},ventas=[],sinGente=[],caminan=[],quietos=[],sinArcos=${JSON.stringify(Object.values(canchas).flat().map(c=>c.slice(0,2)))}\n`)
const {cargarCelda,espacio}=await import('../peatones/comun.mjs'),{todas,GALERIA,techoGaleria}=await import('../../dist/usmeSurCalle.js'),{medidas}=await import('../../dist/usmeSurGente.js'),{celdasZona}=await import('../../dist/usmeSurCeldas.js')
const {hypot,round,floor,min,max,atan2,cos,sin}=Math,r1=v=>round(v*10)/10
// Calle, desde y hasta (caja), cada cuántos metros y qué se vende: 0 ropa, 1 fruta, 2 accesorios, 3 comida.
const calles=[
 {re:/^Avenida Carrera 14$/,x:[1900,2500],z:[19150,19722],paso:13,que:[0,2,0,1,0,3,2,0]},
 {re:/^Avenida Carrera 14$/,x:[2540,2602],z:[19800,20480],paso:26,que:[1,0,3,2,1]},
 {re:/^Calle 91 Sur$/,x:[2590,3280],z:[19930,20180],paso:26,que:[1,3,0,2]},
 {re:/^Carrera 6 Este$/,x:[3900,4200],z:[19640,20480],paso:26,que:[1,0,3,1,2]},
 {re:/^Avenida Carrera 14$/,x:[1560,1900],z:[18700,19160],paso:18,que:[1,0,3,2]},
 {re:/^Calle 81 Sur$/,x:[2380,3280],z:[19280,19680],paso:26,que:[1,3,0,2]},
 {re:/^Calle 93 Sur$/,x:[2540,3300],z:[20140,20420],paso:26,que:[1,0,3,2]},
 {re:/^Carrera 13$/,x:[1900,2900],z:[19000,19990],paso:34,que:[3,1,2]},
 {re:/^Carrera 14L$/,x:[900,1700],z:[18200,19420],paso:32,que:[1,3,2,0]},
 {re:/^Carrera 9A$/,x:[2420,2700],z:[19180,19670],paso:24,que:[1,2,0,3]}
]
const leer=async id=>{try{return JSON.parse(gunzipSync(await readFile(new URL('../../dist/ciudad/urbana/'+id+'.bin',import.meta.url))))}catch{return null}}
const dentro=(r,x,z)=>{let d=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,e]=r[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)d=!d}return d}
const mias=new Set(celdasZona),datos=new Map()
for(const id of mias){const [i,j]=id.split('_').map(Number);for(const a of [-1,0,1])for(const b of [-1,0,1]){const q=(i+a)+'_'+(j+b);if(!datos.has(q))datos.set(q,await leer(q))}}
const arbolesFuera={};let n=0
for(const id of [...mias].sort()){
 if(!datos.get(id))continue
 const [i,j]=id.split('_').map(Number),cerca=[-1,0,1].flatMap(a=>[-1,0,1].flatMap(b=>a||b?datos.get((i+a)+'_'+(j+b))?.[1]??[]:[]))
 const malos=datos.get(id)[3].filter(([x,z])=>cerca.some(e=>dentro(e[3],x,z))).map(([x,z])=>[x/10,z/10])
 if(malos.length){arbolesFuera[id]=malos;n+=malos.length}
}
// Sólo se cargan las cuadras que hacen falta: las de las calles y las de las canchas.
const celda=(x,z)=>floor((x+128)/256)+'_'+floor((z+243)/256),pedidas=new Set(todas.flatMap(c=>[celda(c.x-c.L/2,c.z-c.L/2),celda(c.x+c.L/2,c.z+c.L/2)]))
for(const c of calles)for(let x=c.x[0]-40;x<=c.x[1]+168;x+=128)for(let z=c.z[0]-40;z<=c.z[1]+168;z+=128)if(datos.get(celda(x,z))?.[0].some(v=>c.re.test(v[2])))pedidas.add(celda(x,z))
for(const id of pedidas)if(datos.get(id))await cargarCelda(...id.split('_').map(Number))
const sinArcos=todas.filter(c=>[-1,1].some(s=>[-1.5,0,1.5].some(v=>[-.45,.4].some(e=>{const [x,z]=c.m.p(s*(c.L/2+e),v);return !espacio.fueraCalzada(x,z,.6)||espacio.bloqueo(x,z,.3,null,false)})))).map(c=>[c.x,c.z])
const ventas=[]
for(const c of calles){
 const antes=ventas.length,vias=[...mias].flatMap(id=>(datos.get(id)?.[0]??[]).filter(v=>c.re.test(v[2])&&!v[6]))
 let i=0
 for(const [ancho,,,r] of vias)for(let k=1;k<r.length;k++){
  const [a,b]=r[k-1].map(v=>v/10),[p,d]=r[k].map(v=>v/10),L=hypot(p-a,d-b);if(L<1)continue
  const u=(p-a)/L,v=(d-b)/L
  for(let s=.6;s<L;s+=1.7)for(const l of [-1,1]){
   const que=c.que[i%c.que.length],[W,F]=medidas[que],o=ancho/100+max(.75+F/2,[0,1.55,1.3,1.3][que]),x=a+u*s-v*l*o,z=b+v*s+u*l*o,q=(t,g)=>[x-v*l*t+u*g,z+u*l*t+v*g]
   if(x<c.x[0]||x>c.x[1]||z<c.z[0]||z>c.z[1])continue
   const cada=c.paso*(.6+.8*((sin(x*3.7+z*1.3)*43758.5453%1+1)%1));if(ventas.some(w=>hypot(w[0]-x,w[1]-z)<cada))continue
   // La mesa mira hacia adentro del andén; por ahí queda el paso. Nunca en el separador ni en una esquina.
   const esquinas=[-1,0,1].flatMap(g=>[-1,1].map(t=>q(t*F/2,g*W/2)))
   if(esquinas.some(e=>!espacio.fueraCalzada(...e,.35))||espacio.bloqueo(x,z,W/2,null,false)||[-W/2,0,W/2].some(g=>espacio.bloqueo(...q(F/2+.75,g),.45,null,false)))continue
   if([1.4,2.6,4].some(t=>!espacio.fueraCalzada(...q(t,0),.4))||[-6,6].some(g=>!espacio.fueraCalzada(...q(0,g),.1)))continue
   // Con fachada enfrente: en el separador no.
   if(![4,7,10,13].some(t=>{const [X,Z]=q(t,0);return [[0,0],[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>{const [ci,cj]=celda(X,Z).split('_').map(Number);return datos.get((ci+a)+'_'+(cj+b))?.[1].some(e=>Math.abs(e[3][0][0]/10-X)<60&&Math.abs(e[3][0][1]/10-Z)<60&&dentro(e[3].map(t=>[t[0]/10,t[1]/10]),X,Z))})}))continue
   const [gu,gv]=GALERIA.local([x,z]);if(gu>techoGaleria.u[0]-3&&gu<techoGaleria.u[1]+3&&gv>-13&&gv<2)continue
   ventas.push([r1(x),r1(z),round(atan2(-v*l,-u*l)*100)/100+0,que]);i++
  }
 }
 console.log(String(c.re),ventas.length-antes)
}
// La galería de Santa Librada: tres filas de mesas y dos pasillos bajo la polisombra; cada cinco mesas, un paso.
for(const [v,vuelta] of [[-2.7,0],[-6,1],[-7.3,0]])for(let i=0;i<15;i++){if(i%5===4)continue;const [x,z]=GALERIA.p(techoGaleria.u[0]+1.6+i*3.08,v),g=GALERIA.giro+(vuelta?Math.PI:0);ventas.push([r1(x),r1(z),round(g*100)/100,4])}
await writeFile(salida,`// Generado por source/usmeSur/datos.mjs. No editar a mano.\n// Por cuadra, los árboles que caían dentro de un edificio de la vecina.\nexport const arbolesFuera=${JSON.stringify(arbolesFuera)}\n// Puestos del andén: x, z, rumbo y qué venden (0 ropa, 1 fruta, 2 accesorios, 3 comida, 4 mesa de la galería).\nexport const ventas=${JSON.stringify(ventas)}\n// Canchas sin arcos porque no caben.\nexport const sinArcos=${JSON.stringify(sinArcos)}\n// A quien no le cabe el cuerpo junto a su puesto.\nexport const sinGente=[]\n// Van y vienen\nexport const caminan=[],quietos=[]\n`)
console.log(n,'árboles fuera en',Object.keys(arbolesFuera).length,'cuadras ·',ventas.length,'ventas ·',sinArcos.length,'canchas sin arcos de',todas.length)
spawnSync(process.execPath,[new URL(import.meta.url).pathname,'gente'],{stdio:'inherit'});process.exit(0)
