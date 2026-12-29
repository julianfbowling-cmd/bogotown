// Separadores de la Carrera 78K y la Calle 26 Sur, que salían en concreto al ras de la calzada: en la calle son prado con árboles.
// Mide el espacio entre las dos calzadas en los datos de cada celda y lo escribe en dist/kennedyParquesDatos.js. Va después de ajustar.mjs.
//   node source/kennedy/separadores.mjs
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
const D=new URL('../../dist/',import.meta.url),f=new URL('kennedyParquesDatos.js',D),{hypot,abs,min,max}=Math
const AVENIDAS=['Carrera 78K','Calle 26 Sur'],CELDAS=[];for(let i=-29;i<=-24;i++)for(let j=37;j<=44;j++)CELDAS.push(i+'_'+j)
const S=[],verdes=[]
for(const c of CELDAS){
 const d=JSON.parse(gunzipSync(readFileSync(new URL('ciudad/urbana/'+c+'.bin',D))))
 for(const v of d[0])for(let k=1;k<v[3].length;k++){const a=v[3][k-1].map(q=>q/10),b=v[3][k].map(q=>q/10),l=hypot(b[0]-a[0],b[1]-a[1]);if(l>.3)S.push({a,b,l,u:(b[0]-a[0])/l,v:(b[1]-a[1])/l,w:v[0]/100,n:v[2],uno:v[1]>=1&&v[4]})}
 for(const z of d[2])if(z[0]<=2&&z[1].length>2&&z[2]!=='mapa')verdes.push(z[1].map(q=>q.map(t=>t/10)))
}
const en=(x,z,r)=>{let d=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i][1]>z)!==(r[j][1]>z)&&x<(r[j][0]-r[i][0])*(z-r[i][1])/(r[j][1]-r[i][1])+r[i][0])d=!d;return d}
const a=(x,z,s)=>{const t=max(0,min(s.l,(x-s.a[0])*s.u+(z-s.a[1])*s.v));return hypot(x-s.a[0]-s.u*t,z-s.a[1]-s.v*t)}
const puntos=[]
for(const s of S)if(s.uno&&AVENIDAS.includes(s.n)&&(s.n==='Calle 26 Sur'?s.u>0:s.v>0))for(let t=1;t<s.l;t+=3){ // un solo sentido: el otro da los mismos puntos
 const x=s.a[0]+s.u*t,z=s.a[1]+s.v*t,nx=s.v,nz=-s.u;let g=99
 for(const q of S){if(!q.uno||q.u*s.u+q.v*s.v>-.8)continue;const den=nx*q.v-nz*q.u,k=((q.a[0]-x)*q.v-(q.a[1]-z)*q.u)/den,r=(x+nx*k-q.a[0])*q.u+(z+nz*k-q.a[1])*q.v;if(k>2&&k<30&&r>-.6&&r<q.l+.6)g=min(g,k-s.w-q.w)}
 if(g<2||g>9)continue
 const X=x+nx*(s.w+g/2),Z=z+nz*(s.w+g/2)
 if(verdes.some(r=>en(X,Z,r))||Math.floor((X+128)/256)===-28&&Z<9741)continue // al norte de ahí sigue otra zona
 // Las bocacalles y retornos lo cortan.
 if(S.some(q=>abs(q.u*s.u+q.v*s.v)<.94&&a(X,Z,q)<q.w+2.4)||S.some(q=>a(X,Z,q)<q.w+.55))continue
 puntos.push({x:X,z:Z,h:min(...S.map(q=>a(X,Z,q)-q.w))-.4,o:X*s.u+Z*s.v,n:s.n})
}
const cadenas=[];puntos.sort((p,q)=>p.n<q.n?-1:p.n>q.n?1:p.o-q.o)
for(const p of puntos){const c=cadenas.at(-1),q=c?.at(-1);if(q&&hypot(p.x-q.x,p.z-q.z)<1.2)continue;if(q&&hypot(p.x-q.x,p.z-q.z)<5.4)c.push(p);else cadenas.push([p])}
const l=cadenas.filter(c=>c.length>3).map(c=>c.map(p=>[p.x,p.z,p.h].map(v=>+v.toFixed(2))))
let t=readFileSync(f,'utf8').replace(/export const separadores=.*\n/,'');writeFileSync(f,t+'export const separadores='+JSON.stringify(l)+'\n')
const celdas=new Set(l.flat().map(([x,z])=>Math.floor((x+128)/256)+'_'+Math.floor((z+243)/256)))
console.log(l.length+' tramos,',l.reduce((s,c)=>s+hypot(c.at(-1)[0]-c[0][0],c.at(-1)[1]-c[0][1]),0).toFixed(0)+' m, celdas',[...celdas].join(' '))
