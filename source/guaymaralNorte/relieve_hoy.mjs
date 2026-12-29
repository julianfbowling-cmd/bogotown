// Cotas que tiene hoy el juego en la caja del extremo norte, para relieve.py: node source/guaymaralNorte/relieve_hoy.mjs <salida.json>
import {writeFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {leerPaginas,CIUDAD,N} from '../paginas_mdt.mjs'
const gx=-1290,gz=-1975,n=810,m=860,q=Array(n*m).fill(null)
for(const p of leerPaginas())for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=i-51+p.u*96-gx,b=j-51+p.v*96-gz;if(a>=0&&a<n&&b>=0&&b<m)q[b*n+a]=p.q[j*N+i]}
const celdas=['urbana','norte','.'].flatMap(c=>readdirSync(join(CIUDAD,c))).filter(f=>/^-?\d+_-?\d+\.bin$/.test(f)).map(f=>f.slice(0,-4))
writeFileSync(process.argv[2],JSON.stringify({caja:[gx,gz,n,m],q,celdas}))
