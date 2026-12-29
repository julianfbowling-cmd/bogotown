// Gente puesta a mano que quedaría con los pies bajo una tarima, un andén alto o un mostrador. Escribe dist/genteAltura.js:
// cuánto subir a cada quien, o -1 si está dentro de un mueble y no debe salir. Correr al mover gente o pisos (unos 2 minutos):
//   node source/gente/pies.mjs            todas las listas, en cuatro procesos
import {readFileSync,writeFileSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const R=new URL('../../',import.meta.url),src=readFileSync(new URL('dist/vendedores.js',R),'utf8')
const listas=[...src.matchAll(/^import \{([^}]*gente[^}]*)\} from '\.\/(\w+)\.js'/gm)].flatMap(m=>m[1].split(',').map(s=>s.trim().split(' as ')[0]).filter(n=>/^gente/.test(n)).map(n=>[m[2],n]))
// Las de cada zona, que vendedores.js trae al acercarse.
for(const m of readFileSync(new URL('dist/genteZonas.js',R),'utf8').matchAll(/import\('\.\/(\w+)\.js'\),'(gente\w*)'/g))listas.push([m[1],m[2]])
const [parte,de]=process.argv.slice(2).map(Number)
if(de){
 globalThis.createImageBitmap??=async()=>({width:2048,height:512,close(){}})
 globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
 const {preparar}=await import('../prueba_carga.mjs'),carga=await preparar(false),{altura}=await carga.cargar('relieve'),{sobreLosPies,pasos}=await import('../ciudadBolivar/pisoDibujado.mjs')
 const sale={}
 for(const [k,[mod,n]] of listas.entries()){
  if(k%de!==parte)continue
  const gente=(await import(new URL('dist/'+mod+'.js',R)))[n].filter(q=>!q.capa),P=gente.flatMap((q,i)=>pasos(q).map(([x,z])=>[x,z,(x,z)=>altura(x,z)+.2,false,i]))
  const r=await sobreLosPies(carga,P,1.7),suelo=gente.map(()=>[])
  r.forEach((q,i)=>suelo[P[i][4]].push(Math.max(0,q[0])))
  gente.forEach((q,i)=>{
   const alto=Math.max(...suelo[i]),bajo=Math.min(...suelo[i]);if(alto<=.1)return
   // Sobre una tarima pareja se sube; si el piso cambia a mitad de camino o es un mostrador, no sale.
   sale[q.x+','+q.z]=alto<=.75&&alto-bajo<=.12?+alto.toFixed(2):-1
  })
 }
 console.log('SALE'+JSON.stringify(sale));process.exit(0)
}
const N=4,todo={}
await Promise.all(Array.from({length:N},(_,k)=>new Promise((r,x)=>{const h=spawn(process.execPath,[fileURLToPath(import.meta.url),k,N],{stdio:['ignore','pipe','ignore']});let o='';h.stdout.on('data',d=>o+=d);h.on('close',()=>{const l=o.split('\n').find(l=>l.startsWith('SALE'));if(!l)return x(Error('la parte '+k+' no terminó'));Object.assign(todo,JSON.parse(l.slice(4)));r()})})))
const orden=Object.keys(todo).sort()
writeFileSync(new URL('dist/genteAltura.js',R),'// Lo escribe source/gente/pies.mjs: metros que sube cada persona sobre su tarima; -1, no sale.\nexport const alturaGente='+JSON.stringify(Object.fromEntries(orden.map(k=>[k,todo[k]])))+'\n')
const v=Object.values(todo);console.log('suben',v.filter(q=>q>0).length,'no salen',v.filter(q=>q<0).length)
