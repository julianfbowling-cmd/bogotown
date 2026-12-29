// Filas de mausoleos del Cementerio Central: llena con ellas lo que dejan libre los senderos, la elipse, las galerías y la capilla.
// Los senderos y contornos se midieron sobre la imagen aérea y las huellas de Catastro. Escribe dist/santafeCementerioDatos.js.
//   node source/santafe/cementerio.mjs
import {writeFileSync} from 'node:fs'
const {hypot,round,min,max,floor}=Math
const dentro=(g,x,z)=>{let s=false;for(let i=0,j=g.length-1;i<g.length;j=i++){const [a,c]=g[i],[e,h]=g[j];if((c>z)!==(h>z)&&x<(e-a)*(z-c)/(h-c)+a)s=!s}return s}
const aLinea=(x,z,l)=>{let m=1e9;for(let i=1;i<l.length;i++){const [a,b]=l[i-1],u=l[i][0]-a,v=l[i][1]-b,t=max(0,min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));m=min(m,hypot(x-a-u*t,z-b-v*t))}return m}
const cerrar=p=>[...p,p[0]]
// Contorno del globo A: la Calle 26, la calle de los columbarios, la Carrera 22 y el lindero del Británico.
export const lindero=[[787,6941],[917.6,7008.8],[915,7018.8],[943,7033],[947,7027.6],[1073.9,7088.4],[1049.6,7161.7],[1008,7149],[951,7301],[799.5,7224.5],[674,7159],[665.5,7151.5],[711.5,7067.5]]
export const elipse=[[944.4,7039],[948.2,7048.2],[954.2,7056.6],[958.6,7064.8],[961.6,7074.3],[963.5,7083.2],[963.9,7091.7],[963.1,7101.5],[960.3,7113.6],[955.7,7127.5],[947.5,7143.2],[934.8,7161.3],[922.7,7173.3],[911.2,7179.8],[897.6,7183.6],[882.6,7184.8],[870.4,7183],[857.7,7178.7],[846.5,7172],[830.9,7155.8],[823.4,7142.8],[819.2,7118.3],[820.7,7102.3],[827.7,7076.9],[836,7061.2],[846.4,7048],[856.6,7038.6],[866.7,7032],[881.1,7026.5],[900.4,7024.2],[913.8,7025.8]]
// Galerías rectas: eje y ancho del techo. Capilla: eje desde la puerta y ancho.
export const galerias=[[[741.3,7084.8],[819.8,6973.8],13],[[683,7155],[737,7091],10],[[954,7294],[1004,7156],9]]
export const capilla=[[866,7143],[849,7173],12]
export const senderos=[[[684,7157.5],[801,7219],6],[[801,7219],[948,7293],6],[[738,7088],[789,7117],5],[[724,7112],[769.4,7144.4],[812.7,7169.3],[848,7186],[885.7,7210.4],[958.7,7250.5],[966,7256],5],[[789,7117],[819,7134],5],[[753,7140],[782,7121],3.5],[[768,7204],[812,7169],3.5],[[822.9,7229.3],[848,7186],4.5],[[799,7268],[822.9,7229.3],4],[[930,7178],[972,7208],4],[[961,7134],[999,7139],4],[[748.7,7090.9],[823.3,7052.5],3.5],[[832,6978],[881,7027],4.5],[[794,6994],[862,7030],3.5],[[928,7176],[915,7230],3.5],[[885,7186],[880,7212],3.5],[[964,7090],[1062,7106],3.5],[[925,7232],[990,7250],3.5]]
const cierra=cerrar(lindero),C=[891,7105]
const interior=elipse.map(p=>{const l=hypot(C[0]-p[0],C[1]-p[1]);return [p[0]+(C[0]-p[0])/l*14,p[1]+(C[1]-p[1])/l*14]})
const filas=[],r1=v=>round(v*10)/10
function llenar(o,u,paso,libre,semi,largo){
 const v=[-u[1],u[0]]
 for(let j=-semi;j<=semi;j+=paso){let ini=null
  for(let i=-semi;i<=semi+1;i+=1){const x=o[0]+u[0]*i+v[0]*j,z=o[1]+u[1]*i+v[1]*j,ok=i<=semi&&libre(x,z,j)&&libre(x+v[0]*1.3,z+v[1]*1.3,j)&&libre(x-v[0]*1.3,z-v[1]*1.3,j)
   if(ok)ini??=i
   if(ini!==null&&(!ok||i-ini>=largo)){const L=i-ini;if(L>=4){const m=(ini+i)/2-.6;filas.push([r1(o[0]+u[0]*m+v[0]*j),r1(o[1]+u[1]*m+v[1]*j),r1(L-1.2)])}ini=null}
  }
 }
}
// Afuera, las filas siguen a las galerías; adentro, a la avenida que va de la portada a la capilla.
const g=[.577,-.817],avenida=[[929,7033],[857,7158]],e=[-.499,.867]
llenar([860,7110],g,5.6,(x,z)=>dentro(lindero,x,z)&&aLinea(x,z,cierra)>4&&!dentro(elipse,x,z)&&aLinea(x,z,cerrar(elipse))>5.5&&senderos.every(s=>aLinea(x,z,s.slice(0,-1))>s.at(-1)/2+.8)&&galerias.every(q=>aLinea(x,z,q.slice(0,2))>q[2]/2+2.2)&&!(x>905&&x<955&&z<7045),240,19)
const afuera=filas.length
llenar(C,e,5.4,(x,z)=>dentro(interior,x,z)&&aLinea(x,z,avenida)>5.4&&aLinea(x,z,[[840,7078],[946,7132]])>2.6&&aLinea(x,z,[capilla[0],capilla[1]])>9&&hypot(x-895,z-7092)>7,90,17)
const J=o=>JSON.stringify(o)
writeFileSync(new URL('../../dist/santafeCementerioDatos.js',import.meta.url),`// Lo escribe source/santafe/cementerio.mjs. Filas de mausoleos: centro y largo; las primeras \`afuera\` siguen el rumbo g, las demás e.
export const lindero=${J(lindero)}
export const elipse=${J(elipse)}
export const galerias=${J(galerias)}
export const capilla=${J(capilla)}
export const senderos=${J(senderos)}
export const rumbos=${J([g,e])},afuera=${afuera}
export const filas=${J(filas)}
`);console.log(filas.length,'filas',afuera,'afuera',round(filas.reduce((s,f)=>s+f[2],0)),'m')
