// Vida de la Carrera 15 y la 19, y antejardines y árboles de San Patricio y Santa Bárbara: qué va en cada andén, medido contra
// las vías, los predios y los árboles de la cartografía del juego.   node source/usaquen/calles.mjs
import {writeFileSync,readFileSync} from 'node:fs'
import {celda} from './casas.mjs'
import {casas} from '../../dist/usaquenCasasDatos.js'
import {mesas} from '../../dist/usaquenTerrazas.js'
const {hypot,abs,round,max,min,floor,atan2,PI,sin}=Math,r1=v=>round(v*10)/10
const azar=(a,b,c=0)=>{const v=sin(a*12.9898+b*78.233+c*37.719)*43758.5453;return v-floor(v)}
const dentro=(r,x,z)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,e]=r[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)s=!s}return s}
const idDe=(x,z)=>floor((x+128)/256)+'_'+floor((z+243)/256)
const mias=new Set(JSON.parse(readFileSync(new URL('celdas.json',import.meta.url))))
const eje15='0_-7 0_-8 0_-9 0_-10 -1_-9 -1_-10 -1_-11 -1_-12 -2_-12'.split(' '),eje19='-3_-8 -3_-9 -3_-10 -4_-9 -4_-10 -4_-11 -4_-12 -5_-12 -5_-13 -5_-14'.split(' ')
const barrio='0_-8 1_-8 2_-8 0_-9 1_-9 2_-9 0_-10 1_-10 2_-10 -1_-8 -2_-8 1_-11 0_-11'.split(' ')
const todas=[...new Set([...eje15,...eje19,...barrio])],D={},cerca=new Set(todas.flatMap(c=>{const [i,j]=c.split('_').map(Number);return [-1,0,1].flatMap(a=>[-1,0,1].map(b=>(i+a)+'_'+(j+b)))}))
const vias=[],lotes=[],arboles=[],aguas=[]
for(const c of cerca){const d=celda(c);if(!d)continue;D[c]=d;for(const v of d[0])for(let i=1;i<v[3].length;i++)vias.push([...v[3][i-1],...v[3][i]].map(q=>q/10).concat(v[0]/100,v[2]));for(const p of d[1]){const r=p[3].map(q=>q.map(v=>v/10));lotes.push({c,id:p[0],pisos:p[1],r,b:[min(...r.map(q=>q[0])),max(...r.map(q=>q[0])),min(...r.map(q=>q[1])),max(...r.map(q=>q[1]))]})}for(const a of d[3])arboles.push([a[0]/10,a[1]/10,a[2]]);for(const z of d[2])if([3,9,10].includes(z[0]))aguas.push(z[1].map(q=>q.map(v=>v/10)))}
const malla=new Map(),M=32;for(const v of vias){const n=max(1,ceil_(hypot(v[2]-v[0],v[3]-v[1])/16));for(let i=0;i<=n;i++){const k=floor((v[0]+(v[2]-v[0])*i/n)/M)+'_'+floor((v[1]+(v[3]-v[1])*i/n)/M);(malla.get(k)??malla.set(k,new Set()).get(k)).add(v)}}
function ceil_(v){return Math.ceil(v)}
function via(x,z,solo){let m=40,q=null;const i=floor(x/M),j=floor(z/M);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const v of malla.get((i+a)+'_'+(j+b))??[]){if(solo&&v[5]!==solo)continue;const u=v[2]-v[0],w=v[3]-v[1],t=max(0,min(1,((x-v[0])*u+(z-v[1])*w)/(u*u+w*w||1))),h=hypot(x-v[0]-u*t,z-v[1]-w*t)-v[4];if(h<m){m=h;q=v}}return [m,q]}
const enLote=(x,z,m=0)=>lotes.find(l=>x>l.b[0]-m&&x<l.b[1]+m&&z>l.b[2]-m&&z<l.b[3]+m&&(dentro(l.r,x,z)||m&&[[m,0],[-m,0],[0,m],[0,-m]].some(([a,b])=>dentro(l.r,x+a,z+b))))
const enAgua=(x,z)=>aguas.some(r=>r.some((p,i)=>{if(!i)return false;const q=r[i-1],u=p[0]-q[0],v=p[1]-q[1],t=max(0,min(1,((x-q[0])*u+(z-q[1])*v)/(u*u+v*v||1)));return hypot(x-q[0]-u*t,z-q[1]-v*t)<5.6}))
const ocupados=[...mesas.map(m=>[m[0],m[1],1.7]),...arboles.filter(a=>a[2]>2.2).map(a=>[a[0],a[1],.9])],cabe=(x,z,r)=>ocupados.every(q=>hypot(q[0]-x,q[1]-z)>q[2]+r)
const libre=(x,z,r,borde=.8)=>mias.has(idDe(x,z))&&via(x,z)[0]>borde+r&&!enLote(x,z,r+.35)&&!enAgua(x,z)&&cabe(x,z,r)
const nuevos=[],bolardos=[],bancas=[],materas=[],setos=[],caminan=[],quietos=[],puestos=[],franja=[]
const copa=(x,z,h,v,p,sep)=>{x=r1(x);z=r1(z);if(!libre(x,z,.35)||!arboles.every(a=>a[2]<2.2||hypot(a[0]-x,a[1]-z)>sep))return false;nuevos.push([x,z,h,v,p]);arboles.push([x,z,h]);ocupados.push([x,z,.9]);return true}
// ---------- Las dos avenidas ----------
for(const [nombre,celdas] of [['Avenida Carrera 15',eje15],['Avenida Carrera 19',eje19]]){
 let n=0
 for(const v of vias.filter(q=>q[5]===nombre)){
  const L=hypot(v[2]-v[0],v[3]-v[1]),u=(v[2]-v[0])/L,w=(v[3]-v[1])/L;if(L<3)continue
  for(let s=2;s<L-1;s+=2){n++
   for(const l of [-1,1]){
    const P=d=>[v[0]+u*s-w*l*(v[4]+d),v[1]+w*s+u*l*(v[4]+d)],[x,z]=P(1.3);if(!celdas.includes(idDe(x,z))||via(x,z)[0]<1)continue
    // Hacia afuera hay andén de verdad si en menos de veinte metros aparece un edificio; si no, es el separador.
    let fondo=0;for(let d=1.5;d<20&&!fondo;d+=1)if(enLote(...P(d)))fondo=d
    const [,q]=via(...P(6)),anden=fondo>2.4&&[2,3.5,5].every(d=>d>fondo-.4||via(...P(d))[0]>.6)
    if(n%5===0)copa(...P(1.35),r1(6.5+5*azar(n,l)),[5,3,3,5,4][floor(azar(n,l,2)*5)],[4,12,11,6,1][floor(azar(n,l,2)*5)],8.5)
    if(!anden)continue
    if(n%9===4){const p=P(2.1);if(libre(...p,.9))bancas.push([...p.map(r1),r1(atan2(w,u)*100)/100,0]),ocupados.push([...p,1.1])}
    if(n%7===3&&fondo>4){const p=P(min(fondo-1.1,3.4));if(libre(...p,.5))materas.push(p.map(r1)),ocupados.push([...p,.7])}
    if(n%16===9&&fondo>4.4){const p=P(2.4);if(libre(...p,.9))puestos.push(p.map(r1)),ocupados.push([...p,1.6])}
    if(n%7===1&&fondo>3){const p=P(2.3+azar(n,l)*(fondo>5?1.6:0));if(libre(...p,.35))quietos.push([...p.map(r1),...P(6).map(r1)])}
    if(n%6===2&&fondo>3){const e=Q=>[v[0]+u*(s+Q)-w*l*(v[4]+2.1),v[1]+w*(s+Q)+u*l*(v[4]+2.1)],Z=min(L-s-1,16);if(Z>7&&[...Array(9)].every((_,i)=>libre(...e(Z*i/8),.3)))caminan.push([...e(0),...e(Z)].map(r1))}
    if(nombre.endsWith('15')&&n%2===0){const p=P(.55);if(libre(...p,.05,.35))bolardos.push(p.map(r1))}
   }
  }
 }
}
// ---------- Antejardines ----------
// Donde el edificio se retira, seto con murete junto al andén, y paso libre al centro.
const vestidos=new Set(Object.values(casas).flat().map(q=>q[0]));let setosN=0
for(const l of lotes){
 if(!barrio.includes(l.c)||!mias.has(l.c)||vestidos.has(l.id)||l.pisos<2)continue
 let r=l.r;if(r.reduce((s,[a,b],i)=>{const [c,d]=r[(i+1)%r.length];return s+a*d-c*b},0)>0)r=[...r].reverse()
 for(let i=0;i<r.length;i++){
  const [x,z]=r[i],[X,Z]=r[(i+1)%r.length],L=hypot(X-x,Z-z);if(L<6)continue
  const u=(X-x)/L,w=(Z-z)/L,mx=(x+X)/2,mz=(z+Z)/2,[d,v]=via(mx,mz);if(!v||d<3.4||d>12)continue
  const a=v[2]-v[0],b=v[3]-v[1],h=hypot(a,b);if(abs(a*u+b*w)/h<.94||(-w*((v[0]+v[2])/2-mx)+u*((v[1]+v[3])/2-mz))<0)continue
  const D=min(d-2.3,1.9);if(D<.7)continue
  for(const [s0,s1] of L>11?[[.5,L*.5-1.9],[L*.5+1.9,L-.5]]:[[.5,L-3.4]]){if(s1-s0<1.6)continue
   const s=(s0+s1)/2,p=[x+u*s-w*D,z+w*s+u*D],n=max(2,2*ceil_((s1-s0)/1.2));if(![...Array(n+1)].every((_,k)=>{const t=s0+(s1-s0)*k/n,q=[x+u*t-w*D,z+w*t+u*D];return via(...q)[0]>1.7&&!enLote(...q,.35)}))continue
   setos.push([...p.map(r1),round(atan2(w,u)*1000)/1000,r1(s1-s0),floor(azar(l.id%9973,i)*4)]);setosN++
   // Un árbol cada tanto, sembrado en la franja del andén.
   for(let t=s0+1;t<s1;t+=9)copa(x+u*t-w*(d-1.2),z+w*t+u*(d-1.2),r1(6+5*azar(t,l.id%97)),[5,3,4,5][floor(azar(l.id%89,t)*4)],[4,12,1,6][floor(azar(l.id%89,t)*4)],8)
  }
 }
}
// Tope por celda: los árboles del mapa ya cuentan.
const arb={};for(const a of nuevos){const c=idDe(a[0],a[1]);(arb[c]??=[]).push(a)}// santaBarbara.js ya sembró las suyas y su prueba mide el peso de cada celda: ahí entran pocos.
const sembradas='-1_-10 -1_-11 -1_-9 -2_-10 -2_-11 -2_-9 -3_-10 -3_-11 -3_-9 -4_-10 -4_-11 -4_-8 -4_-9 -5_-10 -5_-11 -5_-8 -5_-9 -6_-10 0_-11 1_-11'.split(' ')
for(const c in arb){const n=max(0,min(c==='-2_-9'?0:sembradas.includes(c)?9:99,262-(D[c]?.[3].length??0))),l=arb[c];arb[c]=l.filter((_,i)=>floor(i*n/l.length)!==floor((i-1)*n/l.length)).slice(0,n);if(!arb[c].length)delete arb[c]}
// Lecho del canal de la 19, que el mapa trae como lámina de siete metros.
const canal=[];for(const c of ['-4_-12','-5_-12','-5_-13','-5_-14'])for(const z of D[c][2])if(z[0]===10)canal.push(z[1].map(q=>q.map(v=>v/10)))
// Último tramo, hasta el cabezal junto a la 127: el catálogo del agua sólo trae los ocho metros finales.
const cierre=[[-1073.7,-3059],[-1055.9,-3015],[-1053.3,-3007.6]];canal.push(cierre)
// Bajo los puentes y donde la vía se le arrima no va talud: se parte el trazado.
const lecho=[];for(const l of canal){let t=null;for(let i=1;i<l.length;i++){const L=hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]),n=max(1,round(L/4));for(let k=i===1?0:1;k<=n;k++){const p=[l[i-1][0]+(l[i][0]-l[i-1][0])*k/n,l[i-1][1]+(l[i][1]-l[i-1][1])*k/n];if(via(...p)[0]>(l===cierre?2:5.4)){if(!t)lecho.push(t=[]);t.push(p.map(r1))}else t=null}}}
writeFileSync(new URL('../../dist/usaquenCallesDatos.js',import.meta.url),`// Generado por source/usaquen/calles.mjs. No editar a mano. Trazados: © colaboradores de OpenStreetMap (ODbL).
export const arboles=${JSON.stringify(arb)}
// Setos: [x,z,giro,largo,tipo]. Bancas: [x,z,giro].
export const setos=${JSON.stringify(setos)}
export const bancas=${JSON.stringify(bancas)}
export const materas=${JSON.stringify(materas)}
export const bolardos=${JSON.stringify(bolardos)}
export const canal=${JSON.stringify(lecho.filter(l=>l.length>1))}
`)
writeFileSync(new URL('../../dist/usaquenGente.js',import.meta.url),`// Generado por source/usaquen/calles.mjs. No editar a mano. Gente adulta y puestos de las Carreras 15 y 19. Los mueve
// vendedores.js, con su tope de personas a la vez.
const modelos=['mujer05','hombre17','oficina06','mujer14','hombre07','mujer07','oficinaf04','hombre20']
const caminan=${JSON.stringify(caminan)}
const quietos=${JSON.stringify(quietos)}
export const genteUsaquen15=[...caminan.map((ruta,i)=>({x:ruta[0],z:ruta[1],a:0,modelo:modelos[i%8],ruta})),...quietos.map(([x,z,X,Z],i)=>({x,z,a:Math.atan2(X-x,Z-z),modelo:modelos[(i*3+1)%8]}))]
export const puestosUsaquen15=${JSON.stringify(puestos)}.map(([x,z])=>({x,z,cat:'comercial'}))
`)
console.log('árboles',Object.values(arb).flat().length,'setos',setos.length,'bancas',bancas.length,'materas',materas.length,'bolardos',bolardos.length,'caminan',caminan.length,'quietos',quietos.length,'puestos',puestos.length,'canal',canal.length)
