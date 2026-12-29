// Las rayas de las canchas no se cortan de lejos: node source/prueba_rayas.mjs
import assert from 'node:assert/strict'
import * as T from '../dist/three.module.min.js'
import {materialRaya,raya} from '../dist/rayas.js'
import {canchas} from '../dist/canchasDatos.js'
import {pintarCanchas} from '../dist/canchas.js'
const arriba=p=>{const [A,B,C]=p;return (B[2]-A[2])*(C[0]-A[0])-(B[0]-A[0])*(C[2]-A[2])>0}
for(let g=0;g<16;g++){
 const caras=[];raya({raya:(...q)=>caras.push(q)},[10,-4],[10+5*Math.cos(g),-4+5*Math.sin(g)],.2,0xffffff,(x,z)=>[x,.2,z])
 const [[p,,uv]]=caras;assert.ok(arriba(p),'la raya mira hacia abajo con rumbo '+g)
 // Cada vértice menos su `uv` cae en el eje.
 p.forEach(([x,,z],k)=>{const a=x-uv[2*k]-10,b=z-uv[2*k+1]+4;assert.ok(Math.abs(a*Math.sin(g)-b*Math.cos(g))<1e-9);assert.ok(Math.abs(Math.hypot(uv[2*k],uv[2*k+1])-.1)<1e-9)})
}
// El sombreador se arma sobre trozos de three.js: si cambian de nombre, la raya volvería a cortarse sin avisar.
const m=materialRaya(T,new T.MeshPhongMaterial({vertexColors:true})),s={uniforms:{},vertexShader:T.ShaderLib.phong.vertexShader,fragmentShader:T.ShaderLib.phong.fragmentShader}
m.onBeforeCompile(s);assert.ok(m.transparent&&!m.depthWrite&&s.uniforms.pixelRaya)
for(const t of ['pixelRaya/max(visto','mvPosition.xyz*=1.-cercaRaya'])assert.ok(s.vertexShader.includes(t),t)
assert.ok(s.fragmentShader.includes('diffuseColor.a*=cubreRaya'))
m.onBeforeRender({getRenderTarget:()=>({height:720})},null,new T.PerspectiveCamera(50,16/9,.1,1000));assert.ok(Math.abs(s.uniforms.pixelRaya.value-2*Math.tan(25*Math.PI/180)/720)<1e-9)
let n=0;for(const id of Object.keys(canchas).slice(0,40)){
 const [i,j]=id.split('_').map(Number),zonas=canchas[id].map(([x,z])=>[4,[[x-1,z-1],[x+1,z-1],[x+1,z+1],[x-1,z+1]]]);function* nada(){}
 for(const nivel of [0,1,2])for(const _ of pintarCanchas({raya:p=>{n++;assert.ok(nivel&&arriba(p))},face:()=>assert.fail('raya sin su material')},i,j,zonas,nivel,nada));
}
assert.ok(n>500);console.log('Rayas: hacia arriba, con su eje, y',n,'tramos en cuarenta cuadras')
