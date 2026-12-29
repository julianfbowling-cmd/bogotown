"""Interiores de local de barrio, vistos desde el andén: panadería, droguería, peluquería, papelería, celulares, fruver, variedades y
restaurante. Se llaman t2 a t9, como las demás tiendas abiertas. Todo es dibujo propio y ninguno lleva nombre de negocio."""
import math
from PIL import Image,ImageDraw
def piezas(l):
    R=l.R;U=R.uniform;tono=l.tono;MT=(196,198,194,255)
    def elipse(q,x,y,a,b,c):q.d.ellipse([(x-a)*q.k,(y-b)*q.k,(x+a)*q.k,(y+b)*q.k],fill=c)
    def poli(q,P,c):q.d.polygon([(x*q.k,y*q.k) for x,y in P],fill=c)
    def cuarto(q,pared,piso,luz=1.):# fondo con luz de techo, piso en perspectiva y paredes laterales
        n=30;W,H=q.w,q.h
        for j in range(n):f=j/n;q.r(0,H*f,W,H/n+.01,tono(pared,(1.02-.42*f)*luz))
        poli(q,[(0,H),(W,H),(W*.86,H*.8),(W*.14,H*.8)],tono(piso,.8*luz))
        for i in range(-3,9):q.l([(W*(i+.5)/6,H),(W*(.14+.72*(i+.5)/6),H*.8)],tono(piso,.62*luz),.008)
        for f in(.86,.93):q.l([(W*.14*(1-(f-.8)/.2),H*f),(W-W*.14*(1-(f-.8)/.2),H*f)],tono(piso,.62*luz),.008)
        poli(q,[(0,0),(W*.14,H*.12),(W*.14,H*.8),(0,H)],tono(pared,.62*luz));poli(q,[(W,0),(W*.86,H*.12),(W*.86,H*.8),(W,H)],tono(pared,.54*luz));poli(q,[(0,0),(W,0),(W*.86,H*.12),(W*.14,H*.12)],tono(pared,.8*luz))
        for x in(.3,.6):poli(q,[(W*x,.09),(W*(x+.13),.09),(W*(x+.125),.15),(W*(x+.01),.15)],(252,250,238,255))
    def vidriera(q,x,y,w,h,dentro):# mostrador de vidrio: base, repisas y reflejo
        q.r(x,y,w,h,(150,164,168,255));dentro(x+.04,y+.05,w-.08,h*.62);q.r(x,y+h*.7,w,h*.3,(206,206,198,255));q.r(x,y,w,.035,(226,228,226,255));q.r(x,y+h*.68,w,.03,tono(MT,.7))
        m=Image.new('L',q.i.size,0);d=ImageDraw.Draw(m)
        for c in(.18,.66):d.polygon([((x+w*c)*q.k,y*q.k),((x+w*(c+.1))*q.k,y*q.k),((x+w*(c+.02))*q.k,(y+h*.68)*q.k),((x+w*(c-.08))*q.k,(y+h*.68)*q.k)],fill=58)
        q.i.paste(Image.new('RGBA',q.i.size,(236,244,248,255)),(0,0),m)
    def cierre(q,c=(178,180,176,255)):# cortina recogida arriba y riel a los lados
        q.r(0,0,q.w,.13,tono(c,.8))
        for j in range(4):q.r(0,.03*j,q.w,.01,tono(c,1.1-.1*j))
        q.r(0,.13,q.w,.02,(40,40,42,255));q.r(0,0,.05,q.h,tono(c,.86));q.r(q.w-.05,0,.05,q.h,tono(c,.74))
    PAN=[(206,142,70),(188,118,52),(222,168,96),(166,98,44)]
    def pan(q,x,y,g):
        c=tono(R.choice(PAN),U(.9,1.1));e=R.random()
        if e<.5:elipse(q,x,y-g*.55,g,g*.6,tono(c,.72));elipse(q,x-g*.08,y-g*.62,g*.86,g*.48,c);elipse(q,x-g*.25,y-g*.8,g*.34,g*.14,tono(c,1.22))
        elif e<.8:# mogolla con corte
            elipse(q,x,y-g*.5,g*1.1,g*.52,c)
            for k in(-.4,0,.4):q.l([(x+g*k-.012,y-g*.8),(x+g*k+.012,y-g*.35)],tono(c,1.28),.009)
        else:poli(q,[(x-g*1.2,y),(x-g*.7,y-g*.9),(x,y-g*1.1),(x+g*.7,y-g*.9),(x+g*1.2,y),(x+g*.5,y-g*.35),(x-g*.5,y-g*.35)],c)
    def panaderia(q):
        cuarto(q,(226,196,150),(176,150,118));W=q.w
        for j in range(4):
            y=.56+j*.27;q.r(.34,y,W-.68,.035,(128,88,54,255));q.r(.34,y-.22,W-.68,.22,tono((150,106,66),.62));x=.44
            while x<W-.42:pan(q,x,y,U(.05,.07));x+=U(.11,.14)
        for x in(.33,W-.38):q.r(x,.3,.05,1.1,(112,76,46,255))
        def tortas(x,y,w,h):
            q.r(x,y,w,h,(238,226,196,255));q.r(x,y+h*.5,w,.018,MT);k=x+.12
            while k<x+w-.1:
                c=R.choice([(240,232,222),(196,84,98),(108,66,44),(236,190,96)]);q.r(k-.08,y+h*.26,.16,h*.23,tono(c,.95));elipse(q,k,y+h*.26,.08,.022,tono(c,1.12));elipse(q,k,y+h*.23,.016,.016,(188,40,44,255))
                pan(q,k,y+h*.98,.06);pan(q,k+.11,y+h*.98,.055);k+=.23
        vidriera(q,.12,1.36,W-.86,.84,tortas)
        q.r(W-.66,1.1,.44,.36,(148,152,152,255));q.r(W-.62,1.15,.36,.12,(52,54,56,255));q.r(W-.56,1.34,.05,.1,(40,40,42,255));q.r(W-.4,1.34,.05,.1,(40,40,42,255));q.r(W-.7,1.46,.52,.74,(142,92,54,255));cierre(q)
    def drogueria(q):
        cuarto(q,(232,238,236),(206,208,204));W=q.w;C=[(236,238,236),(84,148,190),(196,72,70),(240,214,110),(110,176,140),(226,226,232),(148,120,180)]
        for j in range(6):
            y=.44+j*.17;q.r(.32,y,W-.64,.022,(250,250,248,255));q.r(.32,y-.148,W-.64,.148,(176,188,188,255));x=.35
            while x<W-.42:
                n=R.randint(2,4);w=U(.045,.075);h=U(.08,.13);c=tono(R.choice(C),U(.82,1.02))
                for _ in range(n):
                    if x<W-.4:q.r(x,y-h,w,h,c);q.r(x,y-h*.6,w,h*.2,tono(R.choice(C),.72));x+=w+.006
                x+=.014
        for x in(.31,W*.5-.02,W-.35):q.r(x,.3,.035,1.02,(248,248,246,255))
        q.r(W*.5-.17,.2,.34,.34,(30,132,84,255));q.r(W*.5-.045,.25,.09,.24,(246,250,246,255));q.r(W*.5-.12,.325,.24,.09,(246,250,246,255))
        def cajas(x,y,w,h):
            q.r(x,y,w,h,(226,234,234,255))
            for f in(.5,1):
                k=x+.03;q.r(x,y+h*f-.016,w,.016,MT)
                while k<x+w-.12:e=U(.07,.12);a=h*U(.24,.36);q.r(k,y+h*f-.016-a,e,a,tono(R.choice(C),U(.85,1)));k+=e+.02
        vidriera(q,.1,1.34,W-.2,.86,cajas);q.r(W*.62,1.12,.24,.22,(44,48,52,255));q.r(W*.62+.02,1.14,.2,.15,(108,150,176,255));cierre(q)
    def peluqueria(q):
        cuarto(q,(206,186,196),(120,112,112));W=q.w
        for i in range(3):
            x=.4+i*.68;q.r(x,.42,.52,.86,(236,226,206,255));q.r(x+.04,.46,.44,.78,(134,152,164,255));poli(q,[(x+.1,.46),(x+.24,.46),(x+.1,1.24),(x+.04,1.24),(x+.04,.8)],(184,202,212,255))
            for k in range(5):elipse(q,x+.015,.5+k*.17,.018,.018,(255,246,206,255));elipse(q,x+.505,.5+k*.17,.018,.018,(255,246,206,255))
            q.r(x-.03,1.3,.58,.05,(228,224,218,255));k=x+.03
            while k<x+.48:h=U(.06,.15);q.r(k,1.3-h,.035,h,tono(R.choice([(200,70,110),(60,60,66),(90,140,170),(230,200,120),(150,90,160)]),1));k+=.06
            # silla de barbería
            X=x+.26;c=(44,42,46,255) if i!=1 else (142,38,48,255);b=tono(c,1.35)
            # Ancha y con brazos cromados: angosta y con el cabezal suelto se leía de lejos como un maniquí.
            q.r(X-.05,1.92,.1,.2,(178,180,182,255));elipse(q,X,2.13,.2,.035,(150,152,154,255));q.r(X-.25,1.38,.5,.4,tono(c,.86));q.r(X-.21,1.42,.42,.13,b);q.r(X-.21,1.58,.42,.13,b);q.r(X-.29,1.78,.58,.15,c);q.r(X-.27,1.8,.54,.03,b)
            for k in(-1,1):q.r(X+k*.31-.035,1.6,.07,.05,(214,216,218,255));q.r(X+k*.31-.015,1.64,.03,.2,(178,180,182,255))
        for j in range(12):poli(q,[(.12,.5+j*.08),(.24,.46+j*.08),(.24,.5+j*.08),(.12,.54+j*.08)],[(196,44,48,255),(240,240,236,255),(44,78,150,255)][j%3])
        cierre(q)
    CU=[(196,60,58),(58,102,168),(238,190,66),(84,152,96),(142,84,156),(226,122,54),(62,160,170),(222,110,146)]
    def papeleria(q):
        cuarto(q,(220,222,212),(170,164,152));W=q.w
        for j in range(4):
            y=.5+j*.25;q.r(.32,y,W-.64,.028,(236,232,220,255));q.r(.32,y-.215,W-.64,.215,(112,112,108,255));x=.35
            while x<W-.4:
                c=tono(R.choice(CU),U(.8,1.02))
                if j<2:
                    n=R.randint(2,5)# lomos de cuaderno
                    for _ in range(n):
                        if x<W-.38:q.r(x,y-.2,.028,.2,c);q.r(x+.022,y-.2,.006,.2,tono(c,.6));x+=.03
                    x+=.02
                elif j==2:q.r(x,y-.19,.14,.19,c);q.r(x+.03,y-.14,.08,.04,(244,240,228,255));x+=.155
                else:
                    q.r(x,y-.1,.08,.1,tono(c,.8))
                    for k in range(4):q.r(x+.008+k*.018,y-.19,.01,.1,tono(R.choice(CU),1))
                    x+=.11
        for i in range(7):q.r(.14+i*.026,.7+.03*(i%2),.024,.95,tono(CU[i],.9))# rollos de papel
        def utiles(x,y,w,h):
            q.r(x,y,w,h,(230,228,216,255));k=x+.03
            while k<x+w-.1:e=U(.06,.13);a=h*U(.3,.8);q.r(k,y+h-a,e,a,tono(R.choice(CU),U(.85,1.05)));k+=e+.025
        vidriera(q,.36,1.42,1.36,.78,utiles)
        q.r(1.84,1.34,.62,.3,(214,214,208,255));q.r(1.84,1.3,.62,.05,(96,98,100,255));q.r(1.9,1.38,.2,.07,(60,120,150,255));q.r(1.88,1.64,.54,.56,(186,186,180,255));q.r(1.92,1.74,.46,.012,(110,110,108,255));q.r(1.92,1.94,.46,.012,(110,110,108,255));cierre(q)
    def celulares(q):
        cuarto(q,(206,218,232),(150,152,156));W=q.w;q.r(.34,.3,W-.68,1.06,(228,232,238,255))
        for j in range(5):
            x=.38
            while x<W-.42:
                c=tono(R.choice(CU+[(40,42,46),(236,236,236)]),U(.8,1));y=.35+j*.2;q.r(x,y,.075,.15,c);q.r(x+.008,y+.012,.026,.03,tono(c,.55));elipse(q,x+.037,y-.012,.01,.01,(120,122,126,255));x+=.099
        def fonos(x,y,w,h):
            q.r(x,y,w,h,(236,240,244,255))
            for f in(.5,1):
                q.r(x,y+h*f-.014,w,.014,MT);k=x+.05
                while k<x+w-.1:q.r(k,y+h*f-.2,.095,.185,(24,26,30,255));q.r(k+.008,y+h*f-.19,.079,.155,tono(R.choice([(70,130,190),(190,90,130),(90,170,150),(230,170,80)]),1));q.r(k+.008,y+h*f-.1,.079,.02,(240,240,244,255));k+=.14
        vidriera(q,.1,1.36,W-.2,.84,fonos);q.r(.5,1.16,.5,.2,(58,60,64,255));q.r(.54,1.19,.42,.13,(150,196,214,255));cierre(q)
    def fruver(q):
        cuarto(q,(208,214,190),(140,132,116));W=q.w
        for i in range(6):# racimos colgados
            X=.42+i*.38
            for k in range(6):q.o(X+(k-2.5)*.026,.42,.09,.15,tono((222,190,70),U(.82,1.05)),.03,40+k*6,150+k*4)
            q.l([(X,.14),(X,.42)],(110,92,60,255),.012)
        F=[(222,130,40),(196,52,42),(92,140,60),(228,196,80),(150,112,76),(116,70,120),(206,86,80),(120,160,70)]
        for j in range(4):
            y=.76+j*.36;h=.34;x=.1-j*.02;n=5
            for i in range(n):
                w=(W-.2)/n;X=.1+i*w;c=F[(i*3+j*5)%8];q.r(X,y,w-.02,h,(120,86,54,255));q.r(X+.02,y+.01,w-.06,h*.68,tono(c,.42));g=U(.032,.052)
                for a in range(5):
                    k=X+.05+(a%2)*g
                    while k<X+w-.06:e=tono(c,U(.84,1.1));elipse(q,k,y+.05+a*h*.13,g,g,tono(e,.7));elipse(q,k-g*.12,y+.045+a*h*.13,g*.84,g*.84,e);elipse(q,k-g*.32,y+.03+a*h*.13,g*.22,g*.2,tono(e,1.3));k+=g*2
                q.r(X,y+h*.72,w-.02,h*.26,(168,124,80,255));q.r(X,y+h*.84,w-.02,.012,(104,74,46,255))
                q.r(X+w*.3,y+h*.6,w*.36,h*.2,(246,242,220,255));q.r(X+w*.38,y+h*.67,w*.2,.022,(170,40,36,255))
        cierre(q)
    def variedades(q):
        cuarto(q,(226,216,206),(160,152,146));W=q.w
        for i in range(11):# globos arriba
            X=.38+i*.2;c=tono(CU[i%8],1);elipse(q,X,.33+.05*(i%2),.085,.1,c);elipse(q,X-.03,.29+.05*(i%2),.022,.03,tono(c,1.35))
        for j in range(3):
            y=.8+j*.32;q.r(.32,y,W-.64,.03,(224,222,214,255));q.r(.32,y-.28,W-.64,.28,(120,112,108,255));x=.36
            while x<W-.52:
                c=tono(R.choice(CU),U(.85,1.05));e=R.random()
                if e<.35:q.r(x,y-.2,.16,.2,c);q.r(x+.03,y-.16,.1,.07,(246,244,236,255));x+=.18
                elif e<.6:elipse(q,x+.08,y-.08,.08,.08,c);elipse(q,x+.05,y-.11,.024,.024,tono(c,1.4));x+=.18
                elif e<.8:elipse(q,x+.07,y-.07,.065,.07,tono((178,128,84),U(.9,1.1)));elipse(q,x+.07,y-.17,.05,.05,tono((190,140,94),1));elipse(q,x+.03,y-.21,.02,.02,tono((160,110,70),1));elipse(q,x+.11,y-.21,.02,.02,tono((160,110,70),1));x+=.16
                else:poli(q,[(x,y-.14),(x+.17,y-.14),(x+.145,y),(x+.025,y)],c);q.r(x-.005,y-.15,.18,.02,tono(c,1.2));x+=.19
        for i in range(4):# platones y baldes en el piso
            X=.4+i*.52;c=tono(CU[(i*3+1)%8],.95)
            for k in range(3):poli(q,[(X-.2,1.86-k*.09),(X+.2,1.86-k*.09),(X+.15,2.14-k*.09),(X-.15,2.14-k*.09)],tono(c,1-.12*(k%2)));elipse(q,X,1.86-k*.09,.2,.035,tono(c,.7))
        cierre(q)
    def restaurante(q):
        cuarto(q,(224,188,134),(154,92,70));W=q.w;q.r(.36,.32,.7,.5,(34,52,46,255));l.marco(q,.36,.32,.7,.5,(150,104,62,255),.03)
        for j in range(4):q.r(.42,.42+j*.09,U(.26,.36),.024,(232,232,220,255));q.r(.86,.42+j*.09,.13,.024,(238,206,96,255))
        q.r(1.26,.3,1.06,.68,(96,88,80,255));q.r(1.26,.3,1.06,.12,(176,178,176,255))# campana y cocina al fondo
        for i in range(4):X=1.38+i*.26;q.r(X-.08,.78,.16,.14,(172,174,172,255));q.r(X-.1,.77,.2,.02,(206,208,206,255));elipse(q,X,.74,.03,.03,(240,240,236,255))
        q.r(1.2,.98,1.18,.42,(176,64,46,255));q.r(1.16,.95,1.26,.05,(226,222,212,255))
        for X,Y,g in((.62,1.32,.8),(1.95,1.5,.95),(.95,1.72,1.12)):# mesas con mantel y sillas
            for s in(-1,1):q.r(X+s*.4*g-.03,Y-.16*g,.05,.62*g,(110,66,40,255));q.r(X+s*.4*g-(.0 if s>0 else .17)*g,Y+.13*g,.17*g,.05,(132,80,48,255))
            q.r(X-.025,Y+.05,.05,.4*g,(62,60,58,255));poli(q,[(X-.3*g,Y-.05),(X+.3*g,Y-.05),(X+.36*g,Y+.05),(X-.36*g,Y+.05)],(236,232,222,255));q.r(X-.36*g,Y+.05,.72*g,.1*g,(184,52,48,255))
            q.r(X-.05,Y-.14,.035,.12,(190,50,40,255));q.r(X+.01,Y-.13,.035,.11,(226,184,70,255));elipse(q,X+.15*g,Y,.07*g,.02,(250,250,246,255))
        cierre(q)
    return [('t2',2.7,2.3,panaderia),('t3',2.7,2.3,drogueria),('t4',2.7,2.3,peluqueria),('t5',2.7,2.3,papeleria),('t6',2.7,2.3,celulares),('t7',2.7,2.3,fruver),('t8',2.7,2.3,variedades),('t9',2.7,2.3,restaurante)]
