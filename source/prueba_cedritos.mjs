// Cedritos y Contador: cada sitio se dibuja en los tres niveles, apoya en el suelo y no pisa la calzada; los locales van a su altura,
// venden lo que dice su aviso y dos vecinos no repiten; las torres son de vivienda, las porterías bajas; y la gente va en el andén.
//   node source/prueba_cedritos.mjs        VER=1 muestra el resumen por calle y el peso de cada celda
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
globalThis.createImageBitmap??=async()=>({width:2048,height:2048,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const {preparar}=await import('./prueba_carga.mjs'),{cargar,limpiar}=await preparar(false)
try{
 const [T,casas,rel,K,D,O,C,CD,L,G]=await Promise.all(['three.module.min','casasPopulares','relieve','cedritos','cedritosDatos','cedritosTorres','cedritosComercio','cedritosComercioDatos','cedritosLocales','cedritosGente'].map(cargar))
 const base=new URL('../dist/',import.meta.url),crudas={},{min,max,floor,hypot}=Math
 const leer=async id=>crudas[id]??=await (async()=>{for(const c of ['urbana/','','norte/']){const b=await readFile(new URL('ciudad/'+c+id+'.bin',base)).catch(()=>null);if(!b)continue;const d=JSON.parse(gunzipSync(b));for(const k of [0,1])for(const p of d[k])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);for(const a of d[3]){a[0]/=10;a[1]/=10}return d}return null})()
 const celda=(x,z)=>floor((x+128)/256)+'_'+floor((z+243)/256),dentro=(r,x,z)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,e]=r[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)s=!s}return s}
 const seg=(x,z,a,b)=>{const u=b[0]-a[0],v=b[1]-a[1],t=max(0,min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)));return hypot(x-a[0]-u*t,z-a[1]-v*t)}
 const holgura=async(x,z,acceso=true)=>{let m=99;for(const id of new Set([celda(x,z),celda(x-12,z),celda(x+12,z),celda(x,z-12),celda(x,z+12)])){const d=await leer(id);if(d)for(const v of d[0])if(acceso||v[2]!=='Vía de servicio')for(let i=1;i<v[3].length;i++)m=min(m,seg(x,z,v[3][i-1],v[3][i])-v[0]/100)}return m}
 const sedes=await readFile(new URL('sedes.js',base),'utf8'),lista=sedes.match(/enCeldas\('([^']+)'\),\(\)=>import\('\.\/cedritos\.js'\)/)?.[1].split(' ')??[]
 assert.deepEqual([...lista].sort(),[...K.celdasCedritos].sort(),'celdas de cedritos.js en sedes.js')
 // --- Sitios ---
 const mats=new Proxy({},{get:(o,k)=>o[k]??={}}),sitios=new Set(),peso={},materiales=new Set(['solid','glass','warm','road','paving','ladrilloFoto','grass','follaje'])
 for(const id of K.celdasCedritos){
  const d=structuredClone(await leer(id));assert.ok(d,'falta la celda '+id);await K.prepararCelda(id);K.arboladoOnce(id,d);const uno=JSON.stringify(d);K.arboladoOnce(id,d);assert.equal(JSON.stringify(d),uno,'arboladoOnce no es idempotente en '+id)
  for(const p of d[1]){if(O.vivienda[id]?.includes(p[0]))assert.equal(p[2],1,'torre de oficina '+p[0]);const b=D.bajas[id]?.find(q=>q[0]===p[0]);if(b)assert.equal(p[1],b[1],'portería alta '+p[0]);if(K.sustituye(p[0]))sitios.add(p[0])}
  peso[id]=[0,0,0]
  for(const n of [0,1,2]){
   let bajo=1e9;const b={g:null,face(m,p){assert.ok(materiales.has(m),'material '+m);peso[id][n]+=p.length-2;for(const [x,y,z] of p){assert.ok(Number.isFinite(x+y+z),'punto roto en '+id);assert.ok(y>-9&&y<60,'altura rara en '+id+' '+[x,y,z]);assert.ok(Math.abs(x-+id.split('_')[0]*256)<235&&Math.abs(z-+id.split('_')[1]*256+115)<235,'fuera de '+id);bajo=min(bajo,y)}},box(m){assert.ok(m);peso[id][n]+=12},rod(){peso[id][n]+=12},tri(){peso[id][n]++}}
   for(const _ of K.dibujar(b,{id},n,d,rel.altura,T,mats));
   if(d[1].some(p=>K.sustituye(p[0])&&![2218472975,2218472976,2218472977,2218472974,2217420342].includes(p[0])))assert.ok(bajo<.05,'un edificio flota en '+id+' nivel '+n)
  }
 }
 for(const i of [2217780741,2218788353,2217780755,2217780737,2217420342,2217420343,2217776664,2217780771,2217780790,2218141240,2218141239,2217772580,2218472973])assert.ok(sitios.has(i),'nadie dibuja '+i)
 for(const id in peso)if(peso[id][2]>400)assert.ok(peso[id][0]<peso[id][2]*.35,'de lejos '+id+' pesa '+peso[id])
 // Pisos, canchas, parqueaderos y muebles, fuera de la calzada. El adoquín sí cruza las entradas de carros.
 const borde=r=>r.flatMap((a,i)=>{const b=r[(i+1)%r.length],n=Math.ceil(hypot(a[0]-b[0],a[1]-b[1])/3)||1;return Array.from({length:n},(_,k)=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])})
 for(const [p] of D.plazas)for(const q of borde(p))assert.ok(await holgura(...q,false)>.3,'plazoleta en la calzada '+q)
 for(const l of K.parqueaderos){for(const p of l.pisos)for(const q of borde(p))assert.ok(await holgura(...q,false)>.3,l.id+' en la calzada '+q);for(const c of l.cupos)if(c.ocupado){assert.ok(await holgura(c.x,c.z)>2,l.id+': carro en la calzada');const d=await leer(celda(c.x,c.z));assert.ok(!d[1].some(p=>dentro(p[3],c.x,c.z)),l.id+': carro dentro de un edificio '+[c.x,c.z])}}
 for(const [x,z,g,l,w] of D.pintadas)for(const [a,b] of [[-l/2,-w/2],[l/2,-w/2],[l/2,w/2],[-l/2,w/2]]){const q=[x+a*Math.cos(g)-b*Math.sin(g),z+a*Math.sin(g)+b*Math.cos(g)],d=await leer(celda(...q));assert.ok(await holgura(...q)>1,'cancha en la calzada '+q);assert.ok(!d[1].some(p=>dentro(p[3],...q)),'cancha dentro de un edificio '+q)}
 for(const id in D.muebles)for(const [t,x,z] of D.muebles[id]){assert.equal(celda(x,z),id,t+' en otra celda '+[x,z]);assert.ok(await holgura(x,z)>1,t+' en la calzada');assert.ok(!(await leer(id))[1].some(p=>dentro(p[3],x,z)),t+' dentro de un edificio '+[x,z])}
 // --- Locales ---
 const cuenta={};let predios=0,iguales=0,todos=0
 for(const [id,[calle,lado,d0,d1,l]] of Object.entries(CD.locales)){
  predios++;assert.ok(l.length,'sin locales '+id);l.forEach(([o,a],i)=>{todos++;assert.ok(L.interiores.includes(o),'oficio sin vitrina '+o);assert.ok(a,'local sin aviso '+id);if(i&&l[i-1][1]===a)iguales++;(cuenta[calle]??={})[o]=(cuenta[calle][o]??0)+1})
  assert.ok(d0>=0&&d1<=11,'franja rara '+id)
 }
 assert.ok(iguales<todos*.03,'avisos repetidos '+iguales);for(const k in CD.ejes)assert.ok(Object.keys(cuenta[k]).length>=6,'pocos oficios en '+k)
 // La vitrina va con el aviso: droguería con droguería y pan con pan.
 const va={cruzverde:'drogueria',colsubsidio:'drogueria',oxxo:'mercado',ara:'mercado',carulla:'mercado',bancolombia:'banco',davivienda:'banco',PANADERÍA:'panaderia',LAVANDERÍA:'lavanderia',ÓPTICA:'optica',PELUQUERÍA:'peluqueria',MASCOTAS:'mascotas',FERRETERÍA:'ferreteria'}
 for(const [,,,,l] of Object.values(CD.locales))for(const [o,a] of l)if(va[a])assert.equal(o,va[a],'la vitrina no va con el aviso '+a)
 // Cada oficio, solo: cabe en su frente, el tablero va sobre la cabeza y nada sale más de medio metro; de media distancia es liviano.
 for(const oficio of L.interiores)for(const w of [2.6,5,9]){const v=[[],[]];for(const n of [2,1])L.local({b:{face:(m,p)=>v[2-n].push(...p)},n,P:(s,y,o)=>[s,y,o],Q:(s,y,o)=>[s,y,o]},{s0:0,s1:w,y:0,o:0,oficio,aviso:'Panadería Ñ',par:['#26282b','#efece4'],semilla:w*31|0})
  assert.ok(v[0].length>60,'vitrina vacía '+oficio);assert.ok(v[0].every(([s,y,o])=>s>-.06&&s<w+.06&&y>-.02&&y<3.2&&o>-.02&&o<.5),oficio+' se sale de su local de '+w);assert.ok(v[1].length<20,oficio+' pesa de media distancia')}
 await L.prepararLogos();assert.ok(L.cadenas.olimpica,'no llegan los logos aparte')
 for(const c in L.cadenas){const v=[];L.tablero({b:{face:(m,p)=>v.push(...p)},n:2,P:(s,y,o)=>[s,y,o]},0,4,2,.6,0,c,[]);assert.ok(v.length>=28&&v.every(([s,y])=>s>-.01&&s<4.01&&y>1.99&&y<2.61),'el letrero no cabe: '+c)}
 // Las casas de verdad: los locales se dibujan sobre cada predio de la lista y la franja no llega a la calzada.
 for(const c of ['-4_-19','-3_-19','-2_-19','-1_-19','0_-19','1_-19','-2_-22','-1_-22','0_-22','-3_-21','-2_-20']){const d=await leer(c);await casas.prepararCelda(c);const n=[0,0,0],suelo=[];for(const k of [0,1,2]){const b=Object.assign(Object.create(null),{face(m,p){n[k]+=p.length-2;if(k===2&&p.every(q=>Math.abs(q[1]-.235)<.004))suelo.push(...p)},box(){},rod(){}});for(const _ of casas.dibujar(b,{id:c},k,{0:d[0],1:d[1].filter(p=>!K.sustituye(p[0])),3:[]},rel.altura,T,mats));}
  assert.ok(suelo.length>8,'sin franja dura en '+c);for(const [x,,z] of suelo)assert.ok(await holgura(x,z)>.8,'la franja llega a la calzada '+[x,z]);assert.ok(n[0]<n[2]*.4&&n[1]<n[2]*.75,'casas pesadas de lejos en '+c+' '+n)}
 // --- Gente ---
 const puntos=[...G.quietos.map(q=>['persona',q[0],q[1]]),...G.puestosCedritos.map(q=>['puesto',q.x,q.z]),...G.caminan.flatMap(([a,b,c,d])=>[0,.25,.5,.75,1].map(t=>['caminante',a+(c-a)*t,b+(d-b)*t]))]
 for(const [t,x,z] of puntos){assert.ok(await holgura(x,z)>.3,t+' en la calzada '+[x,z]);const d=await leer(celda(x,z));assert.ok(!d[1].some(p=>dentro(p[3],x,z)),t+' dentro de un predio '+[x,z])}
 const por={};for(const q of G.genteCedritos)por[celda(q.x,q.z)]=(por[celda(q.x,q.z)]??0)+1;assert.ok(max(...Object.values(por))<=28,'demasiada gente en una celda')
 if(process.env.VER)console.log(cuenta,Object.fromEntries(Object.entries(peso).filter(([,p])=>p[2]>400)))
 console.log(`Cedritos: ${sitios.size} predios propios, ${Object.values(O.vivienda).flat().length} torres de vivienda, ${predios} frentes con ${todos} locales, ${G.genteCedritos.length} personas y ${G.puestosCedritos.length} puestos`)
}finally{limpiar?.()}
process.exit(0)
