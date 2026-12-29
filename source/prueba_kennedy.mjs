// Kennedy Central, Timiza y Villa del Río: cada sitio se dibuja en los tres niveles sobre el suelo, choca donde se ve, no pisa la
// calzada y se llega caminando a su entrada; el lago está a nivel y los parques no tienen árboles encima de las canchas.
//   node source/prueba_kennedy.mjs
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as T from '../dist/three.module.min.js'
const dist=new URL('../dist/',import.meta.url),lee=r=>readFileSync(new URL(r,dist))
globalThis.fetch=async r=>new Response(lee(r))
const C=await import('../dist/kennedyCentro.js'),P=await import('../dist/kennedyParques.js'),D=await import('../dist/kennedyParquesDatos.js')
const {altura,cargarPagina}=await import('../dist/relieve.js'),{dentroDe}=await import('../dist/clinicasPiezas.js')
const {hypot,max,min,floor,cos,sin}=Math,celdaDe=(x,z)=>floor((x+128)/256)+'_'+floor((z+243)/256)
const sedes=String(lee('sedes.js')),lista=m=>sedes.match(new RegExp("enCeldas\\('([^']*)'\\),\\(\\)=>import\\('\\./"+m+"\\.js'"))?.[1].split(' ').sort()
assert.deepEqual(lista('kennedyCentro'),[...C.celdasKennedyCentro].sort(),'celdas de kennedyCentro en sedes.js')
assert.deepEqual(lista('kennedyParques'),[...new Set([...P.celdasKennedyParques,...P.celdasCiclocalle])].sort(),'celdas de kennedyParques en sedes.js')
const cache=new Map(),cuadra=id=>{
 if(!cache.has(id)){const r='ciudad/urbana/'+id+'.bin',d=existsSync(new URL(r,dist))?JSON.parse(gunzipSync(lee(r))):null
  if(d){for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);for(const p of d[2])p[1]=p[1].map(q=>[q[0]/10,q[1]/10]);for(const p of d[3]){p[0]/=10;p[1]/=10}}
  cache.set(id,d)}
 return cache.get(id)
}
const alrededor=id=>{const [i,j]=id.split('_').map(Number);return [-1,0,1].flatMap(a=>[-1,0,1].map(b=>cuadra((i+a)+'_'+(j+b)))).filter(Boolean)}
const seg=([x,z],a,b)=>{const u=b[0]-a[0],w=b[1]-a[1],t=max(0,min(1,((x-a[0])*u+(z-a[1])*w)/(u*u+w*w||1)));return hypot(x-a[0]-u*t,z-a[1]-w*t)}
const vias=new Map(),holgura=p=>{const id=celdaDe(...p);if(!vias.has(id))vias.set(id,alrededor(id).flatMap(d=>d[0].flatMap(v=>v[3].slice(1).map((b,k)=>[v[3][k],b,v[0]/100]))));return vias.get(id).reduce((m,[a,b,w])=>min(m,seg(p,a,b)-w),99)}
const contorno=r=>r.flatMap((a,i)=>{const b=r[(i+1)%r.length],n=Math.ceil(hypot(a[0]-b[0],a[1]-b[1])/2)||1;return Array.from({length:n},(_,k)=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])})
const cajaDe=([x,z,w,l,g])=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+a*w/2*cos(g)-b*l/2*sin(g),z+a*w/2*sin(g)+b*l/2*cos(g)])
// Dibujo falso que guarda caras y mide que nada quede enterrado, volando ni con números rotos.
function dibuja(M,id,n){
 const caras=[],d=cuadra(id),o={tri:0,alto:0}
 const pt=q=>{assert(q.every(Number.isFinite),id+': vértice inválido');assert(q[1]>-6&&q[1]<45,id+': vértice a '+q[1].toFixed(1)+' m');o.alto=max(o.alto,q[1])}
 const b={face(m,p){assert(p.length===3||p.length===4);p.forEach(pt);o.tri+=p.length-2;caras.push(p)},
  box(m,c,x,y,z,w,h,l,g=0){assert([x,y,z,w,h,l,g].every(Number.isFinite)&&w>0&&h>0&&l>0,id+': caja');o.tri+=12;caras.push(cajaDe([x,z,w,l,g]).map(([a,e])=>[a,y-h/2,e]))},
  rod(m,c,a,q,r,s,N=7){pt(a);pt(q);assert(hypot(a[0]-q[0],a[1]-q[1],a[2]-q[2])>1e-4,id+': barra nula');o.tri+=2*N}}
 for(const _ of M.dibujar(b,{id},n,d,altura,T,{}));return Object.assign(o,{caras})
}
const resumen={}
// ---------- Edificios ----------
for(const s of C.sitios){
 await cargarPagina(...Object.values(s.huellas).flat()[0][0])
 const hay=new Set(cuadra(s.celda)[1].map(p=>p[0])),anillos=Object.values(s.huellas).flat()
 for(const id in s.huellas){assert(hay.has(+id),'Predio ausente '+id+' en '+s.nombre);assert(C.sustituye(+id));assert.equal(C.huellasCentro(+id),s.huellas[id])}
 // Cada huella queda sobre su lote de Catastro: el centro de su caja no se corre más de nueve metros.
 const centro=l=>[0,1].map(k=>(max(...l.map(q=>q[k]))+min(...l.map(q=>q[k])))/2)
 for(const p of cuadra(s.celda)[1])if(s.huellas[p[0]]?.length){const a=centro(p[3]),b=centro(s.huellas[p[0]].flat()),e=hypot(a[0]-b[0],a[1]-b[1]);assert(e<9,s.nombre+' corrido '+e.toFixed(1)+' m de su lote')}
 for(const r of anillos)for(const q of contorno(r))assert(holgura(q)>.6,s.nombre+': sobre la calzada en '+q.map(v=>v.toFixed(1))+' '+holgura(q).toFixed(2))
 // La altura se mide desde el promedio del terreno bajo el edificio: el relieve de aquí ondula hasta cuatro metros.
 const suelo=anillos.flat().reduce((t,q)=>t+altura(...q),0)/anillos.flat().length,cuenta=[]
 for(const n of [2,1,0]){
  let tri=0,alto=0;const pies=[]
  const b={face(m,p){tri+=p.length-2;for(const q of p){assert(q.every(Number.isFinite),s.nombre+': vértice inválido');alto=max(alto,q[1]+altura(q[0],q[2])-suelo)}const y=p.map(q=>q[1]);if(n===2&&p.length===4&&min(...y)<.4&&max(...y)>1.2)pies.push(p)},box(){tri+=12},rod(){tri+=14}}
  for(const _ of s.dibujar({b,T,n,altura,base:0}));cuenta.push(tri);assert(tri>12,s.nombre+' vacío en el nivel '+n)
  if(n)assert(alto>s.alto[0]-2&&alto<s.alto[1]+2,s.nombre+' mide '+alto.toFixed(1))
  // Lo que nace del piso tiene choque a menos de 1,1 m.
  for(const p of pies){const q=[0,2].map(k=>p.reduce((t,v)=>t+v[k],0)/4);assert(anillos.some(r=>dentroDe(...q,r)||r.some((a,i)=>seg(q,a,r[(i+1)%r.length])<1.75))||(s.muros??[]).some(m=>hypot(q[0]-m[0],q[1]-m[1])<m[2]),s.nombre+': muro sin choque en '+q.map(v=>v.toFixed(1)))}
 }
 cuenta.forEach((v,i)=>assert(v<=s.tope[i],s.nombre+' pesa '+cuenta+', tope '+s.tope));resumen[s.nombre]=cuenta.join('/')
}
const rojos=['-29_42','-29_43'].flatMap(c=>cuadra(c)[1].filter(p=>C.sustituye(p[0])).map(p=>p[0]));assert.equal(rojos.length,26,'multifamiliares de techo rojo')
// ---------- Parques ----------
const arboles=[]
for(const id of P.celdasKennedyParques){
 const d=cuadra(id);assert(d,'sin datos '+id);await P.prepararCelda(id)
 P.arboladoOnce(id,d);const uno=JSON.stringify(d);P.arboladoOnce(id,d);assert.equal(JSON.stringify(d),uno,'dos veces da otra cosa en '+id)
 arboles.push(...d[3].map(a=>[a[0],a[1]]))
 const v=[];for(const n of [2,1,0])v.push(dibuja(P,id,n).tri);resumen[id]=v.join('/')
 assert(v[0]<18500&&v[1]<3600&&v[2]<900,id+' pesa '+v)
}
const planos=[...D.futbol,...D.tenis,...D.basket,...D.villaCanchas,D.campo]
for(const q of arboles)assert(!planos.some(r=>dentroDe(...q,r)),'Árbol en una cancha: '+q)
const muros=[];for(const id of P.celdasKennedyParques)P.murosInstitucionales(id,(...m)=>{assert(m.slice(0,5).every(v=>v===undefined||Number.isFinite(v)));assert.equal(celdaDe(m[0],m[1]),id);muros.push([m[0],m[1],m[2],m[3],m[4]??0])})
assert(muros.length>200,'Faltan choques: '+muros.length)
for(const m of muros)for(const q of cajaDe(m))assert(holgura(q)>.15,'Choque en la calzada: '+q.map(v=>v.toFixed(1))+' '+holgura(q).toFixed(2))
// El lago de Timiza queda a nivel: antes una orilla iba diez metros más alta que la otra.
const agua=['-26_47','-25_47','-25_46'].flatMap(c=>cuadra(c)[2].filter(z=>z[0]===3).flatMap(z=>z[1])).map(([x,z])=>altura(x,z))
assert(max(...agua)-min(...agua)<.35,'El lago está inclinado '+(max(...agua)-min(...agua)).toFixed(2)+' m')
// A pie: de la calle a la entrada de cada sitio, sin atravesar nada.
const cajas=muros.map(cajaDe),edificios=C.sitios.flatMap(s=>[...Object.values(s.huellas).flat(),...(s.muros??[]).map(cajaDe)])
const choca=q=>[...cajas,...edificios].some(r=>dentroDe(...q,r)||r.some((a,i)=>seg(q,a,r[(i+1)%r.length])<.3))
const pasos={alameda:D.alameda.slice(1,-1),'sendero de Timiza':D.senda.slice(1),'plaza de La Macarena':[[0,1],[3,2]].map(l=>[0,1].map(k=>(D.macarena[0][l[0]][k]+D.macarena[0][l[1]][k])/2)),'Villa del Río':D.villaEje,'loma de ladrillo':D.villaLadrillo.slice(1,-1)}
for(const [n,l] of Object.entries(pasos))for(let i=1;i<l.length;i++)for(let t=0;t<=1;t+=.02){const q=[l[i-1][0]+(l[i][0]-l[i-1][0])*t,l[i-1][1]+(l[i][1]-l[i-1][1])*t];assert(!choca(q),n+' tapado en '+q.map(v=>v.toFixed(1)))}
// ---------- Calles de comercio ----------
const K=await import('../dist/kennedyCalles.js'),G=await import('../dist/kennedyGente.js'),{piezas}=await import('../dist/casasPiezas.js'),{barrios}=await import('../dist/casasBarrios.js'),{cadenas,prepararLogos}=await import('../dist/cedritosLocales.js');await prepararLogos()
assert.deepEqual(lista('kennedyCalles'),[...K.celdasCalles].sort(),'celdas de kennedyCalles en sedes.js')
for(const k in K.calles)for(const o of K.calles[k][3])assert(K.oficios[o],'Oficio sin aviso: '+o)
for(const t of [...Object.values(K.oficios).flatMap(o=>o[0]),...K.conNombre.map(q=>q[2]).filter(t=>!t.marca)])for(const l of t)assert(K.abc[l],'Falta la letra '+l+' de '+t)
for(const [x,z,n,o] of K.conNombre){assert(!n.marca||cadenas[n.marca],'logo sin trazar '+n.marca);assert(K.calleDe(x,z)||K.calleDe(x+4,z)||K.calleDe(x-4,z)||K.calleDe(x,z+5)||K.calleDe(x,z-5),(n.marca??n)+' lejos de su calle');assert(K.oficios[o])}
for(const m of Object.values(K.adentro))assert(m[0]==='+'||piezas[m]||piezas[m+'0'],'Interior ausente '+m);for(const r of Object.values(K.rubro))assert(piezas['ca_a_'+r+'0'],'Rubro ausente '+r)
// Un frente de prueba por calle: el aviso va delante del muro, con sus letras del derecho y por delante del tablero.
let avisos=0;const receta=K.conCalles(barrios.bosa)
for(const k in K.calles){
 const [l]=K.calles[k],[a,b]=[l[1],l[2]??l[0]],L=hypot(b[0]-a[0],b[1]-a[1]),u=(b[0]-a[0])/L,v=(b[1]-a[1])/L,m=[(a[0]+b[0])/2,(a[1]+b[1])/2],o=9 // frente de ocho metros mirando al eje
 const X=m[0]-v*o-u*4,Z=m[1]+u*o-v*4,P=(s,y,d=0)=>[X+u*s+v*d,y,Z+v*s-u*d],caras=[],letrasDe=[]
 const c={n:2,id:7,lejos:.02,andenEn:()=>0,altura:()=>0,piso:0,x:X,z:Z,u,v,L:8,P,principal:true,pisos:2,vuelo:0,cotas:{ANDEN:.16,PISO1:2.72,PISO:2.5},q:{comercio:1,B:{}},T,col:q=>new T.Color(q),b:{face:(q,p)=>{caras.push(p);if(q==='carpinteria-gremios')letrasDe.push(p)}},cara:(q,e,s0,s1,y0,y1,d=0)=>caras.push([P(s0,y0,d),P(s0,y1,d),P(s1,y1,d),P(s1,y0,d)]),losa(){},poner(){}}
 const base=receta.frente(c);assert.equal(base,undefined,'la receta común sigue pintando el frente');assert(caras.length>12,k+': frente sin aviso');avisos+=caras.length
 const luz=p=>{const [q,r,s]=p.map(e=>new T.Vector3(...e)),n=r.sub(q).cross(s.sub(q));return n.x*v-n.z*u}
 assert(letrasDe.length&&letrasDe.every(p=>{const d=(p[0][0]-X)*v-(p[0][2]-Z)*u;return d>.12&&d<.2}),k+': sin letras delante del tablero')
 assert(letrasDe.filter(p=>luz(p)>0).length>letrasDe.length*.8,k+': letras de espaldas a la calle')
 assert(receta.frente({...c,x:X+4000,z:Z-4000})===undefined)
}
// ---------- Gente ----------
const sinPaso=q=>edificios.some(r=>dentroDe(...q,r))||cajas.some(r=>dentroDe(...q,r)),lagos=['-26_47','-25_47','-25_46'].flatMap(c=>cuadra(c)[2].filter(z=>z[0]===3).map(z=>z[1]))
const predio=q=>alrededor(celdaDe(...q)).some(d=>d[1].some(p=>!C.sustituye(p[0])&&!P.sustituye(p[0])&&dentroDe(...q,p[3])))
const anda=(n,a,b,m=.4)=>{for(let t=0;t<=1;t+=.05){const q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],d=q.map(v=>v.toFixed(1));assert(holgura(q)>m,n+' por la calzada en '+d);assert(!sinPaso(q)&&!predio(q),n+' atraviesa algo en '+d);assert(!lagos.some(r=>dentroDe(...q,r)),n+' sobre el agua en '+d)}}
for(const q of [...D.bancasMacarena,...D.copasMacarena,D.reloj])assert(!predio(q)&&!edificios.some(r=>dentroDe(...q,r)),'Mueble de la plaza dentro de un edificio: '+q)
let tramos=0;for(const id in P.paseosKennedy){const l=P.paseosKennedy[id];assert(l.length<=8,id+': demasiados paseos');for(const r of l){anda('Paseo',r[0],r[1]);tramos++}}
assert(tramos>25,'Parques sin gente: '+tramos)
for(const f of G.genteKennedy)f.ruta?anda('Jugador',f.ruta.slice(0,2),f.ruta.slice(2)):anda('Persona',[f.x,f.z],[f.x,f.z],.3)
for(let i=1;i<D.alamedaSur.length;i++)for(let t=0;t<=1;t+=.05){const q=[0,1].map(k=>D.alamedaSur[i-1][k]+(D.alamedaSur[i][k]-D.alamedaSur[i-1][k])*t);if(q[1]<12215)assert(holgura(q)>7+2.4,'La alameda pisa el andén de la 73 en '+q.map(v=>v.toFixed(0))+' '+holgura(q).toFixed(1))}
console.log('Kennedy: '+tramos+' paseos, '+G.genteKennedy.length+' personas y '+G.puestosKennedy.length+' puestos');console.log('Kennedy: '+C.sitios.length+' edificios, '+rojos.length+' bloques de techo rojo, '+muros.length+' choques en los parques');console.log(resumen)
process.exit(0)
