// node source/prueba_usmeNorte.mjs
// Norte de Usme: cada sitio se dibuja en los tres niveles, choca donde se ve, se apoya en el suelo, no pisa la calzada y no se monta sobre un vecino.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import * as T from '../dist/three.module.min.js'
const D=new URL('../dist/',import.meta.url),leer=f=>readFile(new URL(f,D))
globalThis.fetch=async p=>new Response(await leer(String(p).split('?')[0].replace(/^\.\//,'')))
const {altura}=await import('../dist/relieve.js'),texto=(await readFile(new URL('sedes.js',D),'utf8')).split('\n')
const modulos=process.env.MODULO?[[process.env.MODULO,'celdasUsmeNorte']]:[['usmeNorte.js','celdasUsmeNorte'],['usmeNorteParques.js','celdasParquesUsme'],['usmeNorteTorres.js','celdasTorresUsme'],['usmeNorteEscaleras.js','celdasEscaleras']]
const celdas={}
async function traer(q){
 if(celdas[q])return
 const d=JSON.parse(gunzipSync(await leer(`ciudad/urbana/${q}.bin`)))
 for(const r of [...d[0].map(v=>v[3]),...d[1].map(e=>e[3]),...d[2].map(z=>z[1])])for(const p of r){p[0]/=10;p[1]/=10}
 for(const p of d[3]){p[0]/=10;p[1]/=10}
 celdas[q]=d
}
const lugar=([x,z])=>x.toFixed(1)+','+z.toFixed(1)
for(const [archivo,lista] of modulos){
 const M=await import(archivo.includes('/')?archivo:'../dist/'+archivo),propias=M[lista],linea=texto.find(l=>l.includes('./'+archivo.split('/').pop()+"'"))
 assert(linea,'sedes.js no trae '+archivo)
 for(const id of propias){
  await M.prepararCelda(id);const [i,j]=id.split('_').map(Number)
  for(const a of [-1,0,1])for(const c of [-1,0,1])await traer((i+a)+'_'+(j+c))
  assert(linea.match(/'([^']+)'/)[1].split(' ').includes(id),`sedes.js no carga ${archivo} en ${id}`)
 }
 const vias=Object.values(celdas).flatMap(d=>d[0]).filter(v=>!v[6])
 const aCalzada=([x,z])=>{let m=1e9;for(const [w,,,r] of vias)for(let i=1;i<r.length;i++){const [a,b]=r[i-1],u=r[i][0]-a,v=r[i][1]-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));m=Math.min(m,Math.hypot(x-a-t*u,z-b-t*v)-w/100)}return m}
 const lotes=Object.values(celdas).flatMap(d=>d[1]),predios=new Map(lotes.map(e=>[e[0],e]))
 const adentro=([x,z],r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i][1]>z)!==(r[j][1]>z)&&x<(r[j][0]-r[i][0])*(z-r[i][1])/(r[j][1]-r[i][1])+r[i][0])c=!c;return c}
 const muros=[];for(const id of propias)M.murosInstitucionales(id,(...r)=>{assert(r.slice(0,5).every(Number.isFinite));muros.push(r)})
 const fallas=[],mal=m=>{if(!fallas.includes(m))fallas.push(m)}
 const choca=([x0,z0],m=0)=>muros.some(([x,z,w,l,g])=>{const c=Math.cos(g),s=Math.sin(g),a=x0-x,b=z0-z;return Math.abs(a*c+b*s)<w/2+m&&Math.abs(b*c-a*s)<l/2+m})
 for(const [x,z,w,l,g] of muros)for(const i of [-1,0,1])for(const j of [-1,0,1]){const q=[x+i*w/2*Math.cos(g)-j*l/2*Math.sin(g),z+i*w/2*Math.sin(g)+j*l/2*Math.cos(g)];if(aCalzada(q)<.3)mal('choque sobre la calzada en '+lugar(q))}
 for(const s of M.sitios){
  for(const p of s.predios)if(!predios.has(p)||!M.sustituye(p))mal('no existe el predio '+p)
  for(const [n,[a,b,c,d]] of Object.entries(s.cuerpos??{})){
   if(!choca(s.m.p((a+b)/2,(c+d)/2)))mal(`${s.nombre}: ${n} no choca`)
   for(let i=0;i<=4;i++)for(let j=0;j<=4;j++){const q=s.m.p(a+.6+(b-a-1.2)*i/4,c+.6+(d-c-1.2)*j/4);for(const [id,e] of predios)if(!M.sustituye(id)&&adentro(q,e[3]))mal(`${s.nombre}: se monta sobre el predio ${id} en ${lugar(q)}`)}
  }
 }
 const cuenta={}
 for(const id of propias){
  const d=structuredClone(celdas[id]);M.arboladoOnce(id,d)
  for(const [x,z] of d[3])for(const s of M.sitios)for(const [a,b,c,e] of Object.values(s.cuerpos??{})){const [u,v]=s.m.local([x,z]);if(u>a-.3&&u<b+.3&&v>c-.3&&v<e+.3)mal(s.nombre+': árbol adentro')}
  for(const n of [0,1,2]){
   let tri=0,turno=0,maximo=0,sueltas=0;const sitios=new Map(M.sitios.filter(s=>s.celda===id&&!s.piso).map(s=>[s,[1e9,-1e9]]))
   const v=(m,[x,y,z])=>{
    if(![x,y,z].every(Number.isFinite))return mal('punto roto en '+m)
    if(y<-14||y>62)mal(`${m} a ${y.toFixed(1)} m en ${lugar([x,z])}`)
    if(y<3.5&&y>-.3&&aCalzada([x,z])<-.35)mal(`${m} sobre la calzada en ${lugar([x,z])}`)
    for(const [s,r] of sitios){const q=s.m.local([x,z]);if(Object.values(s.cuerpos??{}).some(([a,b,c,e])=>q[0]>a-1&&q[0]<b+1&&q[1]>c-1&&q[1]<e+1)){r[0]=Math.min(r[0],y);r[1]=Math.max(r[1],y)}}
   }
   const b={face(m,p,c,uv){tri+=p.length-2;turno++;for(const q of p)v(m,q);if(uv&&m!=='cerca')assert.equal(uv.length,p.length*2,m)
     const [A,B,C]=p.map(q=>new T.Vector3(...q)),N=B.clone().sub(A).cross(C.clone().sub(A)),L=N.length();if(L<1e-7&&p.length===3)sueltas++
     if(['pavers','road','grass','cement','solid'].includes(m)&&Math.max(...p.map(q=>q[1]))<.4&&Math.min(...p.map(q=>q[1]))>.15&&Math.abs(N.y)>.7*L&&N.y<0)mal(m+' boca abajo en '+lugar([A.x,A.z]))},
    box(m,c,x,y,z,w,h,l,a=0){tri+=12;turno++;for(const i of [-.5,.5])for(const j of [-.5,.5])v(m,[x+i*w*Math.cos(a)-j*l*Math.sin(a),y,z+i*w*Math.sin(a)+j*l*Math.cos(a)])},rod(m,c,p,q,r,s=r,N=7){tri+=2*N;turno++;v(m,p);v(m,q)}}
   for(const _ of M.dibujar(b,{id},n,d,altura,T,{estanque:true})){maximo=Math.max(maximo,turno);turno=0}
   maximo=Math.max(maximo,turno);if(maximo>900)mal(`${id}: turno de ${maximo} piezas en el nivel ${n}`)
   for(const [s,[a,c]] of sitios)if(Object.keys(s.cuerpos??{}).length){if(c-a<3)mal(`${s.nombre} no se dibuja en el nivel ${n}`);if(a>.3)mal(`${s.nombre} flota ${a.toFixed(2)} m`)}
   ;(cuenta[id]??=[])[n]=tri
  }
 }
 for(const [id,c] of Object.entries(cuenta))if(c[2]>30000||c[0]>4500)mal(`${id} pesa ${c}`)
 console.log(archivo,'·',M.sitios.length,'sitios ·',muros.length,'choques · triángulos',JSON.stringify(cuenta))
 assert(!fallas.length,'\n'+fallas.slice(0,40).join('\n')+(fallas.length>40?`\n… y ${fallas.length-40} más`:''))
}
