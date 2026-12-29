// Cima donde se apoya el Monumento al Silencio: página mdt/3_8 del relieve.
//   node source/monumentoSilencio/relieve.mjs [--medir]     y luego node source/versionar_celdas.mjs
// Los nodos cada 8 m y el suavizado del juego dejaban la cima en punta: el suelo caía 1,4 m bajo una esquina de la
// losa, que en la realidad está a ras del prado. Aquí se vuelve una mesa del tamaño de la losa y el resto del cerro
// queda igual desde BORDE metros. También la explanada del tanque El Silencio, que el suavizado volvía una lomita de 3 m.
// Repetirlo no cambia nada: la entrada es la lista de nodos originales.
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {CENTRO,EJE_L,EJE_R,LOSA,SUELO,PATIO,explanada,dentro,enTanque,LARGO,FONDO,TECHO} from '../../dist/monumentoSilencioDatos.js'
const {abs,max,min,hypot,round}=Math,W=103,BORDE=22
const archivo=new URL('../../dist/ciudad/mdt/3_8.bin',import.meta.url),lista=new URL('nodos.json',import.meta.url)
const X=i=>(i-51+288)*8,Z=j=>(j-51+768)*8-115
const crudo=gunzipSync(readFileSync(archivo)),d=new Int16Array(crudo.buffer.slice(crudo.byteOffset,crudo.byteOffset+crudo.length)),a=new Int32Array(W*W)
for(let j=0;j<W;j++){let s=0;for(let i=0;i<W;i++){const k=j*W+i;s+=d[k];a[k]=s+(j?a[k-W]:0)}}
// Distancia a la losa, en planta.
const lejos=(x,z)=>{const u=x-CENTRO[0],v=z-CENTRO[1],l=abs(u*EJE_L[0]+v*EJE_L[1])-LOSA[0]/2,r=abs(u*EJE_R[0]+v*EJE_R[1])-LOSA[1]/2;return hypot(max(0,l),max(0,r))+min(0,max(l,r))}
const alBorde=(p,x,z)=>Math.min(...p.map((a,i)=>{const b=p[(i+1)%p.length],u=b[0]-a[0],w=b[1]-a[1],t=max(0,min(1,((x-a[0])*u+(z-a[1])*w)/(u*u+w*w)));return hypot(x-a[0]-u*t,z-a[1]-w*t)}))
const alPatio=(x,z)=>dentro(explanada,x,z)?0:alBorde(explanada,x,z),caja=[[1,3],[LARGO-1,3],[LARGO-1,FONDO],[1,FONDO]].map(q=>enTanque(...q)),bajoTecho=(x,z)=>dentro(caja,x,z)
const tocados=[];for(let j=2;j<W-2;j++)for(let i=2;i<W-2;i++)if(lejos(X(i),Z(j))<BORDE||alPatio(X(i),Z(j))<11||bajoTecho(X(i),Z(j)))tocados.push(j*W+i)
let original;try{original=JSON.parse(readFileSync(lista))}catch{original=tocados.map(k=>[k,a[k]]);writeFileSync(lista,JSON.stringify(original))}
const antes=Float64Array.from(a,v=>v/40);for(const [k,v] of original)antes[k]=v/40
const mezcla=(a,b,c,d,t)=>(a+4*b+c+t*(3*(c-a)+t*(3*(a-2*b+c)+t*(-a+3*b-3*c+d))))/6
const cota=(m,x,z)=>{const u=x/8+51-288,v=(z+115)/8+51-768,i=u|0,j=v|0,t=u-i,f=k=>mezcla(m[k-1],m[k],m[k+1],m[k+2],t),k=j*W+i;return mezcla(f(k-W),f(k),f(k+W),f(k+2*W),v-j)}
const suave=t=>{t=max(0,min(1,t));return t*t*(3-2*t)}
const meta=(x,z)=>{const e=suave((lejos(x,z)-1)/(BORDE-5)),f=suave(alPatio(x,z)/8),h=SUELO*(1-e)+cota(antes,x,z)*e;return bajoTecho(x,z)?min(TECHO-1.2,h):PATIO*(1-f)+h*f}
// Mínimos cuadrados sobre una malla de 2 m: bajo la losa pesa más, y cada nodo reparte según el suavizado.
const base=t=>[(1-t)**3/6,(4-6*t*t+3*t**3)/6,(1+3*t+3*t*t-3*t**3)/6,t**3/6],indice=new Map(tocados.map((k,i)=>[k,i])),puntos=[]
for(let x=CENTRO[0]-32;x<=CENTRO[0]+136;x+=2)for(let z=CENTRO[1]-72;z<=CENTRO[1]+84;z+=2){
 const u=x/8+51-288,v=(z+115)/8+51-768,i=u|0,j=v|0,U=base(u-i),V=base(v-j),pesos=[]
 for(let q=0;q<4;q++)for(let p=0;p<4;p++){const n=indice.get((j-1+q)*W+i-1+p);if(n!==undefined)pesos.push([n,U[p]*V[q]])}
 if(pesos.length)puntos.push({pesos,falta:meta(x,z)-cota(antes,x,z),w:lejos(x,z)<.6?6:bajoTecho(x,z)?.3:alPatio(x,z)<.1?3:1})
}
const m=antes.slice(),D=new Float64Array(tocados.length)
for(let v=0;v<6000;v++){const g=new Float64Array(D.length);for(const {pesos,falta,w} of puntos){let e=falta;for(const [n,p] of pesos)e-=D[n]*p;for(const [n,p] of pesos)g[n]+=w*e*p}for(let n=0;n<D.length;n++)D[n]+=.02*g[n]}
tocados.forEach((k,i)=>{m[k]+=D[i]})
for(const k of tocados)a[k]=round(m[k]*40)
const s=new Int16Array(W*W),g=(i,j)=>i<0||j<0?0:a[j*W+i];for(let j=0;j<W;j++)for(let i=0;i<W;i++)s[j*W+i]=g(i,j)-g(i-1,j)-g(i,j-1)+g(i-1,j-1)
const nuevo=Buffer.from(s.buffer),final=Float64Array.from(a,v=>v/40)
if(!nuevo.equals(crudo)&&!process.argv.includes('--medir'))writeFileSync(archivo,gzipSync(nuevo,{level:9}))
let bajo=[9,-9],luego=[9,-9],fuera=0,pend=0
for(let x=CENTRO[0]-30;x<CENTRO[0]+30;x+=.5)for(let z=CENTRO[1]-30;z<CENTRO[1]+30;z+=.5){const q=lejos(x,z),h=cota(final,x,z);if(q<=0){const y=cota(antes,x,z)-SUELO;bajo=[min(bajo[0],y),max(bajo[1],y)];luego=[min(luego[0],h-SUELO),max(luego[1],h-SUELO)]}else pend=max(pend,hypot(cota(final,x+.5,z)-h,cota(final,x,z+.5)-h)/.5);if(q>BORDE+13&&alPatio(x,z)>28)fuera=max(fuera,abs(h-cota(antes,x,z)))}
const patio=[9,-9],patio0=[9,-9];let bajoCubierta=0;for(let x=2285;x<2400;x+=1)for(let z=6025;z<6150;z+=1){const h=cota(final,x,z);if(bajoTecho(x,z))bajoCubierta=max(bajoCubierta,h);else if(alPatio(x,z)===0){const o=cota(antes,x,z)-PATIO;patio0[0]=min(patio0[0],o);patio0[1]=max(patio0[1],o);patio[0]=min(patio[0],h-PATIO);patio[1]=max(patio[1],h-PATIO)}}
console.log(`explanada, respecto a ${PATIO}: antes ${patio0.map(v=>v.toFixed(2))} m, ahora ${patio.map(v=>v.toFixed(2))} m · suelo más alto bajo el tanque ${bajoCubierta.toFixed(2)}`)
console.log(`nodos ${tocados.length} · bajo la losa, respecto a ${SUELO}: antes ${bajo.map(v=>v.toFixed(2))} m, ahora ${luego.map(v=>v.toFixed(2))} m · pendiente mayor alrededor ${pend.toFixed(2)} · cambio lejos ${fuera.toFixed(2)} m`)
