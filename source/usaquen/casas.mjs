// Fichas de las casas del pueblo de Usaquén y de los locales de las Calles 109 y 125: qué lado da a la calle, qué oficio
// tiene y cómo se llama. Sale de la cartografía del juego (Catastro) y de los negocios de OpenStreetMap que ya trae cada celda.
//   node source/usaquen/casas.mjs   escribe dist/usaquenCasasDatos.js
import {readFileSync,existsSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
const raiz=new URL('../../dist/',import.meta.url),{hypot,abs,round,max,min,floor}=Math
export const celda=id=>{for(const c of ['urbana/','norte/','']){const f=new URL('ciudad/'+c+id+'.bin',raiz);if(existsSync(f))return JSON.parse(gunzipSync(readFileSync(f)))}}
// Zonas: caja [x0,x1,z0,z1], calles que mandan, y oficios que rotan en cada una.
const PUEBLO=['restaurante','artesanias','cafe','joyeria','galeria','moda','restaurante','antiguedades','heladeria','flores','bar','pasteleria']
// Nombres que ya traía hacienda.js para sus casas.
const propios={1812539147:'Wok',1549658927:'Colo Coffee',1960483944:'Spritz',1854596423:'Casa Vieja',1070761084:'The Pub',1205330013:'80 Sillas',38707962:'Oliveto',2057172422:'Koi',1793517436:'Café Amarti',542168402:'Tinaja y Tizón',1994804101:'Beirut',132308588:'Jade Decor',1087646705:'Pedro Mandinga',2048982354:'Juan Valdez Café',38006411:'Abasto',926494463:'La Bifería',2126904681:'Bogotá Beer Company'}
const ALCALDIA=1663870615
const zonas=[
 {estilo:0,celdas:['4_-10','5_-10','4_-11','5_-11','5_-12'],caja:[1128,1396,-3096,-2688],topes:3,calles:{
  'Carrera 6A':[.86,PUEBLO],'Carrera 6':[.78,PUEBLO],'Calle 117':[.74,PUEBLO],'Calle 118':[.76,PUEBLO],'Calle 119':[.8,PUEBLO],
  'Calle 119B':[.7,['restaurante','artesanias','galeria','cafe','antiguedades','joyeria','bar']],'Calle 120A':[.4,['cafe','artesanias','libreria','flores']],'Carrera 5':[.36,['tienda','cafe','artesanias','pasteleria']],'Carrera 5A':[.12,['galeria','cafe']]}},
 {estilo:1,celdas:['-1_-7','0_-7','1_-7'],caja:[-384,320,-1975,-1845],topes:4,calles:{'Calle 109':[.84,['muebles','iluminacion','cocinas','alfombras','decoracion','cafe','muebles','colchones','galeria','persianas']]}},
 {estilo:1,celdas:['-6_-11','-6_-10','-5_-11','-5_-10','-4_-11','-4_-10'],caja:[-1470,-960,-2935,-2700],topes:4,calles:{'Calle 125':[.82,['pasteleria','drogueria','restaurante','tienda','cafe','moda','optica','heladeria','libreria']]}},
 // La 19: de la 113 a la 116 y de la 127 a la 134. El tramo del medio lo hace santaBarbara.js.
 {estilo:1,celdas:['-3_-8','-3_-9','-3_-10','-4_-9','-4_-10','-4_-11','-4_-12','-5_-12','-5_-13','-5_-14'],caja:[-1470,-690,-3830,-2040],topes:4,calles:{'Avenida Carrera 19':[.88,['restaurante','muebles','cafe','peluqueria','decoracion','pasteleria','optica','bar','cocinas','drogueria','moda','colchones']]}}
]
// Cadenas del mapa abierto: con su logo si está dibujado en vector (calle63Marcas.js); si no, sólo el oficio.
const cadenas=[[/cruz verde/i,'#cruzverde','drogueria'],[/colsubsidio/i,'#colsubsidio','drogueria'],[/oxxo/i,'#oxxo','tienda'],[/mc ?donald/i,'#mcdonalds','restaurante'],[/bancolombia/i,'#bancolombia','banco'],[/davivienda/i,'#davivienda','banco'],[/domino/i,'#dominos','restaurante'],[/bbva/i,'#bbva','banco'],[/av villas/i,'#avvillas','banco'],[/^ara\b/i,'#ara','tienda'],[/hornitos/i,'#hornitos','pasteleria'],[/bodytech/i,'#bodytech','gimnasio'],[/smart ?fit/i,'#smartfit','gimnasio'],
 [/ambiente gourmet|saccaro|casaflormorado/i,0,'muebles'],[/^banco|itau|falabella|colpatria/i,0,'banco'],[/^d1$|carulla|olimpica|éxito|exito|colanta|mac pollo/i,0,'tienda'],[/tostao|juan valdez|starbucks|^oma$|dunkin/i,0,'cafe'],[/crepes|corral|^wok$|archie|kokoriko|subway|papa john|kfc|frisby|home burgers/i,0,'restaurante'],[/^bbc|bogot. beer|palos de moguer/i,0,'bar'],[/farmacenter|farmatodo|cafam|farmasan|locatel|la rebaja/i,0,'drogueria'],[/^gef$|adidas|nike/i,0,'moda'],[/don jacobo/i,0,'pasteleria'],[/colchones|spring|serta|americana de/i,0,'colchones'],[/toyota|renault|bed bath|hotel|kinder/i,0,0]]
// Subtipo del negocio en la celda -> oficio de la vitrina.
const deTipo={1:'restaurante',18:'restaurante',16:'cafe',17:'bar',2:'drogueria',5:'moda',6:'joyeria',7:'pasteleria',8:'tienda',11:'libreria',3:'banco',9:'peluqueria',10:'peluqueria',12:'bicicletas',4:null}
const deNombre=[[/pub|bar\b|mandinga|beer|bbc/i,'bar'],[/casa vieja|media res|creperie|abasto/i,'restaurante'],[/miscel|market|d1|oxxo|rebaja plus/i,'tienda'],[/pan|pasteler|tarte|dunkin|hornito/i,'pasteleria'],[/optica|óptica/i,'optica'],[/drog|farma|cruz verde/i,'drogueria'],[/colch|sleep|serta|spring/i,'colchones'],[/casaf|decor|interior|ambiente|alameda|saccaro|pottery|leao|bobois|garden|casa/i,'muebles'],[/gef|smith|mad men|encanto|bom box|sachet/i,'moda'],[/arete|joya|jacques/i,'joyeria'],[/cheese|cake/i,'pasteleria'],[/rebaja/i,'drogueria']]
const dentro=(r,x,z)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,e]=r[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)s=!s}return s}
const area=r=>r.reduce((s,[a,b],i)=>{const [c,d]=r[(i+1)%r.length];return s+a*d-c*b},0)/2
const azar=(a,k)=>{const h=Math.imul(a^k*7919,0x9e3779b1)>>>0;return ((Math.imul(h^h>>>15,0x85ebca6b)^h>>>13)>>>0)/4294967296}
// Contornos sin vértices sobrantes: los quiebres de menos de 25 cm no son una esquina.
function limpiar(r){
 r=r.filter((p,i)=>hypot(p[0]-r[(i+1)%r.length][0],p[1]-r[(i+1)%r.length][1])>.25)
 for(let k=0;r.length>4&&k<r.length;){const a=r[(k+r.length-1)%r.length],b=r[k],c=r[(k+1)%r.length],L=hypot(c[0]-a[0],c[1]-a[1]),d=abs((c[0]-a[0])*(b[1]-a[1])-(c[1]-a[1])*(b[0]-a[0]))/(L||1);if(d<.22){r=[...r.slice(0,k),...r.slice(k+1)];k=0}else k++}
 return r
}
// Mesas al pie de la fachada donde el andén da para sentarse y dejar pasar: [x,z,rumbo de silla a silla,tipo,sillas,parasol].
function terrazas(salida){
 const mesas=[],arboles=[],vias=[],lotes=[],vistas=new Set()
 for(const c in salida){const [i,j]=c.split('_').map(Number);for(const a of [-1,0,1])for(const b of [-1,0,1]){const k=(i+a)+'_'+(j+b);if(vistas.has(k))continue;vistas.add(k);const d=celda(k);for(const v of d?.[0]??[])for(let q=1;q<v[3].length;q++)vias.push([...v[3][q-1],...v[3][q]].map(e=>e/10).concat(v[0]/100));for(const p of d?.[1]??[])lotes.push(p[3].map(q=>q.map(e=>e/10)))}}
 const aVia=(x,z)=>vias.reduce((m,[a,b,c,d,w])=>{const u=c-a,v=d-b,t=max(0,min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));return min(m,hypot(x-a-u*t,z-b-v*t)-w)},99)
 for(const c in salida)for(const t of celda(c)[3]??[])arboles.push([t[0]/10,t[1]/10])
 for(const c in salida)for(const [id,,,r,fr] of salida[c])for(const [i,oficio,,D] of fr){
  if(!['restaurante','cafe','bar','heladeria','pasteleria'].includes(oficio)||D<29)continue
  const [x,z]=r[i].map(v=>v/10),[X,Z]=r[(i+1)%r.length].map(v=>v/10),L=hypot(X-x,Z-z),u=(X-x)/L,v=(Z-z)/L,g=Math.atan2(v,u),ancho=D/10
  for(const [f,d] of [[0,1.05],[1,3]]){if(ancho-d<1.75)continue
   for(let s=1.25;s<L-1;s+=2.35){
    if(abs(s-L/2)<.75&&L>5)continue // paso a la puerta
    const mx=x+u*s-v*d,mz=z+v*s+u*d;if(arboles.some(a=>hypot(a[0]-mx,a[1]-mz)<1.3))continue
    // La mesa y sus dos sillas caben en el andén y fuera de toda casa.
    if([-1.1,0,1.1].some(t=>aVia(mx+u*t,mz+v*t)<1.6||lotes.some(r=>dentro(r,mx+u*t,mz+v*t))))continue
    mesas.push([round(mx*10)/10,round(mz*10)/10,round(g*1000)/1000,id%3,2,f||ancho>5&&s%2<1?1+id%4:0])}}
 }
 return mesas
}
export function fichas(ocupado=()=>false){
 const salida={},usados=new Set(),conteo={}
 for(const Z of zonas){
  const datos=Object.fromEntries(Z.celdas.map(c=>[c,celda(c)]).filter(q=>q[1])),lotes=[],vias=[],negocios=[]
  // Las vecinas también cuentan: tapan frentes y traen la otra mitad de la calle.
  const cerca=new Set(Z.celdas.flatMap(c=>{const [i,j]=c.split('_').map(Number);return [-1,0,1].flatMap(a=>[-1,0,1].map(b=>(i+a)+'_'+(j+b)))}))
  for(const c of cerca){const d=datos[c]??celda(c);if(!d)continue
   for(const v of d[0])for(let i=1;i<v[3].length;i++)vias.push([v[3][i-1].map(q=>q/10),v[3][i].map(q=>q/10),v[2],v[0]/100])
   for(const p of d[1])lotes.push({c,id:p[0],pisos:p[1],uso:p[2],r:p[3].map(q=>q.map(v=>v/10))})
   for(const n of d[6]??[])negocios.push({x:n[0]/10,z:n[1]/10,nombre:n[5],sub:n[6],w:n[3]/10})}
  for(const L of lotes){const xs=L.r.map(p=>p[0]),zs=L.r.map(p=>p[1]);L.b=[min(...xs),max(...xs),min(...zs),max(...zs)]}
  const libre=(x,z,yo)=>!lotes.some(l=>l!==yo&&x>l.b[0]&&x<l.b[1]&&z>l.b[2]&&z<l.b[3]&&dentro(l.r,x,z))
  const lista=lotes.filter(l=>datos[l.c]&&l.pisos<=Z.topes&&!ocupado(l.id,l.c)&&!usados.has(l.id)).filter(l=>{const x=(l.b[0]+l.b[1])/2,z=(l.b[2]+l.b[3])/2;return x>Z.caja[0]&&x<Z.caja[1]&&z>Z.caja[2]&&z<Z.caja[3]})
  for(const l of lista){
   let r=limpiar(l.r);if(r.length<3||abs(area(r))<24)continue
   if(area(r)>0)r=r.reverse() // interior a la izquierda, como piezas.cara
   const fr=[]
   for(let i=0;i<r.length;i++){
    const [x,z]=r[i],[X,Zz]=r[(i+1)%r.length],D=hypot(X-x,Zz-z);if(D<2.4)continue
    // Con este orden la calle queda hacia (-dz,dx).
    const u=(X-x)/D,v=(Zz-z)/D,nx=-v,nz=u,mx=(x+X)/2,mz=(z+Zz)/2
    let mejor=null
    for(const [a,b,k,w] of vias){if(!k||/servicio|Conector|interna|local/.test(k))continue
     const p=b[0]-a[0],q=b[1]-a[1],t=max(0,min(1,((mx-a[0])*p+(mz-a[1])*q)/(p*p+q*q||1))),ex=a[0]+t*p-mx,ez=a[1]+t*q-mz,d=hypot(ex,ez),f=(ex*nx+ez*nz)/(d||1)
     if(f<.8||d-w>(Z.estilo?17:13))continue
     if(!mejor||d<mejor.d)mejor={d,k,w,ex,ez}}
    if(!mejor)continue
    let ok=true;for(let s=.6;s<mejor.d-mejor.w-.2&&ok;s+=1)ok=libre(mx+nx*s,mz+nz*s,l)
    if(ok)fr.push({i,L:D,k:mejor.k,D:mejor.d-mejor.w,mx,mz,x,z,u,v})
   }
   if(!fr.length)continue
   fr.sort((a,b)=>((Z.calles[b.k]?1:0)-(Z.calles[a.k]?1:0))||b.L-a.L)
   if(Z.estilo&&!Z.calles[fr[0].k])continue
   l.fr=fr;l.r2=r
  }
  // Negocios: cada uno al frente más cercano; un frente ancho recibe más de uno.
  const puestos=new Map()
  for(const n of negocios){let m=6.5,q=null;for(const l of lista)for(const f of l.fr??[]){const t=max(0,min(f.L,(n.x-f.x)*f.u+(n.z-f.z)*f.v)),d=hypot(n.x-f.x-t*f.u,n.z-f.z-t*f.v);if(d<m){m=d;q=[f,t]}}
   if(q)(puestos.get(q[0])??puestos.set(q[0],[]).get(q[0])).push({...n,t:q[1]})}
  let turno=0
  const orden=lista.filter(l=>l.fr).sort((a,b)=>a.fr[0].k<b.fr[0].k?-1:a.fr[0].k>b.fr[0].k?1:(a.fr[0].mx+a.fr[0].mz)-(b.fr[0].mx+b.fr[0].mz))
  let previo=''
  for(const l of orden){
   const frentes=[]
   for(const [q,f] of l.fr.entries()){
    const C=Z.calles[f.k]??[0,['cafe']],n=(f.D>(Z.estilo?17:9)?[]:puestos.get(f)??[]).sort((a,b)=>a.t-b.t)[0]
    let oficio=0,nombre=0
    if(n){oficio=deNombre.find(([e])=>e.test(n.nombre))?.[1]??deTipo[n.sub]??'restaurante';if(f.k==='Calle 109'&&(oficio==='joyeria'||!deTipo[n.sub]&&oficio==='restaurante'))oficio='decoracion';nombre=n.nombre;n.puesto=1}
    else if(f.L>3.4&&f.D<(Z.estilo?17:7.5)&&(!q||f.k!==l.fr[0].k)&&azar(l.id,q+3)<C[0]){oficio=C[1][turno++%C[1].length];if(oficio===previo)oficio=C[1][turno++%C[1].length]}
    if(!q&&propios[l.id]){nombre=propios[l.id];if(!n)oficio='restaurante';if(/coffee|caf/i.test(nombre))oficio='cafe';if(/pub|beer|mandinga/i.test(nombre))oficio='bar';if(/decor/i.test(nombre))oficio='antiguedades'}
    if(l.id===ALCALDIA){oficio=q?0:'alcaldia';nombre=q?0:'Alcaldía Local de Usaquén'}
    const K=nombre&&cadenas.find(([e])=>e.test(nombre));if(K){nombre=K[1];oficio=K[2]}
    if(!q)previo=oficio
    frentes.push([f.i,oficio,nombre,round(f.D*10),f.k]);if(oficio)conteo[f.k]=(conteo[f.k]??0)+1
   }
   // Culatas: costados sin calle que asoman por encima del vecino. [lado, pisos del vecino].
   const culatas=[]
   if(!Z.estilo&&l.pisos>1)for(let i=0;i<l.r2.length;i++){
    if(l.fr.some(f=>f.i===i))continue
    const [x,z]=l.r2[i],[X,Zz]=l.r2[(i+1)%l.r2.length],D=hypot(X-x,Zz-z);if(D<4)continue
    const u=(X-x)/D,v=(Zz-z)/D;let alto=0;for(const t of [.2,.5,.8]){const px=x+u*D*t-v*.8,pz=z+v*D*t+u*.8;for(const o of lotes)if(o!==l&&px>o.b[0]&&px<o.b[1]&&pz>o.b[2]&&pz<o.b[3]&&dentro(o.r,px,pz))alto=max(alto,o.pisos)}
    if(alto<l.pisos)culatas.push([i,alto])
   }
   usados.add(l.id);(salida[l.c]??=[]).push([l.id,Z.estilo,l.pisos,l.r2.map(p=>p.map(v=>round(v*10))),frentes,...(culatas.length?[culatas]:[])])
  }
 }
 return {salida,conteo,mesas:terrazas(salida)}
}
if(import.meta.url==='file://'+process.argv[1]){
 // Los predios con modelo de foto o de otro módulo se respetan: los lista source/usaquen/ocupados.json.
 const f=new URL('ocupados.json',import.meta.url),o=new Set(JSON.parse(readFileSync(f)))
 const {salida,conteo,mesas}=fichas(id=>o.has(id))
 writeFileSync(new URL('usaquenCasasDatos.js',raiz),'// Generado por source/usaquen/casas.mjs. No editar a mano. Celda -> [predio, estilo (0 pueblo, 1 local moderno), pisos,\n// contorno en decímetros, frentes [lado, oficio, nombre, andén en decímetros, calle]], culatas\n// [lado, pisos del vecino]]. Un nombre con # es una marca de calle63Marcas.js. Catastro y © colaboradores de OpenStreetMap (ODbL).\nexport const casas='+JSON.stringify(salida)+'\n')
 writeFileSync(new URL('usaquenTerrazas.js',raiz),'// Generado por source/usaquen/casas.mjs. No editar a mano. Mesas de las terrazas: [x,z,rumbo,tipo,sillas,parasol].\nexport const mesas='+JSON.stringify(mesas)+'\n')
 console.log(mesas.length,'mesas',Object.entries(salida).map(([k,v])=>k+':'+v.length).join(' '),conteo)
}
