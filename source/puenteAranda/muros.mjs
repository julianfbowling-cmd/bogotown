// Muros del Distrito Grafiti: costados de bodega que dan a las Carreras 53F y 54 y a la Avenida de las Américas entre las dos.
// Escribe dist/puenteArandaMurosDatos.js: por celda, paños [x, z, X, Z, alto, dibujo, semilla] con la cara hacia la calle.
//   node source/puenteAranda/muros.mjs
import {readFileSync,writeFileSync} from 'node:fs'
import {abrir,aTramo,que,celdaDe,azar,medio,area} from './lugar.mjs'
const C=JSON.parse(readFileSync(new URL('celdas.json',import.meta.url))),caja=[-3400,7820,-3090,8200],en=([x,z],m=0)=>x>caja[0]-m&&x<caja[2]+m&&z>caja[1]-m&&z<caja[3]+m
const calles=['Carrera 53F','Carrera 54','Avenida Calle 9'],DIBUJOS=12
const celdas=['-13_31','-13_32','-12_31','-12_32','-14_31','-14_32'],vias=celdas.flatMap(c=>abrir(c).vias).filter(v=>!v.nivel&&calles.includes(v.nombre)),o={}
let k=0,m2=0
for(const id of celdas)for(const e of abrir(id).edificios){
 if(!en(medio(e.p),30)||e.pisos>4)continue
 const s=Math.sign(area(e.p)),r=e.p
 for(let i=0;i<r.length;i++){
  let a=r[i],b=r[(i+1)%r.length];const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<6)continue
  const u=[(b[0]-a[0])/L,(b[1]-a[1])/L],n=[u[1]*s,-u[0]*s],c=[(a[0]+b[0])/2,(a[1]+b[1])/2]
  // Que mire a la calle: a menos de 13 m del eje, con el frente libre.
  const via=vias.map(v=>{let m=99;for(let j=1;j<v.p.length;j++)m=Math.min(m,aTramo(c,v.p[j-1],v.p[j]));return [m-v.w,v]}).sort((x,y)=>x[0]-y[0])[0]
  if(!via||via[0]>(via[1].nombre==='Avenida Calle 9'?26:9))continue
  const afuera=[c[0]+n[0]*2,c[1]+n[1]*2];let m=99;for(const v of vias)for(let j=1;j<v.p.length;j++)m=Math.min(m,aTramo(afuera,v.p[j-1],v.p[j])-v.w);if(m>via[0]-1)continue
  // Paños de 8 a 13 m, con un respiro para el portón.
  let t=.5;const alto=Math.min(4.6,e.pisos>1?4.6:3.9)
  while(t<L-5.5){
   const w=Math.min(L-t-.5,8+5*azar(t+c[0],k)),P=d=>[a[0]+u[0]*d,a[1]+u[1]*d],p=P(t),q=P(t+w)
   const libre=[.15,.5,.85].every(f=>{const z=P(t+w*f);const h=q=>que([z[0]+n[0]*q,z[1]+n[1]*q]);return !h(1.2).has('edificio')&&!h(.9).has('via')})
   const cel=celdaDe([(p[0]+q[0])/2,(p[1]+q[1])/2])
   if(libre&&C.includes(cel)&&!(via[1].nombre!=='Carrera 53F'&&azar(c[1]+t,7)<.4)){const [A,B]=s>0?[p,q]:[q,p];(o[cel]??=[]).push([...A,...B].map(v=>Math.round(v*100)/100).concat([+alto.toFixed(1),(k*5+Math.floor(k/12))%DIBUJOS,k+1]));k++;m2+=w*alto}
   t+=w+(azar(t,k)<.6?3.6:.5)
  }
 }
}
writeFileSync(new URL('../../dist/puenteArandaMurosDatos.js',import.meta.url),'// Lo escribe source/puenteAranda/muros.mjs. celda -> [x, z, X, Z, alto, dibujo, semilla]\nexport const muros='+JSON.stringify(o)+'\n')
console.log(k,'murales',Math.round(m2),'m2',Object.fromEntries(Object.entries(o).map(([c,l])=>[c,l.length])))
