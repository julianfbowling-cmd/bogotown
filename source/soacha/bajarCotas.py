"""Baja las cotas de Soacha para relieve.py. Sólo hace falta para renovar.
   python3 source/soacha/bajarCotas.py
Escribe datos/cotas.json.gz: curvas de nivel cada 2 m, puntos de cota, cauces, vías y construcciones de la cartografía 1:2.000 de Soacha
(2018), Gobernación de Cundinamarca e IGAC, CC BY-SA 4.0. En decímetros del plano y metros sobre el mar."""
import gzip,json,pathlib,sys,time,urllib.parse,urllib.request
D=pathlib.Path(__file__).resolve().parent/'datos'
celdas=json.loads((D/'celdas.json').read_text())
def xy(lon,lat):
    a=(lon+74.0526848)*110954;b=(lat-4.6771797)*110585
    return .889*a-.4579*b,-.4579*a-.889*b
def geo(x,z):
    d=.889**2+.4579**2
    return 4.6771797+(-.4579*x-.889*z)/(d*110585),-74.0526848+(.889*x-.4579*z)/(d*110954)
def guardar(n,d):
    s=json.dumps(d,ensure_ascii=False,separators=(',',':')).encode();(D/n).write_bytes(gzip.compress(s,9,mtime=0));print(n,len(d),'elementos',len(s),'bytes')
def cotas():
    B='https://services7.arcgis.com/lsxbLWF2l19Rmhqj/arcgis/rest/services/Soacha_Escala_2000/FeatureServer/'
    # 350 m más allá de las celdas: el empate con las páginas vecinas también las usa.
    a,b=min(i for i,_ in celdas)*256-478,min(j for _,j in celdas)*256-593
    c,d=max(i for i,_ in celdas)*256+478,max(j for _,j in celdas)*256+363
    anillo=[geo(*p)[::-1] for p in [(a,b),(c,b),(c,d),(a,d),(a,b)]]
    def pedir(capa,campo='ALTURA_SOBRE_NIVEL_MAR'):
        r=[]
        while True:
            q=dict(where='1=1',geometry=json.dumps({'rings':[anillo],'spatialReference':{'wkid':4326}}),geometryType='esriGeometryPolygon',inSR=4326,outSR=4326,
                outFields=campo,geometryPrecision=7,maxAllowableOffset=.000004,orderByFields='OBJECTID',resultOffset=len(r),resultRecordCount=1000,f='json')
            o=json.loads(urllib.request.urlopen(urllib.request.Request(B+f'{capa}/query',urllib.parse.urlencode(q).encode()),timeout=90).read())
            if 'error' in o:sys.exit(json.dumps(o['error']))
            r+=o['features'];time.sleep(1)
            if not o.get('exceededTransferLimit'):return r
    dm=lambda p:[round(v*10) for v in xy(*p[:2])]
    P=[[*dm((f['geometry']['x'],f['geometry']['y'])),round(f['attributes']['ALTURA_SOBRE_NIVEL_MAR'],2)] for f in pedir(30)]
    L=[[f['attributes']['ALTURA_SOBRE_NIVEL_MAR'],[dm(p) for p in l]] for f in pedir(45) for l in f['geometry']['paths']]
    # Para labrar los cauces y quitar excavaciones sin mezclar otra fuente: cauces, ejes de vía y construcciones del mismo plano.
    G=lambda capa,k:[[dm(p) for p in l] for f in pedir(capa,'OBJECTID') if f.get('geometry') for l in f['geometry'][k]]
    otros={'cauces':G(17,'paths')+G(15,'rings'),'vias':G(1,'paths'),'puentes':G(34,'paths'),'construcciones':[r for r in G(59,'rings')+G(62,'rings') if len(r)>3]}
    print({k:len(v) for k,v in otros.items()})
    guardar('cotas.json.gz',{'puntos':P,'curvas':L,**otros});print(len(P),'puntos',len(L),'curvas')
cotas()
