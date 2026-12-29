// Extremo norte de Guaymaral: piso, árboles, agua, cercas, sitios y animales, en los tres niveles.
//   node source/prueba_guaymaralNorte.mjs
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as T from '../dist/three.module.min.js'
const dist=new URL('../dist/',import.meta.url)
// Lo que no existe responde 404, como el servidor: con un error, relieve.js insiste 20 s por página.
globalThis.fetch=async r=>{const u=new URL(String(r).split('?')[0],dist);return existsSync(u)?new Response(readFileSync(u)):new Response(null,{status:404})}
globalThis.createImageBitmap??=async()=>({width:1,height:1,close(){}});globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const N=await import('../dist/guaymaralNorte.js'),V=await import('../dist/guaymaralVida.js'),S=await import('../dist/guaymaralSitios.js'),Z=await import('../dist/guaymaralZona.js'),A=await import('../dist/guaymaral.js')
const {campo,canal}=await import('../dist/guaymaralNorteDatos.js'),{altura,cargarPagina}=await import('../dist/relieve.js'),{genteGuaymaral}=await import('../dist/guaymaralGente.js'),{enMapa}=await import('../dist/cobertura.js'),{pista}=await import('../dist/guaymaralDatos.js')
const {hypot,min,max,abs,floor,cos,sin}=Math,celdaDe=(x,z)=>floor((x+128)/256)+'_'+floor((z+243)/256)
const aSeg=(p,a,b)=>{const u=b[0]-a[0],w=b[1]-a[1],t=max(0,min(1,((p[0]-a[0])*u+(p[1]-a[1])*w)/(u*u+w*w||1)));return hypot(p[0]-a[0]-u*t,p[1]-a[1]-w*t)}
const en=(r,[x,z])=>{let d=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,e]=r[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)d=!d}return d}
for(const [x,z] of [[-20*256,-36*256-115],[-18*256,-38*256-115],[-18*256,-37*256-115]])assert.ok(enMapa(x,z)&&existsSync(new URL(`ciudad/urbana/${celdaDe(x,z)}.bin`,dist)),'sigue el hueco de '+celdaDe(x,z))
// --- Celdas como las carga el juego ---
const todas=[...new Set([...N.celdasNorte,...V.celdas,...S.celdas])],D={},vias=[],casas=[]
for(const id of todas){
 const f=['urbana/','norte/',''].map(c=>new URL('ciudad/'+c+id+'.bin',dist)).find(existsSync);assert.ok(f,'sin archivo '+id)
 const d=JSON.parse(gunzipSync(readFileSync(f)));for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);for(const z of d[2])z[1]=z[1].map(q=>[q[0]/10,q[1]/10]);for(const p of d[3]){p[0]/=10;p[1]/=10};if(d[4])d[4]=d[4].map(r=>r.map(q=>[q[0]/10,q[1]/10]))
 for(const m of [S,N,Z,A])m.arboladoOnce(id,d)
 const antes=JSON.stringify(d);N.arboladoOnce(id,d);assert.equal(JSON.stringify(d),antes,'arboladoOnce cambia dos veces '+id)
 D[id]=d;for(const v of d[0])for(let k=1;k<v[3].length;k++)vias.push([v[3][k-1],v[3][k],v[0]/100,v[2]]);for(const p of d[1])casas.push([id,p])
 const [i,j]=id.split('_').map(Number);for(const a of [-1,1])for(const b of [-1,1])await cargarPagina(i*256+a*140,j*256-115+b*140).catch(()=>{})
}
const sedes=readFileSync(new URL('sedes.js',dist),'utf8'),registro=m=>new Set(new RegExp("enCeldas\\('([^']*)'\\),\\(\\)=>import\\('\\./"+m+"\\.js'\\)").exec(sedes)?.[1].split(' ')),en_={N:registro('guaymaralNorte'),V:registro('guaymaralVida'),S:registro('guaymaralSitios')}
for(const [m,l] of [['N',N.celdasNorte],['V',V.celdas],['S',S.celdas]])for(const id of l)assert.ok(en_[m].has(id),'sin registrar '+m+' '+id)
const G=40,rejilla=(l,caja)=>{const m=new Map();for(const q of l){const [x0,z0,x1,z1]=caja(q);for(let x=floor(x0/G);x<=floor(x1/G);x++)for(let z=floor(z0/G);z<=floor(z1/G);z++){const k=x+','+z;m.has(k)?m.get(k).push(q):m.set(k,[q])}}return ([x,z])=>m.get(floor(x/G)+','+floor(z/G))??[]}
const via=rejilla(vias,([a,b])=>[min(a[0],b[0])-9,min(a[1],b[1])-9,max(a[0],b[0])+9,max(a[1],b[1])+9]),casa=rejilla(casas,([,p])=>[min(...p[3].map(q=>q[0])),min(...p[3].map(q=>q[1])),max(...p[3].map(q=>q[0])),max(...p[3].map(q=>q[1]))])
const holgura=p=>via(p).reduce((m,[a,b,w])=>min(m,aSeg(p,a,b)-w),99),dentroCasa=(p,sin)=>casa(p).find(([,e])=>!sin?.(e[0])&&en(e[3],p))
const fallas=[],falla=(t,p)=>fallas.push(t+' '+p.slice(0,2).map(v=>Math.round(v*10)/10))
// --- Árboles, setos, cercas y agua ---
let arboles=0
const metros=(id,r)=>{const [i,j]=id.split('_').map(Number),q=[];for(let k=0;k<r.length;k+=2)q.push([r[k]/10+i*256-128,r[k+1]/10+j*256-243]);return q}
for(const id of N.celdasNorte){
 const o=campo[id],lagos=(o.w??[]).map(w=>w.map(r=>metros(id,r)))
 for(const a of D[id][3]){arboles++;if(holgura(a)<.6)falla('árbol en la calzada',a);if(dentroCasa(a))falla('árbol dentro de un edificio',a);if(lagos.some(w=>en(w[0],a)&&!w.slice(1).some(h=>en(h,a))))falla('árbol en el lago',a);if(canal.some(c=>!c[5]&&hypot(c[0]-a[0],c[1]-a[1])<min(c[2],c[3])-1))falla('árbol en el canal',a)}
 for(const [clave,h] of [['s',.5],['c',.8]])for(const q of o[clave]??[]){const r=metros(id,q);for(let k=1;k<r.length;k++){const l=hypot(r[k][0]-r[k-1][0],r[k][1]-r[k-1][1]),n=max(1,floor(l/5));for(let e=0;e<=n;e++){const p=[0,1].map(i=>r[k-1][i]+(r[k][i]-r[k-1][i])*e/n);if(holgura(p)<h)falla((clave==='s'?'seto':'cerca')+' en la calzada',p)}}}
}
assert.ok(arboles>8000,'faltan árboles: '+arboles)
assert.ok(canal.filter(q=>q[5]).length<canal.length*.14,'canal enterrado: '+canal.filter(q=>q[5]).length+' de '+canal.length)
let tapadas=0
for(const [k,q] of canal.entries()){if(k){const p=canal[k-1];assert.ok(abs(p[4]-q[4])<.5&&hypot(p[0]-q[0],p[1]-q[1])<9,'canal cortado en '+q)}tapadas=!q[5]&&altura(q[0],q[1])>q[4]-.05?tapadas+1:0;if(tapadas>4)falla('el suelo tapa el canal',q)}
// --- Animales: enteros dentro de una cerca cerrada, sin tocarse, en potrero y lejos de vías, casas y pista ---
{
 const muros=[];for(const id of V.celdas)V.murosInstitucionales(id,(x,z,l,w,a)=>muros.push([x,z,l,w,a]))
 const eje=p=>aSeg(p,pista.a,pista.b)
 for(const [k,c] of V.corrales.entries()){
  const mios=V.animales.filter(q=>q.corral===k);assert.equal(mios.length,c[4],'animales del corral '+k)
  if(eje(c)<250)falla('corral junto a la pista',c)
  const cerca=muros.filter(m=>abs(hypot(m[0]-c[0],m[1]-c[1])-20)<.5&&m[2]>58||abs(hypot(m[0]-c[0],m[1]-c[1])-29)<.5&&m[2]>40);assert.equal(cerca.length,4,'el corral '+k+' no está cerrado por los cuatro lados')
  for(let s=-29;s<=29;s+=5.8)for(let d=-20;d<=20;d+=5){const p=[c[0]+cos(c[2])*s-sin(c[2])*d,c[1]+sin(c[2])*s+cos(c[2])*d];if(holgura(p)<2.5)falla('corral '+k+' sobre la vía',p);if(dentroCasa(p))falla('corral '+k+' en un edificio',p);if((D[celdaDe(...p)]?.[3]??[]).some(a=>hypot(a[0]-p[0],a[1]-p[1])<1.2))falla('árbol dentro del corral '+k,p)}
  for(const q of mios){const u=(q.x-c[0])*cos(c[2])+(q.z-c[1])*sin(c[2]),v=(q.z-c[1])*cos(c[2])-(q.x-c[0])*sin(c[2]);assert.ok(abs(u)<27&&abs(v)<18,'animal contra la cerca '+k);for(const w of mios)assert.ok(w===q||hypot(w.x-q.x,w.z-q.z)>2.6,'dos animales encimados en '+k)}
 }
}
// --- Aeropuerto, parqueaderos y gente ---
for(const [x,z,a] of [...V.avionetas,...V.equipos])for(const s of [-3,0,3]){const p=[x+cos(a)*s,z+sin(a)*s];if(dentroCasa(p))falla('aeronave o equipo dentro de un hangar',p);if(aSeg(p,pista.a,pista.b)<40)falla('estorba en la pista',p)}
for(const l of [...V.parqueaderos,...S.parqueaderos])for(const c of l.cupos){if(holgura([c.x,c.z])<.6)falla('cupo sobre la calzada '+l.id,[c.x,c.z]);if(dentroCasa([c.x,c.z]))falla('cupo dentro de un edificio '+l.id,[c.x,c.z])}
for(const l of V.parqueaderos)for(const r of l.pisos)for(let a=0;a<=1;a+=.1)for(let b=0;b<=1;b+=.25){const p=[0,1].map(i=>(r[0][i]*(1-a)+r[1][i]*a)*(1-b)+(r[3][i]*(1-a)+r[2][i]*a)*b);if(holgura(p)<.1)falla('asfalto de '+l.id+' sobre la calzada',p);if(dentroCasa(p))falla('asfalto de '+l.id+' dentro de un edificio',p)}
for(const g of genteGuaymaral){const r=g.ruta??[g.x,g.z,g.x,g.z],l=hypot(r[2]-r[0],r[3]-r[1]),n=max(1,floor(l/3));for(let k=0;k<=n;k++){const p=[r[0]+(r[2]-r[0])*k/n,r[1]+(r[3]-r[1])*k/n];if(holgura(p)<.2)falla('persona en la calzada',p);if(dentroCasa(p))falla('persona dentro de un edificio',p)}}
assert.ok(!casas.some(([,e])=>e[0]===2209498624),'la plaza de Bima sigue maciza')
// Planta de concreto, grúas, vivero, casetas y surtidores: ni en la calzada ni dentro de una casa.
const rueda=(x,z,r,n,que)=>{for(let k=0;k<n;k++){const p=[x+r*cos(k*6.283/n),z+r*sin(k*6.283/n)];if(holgura(p)<.3)falla(que+' en la calzada',p);if(dentroCasa(p,S.sustituye))falla(que+' dentro de un edificio',p)}}
{const [x,z,a]=S.PLANTA,Q=(s,d)=>[x+cos(a)*s-sin(a)*d,z+sin(a)*s+cos(a)*d];for(const s of [-4.6,0,4.6,10])rueda(...Q(s,0),2.4,8,'silo');for(const [s,d,r] of S.PLANTA.montones)rueda(...Q(s,d),r*.9,12,'montón');for(const [s,d] of S.PLANTA.mezcladoras)rueda(...Q(s,d),3.4,8,'mezcladora')}
for(const [x,z] of S.gruas)rueda(x,z,2.6,8,'grúa');for(const [x,z] of S.casetas)rueda(x,z,1.6,8,'caseta');rueda(S.VIVERO[0],S.VIVERO[1],24,16,'vivero')
assert.deepEqual([...new Set(fallas)].slice(0,16),[],fallas.length+' fallas')
// --- Dibujo ---
const total=[0,0,0],peor=[0,0,0],conocidos=new Set(['solid','glass','paving','pavers','road','grass','old','estanque','ladrilloFoto','brick','urbano','follaje'])
for(const id of todas)for(const n of [0,1,2]){
 let tri=0
 const b={face(m,p,c){assert.ok(conocidos.has(m),'material '+m);assert.ok(c!==undefined,'sin color');assert.ok(p.length===3||p.length===4);for(const q of p)assert.ok(q.every(Number.isFinite)&&q[1]>-14&&q[1]<60,id+' '+q);tri+=p.length-2},box(m,k,x,y,z,w,h,l){assert.ok([x,y,z].every(Number.isFinite)&&w>0&&h>0&&l>0);tri+=12},rod(m,k,a,q,r,s,l=6){assert.ok([...a,...q].every(Number.isFinite));tri+=2*l}}
 const [i,j]=id.split('_').map(Number)
 if(N.suyas.has(id)){await N.prepararCelda(id);const p=N.pisoCentro(i,j,T);for(const _ of p.preparar(n,b));for(let x=1;x<256;x+=16)for(let z=1;z<256;z+=16)assert.ok(p.suelo(i*256-128+x,j*256-243+z),'sin piso en '+id)}
 for(const [r,m] of [['N',N],['V',V],['S',S]])if(en_[r].has(id))for(const _ of m.dibujar(b,{id,i,j},n,D[id],altura,T,null));
 total[n]+=tri;if(tri>peor[n]){peor[n]=tri;peor[n+3]=id}
}
assert.ok(peor[2]<34000&&peor[1]<13000&&peor[0]<4500,'cuadra muy pesada: '+peor)
console.log('ok',todas.length,'celdas;',arboles,'árboles;',V.animales.length,'animales en',V.corrales.length,'corrales;',genteGuaymaral.length,'personas; triángulos propios por nivel',total.join(' / '),'· la peor',peor.join(' '))
