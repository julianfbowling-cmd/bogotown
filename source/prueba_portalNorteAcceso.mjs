// Portal del Norte a pie: del andén de cada costado de la Autopista a las dos plataformas, sin saltos; lo dibujado y lo que choca
// quedan fuera de las calzadas; cada pieza se dibuja en los tres niveles y toca el suelo.
//   node source/prueba_portalNorteAcceso.mjs
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
const dist=new URL(process.env.DIST??'../dist/',import.meta.url)
globalThis.fetch=async r=>new Response(await readFile(new URL(String(r).split('?')[0],dist)))
const de=n=>import(new URL(n+'.js',dist))
const T=await de('three.module.min'),{altura,cargarPagina,cargarRelieve}=await de('relieve'),{pasarelas}=await de('pasarelas'),{muroTM,pisoTM,estacionesTM,piezaEn}=await de('pisoTM')
const plano=await de('portalNortePlano'),acceso=await de('portalNorteAcceso'),plaza=await de('portalNortePlaza'),{dibujar,murosInstitucionales}=await de('portalNorte')
const {huellasCentro}=await de('portalNorteSurtidores')
const {abs,cos,floor,hypot,max,min,sin}=Math,{P,lados,enTablero,ESTACION}=plano
await cargarRelieve();for(let x=-3560;x<=-3060;x+=125)for(let z=-8360;z<=-7660;z+=125)await cargarPagina(x,z)
// ---- Camino a pie ----
const puente=pasarelas(T,new T.Scene(),altura),e=estacionesTM.find(e=>e.id===ESTACION)
const piso=(x,z,h)=>{const a=puente.piso(x,z,h),b=pisoTM(x,z,h,altura);return !a?b:!b?a:abs(a-h)<abs(b-h)?a:b}
const pz=p=>p.slice(0,2),centro=enTablero(plano.LARGO/2+.0)
let metros=0
for(const [i,L] of lados.entries())for(const [via,pie] of [['rampa',[...L.vuelta,...[...L.ida].reverse()].length?[...L.vuelta].reverse().map(pz).concat([...L.ida].reverse().map(pz)):[]],['escalera',[...L.gradas].reverse().map(pz).concat([pz(L.ida[0])])]])for(const l of [-1,1]){
 const w=l*plano.CORREDOR.w,s=plano.TORNOS[2],fin=plano.ESCALERA.s1
 const ruta=[...pie,P(plano.TABLERO_S,0),P(s,0),P(s,w),P(fin,w),P(fin+4,w),P(fin+9,l*15)],nombre=L.nombre+' por '+via+' a la plataforma '+(l>0?'oriental':'occidental')
 let [x,z]=ruta[0],h=piso(x,z,0),cota=altura(x,z)+h
 assert.ok(h<.5,nombre+': no arranca a ras ('+h.toFixed(2)+')')
 for(const [X,Z] of ruta.slice(1)){
  const n=Math.ceil(hypot(X-x,Z-z)/.2),x0=x,z0=z
  for(let k=1;k<=n;k++){
   x=x0+(X-x0)*k/n;z=z0+(Z-z0)*k/n;metros+=.2
   const previo=cota-altura(x,z),H=piso(x,z,previo)
   assert.ok(H>.01,`${nombre}: sin piso en ${x.toFixed(1)},${z.toFixed(1)}`)
   assert.ok(abs(H-previo)<.35,`${nombre}: salto de ${(H-previo).toFixed(2)} en ${x.toFixed(1)},${z.toFixed(1)}`)
   if(!puente.piso(x,z,previo))assert.ok(!muroTM(x,z,.24),`${nombre}: muro en ${x.toFixed(1)},${z.toFixed(1)}`)
   cota=altura(x,z)+H
  }
 }
 assert.equal(piezaEn(e,x,z)?.i,l>0?0:1,nombre+' no termina en su plataforma')
}
// ---- Calzadas ----
const vias=[]
for(const id of ['-13_-30','-13_-31','-12_-31','-12_-30','-13_-32','-14_-31']){const d=JSON.parse(gunzipSync(await readFile(new URL('ciudad/urbana/'+id+'.bin',dist))));for(const v of d[0])if(!v[6]||v[6]<=0)for(let k=1;k<v[3].length;k++)vias.push([v[3][k-1].map(q=>q/10),v[3][k].map(q=>q/10),v[0]/100,v[2]])}
const dentro=(x,z,m=0)=>vias.find(([a,b,w])=>{const u=b[0]-a[0],v=b[1]-a[1],t=max(0,min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)));return hypot(x-a[0]-t*u,z-a[1]-t*v)<w-m})
// ---- Dibujo ----
const caras=[],b={face(m,p){assert.ok(p.flat().every(Number.isFinite));caras.push(p)},box(m,c,x,y,z,w,h,d){caras.push([[x,y-h/2,z],[x,y+h/2,z],[x,y,z]])},rod(m,c,a,q,r){assert.ok([...a,...q,r].every(Number.isFinite));caras.push([a,q,a])}}
const cuenta={}
for(const [nombre,hacer] of [['acceso',n=>acceso.dibujarAcceso(b,n,altura,T)],...plaza.CELDAS.map(id=>['plaza '+id,n=>plaza.dibujarPlaza(b,id,n,altura,T,null)])]){
 const c=[]
 for(let n=0;n<3;n++){
  caras.length=0;for(const _ of hacer(n));c.push(caras.length)
  assert.ok(caras.length,nombre+' no se dibuja en el nivel '+n)
  assert.ok(caras.some(p=>p.some(q=>q[1]<.3)),nombre+' no toca el suelo')
  // La cota de las caras ya viene restada del terreno. Nada entre el piso y 4,9 m sobre una calzada.
  for(const p of caras)for(const [x,y,z] of p)if(y>.35&&y<4.9){const v=dentro(x,z,.05);assert.ok(!v,`${nombre} invade ${v?.[3]} en ${x.toFixed(1)},${z.toFixed(1)} a ${y.toFixed(1)} m`)}
 }
 assert.ok(c[0]<=c[1]&&c[1]<=c[2],nombre+' '+c);cuenta[nombre]=c.join('/')
}
// ---- Choque ----
let rects=0
for(const id of plaza.CELDAS)murosInstitucionales(id,(x,z,w,d,g)=>{
 rects++;for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const X=x+cos(g)*i*w/2-sin(g)*j*d/2,Z=z+sin(g)*i*w/2+cos(g)*j*d/2,v=dentro(X,Z,.05);assert.ok(!v,`choque sobre ${v?.[3]} en ${X.toFixed(1)},${Z.toFixed(1)}`)}
})
// El óculo de cada muro pintado se cruza caminando.
for(const L of lados){const rs=[];acceso.choques((...q)=>rs.push(q));const libre=(x,z)=>!rs.some(([a,b,w,d,g])=>{const u=x-a,v=z-b;return abs(u*cos(g)+v*sin(g))<w/2+.3&&abs(v*cos(g)-u*sin(g))<d/2+.3})
 for(let l=-1.4;l<=1.4;l+=.2)assert.ok(libre(...L.q(acceso.OCULO.d,l)),'óculo tapado, '+L.nombre)}
for(const p of [2213434883,2213897838])assert.ok(huellasCentro(p).every(r=>r.length===4),'surtidores')
console.log('Portal del Norte a pie:',Math.round(metros),'m recorridos en 8 caminos;',rects,'choques; caras por nivel',cuenta)
