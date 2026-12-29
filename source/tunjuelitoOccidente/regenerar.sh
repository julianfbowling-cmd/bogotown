#!/bin/sh
# Todo lo de Venecia, Madelena y la ladera, en orden: datos y cercos, celdas de sedes.js y cerramientos por celda.
set -e
cd "$(dirname "$0")/../.."
uv run -q --with shapely python source/tunjuelitoOccidente/predios.py
node source/tunjuelitoOccidente/nivelar.mjs
node source/tunjuelitoOccidente/escaleras.mjs
node source/tunjuelitoOccidente/contencion.mjs
node source/tunjuelitoOccidente/comercio.mjs
node source/tunjuelitoOccidente/gente.mjs
node source/tunjuelitoOccidente/celdas.mjs
node source/predios/cerramientos.mjs > /dev/null
