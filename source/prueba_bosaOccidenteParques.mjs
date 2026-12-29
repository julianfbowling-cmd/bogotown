// Alameda El Porvenir y sus parques: el ladrillo, los faroles, las bancas y los árboles no caen en la calzada ni dentro de
// un edificio, las canchas no se pisan con la calle, todo se dibuja en los tres niveles y las porterías ya no tienen la altura de su torre.
//   node source/prueba_bosaOccidenteParques.mjs
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
const {preparar}=await import('./prueba_carga.mjs'),{cargar,limpiar}=await preparar(false)
try{
 const [T,M,D]=await Promise.all(['three.module.min','bosaOccidenteParques','bosaOccidenteParquesDatos'].map(cargar)),base=new URL('../dist/',import.meta.url)
 const de=(x,z)=>Math.floor((x+128)/256)+'_'+Math.floor((z+243)/256),datos={},abrir=async id=>{
  if(id in datos)return datos[id];const f=await readFile(new URL('ciudad/urbana/'+id+'.bin',base)).catch(()=>null);if(!f)return datos[id]=null
  const d=JSON.parse(gunzipSync(f));for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);return datos[id]=d
 }
 const dentro=(r,x,z)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,e]=r[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)s=!s}return s}
 // Metros a la calzada más cercana (negativo, encima) y si hay un edificio.
 const mirar=async(x,z)=>{let m=99,casa=false;const [i,j]=de(x,z).split('_').map(Number);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const d=await abrir((i+a)+'_'+(j+b));if(!d)continue;casa||=d[1].some(p=>dentro(p[3],x,z));for(const v of d[0]){if(v[6])continue;for(let k=1;k<v[3].length;k++){const [p,q]=[v[3][k-1],v[3][k]],u=q[0]-p[0],w=q[1]-p[1],t=Math.max(0,Math.min(1,((x-p[0])*u+(z-p[1])*w)/(u*u+w*w||1)));m=Math.min(m,Math.hypot(x-p[0]-u*t,z-p[1]-w*t)-v[0]/100)}}}return [m,casa]}
 let metros=0
 for(const l of Object.values(D.alameda.fajas))for(const [x,z,X,Z,g] of l){
  const h=Math.hypot(X-x,Z-z),u=(X-x)/h,v=(Z-z)/h;metros+=h
  for(let s=1;s<h;s+=3){const [m,casa]=await mirar(x+u*s-v*g*2.4,z+v*s+u*g*2.4);assert.ok(m>-.3&&!casa,'ladrillo sobre '+(casa?'un edificio':'la calzada')+' en '+[x,z])}
 }
 assert.ok(metros>8000,'la alameda quedó corta: '+metros)
 for(const [k,m] of [['faroles',.2],['bancas',.2],['arboles',.8]])for(const l of Object.values(D.alameda[k]))for(const [x,z] of l){const [d,casa]=await mirar(x,z);assert.ok(d>m&&!casa,k+' fuera de sitio en '+[x,z])}
 for(const {p,w} of D.canales)for(const [x,z] of p){const [d,casa]=await mirar(x,z);assert.ok(d>w/2&&!casa,'canal sobre la calle en '+[x,z])}
 for(const q of D.parques)for(const [,r] of q.canchas??[])for(const [x,z] of r){const [d,casa]=await mirar(x,z);assert.ok(d>-.5&&!casa,q.id+': cancha en la calle o en un edificio '+[x,z])}
 // Se dibuja en los tres niveles; de lejos, mucho menos.
 const caras=[0,0,0]
 for(const id of M.celdasParques)for(const n of [0,1,2]){
  const b={g:new T.Group(),face(m,p){caras[n]++;assert.ok(p.length>2&&p.every(q=>q.every(Number.isFinite)),'cara rota en '+id)},box(){caras[n]+=6},rod(){caras[n]+=6}}
  for(const _ of M.dibujar(b,{id},n,{0:[],1:[],2:[],3:[]},()=>0,T,{}));
 }
 assert.ok(caras[0]*8<caras[2]&&caras[1]*2<caras[2],'de lejos pesa casi lo mismo: '+caras)
 // Las celdas del módulo están en sedes.js.
 const s=await readFile(new URL('sedes.js',base),'utf8'),lista=new Set(s.match(/enCeldas\('([^']*)'\),\(\)=>import\('\.\/bosaOccidenteParques\.js'\)/)[1].split(' '));for(const id of M.celdasParques)assert.ok(lista.has(id),'falta en sedes.js '+id)
 // Porterías y parqueaderos con sus pisos de verdad.
 for(const [id,p,h] of [['-43_43',2201487014,2],['-44_47',2201237263,2],['-43_52',2201523725,1],['-45_47',2201015892,1]]){const e=(await abrir(id))[1].find(q=>q[0]===p);assert.ok(e&&e[1]===h&&e[2]===1,'altura de torre en '+p)}
 console.log(`Alameda El Porvenir: ${Math.round(metros)} m de ladrillo, ${D.parques.length} parques; caras ${caras.reverse().join(' / ')}`)
}finally{limpiar?.()}
process.exit(0)
