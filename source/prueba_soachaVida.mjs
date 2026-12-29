// Vida de Soacha: iglesias, comercio, estaciones de servicio y conjuntos. Cada edificio se dibuja en los tres niveles, se apoya en el suelo,
// choca, no pisa la calzada ni a su vecino, y pesa menos que su tope. Y en cada conjunto queda una entrada.   node source/prueba_soachaVida.mjs
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
const dist=new URL('../dist/',import.meta.url),{min,max,hypot,ceil,abs}=Math
globalThis.fetch=async r=>{try{return new Response(await readFile(new URL(String(r).split('?')[0],dist)))}catch{return new Response(null,{status:404})}}
const T=await import('../dist/three.module.min.js'),{altura}=await import('../dist/relieve.js'),{dentro,celdaDe}=await import('../dist/almacenesMarcas.js'),{sectorUrbano}=await import('../dist/urbana.js')
const sedes=await readFile(new URL('sedes.js',dist),'utf8'),materiales=new Set(['solid','glass','road','ladrilloFoto'])
const centro=p=>p.reduce((s,q)=>[s[0]+q[0]/p.length,s[1]+q[1]/p.length],[0,0])
const aSeg=(x,z,a,b)=>{const u=b[0]-a[0],w=b[1]-a[1],t=max(0,min(1,((x-a[0])*u+(z-a[1])*w)/(u*u+w*w||1)));return hypot(x-a[0]-u*t,z-a[1]-w*t)}
const borde=(r,x,z)=>min(...r.map((a,i)=>aSeg(x,z,a,r[(i+1)%r.length])))
const contorno=r=>r.flatMap((a,i)=>{const b=r[(i+1)%r.length],n=ceil(hypot(a[0]-b[0],a[1]-b[1])/2)||1;return Array.from({length:n},(_,k)=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])})
const hojas=new Map(),abrir=async id=>{
 if(!hojas.has(id)){const d=JSON.parse(gunzipSync(await readFile(new URL('ciudad/urbana/'+id+'.bin',dist))));for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);for(const p of d[3]){p[0]/=10;p[1]/=10}hojas.set(id,d)}
 return hojas.get(id)
}
const M=Object.fromEntries(await Promise.all(['Iglesias','Avenidas','Conjuntos'].map(async n=>[n,await import('../dist/soachaVida'+n+'.js')])))
// Primero se siembran todas las celdas, como en el juego; después se revisa.
const puestas={}
for(const [n,m] of Object.entries(M)){
 const l=sedes.match(new RegExp("enCeldas\\('([^']+)'\\),\\(\\)=>import\\('\\./soachaVida"+n+"\\.js'\\)"))?.[1].split(' ')??[]
 assert.deepEqual([...m.celdas].sort(),l.sort(),'celdas de '+n+' en sedes.js');puestas[n]=l
 for(const id of m.celdas){const d=await abrir(id);await m.prepararCelda(id);m.arboladoOnce(id,d)}
 for(const id of m.celdas){const d=await abrir(id),a=JSON.stringify([d[1],d[3]]);m.arboladoOnce(id,d);assert.equal(JSON.stringify([d[1],d[3]]),a,'sembrar dos veces '+id)}
}
const TOPE={Iglesias:[110,260,760],Avenidas:[120,620,1600],Conjuntos:[780,3400,16500]},suma={}
for(const [nombre,m] of Object.entries(M)){
 suma[nombre]=[0,0,0]
 for(const n of [0,1,2]){
  // Un sitio que cae en dos celdas se dibuja entero desde una: los puntos se juntan antes de revisar.
  const puntos=new Map()
  for(const id of m.celdas){
   const d=await abrir(id)
   let caras=0;const punto=p=>{assert.ok(p.every(Number.isFinite)&&p[1]>-9&&p[1]<45,nombre+' '+id+' '+p)}
   const nota=p=>{for(const q of p){const c=(q[0]>>4)+'_'+(q[2]>>4);puntos.has(c)?puntos.get(c).push(q):puntos.set(c,[q])}}
   const b={face(k,p){assert.ok(materiales.has(k),k);p.forEach(punto);nota(p);caras++},box(k,c,x,y,z,w,h,l){assert.ok(w>0&&h>0&&l>0);punto([x,y,z]);caras+=5},rod(k,c,a,q){punto(a);punto(q);caras+=4}}
   for(const _ of m.dibujar(b,{id},n,d,altura,T,null));
   assert.ok(caras<=TOPE[nombre][n],nombre+' '+id+' nivel '+n+': '+caras+' caras');suma[nombre][n]+=caras
  }
  // Cada predio propio tiene muros que bajan al suelo y llegan a su altura.
  for(const id of m.celdas)for(const p of (await abrir(id))[1])if(m.sustituye(p[0])&&celdaDe(centro(p[3]))===id){
   const X=p[3].map(q=>q[0]),Z=p[3].map(q=>q[1]),m1=[];for(let i=(min(...X)-6)>>4;i<=(max(...X)+6)>>4;i++)for(let j=(min(...Z)-6)>>4;j<=(max(...Z)+6)>>4;j++)m1.push(...puntos.get(i+'_'+j)??[])
   const mios=m1.filter(([x,,z])=>(dentro(p[3],x,z)||borde(p[3],x,z)<(n===2?1.2:6)));assert.ok(mios.length>4,nombre+' '+p[0]+' sin dibujo en nivel '+n)
   const bajo=min(...mios.map(q=>q[1])),alto=max(...mios.map(q=>q[1]));assert.ok(bajo<.25,nombre+' '+p[0]+' flota '+bajo.toFixed(2)+' m, nivel '+n);assert.ok(alto>2.6,nombre+' '+p[0]+' queda en '+alto.toFixed(1)+' m')
  }
 }
}
// Calzada libre y vecinos sin encimar: sólo para las huellas nuevas; las demás son las del mapa.
const nuevos=[...M.Iglesias.sitios,...M.Avenidas.sitios].flatMap(s=>s.huellas),muros=M.Avenidas.sitios.flatMap(s=>(s.muros??[]).map(o=>[s.id,o]))
const vias=[],solidos=[];for(const [i,j] of [...new Set(Object.values(puestas).flat())].map(c=>c.split('_').map(Number)))for(const a of [-1,0,1])for(const b of [-1,0,1])if(sectorUrbano(i+a,j+b))await abrir(i+a+'_'+(j+b))
for(const d of hojas.values()){for(const v of d[0])if(v.length<7)for(let k=1;k<v[3].length;k++)vias.push([v[3][k-1],v[3][k],v[0]/100,v[2]]);solidos.push(...d[1])}
const ids=new Set(solidos.map(p=>p[0]))
for(const [i,,p] of nuevos){
 assert.ok(ids.has(i),'la huella '+i+' no choca');const c=centro(p),v=vias.filter(([a])=>hypot(a[0]-c[0],a[1]-c[1])<260),s=solidos.filter(q=>q[0]!==i&&hypot(q[3][0][0]-c[0],q[3][0][1]-c[1])<120)
 for(const [x,z] of contorno(p))for(const [a,b,w,n] of v)if(aSeg(x,z,a,b)-w<=.3)assert.fail(i+' a '+(aSeg(x,z,a,b)-w).toFixed(1)+' m de '+n+' en '+[x,z].map(Math.round))
 for(const q of s)for(const o of q[3])assert.ok(!dentro(p,...o)||borde(p,...o)<1.2,'el predio '+q[0]+' entra '+borde(p,...o).toFixed(1)+' m en '+i)
}
for(const [i,[x,z]] of muros){for(const [a,b,w,n] of vias)if(hypot(a[0]-x,a[1]-z)<260)assert.ok(aSeg(x,z,a,b)-w>.2,'columna de '+i+' en '+n+' '+[x,z].map(Math.round));assert.ok(!solidos.some(q=>dentro(q[3],x,z)),'columna de '+i+' dentro de un predio '+[x,z].map(Math.round))}
// Conjuntos: todos tienen bloques y una entrada en su reja.
const reja=JSON.parse(await readFile(new URL('predios/cerramientos/soachaVida.json',import.meta.url)))
for(const c of M.Conjuntos.conjuntos){assert.ok(solidos.some(p=>p[1]>2&&dentro(c.zona,...centro(p[3]))),c.nombre+' sin bloques');assert.ok(reja.porterias.some(p=>p.abierta&&p.nombre===c.nombre),c.nombre+' sin entrada')}
// Interior: cada cupo dentro de su conjunto, libre de edificios, calzadas y vecinos, y registrado en una celda del módulo; nada de lejos.
const C=M.Conjuntos,cupos=C.parqueaderos.flatMap(l=>{assert.ok(l.quieto&&C.celdas.includes(l.celda),l.id);assert.equal(l.cupos.length,l.filas.length);return l.cupos})
for(const [i,c] of cupos.entries()){
 assert.equal(celdaDe([c.x,c.z]),C.parqueaderos.find(l=>l.cupos.includes(c)).celda);assert.ok(C.conjuntoEn(c.x,c.z),'cupo suelto '+[c.x,c.z])
 for(const p of solidos)if(abs(p[3][0][0]-c.x)<120&&abs(p[3][0][1]-c.z)<120)assert.ok(!dentro(p[3],c.x,c.z)&&borde(p[3],c.x,c.z)>1.1,'cupo contra '+p[0]+' en '+[c.x,c.z])
 for(const [a,b,w,n] of vias)if(abs(a[0]-c.x)<200&&abs(a[1]-c.z)<200)assert.ok(aSeg(c.x,c.z,a,b)>w+1,'cupo en '+n+' '+[c.x,c.z])
 for(let j=i+1;j<cupos.length;j++)assert.ok(hypot(cupos[j].x-c.x,cupos[j].z-c.z)>2.3,'cupos encimados '+[c.x,c.z])
}
for(const c of C.conjuntos)assert.ok(cupos.some(q=>dentro(c.zona,q.x,q.z)),c.nombre+' sin parqueadero')
for(const f of ['Iglesias','Avenidas','Conjuntos'])assert.ok(!/rotulo\(|fillText|createElement/.test(await readFile(new URL('soachaVida'+f+'.js',dist),'utf8')),'letrero con texto en '+f)
console.log(M.Iglesias.sitios.length,'iglesias,',M.Avenidas.sitios.length,'de avenida y',M.Conjuntos.conjuntos.length,'conjuntos con',cupos.length,'cupos. Caras por nivel',JSON.stringify(suma))
