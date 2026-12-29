// Venecia, Madelena y la ladera (dist/tunjuelitoOccidente.js): cada sitio se dibuja en los tres niveles, queda sobre el suelo, choca
// donde se ve, no pisa la calzada ni al vecino, y se entra por sus porterías y sus canchas cercadas.
//   node source/prueba_tunjuelitoOccidente.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as T from '../dist/three.module.min.js'
const dist=new URL('../dist/',import.meta.url);globalThis.fetch=async r=>new Response(readFileSync(new URL(String(r).split('?')[0],dist)))
const zona=await import('../dist/tunjuelitoOccidente.js'),{dentro:en}=await import('../dist/colegiosNorte.js'),{altura}=await import('../dist/relieve.js'),cercas=await import('../dist/cerramientos.js')
const {hypot,min,max,floor,ceil,cos,sin,abs}=Math,aSeg=(p,a,b)=>{const u=b[0]-a[0],w=b[1]-a[1],t=max(0,min(1,((p[0]-a[0])*u+(p[1]-a[1])*w)/(u*u+w*w||1)));return hypot(p[0]-a[0]-u*t,p[1]-a[1]-w*t)}
const celdaDe=(x,z)=>floor((x+128)/256)+'_'+floor((z+243)/256),centro=r=>[r.reduce((s,p)=>s+p[0],0)/r.length,r.reduce((s,p)=>s+p[1],0)/r.length]
const sedes=readFileSync(new URL('sedes.js',dist),'utf8').split('\n').find(l=>l.includes("import('./tunjuelitoOccidente.js')"));assert.ok(sedes,'falta en sedes.js')
assert.deepEqual([...zona.celdasZona].sort(),sedes.match(/enCeldas\('([^']+)'/)[1].split(' ').sort(),'sedes.js al día (celdas.mjs)')
const celdas={},vias=[]
for(const id of zona.celdasZona){
 const d=JSON.parse(gunzipSync(readFileSync(new URL('ciudad/urbana/'+id+'.bin',dist))))
 for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);for(const z of d[2])z[1]=z[1].map(q=>[q[0]/10,q[1]/10]);for(const p of d[3]){p[0]/=10;p[1]/=10};d[4]=d[4].map(r=>r.map(q=>[q[0]/10,q[1]/10]))
 for(const v of d[0])if(v[2]!=='Vía de servicio')for(let k=1;k<v[3].length;k++)vias.push([v[3][k-1],v[3][k],v[0]/100])
 zona.arboladoOnce(id,d);const n0=JSON.stringify(d);zona.arboladoOnce(id,d);assert.equal(JSON.stringify(d),n0,'idempotente '+id);celdas[id]=d;await zona.prepararCelda(id)
}
const calles=p=>vias.reduce((m,[a,b,w])=>min(m,aSeg(p,a,b)-w),1e9),borde=r=>r.flatMap((a,i)=>{const b=r[(i+1)%r.length],n=ceil(hypot(a[0]-b[0],a[1]-b[1])/4)||1;return Array.from({length:n},(_,k)=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])})
const rect=(x,z,f,l,w)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+a*l/2*cos(f)-b*w/2*sin(f),z+a*l/2*sin(f)+b*w/2*cos(f)])
const muros={},solidos=id=>muros[id]??=(()=>{const l=[];for(const m of [zona,cercas])m.murosInstitucionales(id,(x,z,w,h,f=0)=>l.push(rect(x,z,f,w,h)));return l})()
const choca=(x,z)=>[-9,0,9].some(a=>[-9,0,9].some(b=>{const id=celdaDe(x+a,z+b);return solidos(id).some(r=>en(r,x,z))||celdas[id]?.[1].some(e=>en(e[3],x,z))}))
const fallas=[],esperados='parqueVenecia manzanaVenecia venecia piloto redonda muzu venecia2 colmotores laguna patioSitp salmona parqueMadelena ensueno parqueEnsueno cedid argentina policia sierra lara parqueCandelaria arborizadora paraiso tanque comedor'.split(' ')
for(const n of esperados)assert.ok(zona.sitios.some(s=>s.id===n),'falta '+n)
for(const c of zona.sitios){
 const cosas=[...c.edificios.map(e=>['edificio',e.p]),...c.canchas.map(q=>['cancha',q[1]]),...c.pisos.map(q=>['patio',q[1]]),...c.buses.map(b=>['bus',rect(...b.slice(0,3),9.4,2.5)]),...c.extras.flatMap(e=>e.t==='articulados'?e.lista.map(([x,z,l])=>['articulado',rect(x,z,0,l,2.5)]):e.t==='seto'?[['seto',e.linea]]:e.t==='muebles'?e.lista.map(m=>[m[0],[[m[1],m[2]]]]):[[e.t,[e.o??e.p[0]]]])]
 for(const [n,r] of cosas)for(const p of borde(r)){
  if(!en(c.lindero,...p)&&!c.lindero.some((a,i)=>aSeg(p,a,c.lindero[(i+1)%c.lindero.length])<(n==='iglesiaCecilia'?3:1.5))){fallas.push(c.id+': '+n+' fuera del lote '+p.map(Math.round));break}
  if(calles(p)<1.5){fallas.push(c.id+': '+n+' sobre la calzada '+p.map(Math.round));break}
 }
 for(const [i,e] of c.edificios.entries()){const m=centro(e.p);if(en(e.p,...m)&&!choca(...m))fallas.push(c.id+': edificio '+i+' no choca '+m.map(Math.round));for(const [t,q] of c.canchas)if(borde(q).some(p=>en(e.p,...p)))fallas.push(c.id+': cancha '+t+' dentro de un edificio')}
 for(const e of c.extras){
  if(e.t==='articulados')for(const [x,z] of e.lista)if(!choca(x,z))fallas.push(c.id+': articulado que se atraviesa '+[x,z])
  if(e.t==='iglesiaCecilia'&&!choca((e.o[0]+e.c[0])/2,(e.o[1]+e.c[1])/2))fallas.push('la iglesia no choca')
  if(e.t==='muebles')for(const [t,x,z] of e.lista)if(c.edificios.some(q=>en(q.p,x,z))||['juego','banca','mesa'].includes(t)&&calles([x,z])<3)fallas.push(c.id+': '+t+' mal puesto '+[x,z])
 }
 const quita=new Set(c.quita);for(const d of Object.values(celdas))for(const p of d[1])if(quita.has(p[0]))fallas.push(c.id+': sigue el predio viejo '+p[0])
 // Se camina por la portería, de dos metros afuera a siete adentro.
 for(const [x,z] of c.puertas){
  let m;c.lindero.forEach((a,i)=>{const b=c.lindero[(i+1)%c.lindero.length],d=aSeg([x,z],a,b);if(!m||d<m.d)m={d,a,b}})
  const l=hypot(m.b[0]-m.a[0],m.b[1]-m.a[1]);let n=[-(m.b[1]-m.a[1])/l,(m.b[0]-m.a[0])/l];if(!en(c.lindero,x+n[0]*4,z+n[1]*4))n=[-n[0],-n[1]]
  for(let s=-2;s<=7;s+=.5){const p=[x+n[0]*s,z+n[1]*s];if(choca(...p)){fallas.push(c.id+': portería tapada en '+p.map(v=>v.toFixed(1))+' a '+s);break}}
 }
 // A cada cancha se llega a pie desde afuera de su cerco: se inunda una rejilla de medio metro.
 for(const [t,q] of c.canchas){
  const [x0,z0]=centro(q),R=70,vis=new Set(['0,0']),cola=[[0,0]];let sale=false
  while(cola.length&&!sale){const [i,j]=cola.pop();for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=i+a,v=j+b,k=u+','+v;if(vis.has(k))continue;vis.add(k);const x=x0+u*.8,z=z0+v*.8;if(choca(x,z))continue;if(calles([x,z])<0||hypot(x-x0,z-z0)>R){sale=true;break}cola.push([u,v])}}
  if(!sale)fallas.push(c.id+': cancha '+t+' encerrada en '+[x0,z0].map(Math.round))
 }
}
// Pisos posados: ni en el aire ni tragados por el suelo, en las esquinas y por dentro de cada paño.
const posado=(id,m,p,c)=>{
 if(!['solid','paving','road','grass'].includes(m)||p.some(q=>q[1]<0||q[1]>1.7)||abs((p[1][0]-p[0][0])*(p[2][2]-p[0][2])-(p[1][2]-p[0][2])*(p[2][0]-p[0][0]))<1.2||c==='#c0281f'||typeof c==='object')return
 for(const w of [[1/3,1/3,1/3],[.6,.2,.2],[.2,.6,.2],[.2,.2,.6]]){const [x,z]=[0,2].map(k=>w.reduce((s,v,i)=>s+v*p[i][k],0)),y=w.reduce((s,v,i)=>s+v*(p[i][1]+altura(p[i][0],p[i][2])),0)-altura(x,z);if(y<-.12||y>.6){fallas.push('piso a '+y.toFixed(2)+' m del suelo en '+id+' '+[x,z].map(Math.round)+' '+m+' '+c);return}}
}
// Dibujo: materiales que ya existen, caras de tres o cuatro puntos y nada flotando ni enterrado.
const conocidos=new Set(['solid','glass','ladrilloFoto','cement','pavers','paving','road','grass','pielPopular-media']),propias={}
for(const id of zona.celdasZona)for(const n of [0,1,2]){
 const suma=k=>(propias[id]??=[0,0,0])[n]+=k,alto=p=>assert.ok(p.every(Number.isFinite)&&p[1]>-22&&p[1]<24,id+' nivel '+n+' '+p)
 const b={face(m,p,c){if(n===2)posado(id,m,p,c);assert.ok(conocidos.has(m),'material '+m);assert.ok(p.length===3||p.length===4);p.forEach(alto);suma(p.length-2)},box(m,k,x,y,z,w,h,l){assert.ok(conocidos.has(m)&&w>0&&h>0&&l>0&&[x,y,z].every(Number.isFinite));suma(12)},rod(m,k,a,q,r,s,l=6){alto(a);alto(q);suma(2*l)}}
 for(const _ of zona.dibujar(b,{id},n,celdas[id],altura,T,{}));
}
for(const c of zona.sitios){const suyas=[...new Set([...c.edificios.map(e=>e.p),...c.canchas.map(q=>q[1])].map(r=>celdaDe(...centro(r)))),...c.pisos.map(q=>celdaDe(...centro(q[1])))];for(const [i,id] of suyas.entries())for(const n of i<suyas.length-c.pisos.length?[1,2]:[2])if(!(propias[id]?.[n]>0))fallas.push(c.id+': nada dibujado en '+id+' al nivel '+n)
 if(c.edificios.length&&![...new Set(c.edificios.map(e=>celdaDe(...centro(e.p))))].every(id=>propias[id][0]>0))fallas.push(c.id+': no se ve de lejos')}
for(const [id,[lejos,medio,cerca]] of Object.entries(propias))if(cerca>9500||medio>2600||lejos>1200)fallas.push('demasiados triángulos en '+id+': '+[lejos,medio,cerca])
assert.deepEqual(fallas.slice(0,30),[],fallas.length+' fallas')
// Los parqueaderos y porterías de los conjuntos no llevan los pisos de la torre, y las torres son de apartamentos.
{const d=[[],[[2208421383,30,2,[],[]],[2209400325,14,1,[],[]],[2208421379,30,2,[],[]]],[],[]];zona.arboladoOnce('-24_57',d);assert.deepEqual(d[1].map(p=>[p[1],p[2]]),[[5,2],[1,1],[30,1]])}
const t=Object.values(propias).reduce((s,q)=>s.map((v,i)=>v+q[i]),[0,0,0]);console.log('ok',zona.sitios.length,'sitios en',zona.celdasZona.length,'celdas; triángulos propios por nivel',t.join(' / '))
