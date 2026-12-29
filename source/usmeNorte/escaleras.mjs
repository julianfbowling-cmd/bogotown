// Escaleras peatonales de la ladera del norte de Usme: junta las de OpenStreetMap con las calles y los predios
// del juego y escribe dist/usmeNorteEscalerasDatos.js, repartidas por cuadra.
//   node source/usmeNorte/escaleras.mjs          (lee source/usmeNorte/escaleras.json)
//   node source/usmeNorte/escaleras.mjs --bajar  (vuelve a pedir las vías highway=steps a Overpass)
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
const AQUI=new URL('./',import.meta.url),D=new URL('../../dist/',import.meta.url),{hypot,min,max,floor,ceil,round}=Math
const J=(lon,lat)=>{const a=(lon+74.0526848)*110954,b=(lat-4.6771797)*110585;return [round((.889*a-.4579*b)*10)/10,round((-.4579*a-.889*b)*10)/10]}
if(process.argv.includes('--bajar')){
 const q='[out:json][timeout:90];way["highway"="steps"](4.5000,-74.1370,4.5620,-74.0750);out geom;'
 const r=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded','user-agent':'bogotown-datos'},body:'data='+encodeURIComponent(q)})
 if(!r.ok)throw Error('Overpass '+r.status)
 writeFileSync(new URL('escaleras.json',AQUI),JSON.stringify((await r.json()).elements.map(e=>[e.id,e.geometry.map(p=>J(p.lon,p.lat))]).sort((a,b)=>a[0]-b[0])).replaceAll('],[1','],\n[1')+'\n')
}
const vias=JSON.parse(readFileSync(new URL('escaleras.json',AQUI)))
// Cuadras de esta zona: de la Caracas a Juan Rey, entre el Portal de Molinos y la Calle 74 Sur.
const mia=(i,j)=>j>=60&&j<=70&&i>=(j>=67?-3:j>=63?-2:-1)&&i<=19&&!(j===60&&(i<0||i>8))&&!(i===19&&(j===65||j===66))
const celdas=new Map(),leer=c=>{if(!celdas.has(c)){const f=new URL(`ciudad/urbana/${c}.bin`,D);celdas.set(c,existsSync(f)?JSON.parse(gunzipSync(readFileSync(f))):null)}return celdas.get(c)}
const cuadra=([x,z])=>[floor((x+128)/256),floor((z+243)/256)]
const seg=(x,z,a,b,c,d)=>{const u=c-a,v=d-b,t=max(0,min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));return hypot(x-a-t*u,z-b-t*v)}
function holgura(x,z){
 const [i,j]=cuadra([x,z]);let casa=9,calle=9
 for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
  const d=leer(a+'_'+b);if(!d)continue
  for(const [w,,,r] of d[0])for(let k=1;k<r.length;k++)calle=min(calle,seg(x,z,r[k-1][0]/10,r[k-1][1]/10,r[k][0]/10,r[k][1]/10)-w/100)
  for(const [,,,r] of d[1]){
   if(hypot(r[0][0]/10-x,r[0][1]/10-z)>60)continue
   let en=false
   for(let k=0,m=r.length-1;k<r.length;m=k++){const [p,q]=r[k],[s,t]=r[m];casa=min(casa,seg(x,z,p/10,q/10,s/10,t/10));if((q/10>z)!==(t/10>z)&&x<(s-p)/10*(z-q/10)/((t-q)/10)+p/10)en=!en}
   if(en)casa=-1
  }
 }
 return [casa,calle]
}
const salida=new Map();let metros=0,quitados=0
for(const [,pts] of vias)for(let k=1;k<pts.length;k++){
 const [a,b]=pts[k-1],[c,d]=pts[k],L=hypot(c-a,d-b);if(L<1.5)continue
 // Se prueba cada 1,5 m: donde estorba una casa o empieza la calzada, el tramo se corta.
 const N=ceil(L/1.5);let ini=null,ancho=9
 const cerrar=t=>{if(ini===null)return;const p=[a+(c-a)*ini,b+(d-b)*ini],q=[a+(c-a)*t,b+(d-b)*t],l=hypot(q[0]-p[0],q[1]-p[1]),h=cuadra([(p[0]+q[0])/2,(p[1]+q[1])/2]);if(l>2.5&&mia(...h)){const id=h.join('_');if(!salida.has(id))salida.set(id,[]);salida.get(id).push([...p,...q].map(v=>round(v*10)).concat(round(ancho*100)));metros+=l}ini=null;ancho=9}
 for(let i=0;i<=N;i++){
  const t=i/N,[casa,calle]=holgura(a+(c-a)*t,b+(d-b)*t)
  if(casa<.75||calle<1.3){quitados++;cerrar(max(0,(i-1)/N));continue}
  ini??=t;ancho=min(ancho,1.45,casa-.12,calle-.2)
 }
 cerrar(1)
}
const orden=[...salida].sort(([a],[b])=>{const [i,j]=a.split('_').map(Number),[k,l]=b.split('_').map(Number);return i-k||j-l})
writeFileSync(new URL('usmeNorteEscalerasDatos.js',D),`// © colaboradores de OpenStreetMap, ODbL. Generado por source/usmeNorte/escaleras.mjs.
// Por cuadra: x, z de un extremo y del otro en decímetros, y medio ancho en centímetros.
export const escaleras={
${orden.map(([c,l])=>` '${c}':${JSON.stringify(l)}`).join(',\n')}
}
`)
console.log(orden.length+' cuadras,',[...salida.values()].reduce((s,l)=>s+l.length,0)+' tramos,',round(metros)+' m;',quitados,'puntos sin espacio')
