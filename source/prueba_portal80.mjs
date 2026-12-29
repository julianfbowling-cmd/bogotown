// Portal de la 80: del andén de la avenida se entra a la rotonda, se pasa el torniquete ancho, se sigue por la galería y se sube a los
// cuatro tramos de plataforma, y se vuelve, sin saltos ni muros en el camino. Lo que se dibuja y lo que choca queda fuera de las
// calzadas de la calle, toca el suelo y aparece en los tres niveles. Los buses quietos no estorban la ruta de los articulados.
//   node source/prueba_portal80.mjs            DIST=/otra/copia/dist/ para probar otra carpeta
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
const dist=new URL(process.env.DIST?'file://'+process.env.DIST:'../dist/',import.meta.url)
globalThis.fetch=async r=>new Response(await readFile(new URL(String(r).split('?')[0],dist)))
const de=n=>import(new URL(n+'.js',dist)),{abs,ceil,cos,hypot,max,min,sin}=Math
const T=await de('three.module.min'),{altura,cargarPagina,cargarRelieve}=await de('relieve'),{ANDEN,bloqueoTM,estacionesTM,muroTM,piezaEn,pisoTM}=await de('pisoTM')
const plano=await de('portal80Plano'),acceso=await de('portal80Acceso'),plaza=await de('portal80Plaza'),M=await de('portal80'),{pasarelas}=await de('pasarelas')
const {recorridosTM}=await de('recorridosTM'),{corredor,enlazar}=await de('marchaTM'),{gentePortal80}=await de('portal80Gente')
await cargarRelieve();for(let x=-7700;x<=-7060;x+=125)for(let z=-500;z<=200;z+=125)await cargarPagina(x,z)
const {contiene}=plano,{GALERIA:G,OESTE,ESTE,ROTONDA,tramos,ventas}=plano,e=estacionesTM.find(e=>e.id===plano.ESTACION)
// ---- Choque a ras: los rectángulos del módulo ----
const rects=[];for(const id of plaza.CELDAS)M.murosInstitucionales(id,(...q)=>{assert.ok(q.every(Number.isFinite));rects.push(q)})
const choca=(x,z,r=.3)=>rects.some(([a,b,w,d,g])=>{const u=x-a,v=z-b;return max(0,abs(u*cos(g)+v*sin(g))-w/2)**2+max(0,abs(v*cos(g)-u*sin(g))-d/2)**2<r*r})
// ---- A pie ----
const puente=pasarelas(T,new T.Scene(),altura),eje=acceso.centros[3],F=plano.marco(G.P(acceso.LINEA.s),G.P(acceso.LINEA.s+1))
const puerta=(p,r)=>[ROTONDA.c[0]+r*sin(p.g),ROTONDA.c[1]-r*cos(p.g)],[calle,centro]=['calle','centro comercial'].map(n=>acceso.PUERTAS.find(p=>p.nombre===n))
const entradas=[['Calle 80',[[-7430,-197.5],puerta(calle,14),puerta(calle,6)]],['centro comercial',[[-7480,-231],puerta(centro,15),puerta(centro,6)]]]
let metros=0
function andar(ruta,nombre){
 let [x,z]=ruta[0],h=0
 for(const [X,Z] of ruta.slice(1)){
  const n=ceil(hypot(X-x,Z-z)/.15),x0=x,z0=z
  for(let k=1;k<=n;k++){
   const cota=altura(x,z)+h;x=x0+(X-x0)*k/n;z=z0+(Z-z0)*k/n;metros+=.15
   const previo=cota-altura(x,z),tm=pisoTM(x,z,previo,altura),arriba=puente.piso(x,z,previo),H=tm||arriba||0,donde=`${nombre}: ${x.toFixed(1)},${z.toFixed(1)}`
   assert.ok(abs(H-previo)<.53,donde+' salto de '+(H-previo).toFixed(2))
   if(tm)assert.ok(!muroTM(x,z,.24),donde+' muro de la estación')
   else{assert.ok(!choca(x,z),donde+' choca');assert.ok(!bloqueoTM(x,z,.24),donde+' lo frena la estación')}
   h=H
  }
 }
 return [x,z,h]
}
for(const [desde,pie] of entradas)for(const [i,t] of tramos.entries()){
 const largo=[G.P(-9.5,0),F.P(-1.4,eje),F.P(1.4,eje),G.P(-4.4,0),G.P(G.largo+.8,0)],o=OESTE.eje,s=ESTE.eje
 const paso=t.grupo===1?[o.P(t.centro,0)]:[o.P(OESTE.s0,0),o.P(OESTE.s1,0),s.P(ESTE.s0,0),s.P(t.centro,0)]
 const arriba=t.eje.P(t.centro,t.lado*8),ruta=[...pie,...largo,...paso,t.boca,arriba],nombre=`de ${desde} al tramo ${i+1}`
 const [x,z,h]=andar(ruta,nombre);assert.equal(piezaEn(e,x,z)?.i,i,nombre+' termina en otra pieza');assert.ok(h>ANDEN-.6,nombre+' no llega al nivel del bus: '+h.toFixed(2))
 // Y de vuelta hasta la calle.
 const vuelta=[...ruta].reverse();let hv=h;{let [a,b]=vuelta[0];for(const [X,Z] of vuelta.slice(1)){const n=ceil(hypot(X-a,Z-b)/.15),a0=a,b0=b;for(let k=1;k<=n;k++){const c=altura(a,b)+hv;a=a0+(X-a0)*k/n;b=b0+(Z-b0)*k/n;const p=c-altura(a,b),H=pisoTM(a,b,p,altura)||puente.piso(a,b,p)||0;assert.ok(abs(H-p)<.53,nombre+' de vuelta, salto en '+a.toFixed(1)+','+b.toFixed(1));hv=H}}}
 assert.ok(hv<.3,nombre+': al volver no queda en la calle')
}
// Por el costado no se entra: el recinto pagado está cerrado.
{const P=q=>q.map(v=>Math.round(v/.4)),cola=[P([-7430,-205])],visto=new Set([cola[0].join()]);let dentro=false
 const linea=F.de(ROTONDA.c),pagado=(x,z)=>{const [s,w]=G.de([x,z]);return s>1&&s<G.largo-6&&abs(w)<1.6}
 const torniquete=(x,z)=>{const [s,w]=F.de([x,z]);return abs(s)<.7&&abs(w)<6.5}
 while(cola.length){const [a,b]=cola.pop(),x=a*.4,z=b*.4;if(pagado(x,z)){dentro=[x,z];break}
  for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=[a+i,b+j],X=k[0]*.4,Z=k[1]*.4;if(X<-7475||X>-7400||Z<-262||Z>-196||visto.has(k.join())||choca(X,Z,.22)||torniquete(X,Z)||bloqueoTM(X,Z,.22))continue;visto.add(k.join());cola.push(k)}}
 assert.equal(dentro,false,'se llega a la galería sin pasar el torniquete: '+dentro)}
// ---- Calzadas de la calle ----
const vias=[];for(const id of [...plaza.CELDAS,'-30_0','-30_-1','-27_0']){const d=JSON.parse(gunzipSync(await readFile(new URL('ciudad/urbana/'+id+'.bin',dist))));for(const v of d[0])if(!v[6]||v[6]<=0)for(let k=1;k<v[3].length;k++)vias.push([v[3][k-1].map(q=>q/10),v[3][k].map(q=>q/10),v[0]/100,v[2]])}
const via=(x,z,m=0)=>vias.find(([a,b,w])=>{const u=b[0]-a[0],v=b[1]-a[1],t=max(0,min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)));return hypot(x-a[0]-t*u,z-a[1]-t*v)<w-m})
for(const [x,z,w,d,g] of rects)for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1],[0,0]]){const X=x+cos(g)*i*w/2-sin(g)*j*d/2,Z=z+sin(g)*i*w/2+cos(g)*j*d/2,v=via(X,Z,.05);assert.ok(!v,`choque sobre ${v?.[3]} en ${X.toFixed(1)},${Z.toFixed(1)}`)}
// ---- Dibujo ----
const caras=[],b={face(m,p){assert.ok(p.flat().every(Number.isFinite));caras.push(p)},box(m,c,x,y,z,w,h){caras.push([[x,y-h/2,z],[x,y+h/2,z],[x,y,z]])},rod(m,c,a,q,r){assert.ok([...a,...q,r].every(Number.isFinite));caras.push([a,q,a])}},cuenta={}
for(const id of plaza.CELDAS){const c=[]
 for(let n=0;n<3;n++){caras.length=0;for(const _ of M.dibujar(b,{id},n,null,altura,T,null));c.push(caras.length);assert.ok(caras.length,id+' vacía en el nivel '+n);assert.ok(caras.some(p=>p.some(q=>q[1]<.3)),id+' no toca el suelo')
  for(const p of caras)for(const [x,y,z] of p){assert.ok(y<16,id+' hay algo a '+y.toFixed(1)+' m');if(y>.35&&y<4.9){const v=via(x,z,.05);assert.ok(!v,`${id} invade ${v?.[3]} en ${x.toFixed(1)},${z.toFixed(1)}`)}}}
 assert.ok(c[0]<=c[1]&&c[1]<=c[2],id+' '+c);cuenta[id]=c.join('/')}
// ---- La ruta de los articulados queda libre ----
for(const r of enlazar(recorridosTM.map(corredor)))for(let i=1;i<r.puntos.length;i++){const [a,c]=[r.puntos[i-1],r.puntos[i]];if(hypot(a[0]+7300,a[1]+200)>320)continue
 const n=ceil(hypot(c[0]-a[0],c[1]-a[1])/2);for(let k=0;k<=n;k++){const x=a[0]+(c[0]-a[0])*k/n,z=a[1]+(c[1]-a[1])*k/n;assert.ok(!choca(x,z,1.45),`${r.nombre} choca en ${x.toFixed(1)},${z.toFixed(1)}`)}}
// ---- Gente y ventas ----
for(const f of gentePortal80){const l=f.ruta?[[f.ruta[0],f.ruta[1]],[f.ruta[2],f.ruta[3]]]:[[f.x,f.z]];for(let k=0;k<=10;k++){const x=l[0][0]+((l[1]?.[0]??l[0][0])-l[0][0])*k/10,z=l[0][1]+((l[1]?.[1]??l[0][1])-l[0][1])*k/10;assert.ok(!via(x,z,-.3),'persona en la calzada '+[x,z]);if(!f.gesto)assert.ok(!choca(x,z,.25),'persona dentro de algo '+[x.toFixed(1),z.toFixed(1)])}}
for(const [x,z] of ventas)assert.ok(hypot(x-ROTONDA.c[0],z-ROTONDA.c[1])>14,'un puesto tapa la rotonda')
// ---- Parque San Andrés y conjuntos ----
const parque=await de('portal80Parque'),conjuntos=await de('portal80Conjuntos'),nada=[]
for(let x=-8000;x<=-7300;x+=125)for(let z=-860;z<=-380;z+=125)await cargarPagina(x,z)
for(const id of new Set([...parque.CELDAS,...conjuntos.CELDAS])){
 const d=JSON.parse(gunzipSync(await readFile(new URL('ciudad/urbana/'+id+'.bin',dist))));for(const v of d[0]){v[3]=v[3].map(q=>[q[0]/10,q[1]/10]);for(let k=1;k<v[3].length;k++)nada.push([v[3][k-1],v[3][k],v[0]/100,v[2]])}
 for(const p of d[1])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);for(const z of d[2])z[1]=z[1].map(q=>[q[0]/10,q[1]/10]);for(const a of d[3]){a[0]/=10;a[1]/=10}
 const antes=new Set(d[3].map(a=>a[0]+','+a[1]));parque.arboladoOnce(id,d);conjuntos.arboladoOnce(id,d);const zonas=d[2].length;parque.arboladoOnce(id,d);conjuntos.arboladoOnce(id,d);assert.equal(d[2].length,zonas,id+' repite las zonas al volver a cargar')
 for(const a of d[3])if(!antes.has(a[0]+','+a[1])){assert.ok(!d[1].some(p=>contiene(p[3],a[0],a[1])),'árbol dentro de un edificio '+a);assert.ok(!d[0].some(v=>v[3].some((q,k)=>k&&(()=>{const p=v[3][k-1],u=q[0]-p[0],w=q[1]-p[1],t=max(0,min(1,((a[0]-p[0])*u+(a[1]-p[1])*w)/(u*u+w*w||1)));return hypot(a[0]-p[0]-u*t,a[1]-p[1]-w*t)<v[0]/100})())),'árbol en la calzada '+a)}
 for(const p of d[1])if(conjuntos.bajos.has(p[0]))assert.equal(p[1],1)
 const c=[];for(let n=0;n<3;n++){caras.length=0;for(const _ of parque.dibujar(b,{id},n,null,altura,T));c.push(caras.length)}
 if(parque.CELDAS.includes(id)){assert.ok(c[0]>0&&c[0]<=c[1]&&c[1]<=c[2],id+' parque '+c);cuenta['parque '+id]=c.join('/')}
 parque.murosInstitucionales(id,(...q)=>assert.ok(q.every(Number.isFinite)))
 for(const [x,z] of conjuntos.cupos)if(d[1].some(p=>contiene(p[3],x,z)))assert.fail('carro dentro de un edificio '+[x,z])
}
for(const [clase,q] of parque.canchas)for(const [x,z] of q){const v=nada.find(([a,b,w])=>{const u=b[0]-a[0],v=b[1]-a[1],t=max(0,min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)));return hypot(x-a[0]-t*u,z-a[1]-t*v)<w});assert.ok(!v,clase+' invade '+v?.[3])}
// ---- Villas del Madrigal y CAI Quirigua ----
const barrio=await de('portal80Barrio');for(let x=-6990;x<=-6740;x+=125)await cargarPagina(x,-90)
for(const id of barrio.CELDAS){const c=[];for(let n=0;n<3;n++){caras.length=0;for(const _ of barrio.dibujar(b,{id},n,null,altura,T));c.push(caras.length);assert.ok(caras.some(p=>p.some(q=>q[1]<.3)),'barrio '+id+' no toca el suelo');for(const p of caras)for(const [x,y,z] of p)if(y>.35&&y<4.9){const v=via(x,z,.05)??nada.find(()=>false);assert.ok(!v,`barrio invade ${v?.[3]} en ${x.toFixed(1)},${z.toFixed(1)}`)}}assert.ok(c[0]>0&&c[0]<=c[1]&&c[1]<=c[2],'barrio '+id+' '+c);cuenta['barrio '+id]=c.join('/')
 barrio.murosInstitucionales(id,(...q)=>assert.ok(q.every(Number.isFinite)))}
console.log('Portal de la 80:',Math.round(metros),'m a pie en 8 caminos;',rects.length,'choques;',plaza.buses.length,'buses quietos; caras por nivel',cuenta)
