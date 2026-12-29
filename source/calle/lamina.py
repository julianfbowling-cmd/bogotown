"""Lámina de las cosas de la calle: huecos, parches, zanjas, tierra, polisombra, plástico de bolsa y cartón.

Todo sale de ruido y fórmulas: no lee ninguna foto. Deja dist/calle_viva.webp (512 x 512, con transparencia).
Los recuadros son los mismos de RECUADROS en dist/calleViva.js.
  python3 source/calle/lamina.py [salida]
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

L = 512
SALIDA = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[2]/'dist/calle_viva.webp'
azar = np.random.default_rng(1538)
rgb = np.zeros((L, L, 3))
alfa = np.zeros((L, L))


def ruido(h, w, celda, octavas=4):
    """Ruido suave entre -1 y 1, con detalle cada vez más fino."""
    s, peso, total = np.zeros((h, w)), 1., 0.
    for _ in range(octavas):
        n, m = int(h/celda)+3, int(w/celda)+3
        r = azar.uniform(-1, 1, (n, m))
        y, x = np.arange(h)/celda, np.arange(w)/celda
        i, j = y.astype(int), x.astype(int)
        f, g = y-i, x-j
        f, g = (f*f*(3-2*f))[:, None], (g*g*(3-2*g))[None]
        a = r[i][:, j]*(1-g)+r[i][:, j+1]*g
        b = r[i+1][:, j]*(1-g)+r[i+1][:, j+1]*g
        s += peso*(a*(1-f)+b*f)
        total += peso
        peso *= .55
        celda = max(1.01, celda/2.1)
    return s/total*1.8


def paso(a, b, x):
    t = np.clip((x-a)/(b-a), 0, 1)
    return t*t*(3-2*t)


def mezcla(a, b, t):
    return a+(b-a)*t[..., None]


def poner(x, y, color, a=None):
    h, w = color.shape[:2]
    rgb[y:y+h, x:x+w] = color
    alfa[y:y+h, x:x+w] = 1 if a is None else a


def gravilla(h, w, base, fuerza=.34):
    """Piedra suelta: granos de dos tamaños con luz de arriba a la izquierda."""
    alto = np.maximum(ruido(h, w, 7, 2), .8*ruido(h, w, 3.4, 2))
    luz = np.gradient(alto)[0]+np.gradient(alto)[1]
    tono = 1+fuerza*np.clip(-luz*2.4, -1, 1)+.22*ruido(h, w, 1.6, 1)+.18*ruido(h, w, 30, 2)
    return np.clip(np.array(base)[None, None]*tono[..., None], 0, 1)


def hueco(lado, semilla, lobulos, agua=False):
    """Asfalto roto visto desde arriba. Tres escalones de luz: el fondo como la calle, el borde partido unas dos veces más
    claro y una pared oscura del lado de la luz, que es la que da la hondura. Los tonos son para el asfalto más claro
    (0,15 de reflectancia); calleViva.js los baja según el piso de cada calle."""
    global azar
    azar = np.random.default_rng(semilla)
    v, u = np.mgrid[0:lado, 0:lado]/(lado-1)*2-1
    grueso, medio, fino = ruido(lado, lado, 30, 3), ruido(lado, lado, 12, 3), ruido(lado, lado, 5, 2)
    # Varios óvalos encontrados y quebrados: nunca un círculo.
    d = np.full((lado, lado), 9.)
    for x, y, a, b, g in lobulos:
        s, t = (u-x)*np.cos(g)+(v-y)*np.sin(g), (v-y)*np.cos(g)-(u-x)*np.sin(g)
        d = np.minimum(d, (np.hypot(s/a, t/b)-1)*min(a, b))
    lasca = np.abs(((np.arctan2(v, u)*2.3+1.4*grueso) % 1)-.5)*.10
    d = d+.085*grueso+.055*medio+lasca-.03                 # negativo adentro
    piso = gravilla(lado, lado, (.46, .42, .36), .36)*(1+.16*grueso)[..., None]
    piedra = paso(.42, .62, fino+.25*medio)
    piso = mezcla(piso, np.array([.56, .54, .50])*(1+.2*fino)[..., None], piedra*.6)
    contra = (-u-v)/np.maximum(.05, np.hypot(u, v))/1.42   # 1 del lado de donde viene la luz
    color = piso*(1-.66*paso(-.22, -.02, d)*paso(-.45, .6, contra)-.16*paso(-.10, -.02, d))[..., None]
    if agua:
        charco = np.array([.15, .165, .17])*(1+.35*paso(-.8, .9, -v+.3*grueso))[..., None]
        color = mezcla(color*.80, charco, paso(-.085, -.115, d+.03*medio)*.93)
    filo = paso(-.095, -.050, d)*paso(-.004, -.018, d)*(.35+.65*paso(-.4, .6, contra))
    color = mezcla(color, np.array([.12, .115, .11]), filo*.9)
    labio = paso(-.014, .0, d)*paso(.085, .045, d+.03*fino)
    color = mezcla(color, np.array([.61, .59, .545])*(1+.22*fino+.12*medio)[..., None], labio)
    # Afuera: polvo que se va perdiendo y piedra suelta.
    lejos = np.clip(d/.42, 0, 1)
    polvo = .46*(1-lejos)**1.6*paso(-.75, .55, medio+.6*grueso)
    suelta = np.zeros((lado, lado))
    y, x = np.mgrid[0:lado, 0:lado]
    for _ in range(420):
        a, b = azar.uniform(4, lado-4, 2)
        cerca = d[int(b), int(a)]
        if cerca < .05 or azar.random() > (1-min(1, cerca/.5))**2.2:
            continue
        g, tam = azar.uniform(0, 3.14), azar.uniform(.8, 2.3)
        i, j = slice(max(0, int(b)-4), int(b)+5), slice(max(0, int(a)-4), int(a)+5)
        m, n = x[i, j]-a, y[i, j]-b
        piedrita = np.hypot(m*np.cos(g)+n*np.sin(g), 1.5*(n*np.cos(g)-m*np.sin(g)))
        suelta[i, j] = np.maximum(suelta[i, j], paso(tam+.6, tam-.4, piedrita))
    fuera = d > .05
    tono = np.array([.52, .485, .43])*(1+.15*fino)[..., None]
    tono = mezcla(tono, np.array([.60, .58, .53])*(1+.3*fino)[..., None], suelta)
    color = np.where(fuera[..., None], mezcla(color, tono, paso(.05, .09, d)), color)
    a = np.where(d < .055, 1, np.maximum(polvo, .95*suelta))
    a = np.maximum(a, paso(.085, .06, d))
    return np.clip(color, 0, 1), a*paso(1., .90, np.maximum(abs(u), abs(v)))


def parche(h, w, semilla, base, margen, onda, brea=.8, cruda=0.):
    """Remiendo: carpeta o concreto con borde irregular y cordón de brea."""
    global azar
    azar = np.random.default_rng(semilla)
    y, x = np.mgrid[0:h, 0:w]
    d = np.minimum(np.minimum(x, w-1-x), np.minimum(y, h-1-y))-margen-onda*ruido(h, w, 22, 3)
    color = gravilla(h, w, base, .20)*(1+.10*ruido(h, w, 40, 2))[..., None]
    if cruda:                                    # manchas donde se levantó y asoma el recebo
        m = paso(.25, .7, ruido(h, w, 30, 3))*cruda
        color = mezcla(color, gravilla(h, w, (.44, .39, .32)), m)
    cordon = paso(6, 2.2, np.abs(d-1.5))
    color = mezcla(color, np.full(3, .075), cordon*brea)
    return np.clip(color, 0, 1), paso(-1.2, 1., d)


def tierra(h, w):
    color = gravilla(h, w, (.46, .36, .25), .42)
    terron = paso(.35, .75, ruido(h, w, 9, 2))
    return mezcla(color, color*np.array([1.25, 1.24, 1.25]), terron), None


def polisombra(h, w):
    """Malla verde tensada entre dos listones: pliegues verticales, trama y remate doblado."""
    y, x = np.mgrid[0:h, 0:w]
    caida = ruido(1, w, 17, 3)[0][None]*np.linspace(.45, 1, h)[:, None]
    pliegue = np.gradient(caida, axis=1)*9
    arruga = ruido(h, w, 26, 3)
    trama = .07*np.where(x % 3 == 0, -1, .5)+.06*np.where(y % 3 == 0, -1, .5)
    luz = 1+.42*np.clip(pliegue, -1, 1)+.16*arruga+trama
    luz *= 1-.30*paso(.80, 1., y/h)              # salpicada de barro abajo
    color = np.array([.085, .34, .20])[None, None]*luz[..., None]
    barro = paso(.72, 1., y/h+.12*arruga)*.5
    color = mezcla(color, np.array([.33, .29, .20]), barro)
    a = np.full((h, w), .93)
    a -= .20*(np.minimum(x % 4, y % 4) == 1)      # la trama deja pasar algo
    a[:7] = 1
    color[:7] *= .72
    return np.clip(color, 0, 1), a


def plastico(h, w):
    """Bolsa: pliegues suaves que bajan del nudo. Con más contraste parecía papel aluminio. El color va en el vértice."""
    y, x = np.mgrid[0:h, 0:w]
    t = y/h
    q = ruido(h, w, 18, 3)
    fase = x/w*2*np.pi
    radial = sum(np.sin(fase*n+p+(1.7+.4*n)*q*t) for n, p in ((7, .3), (11, 1.9), (17, 4.1)))/3
    luz = .74+.13*radial*(1-.55*t)+.07*ruido(h, w, 9, 3)
    destello = paso(.10, .90, radial*(1-.4*t)+.45*ruido(h, w, 7, 2))
    luz = luz*(.70+.30*np.sin(np.pi*np.clip(t*1.1, 0, 1)))+.10*destello
    luz[:, -4:] = luz[:, :4]                     # la costura casa
    return np.clip(np.repeat(luz[..., None], 3, 2), .12, 1), None


def carton(h, w):
    y, x = np.mgrid[0:h, 0:w]
    color = np.array([.56, .42, .27])[None, None]*(1+.10*ruido(h, w, 24, 3)+.05*np.sin(y*1.6))[..., None]
    cinta = (abs(y-h/2) < 5)[..., None]
    color = np.where(cinta, color*np.array([1.18, 1.14, 1.02]), color)
    return np.clip(color*(1-.35*(abs(y-h/2) < 1))[..., None], 0, 1), None


def mancha(lado):
    v, u = np.mgrid[0:lado, 0:lado]/(lado-1)*2-1
    d = np.hypot(u, v)+.30*ruido(lado, lado, 16, 3)
    return np.full((lado, lado, 3), .10), .62*paso(.88, .35, d)


def barrera(h, w):
    y, x = np.mgrid[0:h, 0:w]
    f = ((x+y) % 32) < 16
    color = np.where(f[..., None], np.array([.86, .30, .07]), np.array([.88, .87, .83]))
    return np.clip(color*(1-.14*np.abs(ruido(h, w, 14, 3)))[..., None], 0, 1), None


poner(0, 0, *hueco(192, 11, [(-.12, .03, .46, .25, .2), (.24, -.12, .27, .19, -.7)]))
poner(192, 0, *hueco(192, 29, [(0, .10, .22, .46, .35), (.13, -.25, .27, .17, .5), (-.22, .27, .17, .15, 0)]))
poner(0, 192, *hueco(192, 47, [(-.05, .0, .40, .30, -.4), (.26, .20, .22, .19, .2)], agua=True))
poner(192, 192, *parche(192, 192, 5, (.155, .155, .158), 9, 4))
poner(384, 0, *plastico(128, 128))
poner(384, 128, *carton(64, 128))
poner(384, 192, *polisombra(192, 128))
poner(0, 384, *parche(64, 384, 8, (.47, .455, .42), 5, 2.4, .55, .5))
poner(0, 448, *tierra(64, 384))
poner(384, 384, np.ones((64, 64, 3)))
poner(448, 384, *mancha(64))
poner(384, 448, *barrera(64, 128))

# El color sigue debajo de lo transparente: si no, los niveles lejanos traen un filo negro.
visto = alfa > .02
relleno, peso = rgb*visto[..., None], visto.astype(float)
for _ in range(24):
    s, p = np.zeros_like(relleno), np.zeros_like(peso)
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        s += np.roll(relleno, (dy, dx), (0, 1))
        p += np.roll(peso, (dy, dx), (0, 1))
    nuevo = (peso == 0) & (p > 0)
    relleno[nuevo] = (s/np.maximum(p, 1)[..., None])[nuevo]
    peso[nuevo] = 1
imagen = np.dstack([relleno, alfa])
Image.fromarray(np.rint(np.clip(imagen, 0, 1)*255).astype(np.uint8), 'RGBA').save(SALIDA, quality=82, alpha_quality=90, method=6, exact=True)
print(SALIDA.name, SALIDA.stat().st_size, 'bytes')
