// Calles comerciales del oriente de Bosa: oficios variados sin repetir entre vecinos, tableros por encima de la cabeza, vitrinas que
// van con su aviso, y gente, puestos y buses en su sitio.
//   node source/prueba_bosaOrienteComercio.mjs        VER=1 muestra el resumen por calle
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
globalThis.createImageBitmap??=async()=>({width:2048,height:2048,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const {preparar}=await import('./prueba_carga.mjs'),{cargar,limpiar}=await preparar(false)
try{
 const [T,casas,{celdasCasas},{piezas},C,G,M]=await Promise.all(['three.module.min','casasPopulares','casasIndice','casasPiezas','bosaOrienteComercio','bosaOrienteGente','bosaOriente'].map(cargar))
 const base=new URL('../dist/',import.meta.url),datos={},celda=(x,z)=>Math.floor((x+128)/256)+'_'+Math.floor((z+243)/256),celdas=new Set(),plano=()=>0
 const leer=async id=>datos[id]??=await readFile(new URL('ciudad/urbana/'+id+'.bin',base)).then(b=>{const d=JSON.parse(gunzipSync(b));for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);for(const z of d[2])z[1]=z[1].map(q=>[q[0]/10,q[1]/10]);for(const a of d[3]){a[0]/=10;a[1]/=10}return d},()=>null)
 for(const k in C.ejesComercio)for(const l of C.ejesComercio[k])for(let i=1;i<l.length;i++)for(let t=0;t<=1;t+=.1)celdas.add(celda(l[i-1][0]+(l[i][0]-l[i-1][0])*t,l[i-1][1]+(l[i][1]-l[i-1][1])*t))
 // Lo que dibuja cada cuadra: de cerca, de lejos y ninguna cara con las coordenadas inventadas de las piezas propias.
 const cuenta={},fila=[],propias=new Set(Object.keys(piezas).filter(k=>k.startsWith('or_')).map(k=>piezas[k][0].toFixed(4)+(1-piezas[k][1]).toFixed(4)));let n=0
 for(const id of celdas){
  if(!['bosa','laderaSur','ladera'].includes(celdasCasas.get(id)?.[1]))continue
  const d=await leer(id);await casas.prepararCelda(id);const caras=[0,0,0]
  for(const nivel of [0,1,2]){const b={face(m,p,c,uv){caras[nivel]++;assert.ok(p.every(q=>q.every(Number.isFinite)),'punto roto en '+id);if(m==='carpinteria')assert.ok(!propias.has(uv[4].toFixed(4)+uv[7].toFixed(4)),'pieza sin cambiar en '+id+' '+uv)},box(){},rod(){}};for(const _ of casas.dibujar(b,{id},nivel,{0:d[0],1:d[1],3:[]},plano,T,{carpinteria:{},pielPopular:{}}));}
  assert.ok(caras[1]<caras[2]*.6,'la versión media de '+id+' pesa casi lo mismo')
  for(const p of d[1]){const q={B:{}};C.vestirComercio(q,{r:()=>.3,predio:p});if(!q.calle_estancia)continue;n++;const o=q.comercio?q.oficio_estancia:'casa';fila.push([q.calle_estancia+q.puesto_estancia[1],q.puesto_estancia[0],o]);(cuenta[q.calle_estancia]??={})[o]=(cuenta[q.calle_estancia][o]??0)+1}
 }
 for(const k in C.ejesComercio){assert.ok(cuenta[k],'sin casas en '+k);const m=Object.values(cuenta[k]).reduce((a,b)=>a+b,0);assert.ok(m>25&&Object.keys(cuenta[k]).length>=6,'pocos oficios en '+k);assert.ok((cuenta[k].casa??0)<m*.35,'casi todo es casa en '+k)}
 fila.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:a[1]-b[1]);const iguales=fila.filter((f,i)=>i&&f[2]!=='casa'&&f[0]===fila[i-1][0]&&f[2]===fila[i-1][2]).length
 assert.ok(iguales<fila.length*.15,'vecinos con el mismo oficio: '+iguales+' de '+fila.length)
 // Cada oficio, solo: tablero en su sitio y, en la misma casa, la vitrina de ese oficio delante del local común.
 const espera={tienda:'ca_estantes',ferreteria:'ca_ferreteria',taller:'ca_taller',asadero:'ca_asadero',variedades:'t8',carnes:'ca_carnes',moda:'t1',calzado:'gr_calzado',celulares:'t6',panaderia:'t2',drogueria:'t3',peluqueria:'t4',papeleria:'t5',fruver:'t7',restaurante:'t9'}
 for(const k in C.callesComercio){const [a,b]=C.ejesComercio[k][0],l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=(b[0]-a[0])/l,v=(b[1]-a[1])/l
  for(const [id,oficio] of C.callesComercio[k].rubros.split(' ').entries()){const visto=[],local=[],lote={face:(m,p,c,uv)=>(!local.abre?visto.push(...p):local.push([m,p,uv]))},x=a[0]+u*(l/2-3),z=a[1]+v*(l/2-3)
   const c={q:{calle_estancia:k,oficio_estancia:oficio,turno_estancia:id*3,comercio:1,tipo:'panete',B:{}},n:2,L:6,vuelo:.5,principal:true,pisos:3,x,z,u,v,id:id+1,piso:0,altura:plano,poner(){},lejos:.02,andenEn:plano,col:c=>({c,multiplyScalar(){return this}}),b:lote,P:(s,y,o=0)=>[s,y,o],cara:(m,c,a,e,y,h,o=0)=>visto.push([a,y,o],[e,h,o])}
   C.frenteComercio(c);assert.ok(visto.every(([s,y,o])=>s>-.01&&s<6.01&&y<5.7&&(o<1?y>1.8:y>1.85&&o<1.6)),'tablero fuera de su sitio en '+k+' '+oficio)
   C.instalar(c);local.abre=true;const [ua,ug,ue,uk]=piezas['or_'+oficio],Q=(s,y)=>[x+u*s,y,z+v*s];lote.face('carpinteria',[Q(1,.16),Q(1,2.4),Q(3.7,2.4),Q(3.7,.16)],0xffffff,[ue,1-ug,ue,1-uk,ua,1-uk,ua,1-ug])
   assert.ok(local.length,'sin vitrina: '+oficio);const pieza=espera[oficio]
   if(pieza){const de=piezas[pieza]?[piezas[pieza]]:[piezas[pieza+'0'],piezas[pieza+'1']];assert.ok(local.some(([m,,q])=>q&&de.some(([pa,pg])=>Math.abs(q[4]-pa)<1e-6&&Math.abs(q[7]-1+pg)<1e-6)),'la vitrina de '+oficio+' no es '+pieza)}else assert.ok(local.length>14,'vitrina vacía: '+oficio)
   for(const [,p] of local)for(const q of p){const s=(q[0]-x)*u+(q[2]-z)*v,o=(q[0]-x)*v-(q[2]-z)*u;assert.ok(s>.95&&s<3.75&&q[1]>.15&&q[1]<2.45&&o>-.01&&o<.2,'vitrina fuera del local: '+oficio)}}}
 const area=q=>q.reduce((s,[a,b],i)=>{const [c,e]=q[(i+1)%q.length];return s+a*e-b*c},0)
 for(const o of Object.values(C.oficios))for(const w of o.t)for(const q of C.palabra(w).trazos)assert.ok(area(q)>0,'trazo al revés en '+w)
 // Gente y puestos: ni en la calzada ni dentro de un predio, adultos, y con tope por cuadra.
 const dentro=(r,x,z)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,e]=r[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)s=!s}return s}
 const seg=(x,z,a,b)=>{const u=b[0]-a[0],v=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)));return Math.hypot(x-a[0]-u*t,z-a[1]-v*t)}
 const hoy={},conSitios=async id=>hoy[id]??=await leer(id).then(d=>{if(!d)return null;d=structuredClone(d);M.arboladoOnce(id,d);return d})
 const porCelda={},adultos=/^(mujer|hombre|oficina|oficinaf)\d+$/
 for(const g of G.genteOriente){assert.ok(adultos.test(g.modelo),'modelo '+g.modelo);const c=celda(g.x,g.z);porCelda[c]=(porCelda[c]??0)+1}
 const llena=Object.entries(porCelda).sort((a,b)=>b[1]-a[1])[0];assert.ok(llena[1]<=G.TOPE,'demasiada gente en '+llena)
 const puntos=[...G.genteOriente.flatMap(g=>g.ruta?[0,.25,.5,.75,1].map(t=>['caminante',g.ruta[0]+(g.ruta[2]-g.ruta[0])*t,g.ruta[1]+(g.ruta[3]-g.ruta[1])*t,.3]):[['persona',g.x,g.z,.3]]),...G.puestosOriente.map(q=>['puesto',q.x,q.z,.3])]
 for(const [t,x,z,m] of puntos)for(const id of new Set([celda(x,z),celda(x-15,z),celda(x+15,z),celda(x,z-15),celda(x,z+15)])){const d=await conSitios(id);if(!d)continue
  for(const v of d[0])for(let i=1;i<v[3].length;i++)assert.ok(seg(x,z,v[3][i-1],v[3][i])-v[0]/100>m,t+' en la calzada '+[x,z]+' '+v[2])
  assert.ok(!d[1].some(p=>p[0]!==2205074948&&dentro(p[3],x,z)),t+' dentro de un predio '+[x,z])}
 if(process.env.VER)console.log(cuenta,porCelda)
 console.log(`Oriente de Bosa, comercio: ${n} predios en ${Object.keys(cuenta).length} calles (${iguales} vecinos iguales), ${G.genteOriente.length} personas y ${G.puestosOriente.length} puestos; la cuadra con más gente, ${llena}`)
}finally{limpiar?.()}
process.exit(0)
