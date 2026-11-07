# Tamaño de letra: Caja / Inicio / Layout

Auditoría de solo lectura. Escala real (`index.css:143-146`): 3xs=9, 2xs=10, xs=11, sm=14, base=16 px. Criterios: >=12 metadatos, >=14 operativo, >=16 campos e importes.

## Resumen

- Este módulo está bastante mejor que el resto: solo 3 usos de 2xs en CajaPage, 3 en HistorialCajaModal y 6 (2 3xs + 4 2xs) en DashboardPage; no hay `text-[Npx]` ni `3xs` en Caja/Layout.
- Los críticos reales son los botones táctiles de DashboardPage (solicitudes de anulación a 9-10 px, MAYÚSCULAS con `font-black`) y un importe a 11 px (`DashboardPage:206`). En CajaPage los importes grandes ya son 24 px; solo hay tres badges/etiquetas a 10 px.
- La mayor parte del módulo usa `text-xs` (11 px): si se aplica el paso 1 de la propuesta (xs 11->12, 2xs 10->12, 3xs 9->11) se corrige casi todo sin tocar archivos; quedan solo los botones y MAYÚSCULAS con tracking, que conviene migrar a `text-sm`/`text-xs`.

## Tabla por archivo

| Archivo | 3xs | 2xs | [Npx] | xs | sm | base+ | Lo más pequeño |
|---|---|---|---|---|---|---|---|
| pages/CajaPage.tsx | 0 | 3 | 0 | 8 | 13 | 9 | 360, 368, 380 (2xs) |
| components/caja/AperturaCajaModal | 0 | 0 | 0 | 0 | 4 | 2 | nada |
| components/caja/CierreCajaModal | 0 | 0 | 0 | 6 | 7 | 9 | 177, 188, 194 (xs MAYÚSCULAS) |
| components/caja/HistorialCajaModal | 0 | 3 | 0 | 5 | 1 | 0 | 76, 90, 100 (2xs); 110/120 importes xs |
| components/caja/RegistroMovimientoModal | 0 | 0 | 0 | 0 | 7 | 2 | nada |
| components/caja/ReporteSesionModal | 0 | 18 | 0 | 20 | 12 | 9 | No tocar: CSS propio de impresión (window.open); solo mencionado |
| pages/InicioResumen.tsx | 0 | 0 | 0 | 2 | 14 | 2 | 68 (nota de KPI), 72 (detalle) a xs |
| pages/DashboardPage.tsx | 2 | 4 | 0 | 4 | 6 | 1 | 258 (3xs), 270 (3xs), 215/223 (2xs botones) |
| components/layout/Header.tsx | 0 | 0 | 0 | 4 | 8 | 1 | 129 (contador campana xs en círculo 16 px) |
| components/layout/MobileNav.tsx | 0 | 0 | 0 | 1 | 0 | 0 | 46 (etiqueta de navegación inferior xs) |
| components/layout/SelectorTema.tsx | 0 | 0 | 0 | 2 | 0 | 0 | 33, 50 (xs; botones min-h-10) |
| components/layout/Sidebar.tsx | 0 | 0 | 0 | 2 | 1 | 1 | 135, 169 (xs, 169 MAYÚSCULAS tracking) |
| components/layout/MainLayout.tsx | 0 | 0 | 0 | 0 | 0 | 0 | nada |

## Lista priorizada

### Crítico

| Ubicación | Qué es | Cambio | Riesgo de desborde |
|---|---|---|---|
| DashboardPage:258 | Botón táctil h-6 (24 px), 9 px, MAYÚSCULAS font-black | `text-3xs` -> `text-xs` (idealmente `text-sm`) y `h-6` -> `h-8`/`h-10` | Medio: botón dentro de fila de notificación; revisar ancho |
| DashboardPage:215 | Botón Rechazar, 10 px MAYÚSCULAS | `text-2xs` -> `text-sm`, `h-8` -> `h-10` | Medio: dos botones en una fila; pueden pasar a wrap |
| DashboardPage:223 | Botón Aprobar, 10 px MAYÚSCULAS | `text-2xs` -> `text-sm`, `h-8` -> `h-10` | Idem |
| DashboardPage:206 | Importe S/ de solicitud, 11 px | `text-xs` -> `text-sm` (mejor `text-base cifras`) | Bajo: va junto a un badge |
| DashboardPage:270 | Badge APROBADA/RECHAZADA 9 px | `text-3xs` -> `text-xs` | Bajo |
| DashboardPage:210 | "De: solicitante", 10 px MAYÚSCULAS tracking-tighter | `text-2xs` -> `text-xs`, quitar uppercase si apura | Medio: nombre largo; ya hay truncado en otras líneas |
| CajaPage:240, 275 | Botones Ver/Anular h-7 (28 px) a 11 px | `h-7 text-xs` -> `h-10 text-sm` (o al menos `h-8 text-sm`) | Medio: botones en cabecera de tarjeta |
| CajaPage:380 | Etiqueta MAYÚSCULAS 10 px con tracking-wider | `text-2xs` -> `text-xs` | Bajo |
| HistorialCajaModal:76, 90 | Etiqueta de hora/estado MAYÚSCULAS 10 px | `text-2xs` -> `text-xs` | Bajo |
| HistorialCajaModal:110, 120 | Importes (sobrante/faltante) 11 px font-black | `text-xs` -> `text-sm` | Bajo-medio: pastillas en columna estrecha |
| HistorialCajaModal:141 | Botón "Reporte" 11 px | `text-xs` -> `text-sm` | Bajo (w-full en móvil) |
| CierreCajaModal:177, 188, 194 | Etiquetas MAYÚSCULAS 11 px de arqueo | `text-xs` -> `text-sm` (o 12 por token) | Medio: tres columnas de montos |

### Recomendado

| Ubicación | Qué es | Cambio |
|---|---|---|
| CajaPage:206, 251, 286, 319 | Subtítulo bajo cada KPI de caja | `text-xs` -> `text-sm` |
| CajaPage:350 | Hora del movimiento | `text-xs` -> `text-sm` |
| CajaPage:360, 368 | Badge tipo y contador, 10 px | `text-2xs` -> `text-xs` |
| CajaPage:442 | "Total recaudado" | `text-xs` -> `text-sm` |
| CierreCajaModal:134, 167, 228 | Textos de ayuda/diferencia | `text-xs` -> `text-sm` (228 es dato operativo) |
| HistorialCajaModal:73, 87 | Fecha de apertura/cierre | `text-xs` -> `text-sm` |
| HistorialCajaModal:100 | Badge de estado | `text-2xs` -> `text-xs` |
| DashboardPage:197 | Contador de pendientes | `text-xs` (queda en 12 por token) |
| DashboardPage:208, 250, 281 | Motivo, nombre, hora de resolución | 208/250 `text-xs` -> `text-sm`; 281 `text-2xs` -> `text-xs` |
| InicioResumen:68 | Nota del KPI (`text-xs`) | `text-sm` |
| InicioResumen:72 | Detalle de "Ahora mismo" | `text-sm` |
| MobileNav:46 | Etiqueta de navegación táctil | `text-xs` (12 por token) o `text-sm` si caben 5 ítems; truncate presente |
| Sidebar:169 | Rótulos de sección MAYÚSCULAS 11 px | `text-xs` (12 por token) |
| Sidebar:135 | Subtítulo del usuario | `text-xs` (12 por token) -> `text-sm` opcional |
| Header:154, 189 | Datos de perfil/notificación | `text-xs` -> `text-sm` |

### Tolerable

- Header:91 (marca "Sauna Tropical"), Header:129 (contador de campana; círculo de 16 px, subirlo obligaría a rediseñar el badge), SelectorTema:33 y 50 (leyenda y botones con `min-h-10`), CajaPage:350 si se deja a 12. Todos mejoran solo con el cambio de tokens.
- Importes grandes de CajaPage (`text-2xl` en 203, 248, 283, 316; `text-base` en 377, 443) cumplen el criterio.
- ReporteSesionModal: impresión con CSS propio; no tocar.

## Riesgos

- El cambio de tokens (xs 11->12, 2xs 10->12) afecta a todo `text-xs` de este módulo: revisar DashboardPage (filas con `truncate max-w-[120px]`), cabecera de CajaPage y las pastillas del Historial.
- Subir botones a `h-10` en DashboardPage cambia la altura de filas; las dos acciones lado a lado pueden saltar de línea en tarjetas estrechas (usar `flex-wrap`).
- MobileNav: con 5 ítems a 12-14 px el truncado puede comerse la etiqueta; mantener 12 px.
- Header:129: no subir de 11-12 px en el círculo de 16 px (desborde del contador de 2 dígitos).
- Los `h-6/h-7/h-8` de botones no escalan con la letra: cambiar tamaño y altura juntos.
- Fuera de alcance pero relacionado: ticket térmico y ReporteSesionModal deben blindarse como indica `docs/propuesta-tamano-letra.md`.
