// Casas de la ladera de Tunjuelito: hay variedad de cuadra en cuadra, el medio piso de atrás queda dentro del lote y sobre la terraza,
// ningún volado sale a la altura de la cabeza en la calle de arriba, y las cuadras de otros barrios no cambian.
//   node source/prueba_tunjuelitoOccidenteLadera.mjs
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
globalThis.createImageBitmap??=async()=>({width:2048,height:2048,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const {preparar}=await import('./prueba_carga.mjs'),{cargar,limpiar}=await preparar(false)
try{
 const [T,casas,{celdasCasas},L,{celdasLadera},R]=await Promise.all(['three.module.min','casasPopulares','casasIndice','tunjuelitoOccidenteLadera','tunjuelitoOccidenteLaderaDatos','relieve'].map(cargar))
 const base=new URL('../dist/ciudad/urbana/',import.meta.url),abrir=async id=>{const d=JSON.parse(gunzipSync(await readFile(new URL(id+'.bin',base))));for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);return d}
 const dentro=(r,x,z)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,e]=r[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)s=!s}return s}
 const azar=s=>()=>{s=s+0x6d2b79f5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
 for(const id of celdasLadera)assert.ok(/^ladera/.test(celdasCasas.get(id)?.[1]),id+' no es de ladera')
 let casasN=0,pintadas=0,mixtas=0,altillos=0,volados=0
 for(const id of ['-21_62','-25_62','-24_64']){
  await casas.prepararCelda(id);const [i,j]=id.split('_').map(Number);for(const a of [-1,0,1])for(const b of [-1,0,1])await R.cargarPagina(i*256+a*150,j*256-115+b*150).catch(()=>{})
  const d=await abrir(id)
  for(const p of d[1]){
   let lote=0;const g=p[3];g.forEach(([x,z],k)=>{const [X,Z]=g[(k+1)%g.length];lote+=x*Z-X*z});lote=Math.abs(lote/2)
   const q={tipo:'obra',alto:['bloque','#ffffff'],bajo:['bloque','#ffffff'],vuelo:.6,techo:'eternit'};L.vestirLadera(q,{r:azar(p[0]),pisos:p[1],predio:p,lote});casasN++
   if(q.alto[0]==='panete')pintadas++;else if(q.bajo[0]==='panete')mixtas++
   const h=p[4].map(k=>[g[k],g[(k+1)%g.length]]).filter(e=>e[0]&&e[1]).map(([a,b])=>[R.altura(...a),R.altura(...b),Math.hypot(a[0]-b[0],a[1]-b[1])])
   if(h.length){const m=h.reduce((m,e)=>e[2]>m[2]?e:m),y=(m[0]+m[1])/2;if(h.some(e=>Math.max(e[0],e[1])>y+.85)){assert.equal(q.vuelo,0,'volado bajo en el predio '+p[0]);volados++}}
   if(!q.atras)continue
   const caras=[],N=g.length;let principal=0;g.forEach((a,k)=>{const l=k=>Math.hypot(g[k][0]-g[(k+1)%N][0],g[k][1]-g[(k+1)%N][1]);if(l(k)>l(principal))principal=k})
   const hecho=L.casaLadera({b:{face:(m,p)=>caras.push(p),rod:(m,c,a,e)=>caras.push([a,e])},n:2,T,q:{...q,lona:'#dddddd'},ring:g,principal,techo:6,col:c=>new T.Color(c),plano:(m,p)=>caras.push(p),id:p[0],H:y=>y})
   if(!hecho){assert.equal(caras.length,0);continue}
   altillos++
   for(const v of caras.flat()){assert.ok(v.every(Number.isFinite)&&v[1]>5.9&&v[1]<9.8,'medio piso a '+v[1]);const lejos=Math.min(...g.map((a,k)=>{const b=g[(k+1)%N],u=b[0]-a[0],w=b[1]-a[1],t=Math.max(0,Math.min(1,((v[0]-a[0])*u+(v[2]-a[1])*w)/(u*u+w*w||1)));return Math.hypot(v[0]-a[0]-u*t,v[2]-a[1]-w*t)}));assert.ok(dentro(g,v[0],v[2])||lejos<.5,'medio piso fuera del lote '+p[0])}
  }
 }
 assert.ok(pintadas>casasN*.15&&pintadas<casasN*.45&&mixtas>casasN*.12&&altillos>casasN*.1&&volados>20,'poca variedad: '+[casasN,pintadas,mixtas,altillos,volados])
 const ajeno={tipo:'obra',alto:['bloque','#ffffff'],bajo:['bloque','#ffffff'],vuelo:.6};L.vestirLadera(ajeno,{pisos:2,lote:80,predio:[7,2,0,[[0,17000],[6,17000],[6,17012],[0,17012]],[0]]});assert.deepEqual(ajeno,{tipo:'obra',alto:['bloque','#ffffff'],bajo:['bloque','#ffffff'],vuelo:.6})
 console.log(`Ladera: ${casasN} casas; ${pintadas} pintadas, ${mixtas} con el primer piso pintado, ${altillos} con medio piso atrás y ${volados} sin volado por la cuesta`)
}finally{limpiar?.()}
process.exit(0)
