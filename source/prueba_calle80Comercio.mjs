// Calles comerciales de la 80: cada una tiene locales de varios oficios, la vitrina va con su aviso, cada nombre del mapa sale una
// sola vez, los vecinos no se repiten, los tableros quedan sobre la cabeza y no salen a la calzada, y de lejos pesa menos.
//   node source/prueba_calle80Comercio.mjs        VER=1 muestra el resumen por calle
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
globalThis.createImageBitmap??=async()=>({width:2048,height:2048,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const {preparar}=await import('./prueba_carga.mjs'),{cargar,limpiar}=await preparar(false)
try{
 const [T,casas,{celdasCasas},C,{piezas}]=await Promise.all(['three.module.min','casasPopulares','casasIndice','calle80Comercio','casasPiezas'].map(cargar))
 const base=new URL('../dist/',import.meta.url),celdas=new Set(),vias=[],datos={}
 for(const k in C.ejesComercio)for(const l of C.ejesComercio[k])for(let i=1;i<l.length;i++)for(let t=0;t<=1;t+=.1)celdas.add(Math.floor((l[i-1][0]+(l[i][0]-l[i-1][0])*t+128)/256)+'_'+Math.floor((l[i-1][1]+(l[i][1]-l[i-1][1])*t+243)/256))
 for(const id of celdas){const d=datos[id]=JSON.parse(gunzipSync(await readFile(new URL('ciudad/urbana/'+id+'.bin',base))));for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);for(const v of d[0])if(v[1]>0)for(let i=1;i<v[3].length;i++)vias.push([v[3][i-1],v[3][i],v[0]/100])}
 const enVia=(x,z)=>vias.some(([a,b,w])=>{const u=b[0]-a[0],v=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)));return Math.hypot(x-a[0]-u*t,z-a[1]-v*t)<w-.1})
 // Una receta de mentira que pone puerta, persiana y aviso: se ve qué hace la envoltura con cada frente.
 const cuenta={},fila=[],pisa=new Set();let frentes=0
 const pieza=C.conComercio({vestir(q){q.diseno={}},frente(c){c.poner('ob_c0',c.L/2,.2,.02,Math.min(2.7,c.L-.3),2.36);c.poner('ob_a1',c.L/2,2.5,.12,Math.min(c.L-.2,3.2),.62)}})
 for(const id of celdas){
  if(!['obAntejardin','obGranada'].includes(celdasCasas.get(id)?.[1]))continue
  for(const p of datos[id][1]){
   const ring=p[3],s=ring.reduce((t,[x,z],i)=>{const [u,v]=ring[(i+1)%ring.length];return t+x*v-z*u},0)>0?1:-1,q={tipo:'panete',alto:['panete','#fff'],bajo:['panete','#fff']};pieza.vestir(q,{predio:p,lote:120,pisos:p[1]});if(!q.calle80)continue
   const k=q.calle80[0],o=cuenta[k]??={casas:0,oficios:{}};if(!q.comercio){o.casas++;continue}
   const r=s>0?ring:[...ring].reverse()
   for(let i=0;i<r.length;i++){
    const [x,z]=r[i],[X,Z]=r[(i+1)%r.length],L=Math.hypot(X-x,Z-z);if(L<2.4)continue
    const u=(X-x)/L,v=(Z-z)/L;if(!C.calleEn((x+X)/2,(z+Z)/2,v,-u))continue
    const visto=[],puesto=[],c={q,n:2,L,x,z,u,v,id:p[0],pisos:3,vuelo:0,principal:true,cotas:{ANDEN:.18,PISO1:2.7,PISO:2.5},col:h=>new T.Color(h),b:{face:(m,q)=>visto.push(...q),rod:(m,c,a,b)=>visto.push(a,b)},P:(s,y,o=0)=>[x+u*s+v*o,y,z+v*s-u*o],cara:(m,c,a,e,l,h,o=0)=>visto.push([x+u*a+v*o,l,z+v*a-u*o],[x+u*e+v*o,h,z+v*e-u*o]),poner:(...a)=>puesto.push(a)}
    pieza.frente(c);frentes++
    for(const e of puesto)assert.ok(piezas[e[0]],'pieza desconocida '+e[0])
    for(const e of visto){assert.ok(e.every(Number.isFinite)&&e[1]>-.01&&e[1]<6,'fuera de alto '+e);if(e[1]<2.1&&enVia(e[0],e[2]))pisa.add(p[0]+' '+k)}
    const aviso=puesto.find(e=>/^ca_a_/.test(e[0]))?.[0];if(aviso){o.oficios[aviso]=(o.oficios[aviso]??0)+1;fila.push([k+q.calle80[2],q.calle80[1],aviso])}
   }
  }
 }
if(process.env.VER)console.log([...pisa]);
 // Dos casas quedan a ras de la calzada en el catastro: ahí el toldo sale sobre ella. Ni una más.
 assert.ok(pisa.size<=2,'sobre la calzada: '+[...pisa])
 for(const k in C.ejesComercio){const o=cuenta[k];assert.ok(o,'sin casas en '+k);const n=Object.values(o.oficios).reduce((a,b)=>a+b,0);assert.ok(n>20,'pocos locales en '+k+': '+n);assert.ok(Object.keys(o.oficios).length>=5,'pocos oficios en '+k);assert.ok(o.casas<n*.4,'casi todo es casa en '+k)}
 fila.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:a[1]-b[1]);const iguales=fila.filter((f,i)=>i&&f[0]===fila[i-1][0]&&f[2]===fila[i-1][2]).length;assert.ok(iguales<fila.length*.2,'vecinos con el mismo oficio: '+iguales+' de '+fila.length)
 for(const [,,t,e] of C.nombresComercio){assert.ok(C.oficiosComercio[e],'oficio sin definir '+e);for(const r of C.palabra(t).trazos)assert.ok(r.reduce((s,[a,b],i)=>{const [c,g]=r[(i+1)%r.length];return s+a*g-b*c},0)>0,'trazo al revés en '+t);assert.ok(C.palabra(t).trazos.length>=t.replace(/ /g,'').length,'letras sin dibujar en '+t)}
 for(const k in C.oficiosComercio)assert.ok(C.oficiosComercio[k][0][0]==='_'||piezas[C.oficiosComercio[k][0]]||piezas[C.oficiosComercio[k][0]+'0'],'vitrina de '+k)
 // El peso real de una celda con comercio: a media distancia, bastante menos que de cerca.
 for(const id of [...celdas].filter(c=>/^-35_-1$|^-22_7$/.test(c))){await casas.prepararCelda(id);const n=[0,0,0];for(const l of [0,1,2])for(const _ of casas.dibujar({face(){n[l]++},box(){},rod(){}},{id},l,{1:datos[id][1],0:datos[id][0],3:[]},()=>0,T,{carpinteria:{},pielPopular:{}}));assert.ok(n[1]<n[2]*.6&&n[2]<60000,id+' '+n)}
 if(process.env.VER)console.log(JSON.stringify(cuenta,null,1))
 console.log(`Comercio de la 80: ${frentes} frentes en ${Object.keys(cuenta).length} calles, ${C.nombresComercio.length} nombres del mapa, ${iguales} vecinos repetidos`)
}finally{limpiar?.()}
process.exit(0)
