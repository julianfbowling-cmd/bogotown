// Oficio de los negocios que trae OpenStreetMap en la zona; ni nombres ni teléfonos.
//   node source/engativa/locales.mjs <respuesta de Overpass.json>     node[shop]; node[amenity]; con out geom
import {readFileSync,writeFileSync} from 'node:fs'
import {aJuego} from '../vacios/aerea.mjs'
const de={bakery:'panaderia',pastry:'panaderia',confectionery:'panaderia',pharmacy:'drogueria',chemist:'drogueria',hairdresser:'peluqueria',beauty:'peluqueria',stationery:'papeleria',copyshop:'papeleria',books:'papeleria',mobile_phone:'celulares',electronics:'celulares',computer:'celulares',
 greengrocer:'fruver',butcher:'carnes',seafood:'carnes',variety_store:'miscelanea',gift:'miscelanea',toys:'miscelanea',party:'miscelanea',houseware:'miscelanea',department_store:'miscelanea',clothes:'moda',shoes:'moda',fashion:'moda',boutique:'moda',tailor:'moda',fabric:'moda',
 hardware:'ferreteria',doityourself:'ferreteria',paint:'ferreteria',electrical:'ferreteria',trade:'ferreteria',convenience:'tienda',supermarket:'tienda',alcohol:'tienda',beverages:'tienda',kiosk:'tienda',dairy:'tienda',deli:'tienda',general:'tienda',
 restaurant:'comida',fast_food:'comida',cafe:'panaderia',bar:'tienda',pub:'tienda',bicycle:'taller',car_repair:'taller',tyres:'taller',motorcycle:'taller',motorcycle_repair:'taller',car_parts:'taller'}
const l=[];for(const e of JSON.parse(readFileSync(process.argv[2])).elements){const o=e.type==='node'&&(de[e.tags?.shop]??de[e.tags?.amenity]);if(o)l.push([...aJuego(e.lon,e.lat).map(v=>Math.round(v*10)/10),o])}
l.sort((a,b)=>a[0]-b[0]);writeFileSync(new URL('locales.json',import.meta.url),'[\n'+l.map(e=>JSON.stringify(e)).join(',\n')+'\n]\n');console.log(l.length+' negocios')
