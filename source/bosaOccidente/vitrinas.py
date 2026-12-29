"""Dibuja sólo la lámina de vitrinas (source/casas/familias/vitrinas_piezas.py) y suma sus piezas a dist/casasPiezas.js y su sello a
dist/casasIndice.js, sin volver a dibujar las demás. Da lo mismo que correr source/casas/lamina.py completo.
   uv run --with pillow python source/bosaOccidente/vitrinas.py"""
import sys,re,hashlib,shutil
from pathlib import Path
R=Path(__file__).resolve().parents[2];sys.path[:0]=[str(R/'source/casas'),str(R/'source/casas/familias'),str(R/'source')]
import lamina,vitrinas_piezas
from PIL import ImageChops
lamina.ImageChops=ImageChops;lamina.R.seed('vitrinas');lamina.hacer('-vitrinas',vitrinas_piezas.piezas(lamina))
p=R/'dist/casasPiezas.js';s=p.read_text();n=lambda v:"'"+v+"'" if isinstance(v,str) else f'{v:.5g}'
s=re.sub(r",\n t\d+:\[[^\]]*'-vitrinas'\]",'',s)
s=s.rstrip()[:-1].rstrip()+''.join(f",\n {k}:[{','.join(n(v) for v in t)}]" for k,t in lamina.tabla.items())+'\n}\n';p.write_text(s)
f=R/'dist/casas/carpinteria-vitrinas.webp'
pub=(R/'source/casas/publicar.py').read_text();m=re.search(r'^h=.*$',pub,re.M);print(m and m.group(0))
import telefono;telefono.hacer(f)
