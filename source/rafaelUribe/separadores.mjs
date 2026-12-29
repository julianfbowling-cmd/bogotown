// Separadores en prado de las avenidas de Rafael Uribe Uribe: donde las dos calzadas dejan más de 2,4 m, una franja de pasto con árboles,
// sin tocar cruces, retornos ni ciclorrutas. Escribe dist/rafaelUribeSeparadores.js.
//   node source/rafaelUribe/separadores.mjs
import {readFileSync,writeFileSync} from 'node:fs'
import {abrir,aTramo,celdaDe} from './lugar.mjs'
const C=JSON.parse(readFileSync(new URL('celdas.json',import.meta.url))),mias=new Set(C),r1=v=>Math.round(v*10)/10,{hypot,max,min,round}=Math
const nombres=['Avenida Carrera 24','Avenida Carrera 50','Avenida Carrera 27','Diagonal 40 Sur','Avenida Carrera 30','Calle 27 Sur']
const todas=[...new Set(C.flatMap(c=>{const [i,j]=c.split('_').map(Number);return [-1,0,1].flatMap(a=>[-1,0,1].map(b=>(i+a)+'_'+(j+b)))}))].flatMap(c=>abrir(c)?.vias??[]).filter(v=>!v.nivel),ciclos=C.flatMap(c=>abrir(c)?.zonas.filter(z=>z.t===7||z.t===8||z.t===6)??[])
const cajaDe=p=>[min(...p.map(q=>q[0]))-20,max(...p.map(q=>q[0]))+20,min(...p.map(q=>q[1]))-20,max(...p.map(q=>q[1]))+20];for(const v of [...todas,...ciclos])v.caja=cajaDe(v.p)
const cerca=(l,p)=>l.filter(v=>p[0]>v.caja[0]&&p[0]<v.caja[1]&&p[1]>v.caja[2]&&p[1]<v.caja[3])
const libre=p=>cerca(todas,p).every(v=>v.p.slice(1).every((b,i)=>aTramo(p,v.p[i],b)>v.w+.35))&&cerca(ciclos,p).every(z=>z.p.slice(1).every((b,i)=>aTramo(p,z.p[i],b)>(z.t===7?1.5:1.2)))
const prados=[],copas=[],hechos=[]
for(const N of nombres){
 const vs=todas.filter(v=>v.nombre===N&&v.p.some(p=>mias.has(celdaDe(p)))),visto=new Set()
 for(const v of vs){const k=JSON.stringify(v.p);if(visto.has(k))continue;visto.add(k)
  let tira=[];const cierra=()=>{if(tira.length>3){const l=tira;prados.push([...l.map(q=>q[0]),...l.map(q=>q[1]).reverse()].map(p=>p.map(r1)))}tira=[]}
  let largo=0
  for(let i=1;i<v.p.length;i++){const [a,b]=[v.p[i-1],v.p[i]],l=hypot(b[0]-a[0],b[1]-a[1]);if(l<.5)continue;const u=(b[0]-a[0])/l,w=(b[1]-a[1])/l
   for(let s=0;s<l;s+=3,largo+=3){
    // Hacia la izquierda de la marcha queda la otra calzada: se mira cuánto hay hasta ella.
    const p=[a[0]+u*s,a[1]+w*s],n=[w,-u],id=celdaDe(p),en=d=>[p[0]+n[0]*d,p[1]+n[1]*d]
    let m=99;for(const o of cerca(vs,p))for(let j=1;j<o.p.length;j++){const [c,e]=[o.p[j-1],o.p[j]],q=hypot(e[0]-c[0],e[1]-c[1]);if(q<1||((e[0]-c[0])*u+(e[1]-c[1])*w)/q>-.9)continue;const x=((c[0]-p[0])*-(e[1]-c[1])+(c[1]-p[1])*(e[0]-c[0]))/(n[0]*-(e[1]-c[1])+n[1]*(e[0]-c[0]));const h=en(x),t=((h[0]-c[0])*(e[0]-c[0])+(h[1]-c[1])*(e[1]-c[1]))/(q*q);if(x>0&&x<30&&t>=-.02&&t<=1.02)m=min(m,x-o.w)}
    const d0=v.w+.45,d1=m-.45
    if(m>90||d1-d0<1.5||!mias.has(id)||![0,.5,1].every(t=>libre(en(d0+(d1-d0)*t)))||hechos.some(q=>hypot(q[0]-en((d0+d1)/2)[0],q[1]-en((d0+d1)/2)[1])<2.2&&q[2]!==k)){cierra();continue}
    if(tira.length&&tira.id!==id)cierra();tira.id=id;tira.push([en(d0),en(d1)]);hechos.push([...en((d0+d1)/2),k])
    if(round(largo)%12===0&&d1-d0>1.7)copas.push([...en((d0+d1)/2).map(r1),4+round(largo/12)%4,round(largo/12)%3])
   }}
  cierra()
 }
}
const medio=r=>[0,1].map(k=>r.reduce((s,p)=>s+p[k],0)/r.length)
for(const [l,f] of [[prados,q=>celdaDe(medio(q))],[copas,celdaDe]])for(let i=l.length-1;i>=0;i--)if(!mias.has(f(l[i])))l.splice(i,1)
writeFileSync(new URL('../../dist/rafaelUribeSeparadores.js',import.meta.url),`// Lo escribe source/rafaelUribe/separadores.mjs. Calzadas: © colaboradores de OpenStreetMap (ODbL). Franjas de prado y sus árboles [x,z,alto,clase].
export const separadores=${JSON.stringify(prados)}
export const copas=${JSON.stringify(copas)}
`)
console.log(prados.length,'franjas',copas.length,'árboles')
