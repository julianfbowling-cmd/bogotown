// Patios de los conjuntos de Ciudad Tunal: prado, pasillos y bahías de parqueo, andén al pie de los bloques, jardines y reja.
//   node source/parqueTunal/conjuntos.mjs && node source/predios/cerramientos.mjs
// Contornos, pasillos y canchas de OpenStreetMap (conjuntos_osm.json, ODbL); bloques de Catastro. Los árboles medidos dentro
// de los conjuntos son muy pocos: los demás son de jardín supuesto, con semilla fija, donde queda prado libre.
// Escribe dist/ciudadTunalDatos.js, el prado y los árboles de las celdas (etiqueta «patio») y cerramientos/ciudadTunal.json.
// Va después de datos.mjs y antes de bordes.mjs. Es idempotente.
import {readFileSync,writeFileSync} from 'node:fs'
import {aJuego,leerCelda,escribirCelda,azar} from '../parques/comun.mjs'
import {celdas as mias} from './celdas.mjs'
const leer=f=>JSON.parse(readFileSync(new URL(f,import.meta.url),'utf8')),{hypot,round,min,max,abs,sin,cos,atan2,PI,ceil,floor}=Math,E='patio'
const dentro=(r,x,z)=>{let s=false;for(let a=0,b=r.length-1;a<r.length;b=a++){const [xa,za]=r[a],[xb,zb]=r[b];if((za>z)!==(zb>z)&&x<(xb-xa)*(z-za)/(zb-za)+xa)s=!s}return s}
const dl=(l,x,z,anillo)=>{let m=1e9;for(let k=anillo?0:1;k<l.length;k++){const [a,b]=l[(k||l.length)-1],[c,d]=l[k],u=c-a,v=d-b,t=max(0,min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));m=min(m,hypot(x-a-u*t,z-b-v*t))}return m}
const area=r=>r.reduce((s,[a,b],k)=>{const [c,d]=r[(k+1)%r.length];return s+a*d-c*b},0)/2,cerrar=r=>hypot(r[0][0]-r.at(-1)[0],r[0][1]-r.at(-1)[1])<.5?r.slice(0,-1):r
const r1=v=>round(v*10)/10,P=g=>g.map(q=>aJuego(...q))
const celdas=new Map();for(const id of mias)if(/^-(8|9|1[0-3])_5[3-7]$|^-1[01]_60$|^-[45]_60$/.test(id))celdas.set(id,leerCelda(id))
for(const d of celdas.values()){d[2]=d[2].filter(z=>z[3]!==E);d[3]=d[3].filter(a=>a[5]!==E)}
const metros=r=>r.map(([x,z])=>[x/10,z/10])
const vias=[...celdas.values()].flatMap(d=>d[0]).filter(v=>!v[6]).map(v=>[v[0]/100,metros(v[3])]),edif=[...celdas.values()].flatMap(d=>d[1]).map(e=>metros(e[3]))
const curb=(x,z)=>vias.reduce((m,[w,l])=>min(m,dl(l,x,z)-w),1e9)
// Los colegios llevan el mismo prado, jardín y reja, sin parqueadero.
const conjuntos=[...leer('conjuntos_osm.json').conjuntos,...leer('colegios_osm.json').colegios.map(o=>({nombre:o.nombre,contorno:o.g,pasillos:[],canchas:[],colegio:o.id}))],patiosCol=new Map((await import('../../dist/tunjuelitoColegiosDatos.js')).colegios.map(c=>[c.nombre,[c.patio,...c.canchas.map(([,x,z,a,L,W])=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([p,q])=>[x+p*L/2*cos(a)-q*W/2*sin(a),z+p*L/2*sin(a)+q*W/2*cos(a)]))]])),salida={pasillos:[],bahias:[],andenes:[],porterias:[]},tramos=[],puertas=[],arboles=[],r=azar(2407),resumen=[]
for(const c of conjuntos){
 let K=cerrar(P(c.contorno));{const x=K.reduce((s,p)=>s+p[0],0)/K.length,z=K.reduce((s,p)=>s+p[1],0)/K.length;if(!celdas.has(round(x/256)+'_'+floor((z+243)/256)))continue} // de otra zona
 if(area(K)<0)K.reverse()
 // El lindero de OSM va por el eje del andén: se corre hacia adentro hasta dejar 2,9 m de acera.
 K=K.flatMap((a,i)=>{const b=K[(i+1)%K.length],n=max(1,round(hypot(b[0]-a[0],b[1]-a[1])/14));return Array.from({length:n},(_,k)=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])})
 K=K.map(([x,z],i)=>{const a=K[(i+K.length-1)%K.length],b=K[(i+1)%K.length],l=hypot(b[0]-a[0],b[1]-a[1])||1,u=-(b[1]-a[1])/l,v=(b[0]-a[0])/l;let d=.3;while(d<9&&curb(x+u*d,z+v*d)<2.9)d+=.3;return [x+u*d,z+v*d]})
 const casas=edif.filter(e=>{const m=e.reduce((s,p)=>[s[0]+p[0]/e.length,s[1]+p[1]/e.length],[0,0]);return dentro(K,...m)||e.some(p=>dentro(K,...p))}),canchas=c.colegio?patiosCol.get(c.nombre)??[]:c.canchas.map(g=>cerrar(P(g)))
 const pasillos=c.pasillos.map(P),libre=(x,z,m)=>dentro(K,x,z)&&casas.every(e=>!dentro(e,x,z)&&dl(e,x,z,true)>m)&&canchas.every(e=>!dentro(e,x,z)&&dl(e,x,z,true)>m)
 for(const l of pasillos)salida.pasillos.push(l.map(q=>q.map(r1)))
 // Bahías a lado y lado del pasillo, donde caben completas.
 const puestas=[];let n=0
 for(const l of pasillos)for(let i=1;i<l.length;i++){
  const [a,b]=l[i-1],[d,e]=l[i],L=hypot(d-a,e-b),u=(d-a)/L,v=(e-b)/L
  for(let s=1.4;s<L-1.2;s+=2.5)for(const o of [-1,1]){
   const q=(t,w)=>[a+u*(s+t)-v*w*o,b+v*(s+t)+u*w*o],m=q(0,5.4)
   if(![[-1.2,3],[1.2,3],[-1.2,7.8],[1.2,7.8],[0,5.4]].every(([t,w])=>libre(...q(t,w),.5)))continue
   if(pasillos.some(p=>[[-1,3.4],[1,3.4],[0,5.4],[-1,7.6],[1,7.6]].some(([t,w])=>dl(p,...q(t,w))<2.9))||puestas.some(p=>hypot(p[0]-m[0],p[1]-m[1])<2.42))continue
   puestas.push(m);salida.bahias.push([r1(m[0]),r1(m[1]),+(atan2(-v*o,-u*o)+((n*7+floor(m[0]))%5<2?PI:0)).toFixed(3)]);n++
  }
 }
 // Andén de concreto al pie de las fachadas largas.
 for(const e of casas){const g=area(e)>0?1:-1;for(let i=0;i<e.length;i++){const [a,b]=e[i],[d,f]=e[(i+1)%e.length],L=hypot(d-a,f-b);if(L<4)continue;const u=(d-a)/L,v=(f-b)/L,x=(a+d)/2+v*g*.9,z=(b+f)/2-u*g*.9;if(dentro(K,x,z)&&casas.every(q=>q===e||!dentro(q,x,z))&&pasillos.every(p=>dl(p,x,z)>3.4))salida.andenes.push([r1(x),r1(z),r1(L+.4),+atan2(v,u).toFixed(3)])}}
 // Donde el lindero es la pared de un edificio no hay reja.
 const F=K.flatMap((a,i)=>{const b=K[(i+1)%K.length],n=max(1,round(hypot(b[0]-a[0],b[1]-a[1])/2));return Array.from({length:n},(_,k)=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])}),va=F.map(([x,z])=>edif.every(e=>!dentro(e,x,z)&&dl(e,x,z,true)>.6))
 // Portería donde el pasillo sale a la calle; si no sale, en el punto más cercano al lindero.
 if(c.colegio){let b=1e9,p;for(const [i,[x,z]] of F.entries()){const [a,e]=F[(i+1)%F.length],h=curb(x,z);if(va[i]&&va[(i+4)%F.length]&&va[(i+F.length-4)%F.length]&&h<b-.4){b=h;p=[x,z,atan2(a-x,z-e)]}}if(p)puertas.push({x:r1(p[0]),z:r1(p[1]),ancho:4,tipo:'porton',caseta:false,color:'#2f5f8f',abierta:true,pilares:false,rumbo:+(p[2]+PI/2).toFixed(2)})}
 let mejor=null;for(const l of pasillos)for(const [k,q] of l.entries()){const f=!dentro(K,...q),d=f?-1:dl(K,...q,true)+min(20,max(0,curb(...q)))*.3;if(!mejor||d<mejor[0])mejor=[d,q,l[k?k-1:1]??q]}
 if(mejor){let [,q,w]=mejor,b=1e9,p;for(let i=0;i<K.length;i++){const [a,e]=K[i],[d,f]=K[(i+1)%K.length],u=d-a,v=f-e,t=max(.15,min(.85,((q[0]-a)*u+(q[1]-e)*v)/(u*u+v*v))),x=a+u*t,z=e+v*t,h=hypot(q[0]-x,q[1]-z);if(h<b){b=h;p=[x,z,atan2(u,-v)]}}
  // El pasillo se alarga hasta la calle por la puerta.
  const [x,z,g]=p,nx=cos(g),nz=sin(g),fuera=dentro(K,x+nx*2,z+nz*2)?-1:1;let D=1;while(D<14&&curb(x+nx*fuera*D,z+nz*fuera*D)>.1)D+=.5
  salida.pasillos.push([[r1(q[0]),r1(q[1])],[r1(x),r1(z)],[r1(x+nx*fuera*D),r1(z+nz*fuera*D)]]);if(F.some(([a,b],i)=>va[i]&&hypot(a-x,b-z)<4))puertas.push({x:r1(x),z:r1(z),ancho:6,tipo:'porton',caseta:true,color:'#2c302f',colorCaseta:'#a5563b',abierta:true,pilares:false,rumbo:+(g+PI/2).toFixed(2)})
  salida.porterias.push([r1(x),r1(z)])}
 const corte=va.indexOf(false),lineas=[];if(corte<0)lineas.push([...F,F[0]]);else{let l=null;for(let i=0;i<=F.length;i++){const k=(corte+i)%F.length;if(va[k]&&i<F.length){if(!l)lineas.push(l=[]);l.push(F[k])}else l=null}}
 for(const l of lineas){
  // Vuelve a dejar sólo los quiebres.
  const q=l.filter((p,i)=>{if(!i||i===l.length-1)return true;const a=l[i-1],b=l[i+1],u=b[0]-a[0],v=b[1]-a[1];return abs((p[0]-a[0])*v-(p[1]-a[1])*u)/(hypot(u,v)||1)>.04})
  if(q.length>1&&hypot(q.at(-1)[0]-q[0][0],q.at(-1)[1]-q[0][1])>3||q.length>4)tramos.push({tipo:'reja-zocalo',nombre:c.nombre,puntos:q.map(p=>p.map(v=>+v.toFixed(2))),alto:2.3,color:c.colegio?'#3a4f66':'#26292a',zocalo:c.colegio?'#b9b2a2':'#a5563b',altoZocalo:c.colegio?1.1:.6,ligero:true,amplio:true,dentro:casas[0]?[r1(K.reduce((s,p)=>s+p[0],0)/K.length),r1(K.reduce((s,p)=>s+p[1],0)/K.length)]:undefined})
 }
 // Prado y jardines.
 for(const [id,d] of celdas){const [i,j]=id.split('_').map(Number),x0=i*256-128,z0=j*256-243;let q=K;for(const [e,k,g] of [[0,x0,1],[0,x0+256,-1],[1,z0,1],[1,z0+256,-1]])q=q.flatMap((p,m)=>{const o=q[(m+q.length-1)%q.length],a=(o[e]-k)*g,b=(p[e]-k)*g,s=[];if(a*b<0){const t=a/(a-b);s.push([o[0]+(p[0]-o[0])*t,o[1]+(p[1]-o[1])*t])}if(b>=0)s.push(p);return s})
  const w=q.map(([x,z])=>[round(x*10),round(z*10)]).filter((p,k,l)=>!k||p[0]!==l[k-1][0]||p[1]!==l[k-1][1]);if(w.length>2&&abs(area(w))>3000)d[2].unshift([1,w,'prado',E])}
 const todos=salida.pasillos.slice(-pasillos.length-1),cabe=(x,z,m)=>libre(x,z,m+.9)&&dl(K,x,z,true)>1.2+m&&todos.every(p=>dl(p,x,z)>3.4+m*.5)&&puestas.every(p=>hypot(p[0]-x,p[1]-z)>3+m*.4)&&arboles.every(a=>hypot(a[0]-x,a[1]-z)>2.2+(m+a[2])*.6)
 const X=K.map(q=>q[0]),Z=K.map(q=>q[1]),cuota=min(46,round(abs(area(K))/260));let k=0
 for(let t=0;t<1500&&k<cuota;t++){const x=min(...X)+r()*(max(...X)-min(...X)),z=min(...Z)+r()*(max(...Z)-min(...Z)),h=r()<.4?1.6+r()*1.1:3.2+r()*4.2,m=h<3?.3:h*.16;if(cabe(x,z,m)){arboles.push([x,z,m,h]);k++}}
 resumen.push([c.nombre,puestas.length,k])
 // Los árboles que ya estaban y quedaban en el parqueadero.
 for(const d of celdas.values())d[3]=d[3].filter(a=>{const x=a[0]/10,z=a[1]/10;return !dentro(K,x,z)||todos.every(p=>dl(p,x,z)>3.1)&&puestas.every(p=>hypot(p[0]-x,p[1]-z)>2.6)})
}
const especies=[[8,19],[8,9],[3,12],[3,9],[5,8],[3,20],[4,3],[7,13]]
for(const [x,z,,h] of arboles){const id=round(x/256)+'_'+floor((z+243)/256),d=celdas.get(id);if(!d)continue;const [f,p]=h<3?especies[floor(r()*2)]:especies[2+floor(r()*6)];d[3].push([round(x*10),round(z*10),round(h*2)/2,f,p,E])}
const mia=([x,z])=>celdas.has(round(x/256)+'_'+floor((z+243)/256));salida.bahias=salida.bahias.filter(mia);salida.andenes=salida.andenes.filter(mia);salida.pasillos=salida.pasillos.filter(l=>l.some(mia))
// Catastro le da cinco pisos a todo el conjunto. Los salones comunales (uno por conjunto, de doce esquinas y techo en punta, con
// sombra corta en la aérea) y las casetas de menos de 75 m² son de uno. ciudadTunal.js conoce los salones por esta lista.
const salones=[2214209026,2214213135,2214213137,2214585860,2214589953,2214589957,2214966902,2214970886,2215355972,2215355977,2215355983,2215360014,2215360017,2215360020,2215749217],casetas=[2213770764,2213770769,2213770783,2213770784,2213770787,2213774866,2214213124,2214217221,2214217233,2214217235,2214217238,2214589955,2214589970,2214594048,2215749209,2215749212,2215749213,2215749216]
for(const d of celdas.values())for(const e of d[1])if(salones.includes(e[0])||casetas.includes(e[0]))e[1]=1
salida.salones=salones
let cambios=0;for(const [id,d] of celdas)cambios+=escribirCelda(id,d)
writeFileSync(new URL('../../dist/ciudadTunalDatos.js',import.meta.url),'// Generado por source/parqueTunal/conjuntos.mjs con datos de © colaboradores de OpenStreetMap (ODbL 1.0). No editar a mano.\n// bahias: [x,z,rumbo del carro]; andenes: [x,z,largo,giro]; salones: predios de un piso con techo en punta.\n'+Object.entries(salida).map(([k,v])=>`export const ${k}=${JSON.stringify(v)}`).join('\n')+'\n')
writeFileSync(new URL('../predios/cerramientos/ciudadTunal.json',import.meta.url),JSON.stringify({predio:'Conjuntos de Ciudad Tunal',fuente:'Contornos de OpenStreetMap (ODbL).',dentro:tramos[0].dentro,tramos,porterias:puertas},null,1)+'\n')
console.log(resumen.map(q=>q.join(' ')).join(' | '));console.log('bahías',salida.bahias.length,'andenes',salida.andenes.length,'árboles',arboles.length,'puertas',puertas.length,'celdas',cambios)
