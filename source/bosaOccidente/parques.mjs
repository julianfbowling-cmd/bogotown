// Alameda El Porvenir y parques de su recorrido: escribe dist/bosaOccidenteParquesDatos.js.
//   node source/bosaOccidente/parques.mjs        Va antes de comercio.mjs, que pone la gente.
// Trazo de la alameda, canchas y pista: OpenStreetMap (alameda.json). Plaza, circuito de bicicrós y pisos: medidos sobre la aérea, en
// un cuadro de 500 unidades con el norte arriba.
import {readFileSync,writeFileSync} from 'node:fs'
import {que,celdaDe,abrir,aTramo,medio,dentro,azar} from './lugar.mjs'
const base=new URL('../../',import.meta.url).pathname,{alameda,poligonos:P}=JSON.parse(readFileSync(base+'source/bosaOccidente/alameda.json'))
const red=v=>Math.round(v*10)/10,C=new Set(JSON.parse(readFileSync(base+'source/bosaOccidente/celdas.json')))
const cuadro=(x,z,m)=>l=>l.map(([a,b])=>{const e=(a-250)*m,n=(250-b)*m;return [red(x+.889*e-.4579*n),red(z-.889*n-.4579*e)]})
const largo=r=>Math.hypot(r[1][0]-r[0][0],r[1][1]-r[0][1])>=Math.hypot(r[2][0]-r[1][0],r[2][1]-r[1][1])?r:[...r.slice(1),r[0]],cancha=(tipo,k)=>[tipo,largo(P[k])]
const Q=cuadro(-11095,10844,.3),A=cuadro(-11237,10727,.3),R=cuadro(-11346,10651,.3),Z=cuadro(-11580,10784,.44)
// Franja de w metros sobre una línea, como polígono.
const franja=(l,w)=>{const n=l.map((p,i)=>{const a=l[Math.max(0,i-1)],b=l[Math.min(l.length-1,i+1)],h=Math.hypot(b[0]-a[0],b[1]-a[1]);return [-(b[1]-a[1])/h*w/2,(b[0]-a[0])/h*w/2]});return [...l.map((p,i)=>[p[0]+n[i][0],p[1]+n[i][1]]),...l.map((p,i)=>[p[0]-n[i][0],p[1]-n[i][1]]).reverse()].map(p=>p.map(red))}
const rojo=(r,h=.2)=>[r,'#b5654f',h,'pavers'],ladrillo='#b5654f',en=(k,...f)=>f.map(([a,b])=>{const [p,q,,s]=P[k];return [red(p[0]+(q[0]-p[0])*a+(s[0]-p[0])*b),red(p[1]+(q[1]-p[1])*a+(s[1]-p[1])*b)]})
export const parques=[
 // Pista de patinaje, gimnasios de caucho azul y paso de ladrillo.
 {id:'porvenirPista',pista:{fuera:P.w1113194519,dentro:P.w1296965531,via:4.2,c:'#3f82bd',c2:'#dcd8cd',aros:[]},
  pisos:[[R([[98,114],[172,114],[153,161],[120,161]]),'#4f8fca'],[R([[207,95],[253,94],[262,121],[198,125]]),'#4f8fca'],rojo(franja(R([[216,2],[207,50],[185,118],[152,196],[144,224],[160,262],[198,330],[224,380]]),7.6),.19),[R([[300,130],[349,110],[354,119],[306,145]]),ladrillo],[R([[148,318],[180,309],[186,319],[155,330]]),ladrillo],[R([[164,349],[194,340],[200,351],[172,362]]),ladrillo]],
  gym:R([[120,124],[140,122],[158,126],[132,143],[148,150],[222,105],[242,104],[234,116]]),bancas:R([[318,240],[318,275],[180,175],[196,308],[262,130],[300,190]]),cestas:R([[322,258],[186,165]]),postes:R([[186,232],[318,232],[255,166],[262,330]])},
 // Plaza de losas en damero, un poco hundida entre escalones de concreto, y plazoletas de ladrillo.
 {id:'porvenirPlaza',damero:{ring:A([[176,112],[300,86],[326,165],[392,248],[388,264],[242,330],[210,232],[136,140]]),lado:4.8},
  escalas:[{p:A([[128,139],[206,230],[238,342]]),lado:1},{p:A([[303,86],[330,165],[398,250]]),lado:-1}],
  pisos:[[A([[72,104],[98,78],[132,72],[142,104],[116,136],[86,130]]),ladrillo],[A([[290,350],[372,303],[386,350],[412,385],[330,422],[318,390]]),ladrillo],[A([[331,352],[356,337],[378,388],[347,399]]),'#d8d4c8']],
  bancas:A([[306,362],[384,372],[330,405],[372,320],[110,92],[128,118]]),cestas:A([[312,372],[122,84]]),postes:A([[180,150],[222,245],[310,110],[352,205],[300,290],[260,180]])},
 // Canchas múltiples, juegos sobre caucho de colores y circuito de bicicrós.
 {id:'porvenirCanchas',canchas:[cancha('asfalto','w1115310986'),cancha('asfalto','w1296965505'),cancha('asfalto','w1115310987'),cancha('asfalto','w1296965513')],
  pisos:[rojo(franja(Q([[72,2],[115,80],[150,150],[185,215],[222,300],[262,385],[314,492]]),6.4),.19),[P.w1296965500,'#b9838c'],[Q([[292,410],[484,312],[498,330],[500,418],[345,497],[332,490]]),'#c2b8a4']],
  manchas:[[312,326,3,'#8c4a52'],[330,340,2.4,'#7f95a8'],[352,318,3.4,'#7f95a8'],[372,304,2.6,'#e3dccd'],[392,292,3,'#e3dccd'],[400,310,2.6,'#6d5f86'],[425,302,2.4,'#6d5f86'],[440,286,2,'#d9b27a'],[336,365,2.6,'#d98f86']].map(([a,b,r,c])=>[...Q([[a,b]])[0],r,c]),
  juegos:Q([[312,326],[352,318],[392,292],[425,302]]).map((p,i)=>[...p,i*.9]),circuito:[Q([[360,484],[398,424]]),Q([[438,420],[476,362]])],puente:Q([[396,410],[432,428]]),lomas:[Q([[292,410],[484,312],[498,330],[500,418],[345,497],[332,490]])],
  bancas:Q([[262,215],[345,160],[290,300],[345,400],[210,120],[330,118]]),cestas:Q([[262,205],[298,300]]),postes:Q([[222,230],[340,130],[222,130],[340,232],[300,420],[470,440]])},
 {id:'zonalPorvenir',canchas:[cancha('asfalto','w374977075')],pisos:[[P.w1443962091,'#5d62a0'],[Z([[127,205],[165,190],[172,202],[133,216]]),'#bb7a5e']],
  manchas:en('w1443962091',[.3,.5],[.7,.5]).map((p,i)=>[...p,2.6,i?'#c0707c':'#d9a24c']),juegos:en('w1443962091',[.28,.5],[.72,.5]).map((p,i)=>[...p,i]),bancas:Z([[205,232],[262,232],[270,290],[200,300]]),postes:Z([[208,240],[257,240],[208,312],[257,312]])},
 {id:'miami',canchas:[cancha('azul','w242069757'),cancha('sintetica','w1354419949')],pisos:[[P.w1354419948,'#8d6f9e']],manchas:en('w1354419948',[.3,.5],[.75,.5]).map((p,i)=>[...p,2.8,i?'#d9a24c':'#5fa3b8']),juegos:en('w1354419948',[.3,.5],[.75,.5]).map((p,i)=>[...p,i])},
 {id:'islandia',canchas:[cancha('sintetica','w393043752'),...['w550938382','w550938383','w550938384','w550938385'].map(k=>cancha('asfalto',k)),...['w550938386','w550938387','w550938388'].map(k=>cancha('azul',k)),cancha('sintetica','w1354789929')]},
 {id:'pradera',canchas:[cancha('asfalto','w529052095'),cancha('asfalto','w1012571529')],pisos:[[P.w529052096,'#5b67a8'],[P.w529052094,'#5b67a8']],gym:[P.w529052096,P.w529052094].map(medio).map(p=>p.map(red))}
].map(q=>({...q,centro:medio(q.pista?.fuera??q.damero?.ring??q.canchas[0][1]).map(red)}))
// ---------- Alameda: franja de ladrillo a cada lado de la ciclorruta, con faroles, bancas y árboles donde hay campo ----------
const suelos=parques.flatMap(q=>[...(q.pisos??[]).map(p=>p[0]),...(q.canchas??[]).map(c=>c[1]),q.damero?.ring,q.pista?.fuera,...(q.lomas??[])].filter(Boolean)),pisado=(p,m=0)=>suelos.some(r=>dentro(p,r)||m&&r.some((a,i)=>aTramo(p,a,r[(i+1)%r.length])<m))
const arboles=new Map(),delCenso=p=>{const [i,j]=celdaDe(p).split('_').map(Number);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const id=(i+a)+'_'+(j+b);if(!arboles.has(id))arboles.set(id,abrir(id)?.arboles??[]);if(arboles.get(id).some(t=>Math.hypot(t[0]-p[0],t[1]-p[1])<5.2))return true}return false}
const van={fajas:[],bordes:[],faroles:[],bancas:[],arboles:[]},aparte=(l,p,r)=>l.every(q=>Math.hypot(q[0]-p[0],q[1]-p[1])>r)
const ejes=alameda.flatMap(([,p])=>p.slice(1).map((b,i)=>[p[i],b])),libreDe=(p,m,a,b)=>ejes.every(([c,e])=>c===a&&e===b||aTramo(p,c,e)>m)
for(const [id,p] of alameda){
 const palmas=id!=='w28160296'&&id!=='w1465227226';let s0=0
 for(let i=1;i<p.length;i++){
  const [a,b]=[p[i-1],p[i]],h=Math.hypot(b[0]-a[0],b[1]-a[1]);if(h<.3)continue
  const u=(b[0]-a[0])/h,v=(b[1]-a[1])/h,at=(s,d)=>[a[0]+u*s-v*d,a[1]+v*s+u*d],n=Math.max(1,Math.round(h/2))
  for(const g of [1,-1]){
   // Ladrillo de 1,2 a 3,4 m del eje y su bordillo a 3,5, en tramos de 24 m como mucho; en las curvas no se montan sobre la ciclorruta.
   for(const [l,ds,m0] of [[van.fajas,[1.35,2.4,3.3],1.12],[van.bordes,[3.52],3.4]]){
    let desde=null
    for(let k=0;k<=n;k++){
     const s=h*k/n,m=h*(k+.5)/n,sirve=k<n&&C.has(celdaDe(at(m,0)))&&ds.every(d=>{const p=at(m,g*d),q=que(p,.1);return !q.has('via')&&!q.has('anden')&&!q.has('edificio')&&!pisado(p)&&libreDe(p,m0,a,b)})
     if(sirve&&desde===null)desde=s
     if(desde!==null&&(!sirve||s-desde>21)){l.push([...at(desde,0),...at(s,0)].map(red).concat(g));desde=sirve?s:null}
    }
   }
   const campo=(d,m=.4)=>s=>{const q=que(at(s,g*d),m);return C.has(celdaDe(at(s,g*d)))&&!q.has('via')&&!q.has('anden')&&!q.has('edificio')&&!q.has('ciclorruta')&&!pisado(at(s,g*d),m)}
   const poner=(l,paso,fase,d,m,sep,f)=>{for(let s=(paso-(s0+fase)%paso)%paso;s<h;s+=paso)if(campo(d,m)(s)&&aparte(l,at(s,g*d),sep))f(at(s,g*d).map(red))}
   poner(van.faroles,34,g>0?4:21,3.75,.3,15,q=>van.faroles.push([...q,red(Math.atan2(v*1,u))]))
   poner(van.bancas,46,g>0?14:37,2.95,.3,12,q=>van.bancas.push([...q,Math.round((Math.atan2(v,u)+(g>0?Math.PI:0))*100)/100]))
   poner(van.arboles,12.5,g>0?9:3,5,2.4,9,q=>{if(!que(q,2.4).has('edificio')&&!delCenso(q)&&aparte(van.faroles,q,2.2)){const e=azar(q[0],1);van.arboles.push([...q,red(palmas&&e<.55?6+3*azar(q[1],2):4+3*azar(q[1],3)),palmas&&e<.55?6:[1,2,4][Math.floor(e*30)%3]])}})
  }
  s0+=h
 }
}
// ---------- Canal de El Recreo: cajón de concreto; el eje sale de OpenStreetMap ----------
const canales=[{p:[[-12987,12701],[-12997,12713],[-13007,12727],[-13075,12813],[-13184,12951],[-13218,12994]],w:9.6}]
const J=JSON.stringify,porCelda=(l,de=q=>q)=>{const o={};for(const q of l)(o[celdaDe(de(q))]??=[]).push(q);return o}
writeFileSync(base+'dist/bosaOccidenteParquesDatos.js',`// Generado por source/bosaOccidente/parques.mjs. Trazo de la alameda, canchas y pista: © colaboradores de OpenStreetMap (ODbL).
export const parques=[
${parques.map(q=>J(q)).join(',\n')}
]
// Alameda El Porvenir por celda. fajas y bordes: [xa,za,xb,zb,lado] sobre el eje de la ciclorruta; faroles y bancas: [x,z,rumbo]; arboles: [x,z,alto,especie].
export const alameda=${J(Object.fromEntries(Object.entries({fajas:porCelda(van.fajas,q=>[(q[0]+q[2])/2,(q[1]+q[3])/2]),bordes:porCelda(van.bordes,q=>[(q[0]+q[2])/2,(q[1]+q[3])/2]),faroles:porCelda(van.faroles),bancas:porCelda(van.bancas),arboles:porCelda(van.arboles)})))}
// Canal de El Recreo: eje y ancho de borde a borde.
export const canales=${J(canales)}
`)
console.log(parques.length,'parques;',Object.entries(van).map(([k,l])=>l.length+' '+k).join(', '),';',Math.round(van.fajas.reduce((s,q)=>s+Math.hypot(q[2]-q[0],q[3]-q[1]),0)),'m de ladrillo')
