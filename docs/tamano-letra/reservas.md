# Auditoría de tamaño de letra: módulo Reservas

Solo lectura. Escala: 3xs=9, 2xs=10, xs=11, sm=14, base=16 px. Criterios: >=12 px metadatos, >=14 px operativo, >=16 px campos e importes.

## Resumen

- El módulo tiene 55 usos de tamaño <12 px (23 `text-3xs`, 22 `text-2xs`, 10 `text-xs`) y ningún `text-base`; fecha, hora y adelanto están en 9-11 px, por debajo del 16 px recomendado.
- Críticos: importes S/ a 9-10 px (calendario, detalle, lista), botones a 9-10 px (categorías, "Agregar", Cancelar/Crear reserva, pax), MAYÚSCULAS con tracking a 9-10 px e inputs a 9-11 px.
- El mayor riesgo de desborde está en las tarjetas de reserva del calendario (columna mín. 200 px, altura según duración, `overflow-hidden`) y en la línea "A cuenta de S/..." del detalle.

## Tabla por archivo (conteo de clases de tamaño)

| Archivo | 3xs (9) | 2xs (10) | [Npx] | xs (11) | sm (14) | base (16) | lg-3xl |
|---|---|---|---|---|---|---|---|
| components/reservas/CalendarioReservas.tsx | 3 | 3 | 0 | 1 | 0 | 0 | 0 |
| components/reservas/DetalleReservaModal.tsx | 6 | 11 | 0 | 3 | 5 | 0 | 5 |
| components/reservas/NuevaReservaModal.tsx | 14 | 6 | 0 | 3 | 0 | 0 | 1 |
| pages/ReservasPage.tsx | 0 | 2 | 0 | 3 | 2 | 0 | 3 |

Nota: `Button size="sm"` (11 px, min-h 32 px) y `Badge` (11 px) heredan tamaño del primitivo; se usan en ReservasPage:123,131-137 y en los badges de estado/recurso (ReservasPage:205,217; Detalle:280). Conviene arreglarlos en el primitivo (ver Riesgos).

## Lista priorizada

### CRÍTICO

Importes <14 px
- CalendarioReservas.tsx:110 adelanto "S/ n" en tarjeta: `text-3xs` -> `text-xs` (12); 14 solo si se reordena la tarjeta.
- DetalleReservaModal.tsx:372 precio de producto en lista de consumos: `text-3xs` -> `text-sm`.
- DetalleReservaModal.tsx:296 "A cuenta de S/ total (Total con consumos)": `text-3xs` -> `text-xs`/`text-sm`; texto largo, permitir salto de línea.
- DetalleReservaModal.tsx:387 "N unidades • S/ precio" de consumo: `text-2xs` -> `text-sm`.
- NuevaReservaModal.tsx:293 precio/duración por recurso en tarjeta: `text-3xs` -> `text-xs`/`text-sm`.
- NuevaReservaModal.tsx:392 "Total Estimado": `text-3xs` -> `text-xs`; comprobar que el importe de la línea siguiente sea >=16 (`text-base`+).
- ReservasPage.tsx:236 método de adelanto junto al importe: `text-2xs` -> `text-xs`; el importe de ReservasPage:~235 no lleva clase de tamaño: fijar `text-sm`/`text-base`.

Botones <14 px
- DetalleReservaModal.tsx:321 botón "Agregar" consumos: `text-2xs` -> `text-sm` (y `py-1` -> `py-2` para altura táctil).
- DetalleReservaModal.tsx:333,342 chips de categoría: `text-3xs` -> `text-sm` (mínimo `text-xs`).
- DetalleReservaModal.tsx:425 botón "Cobro de Saldo": `text-xs` -> `text-sm`.
- NuevaReservaModal.tsx:465 Cancelar y :471 Crear/Iniciar reserva: `text-2xs` -> `text-sm`.
- NuevaReservaModal.tsx:312 botones de capacidad (pax): `text-3xs` -> `text-sm`.
- NuevaReservaModal.tsx:230 pastilla "temporal": `text-3xs` -> `text-xs`.
- ReservasPage.tsx:92,99 pestañas Calendario/Lista (MAYÚSCULAS, widest): `text-xs` -> `text-sm`.
- ReservasPage.tsx:123,131-137 `Button size="sm"` (11 px): vía primitivo, `sm` -> `text-sm`.

Inputs <16 px
- NuevaReservaModal.tsx:328,338,352 Fecha/Inicio/Minutos: `text-xs` -> `text-base`.
- NuevaReservaModal.tsx:381 select de método de adelanto: `text-3xs` -> `text-base`.
- DetalleReservaModal.tsx:355 buscador de producto (`h-8 text-xs`): `text-xs` -> `text-base` (y `h-8` -> `h-10`).
- Inputs sin clase de tamaño (heredan 16 px en escritorio): NuevaReservaModal:239,247,256,369,421,430,443; Detalle:411,438,452. Verificar que el primitivo no los reduzca; las etiquetas que los acompañan están a 9 px.

MAYÚSCULAS con tracking <12 px
- DetalleReservaModal.tsx:316 (2xs, widest), 410/421 (2xs, widest), 437/451 (3xs, widest): -> `text-xs`.
- NuevaReservaModal.tsx:225, 278, 366 (2xs, widest): -> `text-xs`; :305 (3xs, tight) -> `text-xs`.
- ReservasPage.tsx:92,99 (11 px, widest): -> `text-sm`.

### RECOMENDADO

- NuevaReservaModal.tsx:323,333,343 etiquetas Fecha/Inicio/Minutos (3xs, MAYÚSCULAS): -> `text-xs`.
- NuevaReservaModal.tsx:420,429,442 Llaves/Efectivo/Yape (3xs): -> `text-xs`.
- NuevaReservaModal.tsx:292 nombre de recurso en tarjeta (2xs, MAYÚSCULAS, truncate): -> `text-xs`/`text-sm`.
- NuevaReservaModal.tsx:412 "Iniciar servicio ahora (Check-in)" (3xs, es una acción): -> `text-xs`/`text-sm`.
- NuevaReservaModal.tsx:460 mensaje de error (3xs): -> `text-sm`.
- DetalleReservaModal.tsx:254,277,290,304 rótulos de sección (2xs, MAYÚSCULAS): -> `text-xs`.
- DetalleReservaModal.tsx:371 nombre de producto (2xs): -> `text-sm`.
- DetalleReservaModal.tsx:395 "Sin consumos extra" (2xs): -> `text-xs`.
- CalendarioReservas.tsx:96 nombre de cliente (2xs, MAYÚSCULAS, truncate): -> `text-xs`.
- CalendarioReservas.tsx:100 hora inicio-fin (2xs): -> `text-xs`.
- CalendarioReservas.tsx:42 hora del eje (2xs): -> `text-xs` (el eje mide w-20, cabe).
- CalendarioReservas.tsx:53 nombre del recurso (11 px, MAYÚSCULAS): -> `text-sm`.
- ReservasPage.tsx:185 duración "N min" (2xs, MAYÚSCULAS): -> `text-xs`.
- ReservasPage.tsx:196 código de reserva (xs): -> `text-sm`.

### TOLERABLE (12 px)

- CalendarioReservas.tsx:54 y :106 badges de tipo/estado (3xs): -> `text-xs` (12); no pasar de ahí por espacio.
- DetalleReservaModal.tsx:228 código en monoespaciada (xs): 12 px es suficiente.
- Badges de estado/recurso en ReservasPage:205,217 y Detalle:280 (11 -> 12 vía primitivo).

## Riesgos

- Calendario (lo más delicado): columna `min-w-[200px]`, tarjetas con `p-2`, `left-1 right-1`, `overflow-hidden`, altura = duración (una hora = h-16 = 64 px). Una reserva de 30-45 min mide 32-48 px: dos líneas a 12 px más 16 px de padding apenas caben; a 14 px se cortan. Recomendación: nombre y hora a `text-xs` (12), no a 14. El badge y el adelanto solo aparecen con `height > 50`; subir ese umbral (~64) o mostrar solo el adelanto. El adelanto "S/ n" junto al badge de estado puede desbordar a 200 px: `flex-wrap` o línea propia.
- Cabecera de recurso (h-14, 56 px): nombre a 14 px MAYÚSCULAS más badge de 12 px entran, pero los nombres largos necesitan `truncate` (hoy no lo tienen).
- Eje de horas `w-20`: 12 px sobra; sin riesgo.
- Modal de detalle: la línea :296 es la más larga; a 12-14 px envuelve a dos líneas, aceptable mientras el contenedor no tenga alto fijo. Los chips de categoría (`whitespace-nowrap`) crecen y solo añaden scroll horizontal.
- NuevaReservaModal: la rejilla Fecha/Inicio/Minutos (h-10, 3 columnas) a `text-base` puede quedar justa en móvil con `input type=date`; el select de adelanto (:381) comparte fila con otro campo, revisar ancho. Los botones del pie con `text-sm` caben en `h-11`.
- Primitivos: subir `Button sm` y `Badge` afecta a todo el sistema (alturas incluidas); si se hace por clase local, limitarlo a este módulo. Subir el piso en `index.css` (9/10/11 -> 11/12/12) resuelve gran parte de lo recomendado/tolerable, pero los críticos requieren cambio explícito de clase.
- Este módulo no usa `TicketBoleta`; no afecta a la impresión.
