// Trece celdas que faltaban en medio de Parques de Bogotá y El Recreo: se veía un hueco blanco entre conjuntos.
export const huecos='-52_48 -51_48 -52_49 -51_49 -50_49 -52_50 -51_50 -50_50 -49_50 -51_51 -50_51 -50_52 -50_53'.split(' ')
// Celdas del borde con Soacha con calles y sin un solo edificio: Catastro de Bogotá no llega y los pone OpenStreetMap.
export const vacias='-50_58 -49_58 -48_58 -48_59 -47_59 -47_58 -49_57 -50_57'.split(' ')
if(import.meta.url==='file://'+process.argv[1])console.log(JSON.stringify({huecos,vacias}))
