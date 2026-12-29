// Plaza de Eventos, parqueadero, cascada y Vive Claro (simonBolivarParque.js); iglesias y parques de barrio (simonBolivarHitos.js); y la
// gente: todo se dibuja en los tres niveles, posa en el suelo, choca, no invade calzadas ni agua, y los árboles quedan por fuera.
//   node source/prueba_simonBolivarParque.mjs        VER=1 muestra el peso por celda
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as T from '../dist/three.module.min.js'
import * as P from '../dist/simonBolivarParque.js'
import * as H from '../dist/simonBolivarHitos.js'
import * as L from '../dist/simonBolivar.js'
import {genteParque,aforoParque} from '../dist/simonBolivarPaseo.js'
import {genteSimonBolivar,puestosSimonBolivar} from '../dist/simonBolivarGente.js'
const abrir=id=>{let f;for(const s of ['urbana/','','norte/']){const u=new URL('../dist/ciudad/'+s+id+'.bin',import.meta.url);if(existsSync(u)){f=u;break}}if(!f)return null
 const d=JSON.parse(gunzipSync(readFileSync(f)));for(const v of d[0])v[3]=v[3].map(p=>[p[0]/10,p[1]/10]);for(const p of d[1])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);for(const z of d[2])z[1]=z[1].map(q=>[q[0]/10,q[1]/10]);for(const a of d[3]){a[0]/=10;a[1]/=10}for(const a of d[6]??[]){a[0]/=10;a[1]/=10}return d}
const celda=(x,z)=>Math.floor((x+128)/256)+'_'+Math.floor((z+243)/256),datos=new Map(),de=id=>{if(!datos.has(id))datos.set(id,abrir(id));return datos.get(id)}
const aVia=(x,z)=>{let m=99;const [i,j]=celda(x,z).split('_').map(Number);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const v of de((i+a)+'_'+(j+b))?.[0]??[])if(v[1]!==3)for(let k=1;k<v[3].length;k++){const [p,q]=[v[3][k-1],v[3][k]],u=q[0]-p[0],w=q[1]-p[1],t=Math.max(0,Math.min(1,((x-p[0])*u+(z-p[1])*w)/(u*u+w*w||1)));m=Math.min(m,Math.hypot(x-p[0]-u*t,z-p[1]-w*t)-v[0]/100)}return m}
const altura=(x,z)=>.004*(x+3000)-.005*(z-3900),pesos={},suelo=['paving','pavers','grass','old','road']
for(const [M,celdas,muros] of [[P,P.celdasParque,8],[H,H.celdasHitos.filter(c=>['-9_8','-16_8','-9_19','-16_7'].includes(c)),1]])for(const id of celdas){
 const d=de(id);assert.ok(d,'sin celda '+id);M.arboladoOnce(id,d);const copia=JSON.stringify(d);M.arboladoOnce(id,d);assert.equal(JSON.stringify(d),copia,'no es idempotente '+id)
 for(let n=0;n<3;n++){let c=0,turno=0,mayor=0;const punto=(x,y,z,m)=>{assert.ok([x,y,z].every(Number.isFinite),'vértice roto '+id);assert.ok(y>-4&&y<38,'altura rara '+id+' '+y.toFixed(1)+' en '+[x,z].map(Math.round));if(y>.9&&y<3.8)assert.ok(aVia(x,z)>-.2,'algo en la calzada '+id+' '+[x,y,z].map(v=>+v.toFixed(1)))}
  const b={face(m,p,col,uv){c+=p.length-2;turno++;for(const q of p)punto(...q);if(uv)assert.equal(uv.length,p.length*2,'uv '+m)
    if(suelo.includes(m)&&p.every(q=>q[1]<.6)){const [A,B,C]=p,k=(B[0]-A[0])*(C[2]-A[2])-(B[2]-A[2])*(C[0]-A[0]);assert.ok(k<1e-6,'piso boca abajo '+id);const o=[0,2].map(i=>p.reduce((s,q)=>s+q[i],0)/p.length);assert.ok(aVia(...o)>-.3,'piso sobre la calzada '+id+' '+o.map(Math.round))}},
   box(m,col,x,y,z,w,h,f,a=0){c+=12;turno++;assert.ok(w>0&&h>0&&f>0);punto(x,y+h/2,z)},rod(m,col,a,e,r,s,N=7){c+=N*2;turno++;punto(...a);punto(...e)}}
  for(const _ of M.dibujar(b,{id},n,d,altura,T,{estanque:{}})){mayor=Math.max(mayor,turno);turno=0}
  assert.ok(Math.max(mayor,turno)<520,'demasiado de un tirón en '+id+' '+mayor);(pesos[id]??=[0,0,0])[n]+=c}
 const p=pesos[id];assert.ok(p[2]<26000,'celda pesada '+id+' '+p[2]);assert.ok(p[0]<=p[1]&&p[1]<=p[2],'niveles '+id+' '+p)
}
for(const [id,c] of [...P.predios,...Object.entries(H.iglesias).map(([i,c])=>[+i,c])]){assert.ok(de(c)[1].some(p=>p[0]===id),'predio ajeno '+id);const M=P.predios.has(id)?P:H;assert.ok(M.sustituye(id,c)&&!M.sustituye(id,'0_0'))}
const {plano}=P,choques=[];for(const id of new Set([...P.celdasParque,...H.celdasHitos])){P.murosInstitucionales(id,(...r)=>choques.push(r));H.murosInstitucionales(id,(...r)=>choques.push(r))}
assert.ok(choques.length>45,'faltan choques');for(const [x,z,w,f] of choques){assert.ok([x,z,w,f].every(Number.isFinite));assert.ok(aVia(x,z)>.3,'choque en la calzada '+[x,z])}
// Árboles: ninguno en el piso duro, en el agua ni en las bahías.
let arboles=0;for(const id of P.celdasParque){const d=de(id);for(const [x,z] of d[3]){arboles++;assert.ok(!plano.duro(x,z,1),'árbol en la plaza '+[x,z]);assert.ok(!plano.puestos.some(p=>Math.hypot(p[0]-x,p[1]-z)<1.6),'árbol en una bahía '+[x,z])}}
assert.ok(plano.puestos.length>200&&plano.hileras.length>50)
// Agua del lago, para la gente.
const agua=[];for(let i=-14;i<=-11;i++)for(let j=14;j<=17;j++){const d=abrir(i+'_'+j);if(!d)continue;L.arboladoOnce(i+'_'+j,d);agua.push(...d[2].filter(z=>z[0]===3).map(z=>z[1]))}
const gente=genteParque(),mal=[];assert.ok(gente.length>600&&gente.length<2200,'gente '+gente.length)
for(const q of gente)for(const [x,z] of q.ruta??[[q.x,q.z]]){if(q.clase==='camina')continue;if(agua.some(r=>P.dentro(r,x,z))||aVia(x,z)<.4)mal.push([q.clase,x,z])}
assert.ok(mal.length<gente.length*.02,'gente quieta en el agua o en la vía '+mal.length+' '+mal.slice(0,3))
assert.ok(aforoParque(12)>.9&&aforoParque(2)<.05)
for(const q of genteSimonBolivar)for(const [x,z] of q.ruta?[[q.ruta[0],q.ruta[1]],[q.ruta[2],q.ruta[3]]]:[[q.x,q.z]]){assert.ok(aVia(x,z)>.3,'persona en la calzada '+[x,z]);assert.ok(!(de(celda(x,z))?.[1]??[]).some(p=>P.dentro(p[3],x,z)),'persona dentro de un predio '+[x,z])}
for(const q of puestosSimonBolivar)assert.ok(aVia(q.x,q.z)>.2,'puesto en la calzada '+[q.x,q.z])
if(process.env.VER)console.log(pesos)
console.log(`Simón Bolívar: ${Object.keys(pesos).length} celdas, ${choques.length} choques, ${plano.puestos.length} bahías, ${gente.length} personas en el parque y ${genteSimonBolivar.length} en las calles, ${puestosSimonBolivar.length} puestos, ${mal.length} fuera de sitio`)
