// Pueblo de Usaquén, sus calles comerciales y las parroquias: todo se dibuja en los tres niveles, la calle queda libre, cada
// negocio tiene vitrina y aviso, nadie se sienta en la calzada ni dentro de una casa, y lo que se ve es lo que choca.
//   node source/prueba_usaquen.mjs        VER=1 muestra el resumen
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
globalThis.createImageBitmap??=async()=>({width:2048,height:2048,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const {preparar}=await import('./prueba_carga.mjs'),{cargar,limpiar}=await preparar(false)
const {hypot,min,max,floor,abs,cos,sin}=Math
try{
 const [T,C,D,P,S,Q,Z,R,render,K,V,VD,G]=await Promise.all(['three.module.min','usaquenCasas','usaquenCasasDatos','usaquenPlaza','usaquenSitios','usaquenPlano','usaquenTerrazas','relieve','render','usaquenCerro','usaquenCalles','usaquenCallesDatos','usaquenGente'].map(cargar))
 const base=new URL('../dist/ciudad/',import.meta.url),datos={},idDe=(x,z)=>floor((x+128)/256)+'_'+floor((z+243)/256)
 const traer=async id=>{if(datos[id]!==undefined)return datos[id];const f=['urbana/','norte/',''].map(c=>new URL(c+id+'.bin',base)).find(f=>existsSync(f));if(!f)return datos[id]=null
  const d=JSON.parse(gunzipSync(await readFile(f)));for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);for(const z of d[2])z[1]=z[1].map(q=>[q[0]/10,q[1]/10]);for(const a of d[3]){a[0]/=10;a[1]/=10}return datos[id]=d}
 const celdas=[...new Set([...Object.keys(D.casas),...K.celdasCerro,...V.celdasCalles,...S.celdasSitios.filter(c=>S.sitios.some(s=>(s.celdas??[s.celda]).includes(c)))])]
 for(const c of [...celdas,'6_-11'])await traer(c)
 for(const c of [...celdas,'6_-11']){const [i,j]=c.split('_').map(Number);await Promise.all([-1,0,1].flatMap(a=>[-1,0,1].map(b=>R.cargarPagina(i*256+a*150,j*256-115+b*150).catch(()=>{}))))}
 const vias=Object.values(datos).filter(Boolean).flatMap(d=>d[0].flatMap(v=>v[3].slice(1).map((q,i)=>[v[3][i],q,v[0]/100])))
 const aVia=(x,z)=>vias.reduce((m,[a,b,w])=>{const u=b[0]-a[0],v=b[1]-a[1],t=max(0,min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)));return min(m,hypot(x-a[0]-u*t,z-a[1]-v*t)-w)},99)
 const dentro=(r,x,z)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,e]=r[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)s=!s}return s}
 // ---------- Dibujo ----------
 const mats=render.mats;await C.prepararCelda();C.materiales(T,mats)
 const pesos={}
 for(const [nombre,mod] of [['casas',C],['plaza',P],['sitios',S],['cerro',K],['calles',V]])for(const c of celdas){
  const cuenta=[0,0,0]
  for(const n of [0,1,2]){
   const usa=new Set(),mira=(m,x,y,z)=>{assert.ok([x,y,z].every(Number.isFinite),nombre+' '+c+': punto sin cota');usa.add(m)
    if(y>.35&&y<2.2&&aVia(x,z)<-.42&&!(nombre==='cerro'&&m==='road'))assert.fail(nombre+' '+c+' nivel '+n+' invade la calzada en '+[x,z].map(v=>v.toFixed(1))+' a '+y.toFixed(1)+' m ('+m+')')
    assert.ok(y>-12&&y<45,nombre+' '+c+': pieza a '+y.toFixed(1)+' m del suelo')}
   const b={face(m,p){assert.ok(p.length>2&&p.length<5,nombre+': cara de '+p.length+' puntos');cuenta[n]+=p.length-2;for(const q of p)mira(m,...q)},box(m,c,x,y,z,w,h){cuenta[n]+=12;mira(m,x,y,z);assert.ok(y-h/2<14,'caja por el aire')},rod(m,c,a,e,r,R,N=6){cuenta[n]+=N*2;mira(m,...a);mira(m,...e)}}
   const d={0:datos[c][0],1:datos[c][1],2:datos[c][2],3:datos[c][3]};for(const _ of mod.dibujar(b,{id:c},n,d,R.altura,T,mats)??[]);
   for(const m of usa)assert.ok(mats[m],nombre+' pide un material que no existe: '+m)
  }
  if(!cuenta[2])continue
  if(nombre!=='cerro'&&nombre!=='calles')assert.ok(cuenta[0]<cuenta[2]*.5,nombre+' '+c+': de lejos pesa casi lo mismo '+cuenta);pesos[nombre+' '+c]=cuenta
 }
 for(const k of ['casas 5_-11','plaza 5_-11','sitios -6_-12','sitios 3_-13','sitios 3_-14','sitios 0_-8','sitios 5_-15','sitios 1_-14','sitios 1_-15','sitios 0_-10','sitios -1_-10','cerro 9_-11','cerro 9_-10','calles -5_-13','calles 0_-9'])assert.ok(pesos[k],'no se dibuja '+k)
 // ---------- Comercio ----------
 const porCalle={},vecinos=[]
 for(const c in D.casas)for(const [id,,,r,fr] of D.casas[c]){assert.ok(datos[c][1].some(p=>p[0]===id),'predio '+id+' no está en '+c)
  for(const [i,oficio,,,calle] of fr){assert.ok(i<r.length);if(oficio){(porCalle[calle]??={})[oficio]=(porCalle[calle][oficio]??0)+1;if(oficio!=='alcaldia')assert.ok(C.palabraDe[oficio],'oficio sin vitrina: '+oficio)}}
  const p=fr[0];if(p[1])vecinos.push([p[4],r[p[0]][0]/10+r[p[0]][1]/10,p[1]])}
 vecinos.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:a[1]-b[1]);const iguales=vecinos.filter((v,i)=>i&&v[0]===vecinos[i-1][0]&&v[2]===vecinos[i-1][2]).length
 assert.ok(iguales<vecinos.length*.2,'vecinos con el mismo oficio: '+iguales+' de '+vecinos.length)
 for(const k of ['Carrera 6A','Carrera 6','Calle 117','Calle 118','Calle 119','Calle 119B','Calle 109','Calle 125'])assert.ok(Object.keys(porCalle[k]??{}).length>=5,'pocos oficios en '+k)
 // ---------- La calle libre ----------
 const lotes=Object.values(datos).filter(Boolean).flatMap(d=>d[1].map(p=>p[3])),quitados=new Set([1511726664,666963707]),solidos=Object.values(datos).filter(Boolean).flatMap(d=>d[1].filter(p=>!quitados.has(p[0])).map(p=>p[3]))
 for(const [x,z] of Z.mesas){assert.ok(aVia(x,z)>1.4,'mesa sobre la calzada '+[x,z]);assert.ok(!lotes.some(r=>dentro(r,x,z)),'mesa dentro de una casa '+[x,z])}
 const gente=Q.genteUsaquen();assert.ok(gente.length>200&&gente.length<900,"gente: "+gente.length)
 for(const g of gente)for(const [x,z] of g.ruta??[[g.x,g.z]]){assert.ok(aVia(x,z)>.3,g.clase+' en la calzada '+[x,z].map(v=>v.toFixed(1)));assert.ok(!solidos.some(r=>dentro(r,x,z)),g.clase+' dentro de un edificio '+[x,z].map(v=>v.toFixed(1)))}
 for(const q of [...Q.bancas,...Q.faroles,...Q.artesanos])assert.ok(dentro(Q.plaza,q[0],q[1])&&!(q[0]>Q.cancha[0]&&q[0]<Q.cancha[1]&&q[1]>Q.cancha[2]&&q[1]<Q.cancha[3]),'mueble fuera de la plaza '+q)
 for(const g of gente.filter(g=>g.ruta))for(let i=1;i<g.ruta.length;i++)for(let t=0;t<=1;t+=.05){const x=g.ruta[i-1][0]+(g.ruta[i][0]-g.ruta[i-1][0])*t,z=g.ruta[i-1][1]+(g.ruta[i][1]-g.ruta[i-1][1])*t;for(const r of Q.jardineras)assert.ok(!dentro(r,x,z),'alguien camina sobre una jardinera en '+[x,z].map(v=>v.toFixed(1)));for(const q of [...Q.bancas,...Q.faroles,...Q.artesanos,Q.busto])assert.ok(hypot(x-q[0],z-q[1])>(q.length===2?.3:.5),'alguien tropieza con un mueble en '+[x,z].map(v=>v.toFixed(1)));for(const [s,d] of Q.carpas){const [X,Y]=Q.enLote(s,d);assert.ok(hypot(x-X,z-Y)>1.1,'alguien atraviesa una carpa en '+[x,z].map(v=>v.toFixed(1)))}}
 for(let h=0;h<=24;h+=.5){const a=Q.aforoUsaquen(h);assert.ok(a>=0&&a<=1)}
 // ---------- Choques ----------
 let cajas=0;for(const c of [...celdas,'6_-11'])for(const m of [P,S,K,V])m.murosInstitucionales(c,(x,z,w,l)=>{cajas++;assert.ok(aVia(x,z)>.2,'choque sobre la calzada '+[x,z].map(v=>v.toFixed(1)))});assert.ok(cajas>300)
 const iglesia=P.huellasCentro(430300483);assert.equal(iglesia.length,2);assert.ok(P.huellasCentro(911401794)[0].length>6);assert.equal(S.huellasCentro(59701280).length,3)
 // ---------- Marcas: con su logo en vector o sólo el oficio, nunca en letra corriente ----------
 {const {marcas}=await cargar('calle63Marcas');for(const l of Object.values(D.casas).flat())for(const [,,nombre] of l[4])if(nombre){if(nombre[0]==='#')assert.ok(marcas[nombre.slice(1)]?.length,'marca sin dibujo '+nombre);else assert.ok(!/cruz verde|colsubsidio|oxxo|hornitos|juan valdez|crepes|corral|^wok$|bogot. beer|archie|^gef$|^d1$|farmacenter|farmatodo|tostao|colanta|bancolombia|davivienda|bbva|^banco|mc ?donald|subway|kokoriko|^oma$|kfc|frisby|papa john|falabella|renault/i.test(nombre),'cadena escrita en letras: '+nombre)}}
 // ---------- Avenidas y cerro ----------
 for(const l of [VD.bancas,VD.materas,VD.bolardos,VD.setos])for(const q of l){assert.ok(aVia(q[0],q[1])>.3,'mueble en la calzada '+q);assert.ok(!solidos.some(r=>dentro(r,q[0],q[1])),'mueble dentro de un edificio '+q)}
 for(const c in VD.arboles)for(const a of VD.arboles[c])assert.ok(aVia(a[0],a[1])>.3&&!solidos.some(r=>dentro(r,a[0],a[1])),'árbol mal sembrado '+a)
 for(const g of G.genteUsaquen15)for(let t=0;t<=1;t+=g.ruta?.1:2){const [x,z]=g.ruta?[g.ruta[0]+(g.ruta[2]-g.ruta[0])*t,g.ruta[1]+(g.ruta[3]-g.ruta[1])*t]:[g.x,g.z];assert.ok(aVia(x,z)>.3,'peatón en la calzada '+[x,z]);assert.ok(!solidos.some(r=>dentro(r,x,z)),'peatón dentro de un edificio '+[x,z])}
 // Se sube a pie sin trepar: pendiente a lo largo, cadena unida, y ningún tronco en el camino ni en el mirador.
 const unido=(a,b)=>hypot(a[0]-b[0],a[1]-b[1])<6;let subida=0
 for(const [i,{p,piso}] of K.sendas.entries()){for(let j=4;j<p.length;j++){const s=abs(R.altura(p[j][0],p[j][1])-R.altura(p[j-4][0],p[j-4][1]))/hypot(p[j][0]-p[j-4][0],p[j][1]-p[j-4][1]);subida=max(subida,s);assert.ok(s<(piso==='tierra'?.5:.36),'pendiente de '+s.toFixed(2)+' en '+p[j].slice(0,2).map(v=>v.toFixed(0)))}if(i)assert.ok(K.sendas.slice(0,i).some(q=>q.p.some(a=>unido(a,p[0]))),'camino suelto '+i)}
 for(const c of K.celdasCerro){const d=await traer(c);d[2]=d[2].map(z=>[...z]);K.arboladoOnce(c,d);assert.ok(d[3].length<300,'demasiados árboles en '+c);for(const [x,z] of d[3])assert.ok(K.alCamino(x,z)>.9&&hypot(x-K.mir[0],z-K.mir[1])>5,'árbol en el camino '+[x,z])}
 assert.ok(R.altura(...K.mir)-R.altura(1790,-2927)>140,'el mirador no está arriba')
 // ---------- Catastro ----------
 let torres=0;for(const c of S.celdasSitios){const d=await traer(c);if(!d)continue;S.arboladoOnce(c,d);for(const p of d[1]){if(S.corregidos.vivienda.has(p[0])){assert.equal(p[2],1);torres++}if(p[0] in S.corregidos.bajar)assert.equal(p[1],S.corregidos.bajar[p[0]])}}
 assert.equal(torres,S.corregidos.vivienda.size,'torres corregidas')
 if(process.env.VER)console.log(porCalle,pesos)
 console.log(`Usaquén: ${Object.values(D.casas).flat().length} casas, ${vecinos.length} locales al frente, ${Z.mesas.length} mesas, ${gente.length} personas, ${torres} torres corregidas, subida de ${(subida*100).toFixed(0)} % como mucho`)
}finally{await limpiar()}
process.exit(0)
