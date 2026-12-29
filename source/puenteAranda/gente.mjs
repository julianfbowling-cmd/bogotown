// Gente de los sitios de Puente Aranda: quien mira murales, quien entra a la plaza de mercado, quien pasea en Milenta o en el Outlet.
// Escribe dist/puenteArandaSitiosGente.js.   node source/puenteAranda/gente.mjs      Se corre después de hitos.mjs y muros.mjs.
import {writeFileSync} from 'node:fs'
import {que,azar,abrir,celdaDe,dentro} from './lugar.mjs'
const {muros}=await import('../../dist/puenteArandaMurosDatos.js'),{paseo:fajas,faroles,bancas}=await import('../../dist/puenteArandaHitosDatos.js'),{puestos}=await import('../../dist/puenteArandaComercioDatos.js')
const arboles=([x,z],r)=>{const [i,j]=celdaDe([x,z]).split('_').map(Number);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const t of abrir((i+a)+'_'+(j+b))?.arboles??[])if(Math.hypot(t[0]-x,t[1]-z)<r)return true;return false}
const cosas=[...faroles,...bancas,...puestos,...[[-4086,8058],[-4078,8061],[-4070,8063],[-4062,8064],[-4054,8063],[-4046,8062],[-4040,8066],[-4032,8068],[-4024,8067]]],red=v=>Math.round(v*10)/10
const libre=(p,m=.5)=>{const q=que(p,m);return !q.has('via')&&!q.has('edificio')&&!arboles(p,.8)&&!cosas.some(([x,z])=>Math.hypot(p[0]-x,p[1]-z)<1.5)},lejos=(l,p,r)=>l.every(q=>Math.hypot(q[0]-p[0],q[1]-p[1])>r)
const paseo=[],charla=[]
const ruta=(a,b)=>{if([0,.25,.5,.75,1].every(t=>libre([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]))&&lejos(paseo,a,5)){paseo.push([...a,...b].map(red));return true}}
// Frente a los murales: parejas que miran el muro y gente que camina a su lado.
for(const id in muros)for(const [i,[x,z,X,Z]] of muros[id].entries()){const L=Math.hypot(X-x,Z-z),u=(X-x)/L,v=(Z-z)/L,P=(s,o)=>[x+u*s+v*o,z+v*s-u*o];for(const o of [1.5,1.1]){if(i%3===0){const a=P(L*.4,o),b=P(L*.4+.9,o);if(libre(a)&&libre(b)&&lejos(charla,a,12)){for(const q of [a,b])charla.push([...q,q[0]-v,q[1]+u].map(red));break}}else if(i%3===1){if(ruta(P(0,o),P(Math.min(L,14),o)))break}}}
// Plaza de mercado: el andén del frente, con compradores.
for(let s=2;s<54;s+=7){const P=(t,o)=>[-3783.5-.985*t-.172*o,8739.2-.174*t+.985*o],a=P(s,1.7),b=P(s+5,1.7);if(s%2)ruta(a,b);else{const q=P(s+.9,1.7);if(libre(a,.3)&&libre(q,.3))charla.push([...a,...q].map(red),[...q,...a].map(red))}}
// Plazoleta del Outlet Factory, plaza y prado de Milenta, atrio de Santa Águeda y paseo del Fucha.
for(const [x,z,R,n,m] of [[-4058,8056,24,5,4],[-3994,9763,17,4,3],[-3845,9900,42,5,4],[-2218,10040,16,2,2],[-2255,10010,9,1,1]]){let a=0,b=0;for(let i=0;i<700&&(a<n||b<m);i++){const t=azar(x+i*.37,1)*6.283,r=R*Math.sqrt(azar(z+i*.71,2)),p=[x+r*Math.cos(t),z+r*Math.sin(t)],g=azar(i+x,5)*6.283
 if(a<n&&ruta(p,[p[0]+11*Math.cos(g),p[1]+11*Math.sin(g)])){a++;continue}
 if(b<m){const q=[p[0]+.95*Math.cos(g),p[1]+.95*Math.sin(g)];if(libre(p)&&libre(q)&&lejos(charla,p,6)&&lejos(paseo,p,2)){charla.push([...p,...q].map(red),[...q,...p].map(red));b++}}}}
for(let i=6;i<fajas.length;i+=17){const [x,z,X,Z]=fajas[i],L=Math.hypot(X-x,Z-z),u=(X-x)/L,v=(Z-z)/L;ruta([x,z],[x+u*15,z+v*15])}
writeFileSync(new URL('../../dist/puenteArandaSitiosGente.js',import.meta.url),`// Lo escribe source/puenteAranda/gente.mjs. paseo: va y vuelve de (x,z) a (X,Z). charla: quieto en (x,z) mirando hacia (X,Z).
export const paseo=${JSON.stringify(paseo)}
export const charla=${JSON.stringify(charla)}
`)
console.log(paseo.length,'pasean',charla.length,'quietos')
