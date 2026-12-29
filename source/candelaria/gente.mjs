// node source/candelaria/gente.mjs: gente parada en las puertas y los andenes de La Candelaria, Las Cruces, Santa Bárbara, Belén,
// Egipto y Lourdes. Cada sitio se prueba contra los triángulos que arma el juego: piso parejo, por encima de la calzada y nada
// delante. Escribe dist/candelariaGente.js. Todos adultos.
import {readFile,writeFile,rm} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {negocios} from '../../dist/candelariaComercioDatos.js'
import {ejesBarrio} from '../../dist/candelariaBarrio.js'
const dist=new URL('../../dist/',import.meta.url),{hypot,max,min,floor,abs,atan2,round}=Math
globalThis.fetch=async p=>new Response(await readFile(new URL(p,dist)))
const {altura,cargarPagina}=await import('../../dist/relieve.js')
const vista=fileURLToPath(new URL('../vista/vista.mjs',import.meta.url)),tmp=join(tmpdir(),'gente-candelaria-'+process.pid+'.bin'),R=130
const semilla=(x,z,k)=>{let h=Math.imul(round(x*10)^k*0x9e3779b1,0x85ebca6b)^Math.imul(round(z*10),0xc2b2ae35);h^=h>>>13;h=Math.imul(h,0x27d4eb2f);return ((h^h>>>15)>>>0)/4294967296}
// ---------- Candidatos: [x, z, dirección hacia la calle] ----------
const candidatos=[]
for(const [id,x,z] of negocios)candidatos.push([x,z,null])
for(const k in ejesBarrio)for(const p of ejesBarrio[k])for(let i=1;i<p.length;i++){const [a,b]=[p[i-1],p[i]],l=hypot(b[0]-a[0],b[1]-a[1]),u=(b[0]-a[0])/l,v=(b[1]-a[1])/l;for(let t=4;t<l;t+=9)for(const s of [-1,1])candidatos.push([a[0]+u*t,a[1]+v*t,[-v*s,u*s]])}
candidatos.sort((a,b)=>semilla(a[0],a[1],1)-semilla(b[0],b[1],1))
const cuadros=new Map();for(const c of candidatos){const k=floor(c[0]/180)+'_'+floor(c[1]/180);(cuadros.get(k)??cuadros.set(k,[]).get(k)).push(c)}
const gente=[],modelos='mujer04 hombre07 oficina05 mujer08 hombre20 mujer14 hombre05 obrero01 mujer11 hombre17 oficinaf04 hombre03 mujer07 oficina06 mujer09 hombre04 mujer05 hombre12'.split(' ')
const lejos=(x,z,d)=>gente.every(g=>hypot(g[1]-x,g[2]-z)>d)
for(const [k,lista] of cuadros){
 const [i,j]=k.split('_').map(Number),cx=i*180+90,cz=j*180+90
 execFileSync('node',[vista,tmp,cx+','+cz,String(R)],{stdio:'ignore',maxBuffer:1e8})
 for(const a of [-140,0,140])for(const b of [-140,0,140])await cargarPagina(cx+a,cz+b).catch(()=>{})
 const b=await readFile(tmp),n=b.readUInt32LE(0),cab=JSON.parse(b.subarray(4,4+n)),V=new Float32Array(b.buffer.slice(b.byteOffset+4+n,b.byteOffset+4+n+cab.n*96)),G=4,malla=new Map()
 for(let t=0;t<cab.n;t++){const x=[0,8,16].map(q=>V[t*24+q]),z=[2,10,18].map(q=>V[t*24+q]);if(max(...x)-min(...x)>60)continue;for(let p=floor(min(...x)/G);p<=floor(max(...x)/G);p++)for(let q=floor(min(...z)/G);q<=floor(max(...z)/G);q++){const c=p+'_'+q;(malla.get(c)??malla.set(c,[]).get(c)).push(t)}}
 const T=t=>[0,8,16].map(q=>[V[t*24+q],V[t*24+q+1],V[t*24+q+2]])
 const piso=(x,z)=>{let m=null;for(const t of malla.get(floor(x/G)+'_'+floor(z/G))??[]){const [A,B,C]=T(t),d=(B[2]-C[2])*(A[0]-C[0])+(C[0]-B[0])*(A[2]-C[2]);if(abs(d)<1e-5)continue;const a=((B[2]-C[2])*(x-C[0])+(C[0]-B[0])*(z-C[2]))/d,e=((C[2]-A[2])*(x-C[0])+(A[0]-C[0])*(z-C[2]))/d,g=1-a-e;if(a<0||e<0||g<0)continue;const y=a*A[1]+e*B[1]+g*C[1]-altura(x,z);if(y>-.3&&y<.75&&(m===null||y>m))m=y}return m}
 const seg=(x,z,A,B)=>{const u=B[0]-A[0],v=B[2]-A[2],t=max(0,min(1,((x-A[0])*u+(z-A[2])*v)/(u*u+v*v||1)));return hypot(x-A[0]-u*t,z-A[2]-v*t)}
 const tapado=(x,z,y,r=.34)=>{for(let p=floor((x-r)/G);p<=floor((x+r)/G);p++)for(let q=floor((z-r)/G);q<=floor((z+r)/G);q++)for(const t of malla.get(p+'_'+q)??[]){const [A,B,C]=T(t);if(max(A[1],B[1],C[1])<y+.25||min(A[1],B[1],C[1])>y+1.85)continue;if(seg(x,z,A,B)<r||seg(x,z,B,C)<r||seg(x,z,C,A)<r)return true}return false}
 // Parejo a medio paso a la redonda y más alto que la calzada, que queda a menos de cuatro metros.
 const sirve=(x,z,n)=>{const y=piso(x,z);if(y===null||y<.1)return null;for(const [a,b] of [[.28,0],[-.28,0],[0,.28],[0,-.28]]){const q=piso(x+a,z+b);if(q===null||abs(q+altura(x+a,z+b)-y-altura(x,z))>.07)return null}return tapado(x,z,y+altura(x,z))?null:y}
 for(const [x0,z0,dir] of lista){
  if(!lejos(x0,z0,24))continue
  let hecho=null
  const dirs=dir?[dir]:Array.from({length:8},(_,q)=>[Math.cos(q*Math.PI/4),Math.sin(q*Math.PI/4)])
  // En la puerta de un negocio: a un lado del vano. En calle de barrio: el andén, contando desde el eje.
  busca:for(const o of dir?[4.4,5,5.6,6.2,7,8,9,10]:[.95,1.2,1.45])for(const [u,v] of dirs)for(const s of dir?[0]:[1.25,-1.25,0]){
   const x=x0+u*o-v*s,z=z0+v*o+u*s,y=sirve(x,z);if(y===null)continue
   // Hacia dónde mira: a la calle si está contra una casa.
   const muro=dir?[-u,-v]:[u,v];hecho=[x,z,y,muro];break busca}
  if(!hecho)continue
  const [x,z,y,[u,v]]=hecho,s=semilla(x,z,3),m=modelos[floor(semilla(x,z,5)*modelos.length)],mira=atan2(u,v),p=[m,+x.toFixed(2),+z.toFixed(2),+(mira+(s-.5)*.7).toFixed(2),+y.toFixed(2),['celular','cruzados','pie','posar'][floor(s*4)]]
  gente.push(p)
  // Cuatro de cada diez están conversando con alguien.
  if(s<.42)for(const e of [.86,-.86]){const X=x-v*e,Z=z+u*e,Y=sirve(X,Z);if(Y===null)continue;let q=floor(semilla(x,z,7)*modelos.length);if(modelos[q]===m)q=(q+1)%modelos.length;p[3]=+atan2(X-x,Z-z).toFixed(2);p[5]='charla';gente.push([modelos[q],+X.toFixed(2),+Z.toFixed(2),+atan2(x-X,z-Z).toFixed(2),+Y.toFixed(2),s<.2?'pie':'cruzados']);break}
 }
 process.stdout.write(k+' '+gente.length+'  ')
}
await rm(tmp,{force:true})
gente.sort((a,b)=>a[1]-b[1]||a[2]-b[2])
await writeFile(new URL('candelariaGente.js',dist),`// Generado por source/candelaria/gente.mjs. No editar a mano. Gente en las puertas y los andenes del centro histórico y sus barrios.
// [modelo, x, z, rumbo, piso sobre el terreno, pose]
export const genteCandelaria=[
${gente.map(g=>JSON.stringify(g)).join(',\n')}
]
`)
console.log('\ngente',gente.length);process.exit(0)
