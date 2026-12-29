// Colegios distritales de El Tunal, San Carlos y Tunjuelito: escribe dist/tunjuelitoColegiosDatos.js.
//   node source/parqueTunal/colegios.mjs
// Plantas y pisos de Catastro; linderos de OpenStreetMap (colegios_osm.json, ODbL). Patios, canchas y color de las cubiertas,
// leídos a ojo en la aérea y anotados aquí en píxeles de un recorte de 170 m y 600 píxeles centrado en cada colegio.
import {readFileSync,writeFileSync} from 'node:fs'
import {aJuego,leerCelda} from '../parques/comun.mjs'
const {round,abs,cos,sin,PI,hypot,min,max}=Math,r1=v=>round(v*10)/10
const osm=JSON.parse(readFileSync(new URL('colegios_osm.json',import.meta.url),'utf8')).colegios
// cubiertas: [u,v,color] más cercana a cada edificio. canchas: [u,v,rumbo en grados del largo, de la derecha hacia abajo,largo,ancho,tipo].
const fichas={
 41925954:{c:[-3361,14192],muro:'#a9604a',cubiertas:[[95,200,'#34499a'],[195,138,'#3f5fa8'],[205,350,'#7fb0ae'],[310,160,'#c9d2d6'],[500,380,'#e2e2dc'],[398,278,'#3f5fa8']],patio:[[195,130],[240,115],[290,245],[385,262],[455,482],[345,522],[262,330],[228,235]],
  canchas:[[312,352,69,24,14,'gris'],[372,332,69,24,14,'gris'],[342,440,69,24,14,'gris'],[404,420,69,24,14,'gris']]},
 41925830:{c:[-3121,13945],muro:'#a5583f',cubiertas:[[105,190,'#3347b0'],[300,160,'#3a7f9a'],[250,330,'#2f78a8'],[330,480,'#2f78a8'],[405,475,'#2f78a8'],[215,68,'#3f5fa8'],[465,145,'#e4e4de']],patio:[[345,75],[405,62],[470,210],[520,372],[440,398],[372,452],[318,350],[272,255],[372,218]],
  canchas:[[384,125,70,24,14,'verde'],[526,322,66,26,14,'azul'],[395,315,69,26,15,'gris'],[452,262,69,26,15,'gris']]},
 41925924:{c:[-2760,13795],muro:'#b3674c',cubiertas:[[135,305,'#aebfd2'],[320,340,'#e2e4e4'],[405,150,'#3a5fb4'],[440,295,'#e6e6e2'],[250,455,'#dfe2e2'],[455,220,'#b9c0c4']],patio:[[150,175],[340,140],[372,240],[262,268],[252,400],[208,425],[172,250]],
  canchas:[[262,210,-12,24,14,'gris'],[332,192,-12,24,14,'gris'],[398,318,78,25,15,'verde']]},
 39800486:{c:[-2541,13476],muro:'#b87a5c',cubiertas:[[200,250,'#33424f'],[335,225,'#36485a'],[480,310,'#33424f'],[370,480,'#36485a'],[230,535,'#33424f'],[320,68,'#4a5866']],patio:[[150,385],[410,300],[445,420],[190,478]],
  canchas:[[224,420,86,30,17,'verde'],[300,392,82,30,17,'verde'],[374,370,80,30,17,'verde'],[176,132,88,30,19,'futbol']]},
 718046930:{c:[-2708,15180],muro:'#8fa0b4',cubiertas:[[165,220,'#2f4fa6'],[355,300,'#e4e5e2'],[215,350,'#2f4fa6']],patio:[[122,308],[196,252],[214,190],[300,215],[250,290],[172,375]],canchas:[[190,310,-38,20,12,'gris']]},
 41923799:{c:[-1170,15222],muro:'#c9a07a',cubiertas:[[240,350,'#d8dedb'],[330,280,'#8fb3a8'],[290,195,'#8fb3a8'],[400,240,'#9aa6a8']],patio:[[205,235],[262,192],[372,340],[318,392]],canchas:[[285,298,57,32,14,'negra']]}
}
const salida=[]
for(const o of osm){
 const f=fichas[o.id];if(!f)continue
 const A=(u,v)=>{const e=(u-300)*170/600,n=(300-v)*170/600;return [f.c[0]+.889*e-.4579*n,f.c[1]-.4579*e-.889*n]},K=o.g.map(q=>aJuego(...q));if(hypot(K[0][0]-K.at(-1)[0],K[0][1]-K.at(-1)[1])<.5)K.pop()
 const D=(x,z)=>{let s=false;for(let a=0,b=K.length-1;a<K.length;b=a++){const [p,q]=K[a],[e,g]=K[b];if((q>z)!==(g>z)&&x<(e-p)*(z-q)/(g-q)+p)s=!s}return s}
 const predios=[];for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const id=(round(f.c[0]/256)+i)+'_'+(round((f.c[1]+115)/256)+j),d=leerCelda(id);if(!d)continue
  for(const e of d[1]){const r=e[3].map(q=>[q[0]/10,q[1]/10]),m=r.reduce((s,q)=>[s[0]+q[0]/r.length,s[1]+q[1]/r.length],[0,0]);if(!D(...m))continue
   const [,,color]=f.cubiertas.map(([u,v,c])=>[hypot(A(u,v)[0]-m[0],A(u,v)[1]-m[1]),0,c]).sort((a,b)=>a[0]-b[0])[0],ar=abs(r.reduce((s,[a,b],k)=>{const [c,h]=r[(k+1)%r.length];return s+a*h-c*b},0))/2
   // Los pabellones chicos y los coliseos son de un piso; las aulas, de lo que diga Catastro hasta tres.
   predios.push([e[0],id,ar<170?1:min(3,e[1]),color])}}
 const canchas=f.canchas.map(([u,v,g,L,W,t])=>{const [x,z]=A(u,v),[X,Z]=A(u+cos(-g*PI/180)*50,v+sin(g*PI/180)*50);return [t,r1(x),r1(z),+Math.atan2(Z-z,X-x).toFixed(3),L,W]})
 salida.push({nombre:o.nombre,contorno:K.map(q=>q.map(r1)),muro:f.muro,predios,patio:f.patio.map(q=>A(...q).map(r1)),canchas})
}
writeFileSync(new URL('../../dist/tunjuelitoColegiosDatos.js',import.meta.url),'// Generado por source/parqueTunal/colegios.mjs con datos de © colaboradores de OpenStreetMap (ODbL 1.0) y Catastro. No editar a mano.\n// predios: [predio,celda,pisos,cubierta]; canchas: [tipo,x,z,giro,largo,ancho].\nexport const colegios='+JSON.stringify(salida)+'\n')
console.log(salida.map(s=>s.nombre+' '+s.predios.length).join(' | '))
