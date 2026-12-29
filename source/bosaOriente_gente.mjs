// Reparte gente y puestos en las calles comerciales, los parques y el Terminal del oriente de Bosa: siempre en el andén o en el prado,
// lejos de fachadas, árboles y obstáculos. Escribe dist/bosaOrienteGente.js.   node source/bosaOriente_gente.mjs
import {readFile,writeFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
const dist=new URL('../dist/',import.meta.url);globalThis.fetch=async r=>readFile(new URL(String(r).split('?')[0],dist)).then(b=>new Response(b),()=>new Response(null,{status:404}))
const {ejesComercio}=await import('../dist/bosaOrienteComercio.js'),M=await import('../dist/bosaOriente.js'),{hypot,floor,min,max,round,cos,sin,atan2}=Math,TOPE=28
const celda=(x,z)=>floor((x+128)/256)+'_'+floor((z+243)/256),datos={},muros={}
async function leer(id){if(!(id in datos)){datos[id]=await readFile(new URL('ciudad/urbana/'+id+'.bin',dist)).then(b=>{const d=JSON.parse(gunzipSync(b));for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);for(const z of d[2])z[1]=z[1].map(q=>[q[0]/10,q[1]/10]);for(const a of d[3]){a[0]/=10;a[1]/=10}M.arboladoOnce(id,d);return d},()=>null);muros[id]=[];M.murosInstitucionales(id,(...r)=>muros[id].push(r))}return datos[id]}
const dentro=(r,x,z)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,e]=r[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)s=!s}return s}
const seg=(x,z,a,b)=>{const u=b[0]-a[0],v=b[1]-a[1],t=max(0,min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)));return hypot(x-a[0]-u*t,z-a[1]-v*t)}
const cerca=(x,z)=>[...new Set([celda(x,z),celda(x-12,z),celda(x+12,z),celda(x,z-12),celda(x,z+12)])]
async function libre(x,z,m=.55){for(const id of cerca(x,z)){const d=await leer(id);if(!d)continue
 if(d[0].some(v=>v[3].some((q,i)=>i&&seg(x,z,v[3][i-1],q)<v[0]/100+m)))return false
 if(d[1].some(p=>dentro(p[3],x,z)||p[3].some((q,i)=>seg(x,z,q,p[3][(i+1)%p[3].length])<m)))return false
 if(d[3].some(a=>hypot(a[0]-x,a[1]-z)<.8))return false
 if(muros[id].some(([a,b,w,l,g=0])=>{const u=(x-a)*cos(g)+(z-b)*sin(g),v=-(x-a)*sin(g)+(z-b)*cos(g);return Math.abs(u)<w/2+m&&Math.abs(v)<l/2+m}))return false}return true}
const lleva={},cabe=(x,z)=>{const c=celda(x,z);if((lleva[c]??0)>=TOPE)return false;lleva[c]=(lleva[c]??0)+1;return true},r1=v=>+v.toFixed(1)
const caminan=[],quietos=[],flores=[],puestos=[]
async function ruta(a,b){for(let t=0;t<=1;t+=.1)if(!await libre(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))return false;if(!cabe(...a))return false;caminan.push([...a,...b].map(r1));return true}
async function pareja([x,z],g){const a=[x-cos(g)*.48,z-sin(g)*.48],b=[x+cos(g)*.48,z+sin(g)*.48];if(!await libre(...a,.4)||!await libre(...b,.4)||!cabe(...a)||!cabe(...b))return false;quietos.push([...a,...b].map(r1),[...b,...a].map(r1));return true}
// ---------- Calles ----------
for(const k in ejesComercio)for(const l of ejesComercio[k]){
 let largo=0;const T=l.slice(1).map((q,i)=>{const a=l[i],d=hypot(q[0]-a[0],q[1]-a[1]),t={a,u:(q[0]-a[0])/d,v:(q[1]-a[1])/d,s:largo,d};largo+=d;return t}),en=(s,o)=>{const t=T.findLast(t=>t.s<=s)??T[0],e=min(s-t.s,t.d);return [t.a[0]+t.u*e-t.v*o,t.a[1]+t.v*e+t.u*o]},rumbo=s=>{const t=T.findLast(t=>t.s<=s)??T[0];return atan2(t.v,t.u)}
 const busca=async(s,lado,f)=>{for(let o=4;o<11;o+=.4)if(await f(o*lado,s))return true;return false}
 let n=0;for(let s=14;s<largo-16;s+=21,n++){const lado=n&1?1:-1;for(const d of [0,5,-5])if(n%3===0?await busca(s+d,lado,(o,s)=>ruta(en(s,o),en(s+13,o))):n%3===1?await busca(s+d,lado,(o,s)=>pareja(en(s,o),rumbo(s))):await busca(s+d,lado,async(o,s)=>{const p=en(s,o);if(!await libre(...p,.75))return false;puestos.push(p.map(r1));return true}))break}
}
const calles=[caminan.length,quietos.length,puestos.length]
// ---------- Parques, cementerio y Terminal: rutas, parejas [x,z,rumbo] y quien lleva flores ----------
const fallan=[],vueltas=[[0,0],...[1.2,2.4,3.8].flatMap(r=>[0,1,2,3,4,5].map(i=>[r*cos(i*Math.PI/3),r*sin(i*Math.PI/3)]))]
const tantea=async(f)=>{for(const [u,v] of vueltas)if(await f(u,v))return true;return false}
const {patioSur}=await import('../dist/bosaOrienteTerminal.js'),pa=(p,q)=>[-8174.8-.9303*p+.3669*q,14077.2+.3669*p+.9303*q]
for(const [a,b] of [[[-7762,14404],[-7742,14430]],[[-7756,14409],[-7737,14436]],[[-7748,14400],[-7760,14432]],[[-7726,14442],[-7714,14462]],[[-7711,14431],[-7697,14450]],[[-7690,14422],[-7676,14440]],[[-7776,14391],[-7764,14385]],[[-7664,14357],[-7645,14358]],
 [[-7790,13948],[-7767,13936]],[[-7745,13955],[-7737,13943]],[[-7655,13890],[-7640,13904]],[[-7668,13934],[-7654,13915]],[[-8066,13806],[-8072,13798]],[[-8058,13814],[-8036,13809]],
 [[-7495,15771],[-7479,15777]],[[-7478,15742.5],[-7489,15752]],[[-7470,15768],[-7466,15756]],[[-7466,15690],[-7447,15697]],[[-7485,15650],[-7468,15654]],
 [[-7462,16222],[-7449,16232]],[[-7446,16196],[-7434,16187]],[[-7418,16194],[-7404,16186]],[[-7409,16166],[-7399,16174]],[[-7436,16198],[-7446,16217]],[[-9336,14286],[-9341,14299]],[pa(21,10),pa(21,30)],[pa(1.4,8),pa(1.4,24)],[pa(54,3),pa(24,3)],[pa(66,10),pa(66,34)],[pa(1.4,46),pa(1.4,30)]])if(!await tantea((u,v)=>ruta([a[0]+u,a[1]+v],[b[0]+u,b[1]+v])))fallan.push(['ruta',a,b])
for(const [x,z,g] of [[-7769,14398,.5],[-7747,14447.5,.4],[-7727,14436,1],[-7704,14442,1.1],[-7693,14415,.4],[-7669,14361,.3],[-7781,13940,.2],[-7752,13938,.4],[-7748,13911,1.3],[-7707,13937,.5],[-7631,13908,.8],[-8069,13803,.3],[-7734.5,13978,.4],
 [-7491,15766,.9],[-7484,15768,.2],[-7472,15773,.8],[-7487,15747,.7],[-7462,15762,.4],[-7452,15680.5,.3],[-7434,16179,.7],[-7422,16172,.5],[-7401,16192,1],[-7466,16217.5,.6],[-7452,16201,.4],[-7440,16227,.7],[-7391,16180,.9],
 [...pa(1.5,22),1.2],[...pa(1.5,38),1.2],[...pa(1.5,50),1.2],[...pa(56.5,12),1.2],[...pa(1.5,14),1.2],[...pa(1.5,30),1.2],[...pa(64,6),.3],[...pa(65,20),.9],[...pa(50,26),.4],[...pa(24,48),.6]])if(!await tantea((u,v)=>pareja([x+u,z+v],g)))fallan.push(['pareja',x,z])
for(const [x,z,X,Z] of [[-7760,14008.2,-7762,14014],[-7731,13996,-7726,13992],[-7768.5,14011.4,-7772,14016],[-7743,13985.5,-7748,13960],[-7643,13911,-7633,13908]])if(!await tantea(async(u,v)=>await libre(x+u,z+v,.35)&&cabe(x,z)&&flores.push([r1(x+u),r1(z+v),X,Z]))) fallan.push(['flor',x,z])
for(const [x,z] of [[-7500,15770.5],[-7466,15771],[-7470.5,16222],[-7413,16161.5],[-7398,16199],[-7770,14384],[-7745,14452]])if(!await tantea(async(u,v)=>await libre(x+u,z+v,.6)&&puestos.push([r1(x+u),r1(z+v)])))fallan.push(['puesto',x,z])
const j=JSON.stringify
await writeFile(new URL('bosaOrienteGente.js',dist),`// Gente y puestos de las calles comerciales, los parques, el cementerio y el Terminal del oriente de Bosa. Los reparte
// source/bosaOriente_gente.mjs y los mueve vendedores.js, con su tope de personas a la vez. Todos son adultos. En metros del juego.
const modelos=['mujer05','hombre17','oficina06','mujer14','hombre07','mujer07','oficinaf04','hombre20']
// Personas por cuadra, como mucho.
export const TOPE=${TOPE}
// Van y vuelven: [x, z, X, Z].
const caminan=${j(caminan)}
// Quietos en (x,z) mirando hacia (X,Z): parejas que conversan.
const quietos=${j(quietos)}
// Visitantes del cementerio con su ramo.
const conFlores=${j(flores)}
export const genteOriente=[...caminan.map((r,i)=>({x:r[0],z:r[1],a:0,modelo:modelos[i%8],ruta:r})),...quietos.map(([x,z,X,Z],i)=>({x,z,a:Math.atan2(X-x,Z-z),modelo:modelos[(i*3+1)%8]})),
 ...conFlores.map(([x,z,X,Z],i)=>({x,z,a:Math.atan2(X-x,Z-z),modelo:modelos[(i*5+2)%8],gesto:'lleva',ramo:true}))]
/** Puestos de tinto, fruta y dulces: vendedores.js los acomoda en el andén más cercano. */
export const puestosOriente=${j(puestos)}.map(([x,z])=>({x,z,cat:'comercial'}))
`)
console.log('calles',calles,'total',caminan.length,quietos.length,puestos.length,flores.length,'no cupieron',j(fallan));console.log(lleva);process.exit(0)
