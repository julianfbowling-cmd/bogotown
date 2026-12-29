# Conjuntos, comercio y parques alrededor de Colina Campestre

Orden de los guiones; cada uno es idempotente y lee lo que dejó el anterior:

1. `uv run -q --with shapely,numpy python -I source/colinaConjuntos/datos.py`: bloques, rejas, porterías, pisos y árboles (`dist/colinaConjuntosDatos.js`, `dist/colinaCasasDatos.js`).
2. `node source/colinaConjuntos/parques.mjs`: juegos, gimnasios y mesas.
3. `python3 source/colinaConjuntos/diecinueve.py negocios.json`: locales de la Carrera 19 y la Calle 140. `negocios.json` es una respuesta de Overpass con tiendas y servicios.
4. `node source/colinaConjuntos/comercio.mjs`: trazo de las calles comerciales, gente y puestos.
5. `node source/colinaConjuntos/separador.mjs`: separador de la Calle 129.
6. `python3 source/colinaConjuntos/recetas.py`: receta de casas de cada celda, en `dist/casasIndice.js` y `source/casas`.

`lotes.json`, `parques.json`: OpenStreetMap (ODbL). `pesoSuma.json`: triángulos que suma esta tanda, para las pruebas de peso de las zonas vecinas.
