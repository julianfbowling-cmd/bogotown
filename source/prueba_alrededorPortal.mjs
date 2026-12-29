// Alrededores del Portal del Norte: cada sitio se dibuja en los tres niveles, choca con la huella que se ve, está sobre el suelo y no
// invade la calzada; las correcciones del catastro llegan a sus predios; y ninguna cuadra queda notablemente más pesada.
//   node source/prueba_alrededorPortal.mjs        VER=1 sólo muestra la tabla de peso; BASE=1 vuelve a medir la cuadra sin el módulo
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
globalThis.createImageBitmap??=async()=>({width:2048,height:512,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const dist=new URL('../dist/',import.meta.url),fetch0=globalThis.fetch
globalThis.fetch=async r=>new Response(await readFile(new URL(r,dist)))
const T=await import('../dist/three.module.min.js'),{altura}=await import('../dist/relieve.js')
const M=await import('../dist/alrededorPortal.js'),Q=await import('../dist/alrededorParques.js'),D=await import('../dist/alrededorPortalDatos.js'),{dentro,celdaDe}=await import('../dist/almacenesMarcas.js')
const sedes=await readFile(new URL('sedes.js',dist),'utf8'),registradas=sedes.match(/enCeldas\('([^']+)'\),\(\)=>import\('\.\/alrededorPortal\.js'\)/)[1].split(' ')
assert.deepEqual([...registradas].sort(),[...M.celdasAlrededor].sort(),'celdas en sedes.js')
const leer=async id=>{for(const c of ['urbana/','','norte/'])try{return JSON.parse(gunzipSync(await readFile(new URL('ciudad/'+c+id+'.bin',dist))))}catch{}return null}
const casa=new Map(Object.entries(D.predios).filter(([,p])=>p).map(([i,p])=>[+i,celdaDe(p.reduce((s,q)=>[s[0]+q[0]/p.length,s[1]+q[1]/p.length],[0,0]))])),propias=new Set([...casa.values(),...Q.celdasParques,...M.parqueaderos.flatMap(l=>l.cajones.map(c=>celdaDe([c.x,c.z])))])
const vias=[],solidos=[],vistos=new Set(),materiales=new Set(['solid','glass','road','paving','grass','ladrilloFoto','concretoFoto','urbano','follaje']),caras={}
for(const id of new Set([...registradas,...[...propias].flatMap(c=>{const [i,j]=c.split('_').map(Number);return [-1,0,1].flatMap(a=>[-1,0,1].map(b=>i+a+'_'+(j+b)))})])){
 const d=await leer(id);if(!d)continue
 for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);for(const p of d[3]){p[0]/=10;p[1]/=10}
 for(const v of d[0])for(let k=1;k<v[3].length;k++)vias.push([v[3][k-1],v[3][k],v[0]/100,v[2]])
 if(!registradas.includes(id)){for(const p of d[1]){assert.ok(!(p[0] in D.predios),'el predio '+p[0]+' vive en '+id+' y nadie lo quita');solidos.push(p)}continue}
 await M.prepararCelda(id);const ids=new Set(d[1].map(p=>p[0]))
 for(const i of [...D.torres[id]??[],...D.porterias[id]??[]])assert.ok(ids.has(i),'el predio '+i+' ya no está en '+id)
 M.arboladoOnce(id,d);const n0=JSON.stringify(d);M.arboladoOnce(id,d);assert.equal(JSON.stringify(d),n0,'idempotente '+id)
 for(const p of d[1]){solidos.push(p);if(casa.has(p[0])){assert.equal(casa.get(p[0]),id);assert.equal(p[1],D.pisosDe[p[0]],'pisos de '+p[0]);vistos.add(p[0])}
  if(D.torres[id]?.includes(p[0]))assert.equal(p[2],1,'torre de oficinas '+p[0]);if(D.porterias[id]?.includes(p[0]))assert.equal(p[1],1,'portería alta '+p[0])}
 for(const [x,z] of d[3])for(const p of Object.values(D.predios))assert.ok(!p||!dentro(p,x,z),'árbol dentro de un edificio '+x+','+z)
 if(!propias.has(id))continue
 for(const nivel of [0,1,2]){
  let n=0,bajo=1e9,alto=-1e9;const punto=(p,q)=>{assert.ok(p.every(Number.isFinite),id+' '+p);bajo=Math.min(bajo,p[1]);alto=Math.max(alto,p[1])}
  const b={face(m,p){assert.ok(materiales.has(m),m);assert.ok(p.length===3||p.length===4,'cara de '+p.length);p.forEach(punto);n+=p.length-2},box(m,k,x,y,z,w,h,l){assert.ok(w>0&&h>0&&l>0);punto([x,y,z]);n+=12},rod(m,k,a,q){punto(a);punto(q);n+=8}}
  for(const _ of M.dibujar(b,{id},nivel,d,altura,T,{urbano:{}}));
  assert.ok(n>10||![...casa].some(([i,c])=>c===id&&M.sustituye(i)),'nada dibujado en '+id+', nivel '+nivel);assert.ok(bajo>-14&&alto<50,id+' se sale: '+bajo+' a '+alto);(caras[id]??=[])[nivel]=n
 }
 assert.ok(caras[id][0]<=caras[id][1]&&caras[id][1]<=caras[id][2],'lejos pesa más que cerca en '+id+' '+caras[id])
}
assert.deepEqual([...vistos].sort(),[...casa.keys()].sort(),'huellas sin celda')
const aSeg=(p,a,b)=>{const u=b[0]-a[0],w=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*u+(p[1]-a[1])*w)/(u*u+w*w||1)));return Math.hypot(p[0]-a[0]-u*t,p[1]-a[1]-w*t)}
const holgura=p=>vias.reduce((m,[a,b,w,s])=>{if(Math.abs(a[0]-p[0])>300||Math.abs(a[1]-p[1])>300)return m;const h=aSeg(p,a,b)-w;return h<m[0]?[h,s]:m},[1e9])
const contorno=r=>r.flatMap((a,i)=>{const b=r[(i+1)%r.length],n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/2)||1;return Array.from({length:n},(_,k)=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])})
const libre=(r,que,m)=>{for(const p of r){const [h,s]=holgura(p);assert.ok(h>m,que+' a '+h.toFixed(2)+' m de '+s+' en '+p)}}
for(const i of casa.keys())libre(contorno(D.predios[i]),'predio '+i,.25)
M.plazas.forEach(([p],i)=>libre(contorno(p),'piso '+i,.6))
for(const l of M.parqueaderos){l.pisos.forEach((p,i)=>libre(contorno(p),l.id+' piso '+i,.6));for(const [i,c] of l.cajones.entries()){
 assert.ok(l.pisos.some(p=>dentro(p,c.x,c.z)),l.id+' cupo fuera del asfalto '+c.x+','+c.z);for(const p of solidos)if(Math.abs(p[3][0][0]-c.x)<200&&Math.abs(p[3][0][1]-c.z)<200)assert.ok(!dentro(p[3],c.x,c.z),l.id+' cupo bajo el predio '+p[0])
 for(const o of l.cajones.slice(i+1))assert.ok(Math.hypot(o.x-c.x,o.z-c.z)>2.3,l.id+' cupos encimados')}}
// Ningún edificio entra en otro: cada vértice se prueba 40 cm hacia adentro del suyo.
for(const i of casa.keys())for(const p of solidos)if(p[0]!==i){const c=p[3].reduce((s,q)=>[s[0]+q[0]/p[3].length,s[1]+q[1]/p[3].length],[0,0]);for(const q of p[3]){const l=Math.hypot(c[0]-q[0],c[1]-q[1])||1;assert.ok(!dentro(D.predios[i],q[0]+(c[0]-q[0])*.4/l,q[1]+(c[1]-q[1])*.4/l),'el predio '+p[0]+' entra en '+i)}}
// Parques: pisos, juegos y torres de luz fuera de la calzada y de los edificios.
const vuelta=([x,z],r)=>Array.from({length:12},(_,i)=>[x+r*Math.cos(i*Math.PI/6),z+r*Math.sin(i*Math.PI/6)])
const duros=[...[[Q.eliseos,6.4],[Q.adoquinada,5.4],[Q.ladrillada,6],[Q.teatrino,12.2],[Q.juegos,4.7],[Q.discoMirandela,4.9]].map(([c,r])=>vuelta(c,r)),Q.patines,Q.azulToberin,Q.senda].flatMap(contorno)
libre([...duros,...Q.luces,...Q.muebles.map(m=>[m[1],m[2]])],'parque',.4)
for(const [x,z] of [...duros,...Q.luces,...Q.muebles.map(m=>[m[1],m[2]])])for(const p of solidos)if(Math.abs(p[3][0][0]-x)<200&&Math.abs(p[3][0][1]-z)<200)assert.ok(!dentro(p[3],x,z),'parque bajo el predio '+p[0]+' en '+x+','+z)
// Las rejas y los mástiles chocan, dejan pasar y quedan fuera de la calzada.
const rects=[];for(const id of propias)M.murosInstitucionales(id,(...r)=>rects.push(r));assert.ok(rects.length>=6);libre(rects.map(r=>[r[0],r[1]]),'muro',.3)
// La plazoleta de San Pedro sigue abierta de la calle al conjunto.
for(let z=-8952;z>-8979;z-=1)assert.ok(![...casa.keys()].some(i=>dentro(D.predios[i],-4272+(z+8965)*-.05,z)),'plazoleta tapada en '+z)
// Peso contra la misma cuadra sin el módulo (source/alrededorPortalBase.json).
globalThis.fetch=fetch0
const {preparar}=await import('./prueba_carga.mjs'),sin=process.env.BASE?{sedes:sedes.replace(/ \[enCeldas\('[^']+'\),\(\)=>import\('\.\/alrededorPortal\.js'\),'dibujar'\],\n/,'')}:{},{construirSector}=await preparar(false,null,sin),archivo=new URL('alrededorPortalBase.json',import.meta.url)
const peso=async(id,n)=>{let c=0;(await construirSector(id,n)).traverse(o=>{if(o.isMesh){const g=o.geometry;c+=(g.index?g.index.count:g.attributes.position?.count??0)/3*(o.isInstancedMesh?o.count:1)}});return Math.round(c)}
if(process.env.BASE){const b={};for(const id of [...propias].sort())b[id]=[await peso(id,0),await peso(id,1),await peso(id,2)];await writeFile(archivo,JSON.stringify(b).replaceAll('],','],\n')+'\n');console.log('base medida',propias.size);process.exit(0)}
const base=JSON.parse(await readFile(archivo,'utf8').catch(()=>'{}'))
for(const id of [...propias].sort()){
 const v=[];for(const n of [0,1,2])v.push(await peso(id,n));const a=base[id];console.log(id,a?.join('/'),'→',v.join('/'))
 if(!process.env.VER)v.forEach((x,n)=>assert.ok(x<=a[n]*[1.05,1.05,1.12][n]+[150,400,2500][n],id+' nivel '+n+': '+a[n]+' → '+x))
}
console.log('Alrededores del portal: '+casa.size+' volúmenes, '+Object.values(D.torres).flat().length+' torres y '+Object.values(D.porterias).flat().length+' porterías corregidas')
process.exit(0)
