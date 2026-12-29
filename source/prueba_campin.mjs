// node source/prueba_campin.mjs
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {dibujar,sustituye,murosInstitucionales} from '../dist/campin.js'
import {altura,cargarPagina} from '../dist/relieve.js'
import * as T from '../dist/three.module.min.js'
const {Ray,Vector3}=T

const carpeta=new URL('../dist/',import.meta.url)
const leer=path=>readFile(new URL(path,carpeta))
const fetchAnterior=globalThis.fetch
const recintos=[
 {id:'-3_17',predio:2217469445,x:-870.5,z:4335.7,radio:135,alto:40},
 {id:'-4_16',predio:2217100806,x:-1016.3,z:3998.7,radio:79,alto:28}
]
const materiales=new Set(['brick','cement','glass','grass','paint','pavers','paving','solid','steel','calMonserrate','difusorVirrey'])
const informes=[]
function puntosCaras(aristas){
 return new Set(aristas.map(p=>p.map(x=>x.toFixed(3)).join(',')))
}
function areaVertical([a,b,c]){
 return (b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])
}
try{
 globalThis.fetch=async path=>new Response(await leer(path))
 for(const [j,{id,predio,x,z,radio,alto}] of recintos.entries()){
  await cargarPagina(x,z)
  assert(altura(x,z)>0,'MDT ausente')
  const datos=JSON.parse(gunzipSync(await leer(`ciudad/urbana/${id}.bin`)))
  const ids=datos[1].map(r=>r[0])
  assert(ids.includes(predio))
  const lod=[]
  for(const n of [0,1,2]){
   assert.deepEqual(ids.filter(k=>sustituye(k,id,n)),[predio])
   assert(!sustituye(predio,recintos[1-j].id,n))
   let elementos=0,altoMedido=-Infinity,pasos=0,maximo=0,antes=0
   let cojines=0,pantalla=0,puertas=0,campo=0,lineas=0,luces=0,plaza=0,escalones=0,perfiles=0
   const pisoTecho=new Set(),intrados=[]
   let tapas=0
   function medir(p){
    assert(p.every(Number.isFinite),'Vértice no finito')
    assert(Math.hypot(p[0]-x,p[2]-z)<radio,'Vértice fuera del conjunto')
    const h=p[1]+altura(p[0],p[2])-altura(x,z)
    assert(h>-5&&h<43,'Cota fuera del conjunto: '+h)
    altoMedido=Math.max(altoMedido,h)
    return h
   }
   function validar(m,color){
    assert(materiales.has(m),m)
    assert(typeof color==='number'||/^#[0-9a-f]{6}$/i.test(color),color)
    elementos++
   }
   const lote={
    face(m,p,c,uv,normales){
     validar(m,c)
     assert(p.length===3||p.length===4)
     assert.equal(puntosCaras(p).size,p.length,'Vértices coincidentes')
     assert(uv.length===p.length*2&&uv.every(Number.isFinite))
     const h=p.map(medir)
     if(m==='glass')puertas++
     if(m==='paving'&&p.every(v=>v[1]>=.16&&v[1]<=.23))plaza++
     if(j===0&&m==='grass'&&p.every(v=>Math.hypot(v[0]-x,v[2]-z)<75)){
      assert(areaVertical(p)>0)
      assert(p.every(v=>v[1]>.15&&v[1]<1.2),'El césped no va pegado al terreno')
      campo++
     }
     if(j===0&&m==='solid'&&c==='#e4e8df'&&p.every(v=>v[1]>.2&&v[1]<1.2)&&Math.abs(areaVertical(p))>.01){
      assert(areaVertical(p)>0,'Una línea queda del revés')
      lineas++
     }
     if(j===0&&c==='#c7a341')escalones++
     if(j===0&&c==='#99968a')tapas++
     if(j===0&&c==='#928e84'){
      const puntos=p.map(([vx,vy,vz])=>new Vector3(vx,vy+altura(vx,vz),vz))
      const [a,b,d]=puntos
      const normal=b.clone().sub(a).cross(d.clone().sub(a))
      assert(normal.y<0,'El intradós apunta al cielo')
      intrados.push(puntos)
     }
     if(j===0&&c==='#f3eee0')luces++
     if(j===1&&c==='#303841')pantalla++
     if(j===1&&m==='calMonserrate'&&normales){cojines++;assert(normales.length===p.length&&normales.every(v=>Math.abs(Math.hypot(...v)-1)<.001),'Cojín sin sus normales')}
     if(j===1&&m==='steel'&&areaVertical(p)>0&&h.every(y=>y>24))for(const y of h)pisoTecho.add(y.toFixed(3))
    },
    rod(m,c,a,b,r,s,caras){
     validar(m,c);medir(a);medir(b)
     assert(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])>.003)
     assert(r>0&&s>0&&caras>=3)
     if(m==='steel')perfiles++
    }
   }
   for(const _ of dibujar(lote,{id},n,datos,altura,T)){
    pasos++;maximo=Math.max(maximo,elementos-antes);antes=elementos
   }
   assert(pasos>20&&maximo<500&&elementos>250,JSON.stringify({id,n,elementos,pasos,maximo}))
   assert(altoMedido>=alto&&altoMedido<43)
   assert(puertas>0&&plaza>=10,`${id} LOD ${n}: puertas ${puertas}, plaza ${plaza}`)
   if(j===0){
    assert(campo>=(n?20:2),'falta prado: '+campo)
    assert((n===0||lineas>=50)&&luces>=70&&perfiles>=32)
    if(n===2)assert.equal(escalones,180)
    assert.equal(tapas,4)
    for(const [vx,vz] of [[-738,4265],[-1012,4392]]){
     const origen=new Vector3(vx,altura(vx,vz)+1.955,vz)
     const visibles=intrados.filter(([a,b,c])=>{
      const destino=a.clone().add(b).add(c).multiplyScalar(1/3)
      const rayo=new Ray(origen,destino.sub(origen).normalize())
      return rayo.intersectTriangle(a,b,c,true,new Vector3())
     })
     assert(visibles.length>=4,'El concreto desaparece desde una de las plazas')
    }
   }else{
    assert.equal(pantalla,14)
    assert(pisoTecho.size>=5,'Faltan los anillos de la bóveda')
    if(n===2)assert.equal(cojines,50*7*4,'Siete hileras de cincuenta cojines')
   }
   lod.push({n,elementos,pasos,maximo,alto:+altoMedido.toFixed(2)})
  }
  assert(lod[0].elementos<lod[1].elementos&&lod[1].elementos<lod[2].elementos)
  informes.push({id,predio,lod})
 }
 assert.deepEqual([...dibujar(null,{id:'-4_17'},2)],[])
 // Se entra a pie: de la plazoleta al centro del campo, por las puertas y las bocas; por la gradería no se pasa.
 {
  const muros=[];for(const id of ['-3_17','-4_17','-3_18','-4_18'])murosInstitucionales(id,(x,z,w,f,a)=>muros.push([x,z,w/2,f/2,Math.cos(a),Math.sin(a)]))
  const choca=(x,z,r=.35)=>muros.some(([a,b,w,f,c,s])=>{const u=(x-a)*c+(z-b)*s,v=(z-b)*c-(x-a)*s;return Math.abs(u)<w+r&&Math.abs(v)<f+r})
  const llega=tapadas=>{const visto=new Set(['0,0']),cola=[[0,0]];while(cola.length){const [i,j]=cola.pop(),x=-870.5+i*.5,z=4335.7+j*.5;if(Math.hypot(i,j)>264)return true;for(const [e,f] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=(i+e)+','+(j+f);if(!visto.has(k)&&!choca(x+e*.5,z+f*.5)&&!tapadas?.(i+e,j+f)){visto.add(k);cola.push([i+e,j+f])}}}return false}
  assert(llega(),'nadie puede entrar al estadio')
  assert(choca(-870.5+45*Math.cos(-.417),4335.7+45*Math.sin(-.417)),'la gradería no detiene')
 }
 console.log(JSON.stringify(informes,null,2))
}finally{
 globalThis.fetch=fetchAnterior
}
