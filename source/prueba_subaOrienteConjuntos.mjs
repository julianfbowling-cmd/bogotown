// Conjuntos del oriente de Suba: rejas y porterías chocan y no pisan la calzada ni una casa, las calles internas y las bahías quedan
// libres de casas, los carros caben, a cada conjunto se entra por su portón y sus casas llevan un solo acabado y una sola cubierta.
// Y nada de lo que choca en los módulos del oriente de Suba tapa el paso a TransMilenio, a un puente peatonal ni a una parada del SITP.
//   node source/prueba_subaOrienteConjuntos.mjs        VER=1 muestra el peso por celda
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
globalThis.createImageBitmap??=async()=>({width:2048,height:2048,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const {preparar}=await import('./prueba_carga.mjs'),{cargar,limpiar,construirSector}=await preparar(false)
try{
 const [T,B,V,{barrios},{altura,cargarPagina},{dentro,aSegmento}]=await Promise.all(['three.module.min','subaOrienteConjuntos','subaOrienteVivienda','casasBarrios','relieve','subaPiezas'].map(cargar)),D=await cargar('subaOrienteConjuntosDatos')
 const dist=new URL('../dist/',import.meta.url),en=(await readFile(new URL('sedes.js',dist),'utf8')).match(/enCeldas\('([^']+)'\),\(\)=>import\('\.\/subaOrienteConjuntos\.js'\)/)?.[1].split(' ')??[]
 assert.deepEqual([...en].sort(),B.celdasConjuntos,'celdas de subaOrienteConjuntos en sedes.js')
 const materiales=new Set(['solid','glass','road','paving','pavers','ladrilloFoto','concretoFoto','cerca','carpinteria-media','pielPopular-media','pielPopular']),vias=[],casas=[],muros=[],peso={},propios=[]
 for(const id of B.celdasConjuntos){
  const [i,j]=id.split('_').map(Number);await cargarPagina(i*256,j*256-115).catch(()=>{});for(const a of [-110,110])for(const b of [-110,110])await cargarPagina(i*256+a,j*256-115+b).catch(()=>{})
  await B.prepararCelda(id)
  const d=JSON.parse(gunzipSync(await readFile(new URL('ciudad/urbana/'+id+'.bin',dist))));for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);for(const a of d[3]){a[0]/=10;a[1]/=10}
  for(const v of d[0])for(let k=1;k<v[3].length;k++)vias.push([v[3][k-1],v[3][k],v[0]/100,v[2]])
  for(const p of d[1]){casas.push(p[3]);if(V.conjuntoDe(p[0]))propios.push(p)}
  B.arboladoOnce(id,d);const n0=JSON.stringify(d);B.arboladoOnce(id,d);assert.equal(JSON.stringify(d),n0,'idempotente '+id)
  B.murosInstitucionales(id,(x,z,w,h,a)=>{assert.ok([x,z,w,h,a].every(Number.isFinite),'choque sin medida en '+id);muros.push({x,z,w,h,a})})
  for(const n of [0,1,2]){let c=0;const punto=p=>assert.ok(p.every(Number.isFinite)&&p[1]>-4&&p[1]<9,`${id} nivel ${n}: ${p}`),b={face(m,p){assert.ok(materiales.has(m),m);assert.ok(p.length===3||p.length===4);p.forEach(punto);c+=p.length-2},rod(m,k,p,q){punto(p);punto(q);c+=10},box(m,k,x,y,z){punto([x,y,z]);c+=12}}
   for(const _ of B.dibujar(b,{id},n,d,altura,T,{cerca:{},'pielPopular-media':{},'carpinteria-media':{}}));(peso[id]??=[])[n]=c}
 }
 const aVia=(x,z)=>vias.reduce((m,[a,b,w,s])=>/servicio/.test(s)||x<Math.min(a[0],b[0])-9||x>Math.max(a[0],b[0])+9||z<Math.min(a[1],b[1])-9||z>Math.max(a[1],b[1])+9?m:Math.min(m,aSegmento(x,z,a,b)-w),99),malos=new Set()
 const caja=casas.map(r=>[Math.min(...r.map(p=>p[0])),Math.max(...r.map(p=>p[0])),Math.min(...r.map(p=>p[1])),Math.max(...r.map(p=>p[1]))]),enCasa=(x,z)=>casas.some((r,i)=>x>caja[i][0]&&x<caja[i][1]&&z>caja[i][2]&&z<caja[i][3]&&dentro(r,x,z))
 for(const m of muros)for(const t of [-.48,-.2,0,.2,.48]){const x=m.x+Math.cos(m.a)*m.w*t,z=m.z+Math.sin(m.a)*m.w*t;if(aVia(x,z)<.3)malos.add('reja en la calzada '+x.toFixed(1)+','+z.toFixed(1));if(m.w!==3&&enCasa(x,z))malos.add('reja dentro de una casa '+x.toFixed(1)+','+z.toFixed(1))}
 for(const [x,z] of D.carros){if(enCasa(x,z))malos.add('carro dentro de una casa '+x+','+z);for(const m of muros){const u=Math.cos(m.a),v=Math.sin(m.a),s=(x-m.x)*u+(z-m.z)*v,t=(z-m.z)*u-(x-m.x)*v;if(Math.abs(s)<m.w/2+.8&&Math.abs(t)<m.h/2+.8)malos.add('carro contra la reja '+x+','+z)}}
 assert.deepEqual([...malos],[],'invade')
 // El portón se cruza: de dos metros afuera a dos adentro, por el centro.
 for(const id in D.porterias)for(const [e,x,z,u,v] of D.porterias[id])for(const o of [-2,-1,0,1,2])for(const m of muros){const X=x-v*o,Z=z+u*o,c=Math.cos(m.a),q=Math.sin(m.a),s=(X-m.x)*c+(Z-m.z)*q,t=(Z-m.z)*c-(X-m.x)*q;assert.ok(Math.abs(s)>m.w/2+.6||Math.abs(t)>m.h/2+.6,'portón tapado '+[id,e,x,z]+' por '+JSON.stringify(m))}
 // Por donde camina la gente: caminos de TransMilenio en el andén o la cebra, llegadas de los puentes peatonales y paradas del SITP.
 const {caminosTM}=await import('../dist/caminosTM.js'),{estacionesTM}=await import('../dist/pisoTM.js'),{datosPasarelas}=await import('../dist/pasarelasDatos.js'),{Batch}=await cargar('render'),mias=new Set(B.celdasConjuntos),pasos=[],paradas=[],choques=[...muros],cel=(x,z)=>Math.floor((x+128)/256)+'_'+Math.floor((z+243)/256)
 for(const n of ['subaOrienteSitios','subaCerros']){const m=await cargar(n);for(const id of m.celdasSitios??m.celdasCerros){mias.add(id);m.murosInstitucionales(id,(x,z,w,h,a)=>choques.push({x,z,w,h,a}))}}
 for(const e of estacionesTM)for(const [,ramas] of caminosTM[e.id]??[])for(const [,,q] of ramas)for(let i=3;i<q.length;i+=3)if((q[i-1]&3)>1)pasos.push([e.nombre,[e.x+q[i-3]/10,e.z+q[i-2]/10],[e.x+q[i]/10,e.z+q[i+1]/10],.5])
 for(const [n,,,piezas] of datosPasarelas)for(const [,ancho,p] of piezas)for(let i=1;i<p.length;i++){const [a,b]=[p[i-1],p[i]],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;if(Math.min(a[2],b[2])>2.2)continue
  // Al pie, tres metros más para poder salir.
  const f=(q,o)=>[q[0]+(q[0]-o[0])/L*3,q[1]+(q[1]-o[1])/L*3];pasos.push([n,i===1&&a[2]<.6?f(a,b):a,i===p.length-1&&b[2]<.6?f(b,a):b,ancho/2])}
 const {face}=Batch.prototype;Batch.prototype.face=function(m,p,...q){if(/Sitp/.test(m)){const x=p.reduce((t,a)=>t+a[0]/p.length,0),z=p.reduce((t,a)=>t+a[2]/p.length,0);if(!paradas.some(a=>Math.hypot(a[0]-x,a[1]-z)<6))paradas.push([x,z])}return face.call(this,m,p,...q)}
 for(const id of B.celdasConjuntos)await construirSector(id,2,undefined,undefined,Object.assign(()=>{},{despejar(){}}))
 Batch.prototype.face=face
 const tapados=new Set();let revisados=0
 for(const [n,a,b,r] of [...pasos,...paradas.map(p=>['parada del SITP',p,p,1.2])]){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.max(1,Math.ceil(L/.4));let mio=false
  for(let i=0;i<=k;i++){const x=a[0]+(b[0]-a[0])*i/k,z=a[1]+(b[1]-a[1])*i/k;if(!mias.has(cel(x,z)))continue;mio=true;for(const m of choques){if(Math.abs(m.x-x)>40||Math.abs(m.z-z)>40)continue;const c=Math.cos(m.a),q=Math.sin(m.a),s=Math.max(0,Math.abs((x-m.x)*c+(z-m.z)*q)-m.w/2),t=Math.max(0,Math.abs((z-m.z)*c-(x-m.x)*q)-m.h/2);if(Math.hypot(s,t)<r)tapados.add(n+' en '+x.toFixed(1)+','+z.toFixed(1))}}
  if(mio)revisados++}
 assert.ok(revisados>40&&paradas.length>5,'no se revisó casi ningún paso: '+revisados);assert.deepEqual([...tapados],[],'paso tapado')
 // Un acabado por conjunto.
 assert.ok(propios.length>400,'pocas casas de conjunto: '+propios.length)
 for(const p of propios){const q={alto:['panete','#c00'],techo:'terraza',tipo:'obra',comercio:1};V.vestirConjunto(q,{pisos:p[1],lote:120,predio:p});assert.ok(q.techo!=='terraza'&&!q.comercio&&q.alto===q.bajo,'casa de barrio en un conjunto '+p[0])}
 for(const k of ['laderaNorte','conjuntos','conjuntosPopular','conjuntosBavaria','mediaAlta'])assert.ok(V.conVivienda(barrios[k]).vestir,k+' sin vestir')
 for(const id in peso)assert.ok(peso[id][2]<16000&&peso[id][0]===0,id+' pesa '+peso[id])
 if(process.env.VER)console.table(peso)
 console.log(`Conjuntos del oriente de Suba: ${propios.length} casas, ${muros.length} choques, ${D.carros.length} carros, ${revisados} pasos de gente libres en ${B.celdasConjuntos.length} celdas`)
}finally{limpiar?.()}
process.exit(0)
