// Cerros de Suba: se dibujan en los tres niveles, las trochas y plazas no pisan la calzada ni una casa, ningún árbol nace en el camino,
// las terrazas se suben a pie sin saltos y del Mirador de los Nevados se llega a la cima y a la Calle 146.
//   node source/prueba_subaCerros.mjs        VER=1 muestra el peso por celda
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
globalThis.createImageBitmap??=async()=>({width:2048,height:512,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const dist=new URL('../dist/',import.meta.url);globalThis.fetch=async r=>new Response(await readFile(new URL(String(r).split('?')[0],dist)))
const T=await import('../dist/three.module.min.js'),{altura,cargarPagina}=await import('../dist/relieve.js'),B=await import('../dist/subaCerros.js'),D=await import('../dist/subaCerrosDatos.js'),{dentro,celdaDe,aLinea,curva}=await import('../dist/subaPiezas.js')
const sedes=await readFile(new URL('sedes.js',dist),'utf8'),en=sedes.match(/enCeldas\('([^']+)'\),\(\)=>import\('\.\/subaCerros\.js'\)/)?.[1].split(' ')??[]
assert.deepEqual([...en].sort(),B.celdasCerros,'celdas de subaCerros en sedes.js')
const leer=async id=>{const d=JSON.parse(gunzipSync(await readFile(new URL('ciudad/urbana/'+id+'.bin',dist))));for(const p of [...d[0],...d[1],...d[2]]){const r=p[3]?.map?p[3]:p[1];if(r)r.forEach((q,i)=>r[i]=[q[0]/10,q[1]/10])}for(const a of d[3]){a[0]/=10;a[1]/=10}return d}
const materiales=new Set(['solid','glass','paving','old','ladrilloFoto','grass','cerca']),muros=[],vias=[],casas=[],niveles={},peso={},caminos=[...D.senderos.map(([w,,p])=>[w,p]),...D.rampas.map(([p])=>[4.2,p]),...D.trochas.map(([w,,p])=>[w,p])]
for(const id of B.celdasCerros){
 const [i,j]=id.split('_').map(Number);await B.prepararCelda(id);await cargarPagina(i*256,j*256-115)
 const d=await leer(id),antes=d[3].length;B.arboladoOnce(id,d);const n0=JSON.stringify(d);B.arboladoOnce(id,d);assert.equal(JSON.stringify(d),n0,'idempotente '+id)
 assert.ok(d[3].length<=Math.max(290,antes),'demasiados árboles en '+id+': '+d[3].length)
 for(const v of d[0])for(let k=1;k<v[3].length;k++)vias.push([v[3][k-1],v[3][k],v[0]/100,v[2]])
 for(const p of d[1]){assert.ok(!D.quita.includes(p[0]),'sigue la casa '+p[0]);casas.push([p[0],p[3]])}
 for(const [x,z] of d[3])for(const [w,p] of caminos)assert.ok(aLinea(x,z,p)>w/2+.2||aLinea(x,z,curva(p,3))>w/2,'árbol en el camino '+[x,z])
 B.murosInstitucionales(id,(x,z,w,h,a)=>{assert.ok([x,z,w,h,a].every(Number.isFinite),'choque sin medida en '+id);assert.equal(celdaDe([x,z]),id,'choque de otra celda '+[x,z]);muros.push({x,z,w,h,a})})
 for(const n of [0,1,2]){let c=0;const punto=p=>assert.ok(p.every(Number.isFinite)&&p[1]>-4&&p[1]<14,`${id} nivel ${n}: ${p}`),b={face(m,p){assert.ok(materiales.has(m),m);assert.ok(p.length===3||p.length===4);p.forEach(punto);c+=p.length-2},rod(m,k,p,q){punto(p);punto(q);c+=10},box(m,k,x,y,z){punto([x,y,z]);c+=12}}
  for(const _ of B.dibujar(b,{id},n,d,altura,T,{cerca:{}}));(peso[id]??=[])[n]=c;if(c)niveles[id+n]=1}
}
for(const c of [D.columnas.c,D.roja.c,D.tablado.c,D.cumbre.c])for(const n of [0,1,2])assert.ok(niveles[celdaDe(c)+n],'no se dibuja '+c+' en el nivel '+n)
const aVia=(x,z)=>vias.reduce((m,[a,b,w,s])=>{const u=b[0]-a[0],v=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1))),h=Math.hypot(x-a[0]-u*t,z-a[1]-v*t)-w;return h<m[0]?[h,s]:m},[1e9])
const malos=new Set()
for(const m of muros)for(const t of [-.5,0,.5]){const x=m.x+Math.cos(m.a)*m.w*t,z=m.z+Math.sin(m.a)*m.w*t,[h,s]=aVia(x,z);if(h<.2)malos.add('choque '+s+' '+x.toFixed(1)+','+z.toFixed(1))}
for(const [w,p] of caminos){const l=curva(p,3);for(const [k,[x,z]] of l.entries()){if(k&&k<l.length-1&&w<4&&aVia(x,z)[0]<-1)malos.add('camino en la calzada '+x+','+z);for(const [id,r] of casas)if(dentro(r,x,z))malos.add('camino dentro del predio '+id+' '+x+','+z)}}
assert.deepEqual([...malos],[],'invade')
// A pie: cada camino se recorre entero sin chocar y sin saltos de piso.
const toca=(x,z,r=.3)=>muros.find(m=>{const u=Math.cos(m.a),v=Math.sin(m.a),s=(x-m.x)*u+(z-m.z)*v,t=(z-m.z)*u-(x-m.x)*v;return Math.abs(s)<m.w/2+r&&Math.abs(t)<m.h/2+r})
const piso=(x,z)=>altura(x,z)+(B.pisoMuelle(x,z)??.19)
const C=D.columnas,[gx,gz,s0,s1]=C.grada,TB=D.tablado,P=(s,t)=>[TB.c[0]+s*Math.cos(TB.a)-t*Math.sin(TB.a),TB.c[1]+s*Math.sin(TB.a)+t*Math.cos(TB.a)]
const rutas=[...caminos.map(([,p])=>curva(p,3)),[[C.c[0]+gx*(s1+1.5),C.c[1]+gz*(s1+1.5)],[C.c[0]+gx*4,C.c[1]+gz*4]],[[C.c[0],C.c[1]-18],[C.c[0],C.c[1]-3]],[[-5930,-4983.5],[-5945,-4983.2]],[P(0,TB.d/2+7),P(0,-1)]]
for(const l of rutas)for(let k=1,y=null;k<l.length;k++){const [a,b]=[l[k-1],l[k]],L=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let s=0;s<L;s+=.2){const x=a[0]+(b[0]-a[0])*s/L,z=a[1]+(b[1]-a[1])*s/L,m=toca(x,z);assert.ok(!m,'paso tapado en '+x.toFixed(1)+','+z.toFixed(1)+' '+JSON.stringify(m));const h=piso(x,z);assert.ok(y==null||Math.abs(h-y)<.4,'salto de '+(h-y).toFixed(2)+' en '+x.toFixed(1)+','+z.toFixed(1));y=h}}
// Donde la terraza queda alta hay muro: nadie se cae ni se mete debajo.
for(const Q of [C,D.roja])for(let i=0;i<72;i++){const t=i*Math.PI/36,x=Q.c[0]+(Q.r-.2)*Math.cos(t),z=Q.c[1]+(Q.r-.2)*Math.sin(t),e=Q===C&&(x-Q.c[0])*gx+(z-Q.c[1])*gz>0&&Math.abs((x-Q.c[0])*gz-(z-Q.c[1])*gx)<2.4;if(Q.cota-altura(Q.c[0]+(Q.r+.6)*Math.cos(t),Q.c[1]+(Q.r+.6)*Math.sin(t))>.75&&!e)assert.ok(toca(x,z,.35),'borde abierto en '+[x.toFixed(1),z.toFixed(1)])}
for(const id in peso){assert.ok(peso[id][2]<16000,`${id} pesa ${peso[id][2]} de cerca`);assert.ok(peso[id][0]<1800,`${id} pesa ${peso[id][0]} de lejos`)}
if(process.env.VER)console.table(Object.fromEntries(Object.entries(peso).filter(([,v])=>v[2])))
console.log(`Cerros de Suba: ${caminos.length} caminos, ${muros.length} choques, monte en ${B.celdasCerros.length} celdas`)
