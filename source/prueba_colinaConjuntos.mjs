// Conjuntos, agua y parques alrededor de Colina Campestre: cada bloque en su predio y mirando hacia afuera, rejas y porterías por dentro
// del andén y con paso, pisos y carros fuera de la calzada, y tope de peso por celda.
//   node source/prueba_colinaConjuntos.mjs        VER=1 muestra el peso
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
globalThis.createImageBitmap??=async()=>({width:2048,height:2048,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const {preparar}=await import('./prueba_carga.mjs'),{cargar,construirSector,mats,limpiar}=await preparar(false)
let salida=0
try{
 const [T,M,D,P,A,colina,{conjuntoDe,prepararSede}]=await Promise.all(['three.module.min','colinaConjuntos','colinaConjuntosDatos','colinaParques','colinaAgua','colina','sedes'].map(cargar)),{muebles}=await cargar('colinaParquesDatos')
 const mias=new Set(JSON.parse(await readFile(new URL('colinaConjuntos/celdas.json',import.meta.url)))),abrir=async c=>{for(const k of ['urbana/','','norte/'])try{return JSON.parse(gunzipSync(await readFile(new URL('../dist/ciudad/'+k+c+'.bin',import.meta.url))))}catch{}}
 const {hypot,max,min,floor,cos,sin}=Math,seg=(x,z,a,b)=>{const u=b[0]-a[0],v=b[1]-a[1],t=max(0,min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)));return hypot(x-a[0]-u*t,z-a[1]-v*t)}
 const dentro=(r,x,z)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i][1]>z)!==(r[j][1]>z)&&x<(r[j][0]-r[i][0])*(z-r[i][1])/(r[j][1]-r[i][1])+r[i][0])s=!s;return s}
 // Vías y casas en una malla de 32 m, para no comparar todo con todo.
 const G=32,vias=new Map(),casas=new Map(),mete=(m,a,b,v)=>{for(let i=floor(a[0]/G);i<=floor(b[0]/G);i++)for(let j=floor(a[1]/G);j<=floor(b[1]/G);j++){const k=i+'_'+j;(m.get(k)??m.set(k,[]).get(k)).push(v)}},pred={}
 const celdas=new Set([...mias].flatMap(c=>{const [i,j]=c.split('_').map(Number);return [-1,0,1].flatMap(a=>[-1,0,1].map(b=>(i+a)+'_'+(j+b)))}))
 for(const c of celdas){const d=await abrir(c);if(!d)continue
  for(const v of d[0])if(!/^(Vía|Conector)/.test(v[2])){const p=v[3].map(q=>q.map(e=>e/10));for(let k=1;k<p.length;k++){const a=p[k-1],b=p[k];mete(vias,[min(a[0],b[0])-14,min(a[1],b[1])-14],[max(a[0],b[0])+14,max(a[1],b[1])+14],[a,b,v[0]/100])}}
  for(const e of d[1]){const r=e[3].map(q=>q.map(u=>u/10)),X=r.map(q=>q[0]),Z=r.map(q=>q[1]);pred[e[0]]={c,r,e};mete(casas,[min(...X),min(...Z)],[max(...X),max(...Z)],r)}}
 const k=(x,z)=>floor(x/G)+'_'+floor(z/G),aVia=(x,z)=>(vias.get(k(x,z))??[]).reduce((m,[a,b,w])=>min(m,seg(x,z,a,b)-w),14),enCasa=(x,z)=>(casas.get(k(x,z))??[]).some(r=>dentro(r,x,z))
 // ---------- Registro ----------
 for(const [celdasDe,mod] of [[M.celdasConjuntos,M],[P.celdasParques,P],[A.celdasAgua.split?.(' ')??A.celdasAgua,A]])for(const c of celdasDe){assert.ok(mias.has(c),'celda ajena '+c);await prepararSede(c);assert.ok(conjuntoDe(c)?.some(q=>q.mod===mod),'falta en sedes.js '+c)}
 // ---------- Bloques ----------
 let bloques=0,malas=0,fachadas=0
 for(const c in D.torres)for(const id in D.torres[c]){
  const m=D.torres[c][id],q=pred[id];bloques++;assert.equal(q?.c,c,'predio en otra celda '+id);assert.ok(colina.tipos['cj_'+m[0]],'sin tipo '+m[0]);assert.ok(M.sustituye(+id,c))
  const f=M.fichaDe(+id,[+id,q.e[1],q.e[2],q.r],m);assert.equal(f[2][0][2].length/2,f[2][0][3].length,'lados de más o de menos '+id);assert.equal(f[2][0][4].length/2,f[2][0][5].length)
  assert.ok(m[1]>=1&&m[1]<=31,'pisos '+id)
  if(bloques%9===0)for(const n of [0,1,2]){
   const r=n<2?f[2][0][4]:f[2][0][2],an=r.reduce((a,v,i)=>(i%2?a.at(-1).push(v):a.push([v]),a),[]),b={box(){},rod(){},face:(w,p,_,uv)=>{
    assert.ok(p.length<5&&p.flat().every(Number.isFinite)&&uv?.every(Number.isFinite)!==false,'cara mala '+id)
    if(w!=='urbano'||uv[1]<0)return
    const [a,e,g]=p.map(v=>new T.Vector3(...v)),N=e.clone().sub(a).cross(g.clone().sub(a));if(N.length()<.05)return;N.normalize();fachadas++
    const x=(p[0][0]+p[2][0])/2,z=(p[0][2]+p[2][2])/2,en=t=>dentro(an,x+N.x*t,z+N.z*t);if(en(.1)&&!en(-.1)){malas++;if(process.env.VER)console.log('al revés',id,n,p[0],p[2])}}}
   colina.torre(b,n,+id,[f[0],{...f[1],fino:3},f[2]],()=>0,T,mats)
  }
 }
 assert.ok(bloques>=940,'faltan bloques: '+bloques);assert.ok(fachadas>1500&&!malas,malas+' fachadas al revés de '+fachadas)
 for(const id of D.casetas)assert.ok(pred[id]?.e[1]>=4,'caseta que ya era baja '+id)
 // ---------- Rejas, porterías, pisos, carros y árboles ----------
 let rejas=0,puertas=0;const todas=[]
 for(const c in D.cierres)for(const l of M.tramosDe(c)){todas.push(l);rejas++;assert.ok(colina.estilosCierre[l[0]],'cierre sin estilo '+l[0]);const [,x,z,X,Z]=l;for(const t of [0,.25,.5,.75,1]){const a=x+(X-x)*t,g=z+(Z-z)*t;assert.ok(aVia(a,g)>2.3,`reja sobre el andén ${a.toFixed(1)},${g.toFixed(1)}: ${aVia(a,g).toFixed(2)}`);assert.ok(!enCasa(a,g),`reja dentro de una casa ${a.toFixed(1)},${g.toFixed(1)}`)}}
 for(const c in D.porterias)for(const [,x,z,u,v,caseta] of D.porterias[c]){puertas++
  for(const [a,o] of [[-6,.3],[3,0],[-3,0],...(caseta?[[6.3,1.3],[6.3,3.9]]:[])])assert.ok(aVia(x+u*a-v*o,z+v*a+u*o)>2,`portería sobre la vía ${x},${z}`)
  for(const [,a,g,A2,G2] of todas)if(hypot(a-x,g-z)<80)assert.ok(seg(x,z,[a,g],[A2,G2])>2.2,'portería tapada '+x+','+z)
  // Se cruza por el centro, de metro y medio afuera a cinco adentro.
  for(const o of [-1.5,0,2,4.5])assert.ok(!enCasa(x-v*o,z+u*o),'portería contra una casa '+x+','+z)}
 assert.ok(rejas>2500&&puertas>=290,rejas+' tramos, '+puertas+' porterías')
 for(const [x,z] of D.cupos){assert.ok(aVia(x,z)>2.5,'carro en la calle '+x+','+z);assert.ok(!enCasa(x,z),'carro dentro de un edificio '+x+','+z)}
 for(const c in D.arboles)for(const [x,z] of D.arboles[c])assert.ok(aVia(x,z)>.5&&!enCasa(x,z),'árbol mal puesto '+x+','+z)
 for(const l of [D.asfaltos,D.adoquines,D.prados])for(const c in l)for(const r of M.anillos(l[c]))for(const [x,z] of r)assert.ok(aVia(x,z)>2.2,'piso sobre el andén '+x+','+z)
 for(const [t,x,z] of muebles){assert.ok(aVia(x,z)>1.5,t+' en la calle '+x+','+z);assert.ok(!enCasa(x,z),t+' dentro de una casa '+x+','+z)}
 // ---------- Paseo San Rafael, parques y separador de la 129 ----------
 const R=await cargar('colinaSanRafael'),S=await cargar('colinaSeparador'),{altura,cargarPagina}=await cargar('relieve');await cargarPagina(-3328,-3955)
 const celda={1:[pred[R.ID].e.map((v,i)=>i===3?pred[R.ID].r:v)]};let antesN=0
 for(const n of [0,1,2]){let c=0,h0=99,h1=-99;const b={box(){c++},rod(){c++},face(m,p){c++;assert.ok(p.every(q=>q.every(Number.isFinite)));for(const [x,y,z] of p){h0=min(h0,y);h1=max(h1,y);assert.ok(x>-3312&&x<-3218&&z>-4075&&z<-3980,'San Rafael fuera de su sitio '+[x,z])}}};for(const _ of R.dibujar(b,{id:R.celda},n,celda,altura,T));assert.ok(c>antesN&&h1>16&&h1<26,`San Rafael nivel ${n}: ${c} caras, alto ${h1}`);antesN=c}
 for(const [x,z] of R.plazoleta)assert.ok(aVia(x,z)>2.4,'plazoleta sobre la calzada '+x+','+z);R.murosInstitucionales(R.celda,(x,z)=>assert.ok(aVia(x,z)>3,'jardinera en la calle'))
 for(const c of S.celdasSeparador)assert.ok(conjuntoDe(c)?.some(q=>q.mod===S)||(await prepararSede(c),conjuntoDe(c)?.some(q=>q.mod===S)),'separador sin registrar '+c)
 assert.ok(S.tramos.length>15);for(const [w,...v] of S.tramos)for(let i=0;i<v.length;i+=2)assert.ok(Math.abs(aVia(v[i],v[i+1]))<.75,'separador fuera del medio '+v[i]+','+v[i+1]+' '+aVia(v[i],v[i+1]))
 for(const n of [0,1,2]){let c=0;for(const id of P.celdasParques)for(const _ of P.dibujar({box(){c++},rod(){c++},face(m,p){c++;assert.ok(p.flat().every(Number.isFinite))}},{id},n,null,()=>0,T));assert.ok(c>300,'parques vacíos a nivel '+n)}
 // ---------- Peso: lo que cargan las celdas que más cambiaron, frente a la base (27-dic-2026) ----------
 const antes=JSON.parse(await readFile(new URL('colinaConjuntos/pesoBase.json',import.meta.url)))
 for(const c in antes){const r=[];for(const n of [0,1,2]){let t=0;(await construirSector(c,n)).traverse(o=>{if(o.isMesh)t+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)});r.push(Math.round(t));assert.ok(t<=antes[c][n]*1.7+2500,`${c} se pasó del tope a nivel ${n}: ${t} de ${antes[c][n]}`)}
  if(process.env.VER)console.log(c,antes[c].join(' '),'->',r.join(' '))}
 console.log(bloques,'bloques,',rejas,'tramos de reja,',puertas,'porterías,',muebles.length,'muebles de parque')
}catch(e){console.error(e.message??e);salida=1}finally{await limpiar?.()}
process.exit(salida)
