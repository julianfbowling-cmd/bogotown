// ¿A qué altura está el piso que de verdad se ve? Arma la cuadra con el constructor del juego y busca, bajo cada punto, la cara
// horizontal más alta que no pase de `tope` metros sobre los pies. Lo usan comercio.mjs, para no parar gente en un escalón, y
// prueba_bolivarComercio.mjs, para que nadie quede enterrado.
const K=2,de=(x,z)=>Math.floor((x+128)/256)+'_'+Math.floor((z+243)/256)
/** puntos: [x, z, cota de los pies o función que la da ya con el relieve cargado, sólo pisos]. Devuelve por punto [metros que el piso le
 *  queda por encima de los pies, material]. Con `sólo pisos` no cuentan toldos, cornisas ni umbrales de las casas. */
const PISO=/^(paving|pavers|old|cement|grass|road)$/
export async function sobreLosPies({construirSector,mats},puntos,tope=1.9){
 const sale=puntos.map(()=>[-Infinity,'']),celdas=new Map()
 for(const [i,[x,z]] of puntos.entries()){const id=de(x,z);(celdas.get(id)??celdas.set(id,[]).get(id)).push(i)}
 for(const [id,l] of celdas){
  const g=await construirSector(id,2).catch(e=>{if(e.code!=='ENOENT')throw e});if(!g)continue // hay andenes que se salen a una celda vacía
  const nombre=new Map(Object.entries(mats).map(([k,m])=>[m,k])),C=new Map(l.map(i=>[Math.floor(puntos[i][0]/K)*1e5+Math.floor(puntos[i][1]/K),[]]))
  ;(g.g??g).traverse(o=>{
   if(!o.geometry?.index)return
   const p=o.geometry.attributes.position.array,I=o.geometry.index.array,m=nombre.get(o.material)??o.material?.name??'?',piso=PISO.test(m)
   for(let i=0;i<I.length;i+=3){
    const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,ax=p[a],ay=p[a+1],az=p[a+2],bx=p[b],by=p[b+1],bz=p[b+2],dx=p[c],dy=p[c+1],dz=p[c+2]
    const y=(bz-az)*(dx-ax)-(bx-ax)*(dz-az);if(y<=0)continue
    const x=(by-ay)*(dz-az)-(bz-az)*(dy-ay),z=(bx-ax)*(dy-ay)-(by-ay)*(dx-ax)
    if(y<.75*Math.hypot(x,y,z))continue
    let t=null;for(let u=Math.floor(Math.min(ax,bx,dx)/K);u<=Math.floor(Math.max(ax,bx,dx)/K);u++)for(let v=Math.floor(Math.min(az,bz,dz)/K);v<=Math.floor(Math.max(az,bz,dz)/K);v++)C.get(u*1e5+v)?.push(t??=[[ax,ay,az],[bx,by,bz],[dx,dy,dz],m,piso])
   }
  })
  for(const i of l){
   const [x,z,cota,pisos]=puntos[i],pie=typeof cota==='function'?cota(x,z):cota
   for(const [A,B,D,m,piso] of C.get(Math.floor(x/K)*1e5+Math.floor(z/K))){
    if(pisos&&!piso)continue
    const q=(B[2]-D[2])*(A[0]-D[0])+(D[0]-B[0])*(A[2]-D[2]);if(Math.abs(q)<1e-6)continue
    const e=((B[2]-D[2])*(x-D[0])+(D[0]-B[0])*(z-D[2]))/q,f=((D[2]-A[2])*(x-D[0])+(A[0]-D[0])*(z-D[2]))/q;if(e<0||f<0||e+f>1)continue
    const h=e*A[1]+f*B[1]+(1-e-f)*D[1]-pie;if(h<tope&&h>sale[i][0])sale[i]=[h,m]
   }
  }
 }
 return sale
}
/** Puntos que pisa cada persona: donde está o, si camina, cada medio metro de su ruta. */
export const pasos=q=>{if(!q.ruta)return [[q.x,q.z]];const [a,b,c,d]=q.ruta,n=Math.ceil(Math.hypot(c-a,d-b)/.5);return Array.from({length:n+1},(_,i)=>[a+(c-a)*i/n,b+(d-b)*i/n])}
