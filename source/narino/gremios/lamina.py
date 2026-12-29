"""Pinta la lámina de los gremios de Antonio Nariño: vitrinas de calzado, telas, cueros, bares, muebles, motos y demás, y las palabras y
dibujos de los tableros. Escribe dist/casas/carpinteria-gremios.webp, su versión de celular y dist/narinoLamina.js. Todo es dibujo propio.
   uv run --with pillow python source/narino/gremios/lamina.py          Corre dibujar.mjs por dentro."""
import json,subprocess,sys,tempfile,random
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter,ImageChops
R=Path(__file__).resolve().parents[3];sys.path.insert(0,str(R/'source'))
with tempfile.TemporaryDirectory() as t:
    f=Path(t)/'g.json';print(subprocess.run(['node',str(Path(__file__).with_name('dibujar.mjs')),str(f)],check=True,capture_output=True,text=True).stdout.strip());D=json.loads(f.read_text())
S=4;ANCHO,ALTO=2048,1536;hoja=Image.new('RGBA',(ANCHO,ALTO),(0,0,0,0));piezas={};palabras={}
rgb=lambda c:tuple(int(c[i:i+2],16) for i in(1,3,5))
def uv(x,y,w,h):return [round(v,6) for v in(x/ANCHO,1-(y+h)/ALTO,(x+w)/ANCHO,1-y/ALTO)]
def poli(d,p,c,k,dx=0,dy=0):d.polygon([(x*k+dx,y*k+dy) for x,y in p],fill=c)
random.seed(7)
w,h=337,268;k=w*S/D['W'];kh=h*S/D['H']
for i,(n,caras) in enumerate(D['vitrinas']):
    im=Image.new('RGB',(w*S,h*S),(40,38,36));d=ImageDraw.Draw(im)
    # Las caras seguidas del mismo color son una sola cosa partida en abanico: primero la sombra de todas, después ellas.
    grupos=[]
    for c,p in caras:
        q=[(x*k,y*kh) for x,y in p]
        if grupos and grupos[-1][0]==c and set(p and map(tuple,p))&grupos[-1][2]:grupos[-1][1].append(q);grupos[-1][2].update(map(tuple,p))
        else:grupos.append([c,[q],set(map(tuple,p))])
    for j,(c,l,_) in enumerate(grupos):
        g=max(max(v[a] for q in l for v in q)-min(v[a] for q in l for v in q) for a in(0,1))
        if j>3 and g<w*S*.5:
            sombra=Image.new('L',im.size);e=ImageDraw.Draw(sombra)
            for q in l:e.polygon([(x+S*.9,y+S*1.2) for x,y in q],fill=120)
            im.paste((14,12,12),(0,0),sombra)
        for q in l:d.polygon(q,fill=rgb(c))
    # Luz de techo, penumbra a los lados y abajo, y un reflejo de vidrio muy leve.
    luz=Image.new('L',im.size);lp=luz.load();luz=luz.resize((w,h));lp=luz.load()
    for y in range(h):
        for x in range(w):
            a=min(x,w-1-x)/(w*.16);lp[x,y]=int(255*min(1,(1.04-.3*(y/h)**1.4)*(.8+.2*min(1,a))))
    im=im.resize((w,h),Image.LANCZOS);im=ImageChops.multiply(im,Image.merge('RGB',[luz]*3))
    r=Image.new('L',(w,h));e=ImageDraw.Draw(r);e.polygon([(w*.16,0),(w*.3,0),(w*.12,h),(-w*.02,h)],fill=16);e.polygon([(w*.34,0),(w*.38,0),(w*.2,h),(w*.16,h)],fill=12);im=Image.composite(Image.new('RGB',im.size,(235,242,246)),im,r.filter(ImageFilter.GaussianBlur(2)))
    x,y=2+(i%6)*341,2+(i//6)*271;hoja.paste(im.convert('RGBA'),(x,y));piezas['gr_'+n]=[*uv(x+1,y+1,w-2,h-2),D['W'],D['H'],'-gremios']
y0=2+271*((len(D['vitrinas'])+5)//6);T=56
for i,(n,caras) in enumerate(D['iconos']):
    im=Image.new('RGBA',(T*S,T*S),(0,0,0,0));d=ImageDraw.Draw(im);d.rounded_rectangle((0,0,T*S-1,T*S-1),T*S*.2,fill=(38,40,44,255));C=[(232,194,74),(244,241,232),(38,40,44),(239,228,207),(184,67,60)]
    for t,p in caras:d.polygon([((.14+.72*x)*T*S,(.86-.72*y)*T*S) for x,y in p],fill=C[t]+(255,))
    x=2+i*(T+4);assert x+T<ANCHO;a=im.getchannel('A');hoja.paste(im.resize((T,T),Image.LANCZOS),(x,y0));piezas['gi_'+n]=[*uv(x,y0,T,T),.6,.6,'-gremios']
# Un cuadro blanco: con él se pintan las letras que no están aquí, trazo por trazo, y alumbran de noche igual que las demás.
x+=T+4;hoja.paste((255,255,255,255),(x,y0,x+16,y0+16));blanco=[round((x+8)/ANCHO,6),round((y0+8)/ALTO,6)]
# Palabras: blancas, el color lo pone el tablero. Una unidad es el alto de la letra; abajo sobran .12 y arriba cabe la tilde.
U=20;ALT=1.52;hp=round(U*ALT);filas=[[x+20,y0],*([2,y] for y in range(y0+T+4,ALTO-hp,hp+3))]
for n,ancho,trazos in sorted(D['palabras'],key=lambda q:-q[1]):
    wp=round((ancho+.3)*U)
    fila=next((q for q in filas if q[0]+wp+2<=ANCHO),None);assert fila,'no cabe la palabra '+n
    x,y=fila;fila[0]+=wp+3
    m=Image.new('L',(wp*S*2,hp*S*2));d=ImageDraw.Draw(m);q=U*S*2
    for t in trazos:d.polygon([((a+ancho/2+.15)*q,(ALT-.12-b)*q) for a,b in t],fill=255)
    im=Image.new('RGBA',(wp,hp),(255,255,255,0));im.putalpha(m.resize((wp,hp),Image.LANCZOS));hoja.paste(im,(x,y));palabras[n]=[*uv(x,y,wp,hp),round(ancho+.3,3)]
# Lo transparente en gris claro: si queda negro, ensucia el borde de las letras.
a=hoja.getchannel('A');fondo=Image.new('RGB',hoja.size,(255,255,255));fondo.paste(hoja.convert('RGB'),mask=a);fondo.putalpha(a)
f=R/'dist/casas/carpinteria-gremios.webp';fondo.save(f,quality=84,alpha_quality=100,method=4,exact=True)
import telefono;telefono.hacer(f)
J=lambda o:'{\n'+',\n'.join(f' {json.dumps(k,ensure_ascii=False)}:{json.dumps(v,ensure_ascii=False,separators=(",",":"))}' for k,v in o.items())+'\n}'
(R/'dist/narinoLamina.js').write_text(f"""// Lo escribe source/narino/gremios/lamina.py: sitio de cada vitrina y dibujo en la lámina carpinteria-gremios.webp, como en casasPiezas.js,
// y de cada palabra de tablero [u0, v0, u1, v1, ancho en altos de letra].
export const laminaNarino={J(piezas)}
export const palabras={J(palabras)}
// Un punto todo blanco de la lámina [u, v], ya en coordenadas de cara.
export const blanco={json.dumps(blanco)}
""")
print('usa',max(q[1] for q in filas if q[0]>2)+hp,'de',ALTO,f.stat().st_size//1024,'KB',(R/'dist/casas/telefono/carpinteria-gremios.webp').stat().st_size//1024,'KB en celular')
v=Image.new('RGB',hoja.size,(120,60,60));v.paste(fondo,mask=a)
if len(sys.argv)>1:v.save(sys.argv[1],quality=88)
