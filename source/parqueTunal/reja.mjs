// Reja verde del parque El Tunal y mallas de sus canchas, para source/predios/cerramientos.mjs.
//   node source/parqueTunal/reja.mjs && node source/predios/cerramientos.mjs
// La reja de OSM se abre donde la cruza un sendero o una calzada.
import {writeFileSync} from 'node:fs'
import {reja,caminos,servicio,canchas} from '../../dist/parqueTunalDatos.js'
const {hypot,cos,sin}=Math,r2=v=>+v.toFixed(2)
const cruce=([a,b],[c,d],[e,f],[g,h])=>{const D=(c-a)*(h-f)-(d-b)*(g-e);if(!D)return null;const t=((e-a)*(h-f)-(f-b)*(g-e))/D,u=((e-a)*(d-b)-(f-b)*(c-a))/D;return t>=0&&t<=1&&u>=0&&u<=1?t:null}
// Pasos que no están en los senderos: entradas de los tres parqueaderos y accesos peatonales del Centro de Felicidad.
const PASOS=[[[-2660,14870],[-2630,14850],7],[[-2655,14862],[-2640,14885],7]]
const tramos=[]
for(const l of reja){
 // Distancias a lo largo donde se corta, con medio ancho del paso y holgura.
 let s=0;const cortes=[],nudos=[0]
 for(let i=1;i<l.length;i++){
  const L=hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1])
  for(const [,w,p] of [...caminos,...servicio.map(p=>[3,8.5,p]),...PASOS.map(([a,b,w])=>[0,w,[a,b]])])for(let k=1;k<p.length;k++){const t=cruce(l[i-1],l[i],p[k-1],p[k]);if(t!=null)cortes.push([s+t*L,w/2+.9])}
  s+=L;nudos.push(s)
 }
 const en=d=>{let i=1;while(i<l.length-1&&nudos[i]<d)i++;const t=(d-nudos[i-1])/(nudos[i]-nudos[i-1]||1);return [r2(l[i-1][0]+(l[i][0]-l[i-1][0])*t),r2(l[i-1][1]+(l[i][1]-l[i-1][1])*t)]}
 let d=0
 for(const [c,m] of [...cortes.sort((a,b)=>a[0]-b[0]),[s+9,9]]){
  const f=Math.min(s,c-m);if(f-d>2)tramos.push([en(d),...l.filter((_,i)=>nudos[i]>d+.3&&nudos[i]<f-.3).map(q=>q.map(r2)),en(f)]);d=Math.max(d,c+m)
 }
}
const verde='#3f7a5c',malla=(puntos,alto,color=verde,o={})=>({tipo:'malla-eslabonada',puntos,alto,color,colorPoste:color,altoZocalo:0,ligero:true,amplio:true,...o})
const caja=([,x,z,a,L,W],m)=>{const u=cos(a),v=sin(a);return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([p,q])=>[x+p*(L/2+m)*u-q*(W/2+m)*v,z+p*(L/2+m)*v+q*(W/2+m)*u].map(r2))}
const lista=tramos.map(p=>malla(p,2.4))
// Canchas sintéticas: malla alta con un paso de dos metros y medio en un costado.
for(const c of canchas.filter(c=>c[0]==='sintetica')){
 const [A,B,C,D]=caja(c,1.8),m=(p,q,f)=>[r2(p[0]+(q[0]-p[0])*f),r2(p[1]+(q[1]-p[1])*f)],L=hypot(B[0]-A[0],B[1]-A[1])
 lista.push(malla([m(A,B,.5+1.25/L),B,C,D,A,m(A,B,.5-1.25/L)],4,verde,{cerrado:false}))
}
writeFileSync(new URL('../predios/cerramientos/parqueTunal.json',import.meta.url),JSON.stringify({predio:'Parque Metropolitano El Tunal',fuente:'OpenStreetMap (ODbL) e imagen aérea.',dentro:[-2706,14480],tramos:lista},null,1)+'\n')
console.log(tramos.length,'tramos de reja',lista.length,'en total')
