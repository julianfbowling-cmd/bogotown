// node source/prueba_monumentoSilencio.mjs [--medir]
// Monumento al Silencio: dieciséis torres con sus proporciones, a ras del prado, en los tres niveles; los pasillos se
// caminan y las torres chocan; se llega a pie desde la Circunvalar; nada invade la avenida; firma, destino y gente.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
const dist=new URL('../dist/',import.meta.url),{abs,max,min,hypot,ceil}=Math
const fetchDeNode=globalThis.fetch
globalThis.fetch=async u=>new Response(await readFile(fileURLToPath(new URL(String(u).split('?')[0],dist))))
const {altura,cargarRelieve,cargarPagina}=await import('../dist/relieve.js')
await cargarRelieve();for(const j of [7,8])await cargarPagina(3*768,j*768-115)
const D=await import('../dist/monumentoSilencioDatos.js'),S=await import('../dist/monumentoSilencio.js'),{pisosCerro}=await import('../dist/pisosCerro.js'),{murosTanque}=await import('../dist/monumentoSilencioTanque.js'),{genteSilencio}=await import('../dist/monumentoSilencioGente.js')
const capa=pisosCerro.find(c=>c.x0<D.CENTRO[0]&&c.x1>D.CENTRO[0]&&c.z0<D.CENTRO[1]&&c.z1>D.CENTRO[1]);assert.ok(capa,'falta el piso de la losa')
const {alto,lado,paso}=D.TORRE
assert.equal(D.torres.length,16);assert.ok(alto>6&&alto<=7&&abs(3*paso+lado-7.6)<.5,'proporciones de la obra')

// 1. Relieve: mesa bajo la losa y explanada pareja; el resto del cerro sigue siendo cerro.
let sube=-999,baja=999,patio=0
for(let l=-D.LOSA[0]/2;l<=D.LOSA[0]/2;l+=.3)for(let r=-D.LOSA[1]/2;r<=D.LOSA[1]/2;r+=.3){const h=altura(...D.aMundo(l,r));sube=max(sube,h);baja=min(baja,h)}
assert.ok(sube+.141<D.PISO&&D.PISO-baja<.45,`la losa no asienta: suelo de ${baja.toFixed(2)} a ${sube.toFixed(2)}`)
for(const s of [6,20,41,60,76])for(const d of [-13,-20])if(D.dentro(D.explanada,...D.enTanque(s,d)))patio=max(patio,abs(altura(...D.enTanque(s,d))-D.PATIO))
assert.ok(patio<.6,'explanada con lomas de '+patio.toFixed(2))
assert.ok(altura(2240,6083)<D.SUELO-6,'la cima perdió su ladera')

// 2. Dibujo en los tres niveles, con las caras hacia afuera y las dieciséis torres completas.
const caras=(id,n)=>{const r=[];for(const _ of S.dibujar({face:(m,p,c,uv,N)=>{
 assert.ok(p.flat().every(Number.isFinite)&&uv.length===2*p.length&&N.length===p.length&&(!Array.isArray(c)||c.length===p.length),'cara mal formada en '+m)
 const w=p.map(([x,y,z])=>[x,y+altura(x,z),z]),[e,f]=[1,2].map(i=>w[i].map((v,k)=>v-w[0][k])),k=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]]
 assert.ok(k[0]*N[0][0]+k[1]*N[0][1]+k[2]*N[0][2]>0,`cara al revés: ${m} en ${p[0].map(v=>v.toFixed(1))}`);r.push({m,w,c})
}},{id},n));return r}
const peso={}
for(const n of [0,1,2]){
 const c=caras('9_24',n),t=c.reduce((s,q)=>s+q.w.length-2,0);peso[n]=t
 assert.ok(t<[2600,5600,13000][n],`nivel ${n}: ${t} triángulos`)
 const mio=c.filter(q=>q.w.every(([x,,z])=>{const [l,r]=D.aLocal(x,z);return abs(l)<4.4&&abs(r)<4.4})&&q.m==='cement')
 for(const [a,b] of D.torres){
  const v=mio.flatMap(q=>q.w).filter(([x,,z])=>{const [l,r]=D.aLocal(x,z);return abs(l-a)<lado/2+.02&&abs(r-b)<lado/2+.02}),Y=v.map(p=>p[1])
  assert.ok(v.length>40&&abs(max(...Y)-D.PISO-alto)<.01&&abs(min(...Y)-D.PISO)<.05,`nivel ${n}: torre incompleta en ${a},${b}`)
  // Dintel a lo largo de R, arriba; umbral a lo largo de L, abajo. Es lo que hace la obra.
  const centro=(f,y)=>mio.some(q=>{const m=[0,1,2].map(k=>q.w.reduce((s,p)=>s+p[k]/q.w.length,0)),[l,r]=D.aLocal(m[0],m[2]);return f(l-a,r-b)&&abs(m[1]-D.PISO-y)<.02})
  const M=lado/2-D.TORRE.pilar/2
  assert.ok(centro((l,r)=>abs(abs(l)-M)<.01&&abs(r)<.01,alto)&&!centro((l,r)=>abs(l)<.01&&abs(abs(r)-M)<.01,alto),'dintel girado')
  assert.ok(centro((l,r)=>abs(l)<.01&&abs(abs(r)-M)<.01,D.TORRE.umbral),'falta el umbral')
  // Las cuatro caras de los dos dinteles y las cuatro de los dos umbrales.
  for(const e of [-1,1])for(const u of [-1,1]){assert.ok(centro((l,r)=>abs(l-e*M-u*D.TORRE.pilar/2)<.01&&abs(r)<.01,alto-D.TORRE.dintel/2),'dintel sin caras');assert.ok(centro((l,r)=>abs(r-e*M-u*D.TORRE.pilar/2)<.01&&abs(l)<.01,D.TORRE.umbral/2),'umbral sin caras')}
 }
 if(n)assert.ok(caras('9_25',n).length>10)
 // Nada sobre la avenida.
 const vias=JSON.parse(gunzipSync(await readFile(new URL('ciudad/norte/9_25.bin',dist))))[0].concat(JSON.parse(gunzipSync(await readFile(new URL('ciudad/norte/9_24.bin',dist))))[0])
 for(const id of ['9_24','9_25'])for(const q of caras(id,n))if(q.m!=='road'&&q.m!=='cement')for(const [x,,z] of q.w)for(const [cm,,nombre,r] of vias)for(let i=1;i<r.length;i++){const [a,b]=[r[i-1],r[i]].map(p=>p.map(v=>v/10)),u=b[0]-a[0],w=b[1]-a[1],t=max(0,min(1,((x-a[0])*u+(z-a[1])*w)/(u*u+w*w||1)));assert.ok(hypot(x-a[0]-u*t,z-a[1]-w*t)>cm/100,`${q.m} sobre ${nombre} en ${x.toFixed(1)},${z.toFixed(1)}`)}
}
assert.ok(caras('9_24',2).filter(q=>q.c?.[0]===0x2f302b).length>50,'falta la firma')

// 3. A pie: de la Circunvalar a la cima por la vía y el sendero, los siete pasillos y las cuatro salidas de la losa.
const rects=[],rect=(x,z,a,l,g=0)=>rects.push([x,z,a/2,l/2,Math.cos(g),Math.sin(g)]);for(const id of S.celdasSilencio)S.murosMonumento(id,rect)
assert.ok(rects.length>=16+20)
const toca=(x,z,r)=>rects.some(([X,Z,a,l,u,v])=>{const p=(x-X)*u+(z-Z)*v,q=(z-Z)*u-(x-X)*v;return hypot(max(0,abs(p)-a),max(0,abs(q)-l))<r})
const celdas={};for(const id of S.celdasSilencio){const d=JSON.parse(gunzipSync(await readFile(new URL(`ciudad/norte/${id}.bin`,dist))));for(const p of d[3]){p[0]/=10;p[1]/=10}S.arboladoOnce(id,d);celdas[id]=d}
const arboles=Object.values(celdas).flatMap(d=>d[3])
function andar(nombre,ruta,y=null){
 let [x,z]=ruta[0];y??=altura(x,z)+.28
 for(const [X,Z] of ruta.slice(1)){const n=ceil(hypot(X-x,Z-z)/.2);for(let i=1;i<=n;i++){
  const a=x+(X-x)*i/n,c=z+(Z-z)*i/n,h=capa.piso(a,c,y)??altura(a,c)+.28,sitio=`${nombre} ${a.toFixed(1)},${c.toFixed(1)}`
  assert.ok(abs(h-y)<.4,`${sitio}: escalón de ${(h-y).toFixed(2)}`);assert.ok(!capa.choca(a,c,.3,h)&&!toca(a,c,.3),sitio+': tropieza');assert.ok(!arboles.some(t=>hypot(t[0]-a,t[1]-c)<.6),sitio+': árbol en el camino');y=h
 }x=X;z=Z}
 return y
}
const via=D.trazo(D.vias[0]),k=via.findIndex(p=>hypot(p[0]-2233.4,p[1]-6172.9)<6);assert.ok(k>0)
let y=andar('vía',via.slice(0,k+1));y=andar('sendero',[via[k],...D.trazo(D.sendas[1])],y)
y=andar('subida',[D.trazo(D.sendas[1]).at(-1),...D.trazo(D.sendas[0])],y)
assert.ok(abs(y-D.PISO)<.01,'el sendero no llega a la losa')
andar('vía completa',via);for(const q of D.sendas.slice(2))andar('hierba',D.trazo(q))
for(let i=-1;i<=1;i++){const m=i*paso;andar('pasillo L',[D.aMundo(-7,m),D.aMundo(7,m)]);andar('pasillo R',[D.aMundo(m,-6.5),D.aMundo(m,6.5)])}
// Las torres detienen a quien va de frente, a cualquier altura de persona, y a los carros.
for(const [a,b] of D.torres){const [x,z]=D.aMundo(a,b);assert.ok(capa.choca(x,z,.3,D.PISO)&&toca(x,z,.3),'torre que se atraviesa')}
assert.ok(!capa.choca(...D.CENTRO,.3,D.PISO)&&!capa.choca(...D.aMundo(D.LOSA[0]/2-.4,0),.3,D.PISO),'pared invisible')
// Nadie queda encerrado: desde cualquier punto libre de la losa hay salida andando.
{const e=.1,N=ceil(12/e),libre=(i,j)=>!capa.choca(...D.aMundo(-6+i*e,-6+j*e),.3,D.PISO),visto=new Uint8Array((N+1)**2),cola=[[0,0]];visto[0]=1
 while(cola.length){const [i,j]=cola.pop();for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const p=i+a,q=j+b;if(p<0||q<0||p>N||q>N||visto[p*(N+1)+q]||!libre(p,q))continue;visto[p*(N+1)+q]=1;cola.push([p,q])}}
 for(let i=0;i<=N;i++)for(let j=0;j<=N;j++)assert.ok(!libre(i,j)||visto[i*(N+1)+j],'encierro en la losa')}

// 4. Árboles, gente y destino.
assert.ok(arboles.length>250&&!arboles.some(([x,z])=>D.cerca(D.vias,x,z,.5)||D.dentro(D.explanada,x,z)||toca(x,z,.3)||(()=>{const [l,r]=D.aLocal(x,z);return abs(l)<D.LOSA[0]/2+1&&abs(r)<D.LOSA[1]/2+1})()),'árbol donde no cabe')
assert.ok(genteSilencio.length<=6,'es un sitio callado')
for(const g of genteSilencio){const [a,b,c,d]=g.ruta??[g.x,g.z,g.x,g.z];for(let t=0;t<=1;t+=.1){const x=a+(c-a)*t,z=b+(d-b)*t;assert.ok(!capa.choca(x,z,.35,D.PISO)&&!toca(x,z,.35)&&!arboles.some(p=>hypot(p[0]-x,p[1]-z)<.7)&&!D.cerca(D.vias,x,z,1),'visitante mal parado')}}
const {paradasUrbanas}=await import('../dist/urbana.js'),p=paradasUrbanas.find(q=>q[0]==='silencio');assert.ok(p,'falta el destino')
{const [,nombre,,x,z,a]=p,dx=D.CENTRO[0]-x,dz=D.CENTRO[1]-z,d=hypot(dx,dz);assert.ok(d>12&&d<25&&(dx*Math.sin(a)-dz*Math.cos(a))/d>.97&&!toca(x,z,.4)&&!arboles.some(t=>hypot(t[0]-x,t[1]-z)<1.2),'llegada al monumento')
 const T=await Promise.all(['mapa.js','ingles.js'].map(f=>readFile(new URL(f,dist),'utf8')));assert.ok(T[0].includes(`'${nombre}'`)&&T[1].includes(`"${nombre}":`),'destino sin punto o sin traducción')}
for(const id of S.celdasSilencio)assert.ok(new RegExp(`enCeldas\\('9_24 9_25'\\),\\(\\)=>import\\('./monumentoSilencio.js'\\)`).test(await readFile(new URL('sedes.js',dist),'utf8')),id)
assert.ok(S.sustituye(D.TANQUE)&&!S.sustituye(1))
globalThis.fetch=fetchDeNode
// 5. La celda entera se arma, con el tanque propio en vez de la caja genérica.
const {preparar}=await import('./prueba_carga.mjs'),{construirSector,limpiar}=await preparar(false)
try{
 for(const n of [0,2]){const g=await construirSector('9_24',n),t=g.children.reduce((s,o)=>s+(o.geometry.index?.count??0)/3*(o.isInstancedMesh?o.count:1),0);peso['celda '+n]=Math.round(t);assert.ok(t<[40000,0,190000][n],`celda en nivel ${n}: ${t}`)}
}finally{await limpiar()}
if(process.argv.includes('--medir'))console.log(peso)
console.log('Monumento al Silencio bien',{torres:D.torres.length,losa:+(D.PISO-sube).toFixed(2),explanada:+patio.toFixed(2),arboles:arboles.length})
process.exit(0)
