# Soacha

Celdas de Soacha que siguen al mapa de Bogotá. Hoy está la fase 1: del límite a San Mateo (91 celdas, `datos/celdas.json`), más las casas que faltaban en 15 celdas del borde (`datos/celdas_borde.json`).

```bash
uv run --with shapely,numpy python source/urbana/bajarBorde.py source/soacha/datos/celdas.json source/soacha/datos/osm.json.gz   # OSM (ODbL), sólo para renovar
python3 source/soacha/bajarCotas.py                                  # curvas, cotas y cauces del IGAC (CC BY-SA 4.0), sólo para renovar
uv run --with shapely,numpy,scipy python source/soacha/relieve.py    # páginas del relieve y horizonte
uv run --with shapely,numpy python source/soacha/celdas.py           # celdas, tablas de urbana.js y soachaVial.js
uv run --with shapely python source/autopistaSur/pasarelas.py        # puente del Hospital y Mariscal Sucre
node source/rasante_tableros.mjs                                     # estribos y pilas de los pasos elevados
python3 source/soacha/casas.py                                       # receta y ficha de las casas
# TransMilenio: ver source/transmilenio/README.md. En referencia.json las cuatro estaciones van con "dentro": true.
python3 source/transmilenio/planta.py referencia.json
python3 source/transmilenio/accesos.py referencia.json vias.json previas.json 7503 7504 7505 7506
for e in Despensa "León XIII" Terreros "San Mateo"; do node source/transmilenio/caminos.mjs --solo "$e"; done
python3 source/transmilenio/recorridos.py carpeta   # estructuras.py no hace falta: aquí la troncal va toda a ras
uv run --with shapely,numpy python source/soacha/celdas.py           # otra vez: la losa que ya ponen los recorridos sale de soachaVial.js
node source/al_dia.mjs
node source/prueba_soacha.mjs
```

- `datos/edificios.json.gz` guarda sólo pisos y contorno por celda. `overture.py` lo cambia por huellas de Overture sin tocar lo demás.
- Ventura Terreros, Gran Plaza, Mercurio y Unisur van cada uno en su módulo de `dist/`, con las piezas comunes en `hitosSoacha.js`. `celdas.py` lee de ahí sus huellas y sus parqueaderos y no pone nada encima. Prueba: `source/prueba_hitosSoacha.mjs`.
- Los edificios públicos (salud, policía, bomberos, justicia, coliseos, SENA y colegios) van en `dist/soachaPublico*.js`, con las piezas comunes en `soachaPublicoPiezas.js`: ventanas, cubiertas, letras, cerramientos y patios. El predio genérico que queda debajo sale por geometría al cargar la celda, así que no hay que rehacer los datos. Para sumar uno: un sitio nuevo con su huella `29994002xx`, y sus celdas en `sedes.js`. Prueba: `source/prueba_soachaPublico.mjs` (`--avisar` lista todas las fallas y las celdas que faltan).
- Iglesias, comercio, estaciones de servicio, oficinas y conjuntos van en `dist/soachaVida*.js`, con las piezas comunes en `soachaVida.js`. Las iglesias y el comercio traen su huella y retiran los predios que caen dentro; los conjuntos se reconocen por el lindero de OSM y conservan la huella y los pisos de `edificios.json.gz`, así que sobreviven a otra corrida de `celdas.py`. Sus rejas y porterías: `source/predios/cerramientos/soachaVida.json`. Lo de adentro (pisos, cupos, canchas, senderos y árboles) sale de `interiores.mjs`, medido sobre la vista aérea, y queda en `dist/soachaInteriores.js`; se corre otra vez si cambian las celdas o las rejas. Prueba: `source/prueba_soachaVida.mjs`.
- Los nombres del mapa salen de los barrios de OSM; el destino «San Mateo · Soacha» está en `paradasUrbanas` (`dist/urbana.js`).
- `datos/lotes.json` son los lotes grandes sin construir, medidos sobre la aérea, con su piso, y las jardineras de las plazoletas. Las plazoletas salen de OSM; `ADOQUIN` en `celdas.py` dice cuáles van en ladrillo.
- Los puentes peatonales que llegan a una estación los hace `transmilenio/accesos.py`; los demás, `autopistaSur/pasarelas.py`.
- `relieve.py --medir` compara el relieve publicado con las cotas que no se usaron para hacerlo.
- El relieve va en archivos aparte de lo que sale de OpenStreetMap: sus licencias no se mezclan.
- Para la fase siguiente: sumar sus celdas a `datos/celdas.json`, renovar OSM y cotas, y correr todo otra vez.
