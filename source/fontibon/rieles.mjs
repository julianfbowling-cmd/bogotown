// Acomoda los dos carriles del RegioTram en el separador de la Avenida Ferrocarril tal como el juego dibuja las calzadas, y los escribe en
// dist/fontibonSitiosDatos.js. El trazo sale de OpenStreetMap (ODbL); donde el separador del juego es angosto queda un carril o ninguno.
//   node source/fontibon/rieles.mjs
import {readFileSync,writeFileSync} from 'node:fs'
import {abrir,celdaDe} from './lugar.mjs'
const f=new URL('../../dist/fontibonSitiosDatos.js',import.meta.url),eje=[[-9855,4142.3],[-9762,4173.2],[-9716,4188.7],[-9573.5,4236.3],[-9502,4260.4],[-8408.6,4626.7],[-8019,4754.9]],PASO=8,{hypot,min,max,round}=Math
const cerca=new Map(),vias=([x,z])=>{const [i,j]=celdaDe([x,z]).split('_').map(Number),k=i+'_'+j;if(!cerca.has(k)){const l=[];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const v of abrir((i+a)+'_'+(j+b))?.vias??[])if(!v.nivel)for(let q=1;q<v.p.length;q++)l.push([v.p[q-1],v.p[q],v.w]);cerca.set(k,l)}return cerca.get(k)}
const puntos=[];for(let i=1;i<eje.length;i++){const [a,b]=[eje[i-1],eje[i]],L=hypot(b[0]-a[0],b[1]-a[1]),u=(b[0]-a[0])/L,v=(b[1]-a[1])/L;for(let s=0;s<L;s+=PASO)puntos.push([a[0]+u*s,a[1]+v*s,u,v])}
// Libre a cada lado: borde de la calzada que corre paralela.
const huecos=puntos.map(([x,z,u,v])=>{let A=-13,B=13;for(const [a,b,w] of vias([x,z])){const U=b[0]-a[0],V=b[1]-a[1],l=hypot(U,V);if(l<1||Math.abs(U*u+V*v)/l<.9)continue;const sa=(a[0]-x)*u+(a[1]-z)*v,sb=(b[0]-x)*u+(b[1]-z)*v;if(max(sa,sb)<0||min(sa,sb)>0)continue;const t=sa/(sa-sb),px=a[0]+U*t-x,pz=a[1]+V*t-z,o=-px*v+pz*u;if(Math.abs(o)>13)continue;if(o<0)A=max(A,o+w);else B=min(B,o-w)}return [A,B]})
const centro=huecos.map((_,i)=>{const l=huecos.slice(max(0,i-4),i+5);return l.reduce((s,h)=>s+(h[0]+h[1])/2,0)/l.length})
const cabe=(i,o)=>{const [A,B]=huecos[i],c=centro[i]+o;return c-1.6>A&&c+1.6<B},lineas=[]
for(const o of [-2,2,0]){let l=[];const cierra=()=>{if(l.length>5)lineas.push(l);l=[]}
 puntos.forEach(([x,z,u,v],i)=>{const dos=cabe(i,-2)&&cabe(i,2),va=o?dos:!dos&&cabe(i,0);if(va)l.push([x-v*(centro[i]+o),z+u*(centro[i]+o)].map(q=>round(q*10)/10));else cierra()});cierra()}
const s=readFileSync(f,'utf8').replace(/export const rieles=.*/,()=>'export const rieles='+JSON.stringify(lineas));writeFileSync(f,s)
console.log(puntos.length,'puntos;',lineas.map(l=>l.length*PASO+' m').join(', '),'; ancho libre',min(...huecos.map(h=>h[1]-h[0])).toFixed(1),'a',max(...huecos.map(h=>h[1]-h[0])).toFixed(1))
