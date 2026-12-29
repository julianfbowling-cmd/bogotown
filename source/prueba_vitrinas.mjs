// Un solo comercio en toda la ciudad: bajo cada palabra de tablero de la lámina se ve lo que ella dice, ningún local queda dibujado dos veces
// en el mismo vano, las celdas con comercio piden sus láminas y ninguna cadena va escrita en letra corriente.
//   node source/prueba_vitrinas.mjs        TODAS=1 recorre todas las celdas con comercio, no la muestra
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
globalThis.createImageBitmap??=async()=>({width:2048,height:2048,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const {preparar}=await import('./prueba_carga.mjs'),{cargar,limpiar}=await preparar(false)
try{
 const [T,casas,{celdasCasas},{piezas},V,{palabras},L,K]=await Promise.all(['three.module.min','casasPopulares','casasIndice','casasPiezas','narinoVitrinas','narinoLamina','cedritosLocales','kennedyCalles'].map(cargar))
 // ---------- La palabra manda ----------
 for(const [w,p] of [['UÑAS Y CEJAS','t4'],['ÓPTICA','gr_optica'],['CALZADO','gr_calzado'],['MOTOS','gr_motos'],['TALLER DE MOTOS','gr_motos'],['MOTORES',null],['REPUESTOS','ca_taller'],['PAN Y VINO','t2'],['ASADERO','ca_asadero'],['RESTAURANTE','t9'],['COLCHONES','gr_colchones'],['BAR','gr_bar'],['LICORES','gr_bar'],['CORTINAS','gr_cortinas'],['PELUQUERÍA CANINA',null],['LAVASECO',null],['CARNES','ca_carnes'],['FRUVER','t7']])
  assert.equal(V.vitrinaPara(w,3)?.replace(/^(gr_\w+?)[01]$/,'$1')??null,p,'vitrina equivocada para '+w)
 for(const w in palabras){const p=V.vitrinaPara(w,3);assert.ok(!p||piezas[p],'sin pieza '+p);assert.ok(!p||piezas['gi_'+V.dibujoPara(w)],'sin dibujo para '+w)}
 // ---------- Cuadras de verdad ----------
 // El comercio llega con la celda: traerlo todo para saber por dónde pasa.
 {const {prepararReceta}=await cargar('casasComercio');for(const c of celdasCasas.keys())await prepararReceta(c)}
 const nombre=new Map(Object.entries(piezas).map(([k,p])=>[(p[6]??'')+p.slice(0,4).map(v=>v.toFixed(4)).join(),k])),letra=new Map(Object.entries(palabras).map(([k,p])=>[p.slice(0,4).map(v=>v.toFixed(4)).join(),k]))
 const base=new URL('../dist/',import.meta.url),mats=Object.fromEntries(['','-calle','-gremios','-vitrinas'].map(k=>['carpinteria'+k,{}])),celdas=[...V.celdasComercio].filter(c=>celdasCasas.has(c))
 assert.ok(celdas.length>300,'pocas celdas con comercio: '+celdas.length)
 const abierto=/^(t\d|gr_|ca_(taller|carnes|asadero|ferreteria|estantes)$|ob_t\d)/;let locales=0,encima=0,mal=0;const ejemplos=[]
 for(const [i,id] of celdas.entries()){
  if(!process.env.TODAS&&i%7)continue
  const f=await readFile(new URL('ciudad/urbana/'+id+'.bin',base)).catch(()=>null);if(!f)continue
  const d=JSON.parse(gunzipSync(f));for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10])
  await casas.prepararCelda(id);const vitrinas=[],letreros=[]
  const b={face(m,p,c,uv){if(uv?.length!==8||!String(m).startsWith('carpinteria'))return
   const clave=[uv[4],1-uv[1],uv[0],1-uv[3]].map(v=>v.toFixed(4)).join(),k=nombre.get(m.slice(11)+clave),w=m==='carpinteria-gremios'&&letra.get(clave),[A,,C]=p,u=C[0]-A[0],v=C[2]-A[2],l=Math.hypot(u,v)||1,q={k:k??w,u:u/l,v:v/l,l,x:(A[0]+C[0])/2,z:(A[2]+C[2])/2,y:Math.min(A[1],C[1]),h:Math.abs(C[1]-A[1])}
   if(w)letreros.push(q);else if(k&&abierto.test(k)&&q.y<1.2)vitrinas.push(q)},box(){},rod(){}}
  for(const _ of casas.dibujar(b,{id},2,{0:d[0],1:d[1],2:[],3:[]},()=>0,T,mats));
  // Vitrina bajo un letrero: en su misma pared, a menos de medio local de distancia y sin otro letrero más cerca.
  const cerca=(a,q)=>{const dx=q.x-a.x,dz=q.z-a.z;return Math.abs(dx*a.v-dz*a.u)<1.3&&a.u*q.u+a.v*q.v>.99?Math.abs(dx*a.u+dz*a.v):99}
  for(const w of letreros){
   const espera=V.vitrinaPara(w.k,0);if(!espera||w.y>3.7)continue
   const s=vitrinas.map(q=>[cerca(w,q),q]).filter(([e,q])=>e<q.l*.6).sort((a,c)=>a[0]-c[0]);if(!s.length)continue
   locales++;if(!s.some(([,q])=>q.k.replace(/^(gr_\w+)[01]$/,'$1')===espera.replace(/[01]$/,'').replace(/^(t|gr_\w*|ca_\w*)$/,'$1')||q.k===espera)){mal++;if(ejemplos.length<6)ejemplos.push(w.k+' con '+s[0][1].k+' en '+id+' '+w.x.toFixed(1)+','+w.z.toFixed(1))}
  }
  for(const [n,a] of vitrinas.entries())for(const q of vitrinas.slice(n+1))if(cerca(a,q)<Math.min(a.l,q.l)*.4&&a.k!=='t0'&&q.k!=='t0'&&Math.abs(a.y-q.y)<.6)encima++
 }
 assert.ok(locales>250,'pocos letreros con su vitrina: '+locales);assert.ok(mal<=locales*.02,`vitrinas que no van con su letrero: ${mal} de ${locales} · ${ejemplos.join(' · ')}`);assert.ok(encima<=locales*.02,'locales dibujados dos veces: '+encima+' de '+locales)
 // ---------- Marcas ----------
 // Lo que se escribe en trazos: ni en Cedritos ni en Kennedy queda el nombre de una cadena.
 const cadena=/\b(KFC|OMA|JUAN VALDEZ|TOSTAO|FRISBY|SUBWAY|PRESTO|MC ?DONALD.?S|EL CORRAL|CREPES|DOMINO.?S|KOKORIKO|OXXO|D1|ARA|EXITO|CARULLA|OLIMPICA|SURTIMAX|SURTITODO|JUSTO Y BUENO|LA REBAJA|CRUZ VERDE|FARMATODO|LOCATEL|COLSUBSIDIO|CAFAM|BANCOLOMBIA|DAVIVIENDA|BBVA|AV VILLAS|BANCO (DE BOGOTA|POPULAR|CAJA SOCIAL|PICHINCHA|AGRARIO)|COLPATRIA|SERVIENTREGA|EFECTY|CLARO|MOVISTAR|TIGO|PANAMERICANA|BOSI|KOAJ|TOTTO|NIKE|ADIDAS|LILI PINK|PAT PRIMO|SEVEN SEVEN|SMART ?FIT|BODYTECH)\b/i,plano=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 const escritas=new Set();await L.prepararLogos()
 for(const m of ['colinaCedritosDatos','cedritosComercioDatos'])for(const [,,,,l] of Object.values((await cargar(m)).locales))for(const [,aviso] of l)if(aviso)escritas.add(L.seEscribe(aviso))
 for(const [,,n] of K.conNombre)if(!n.marca)escritas.add(n);for(const [l] of Object.values(K.oficios))for(const t of l)escritas.add(t)
 for(const m of ['calle80Comercio','fontibonCallesDatos'].map(cargar))for(const v of Object.values(await m))if(Array.isArray(v))for(const q of v)if(Array.isArray(q))for(const t of q)if(typeof t==='string')escritas.add(t)
 for(const t of escritas)if(t)assert.ok(!cadena.test(plano(t)),'cadena escrita en letra corriente: '+t)
 console.log(`Vitrinas: ${celdas.length} celdas con comercio, ${locales} letreros mirados (${mal} con otra vitrina, ${encima} locales repetidos), ${escritas.size} letreros en trazos sin cadenas`)
}finally{limpiar?.()}
process.exit(0)
