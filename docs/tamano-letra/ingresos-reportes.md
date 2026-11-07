# Auditoría de tamaño de letra: Ingresos / Reportes / Historial

Solo análisis (sin cambios de código). Escala real: 3xs=9, 2xs=10, xs=11, sm=14, base=16 px. Criterio: >=12 metadatos, >=14 operativo, >=16 campos e importes.

## Resumen

- El módulo está dominado por `AjusteAdminModal.tsx`: 29 de los 31 usos <12 px (13 `3xs` + 16 `2xs`), con MAYÚSCULAS+tracking a 9-10 px e importes de S/ a 9-10 px. Es un modal de administrador, pero lleva los peores casos.
- Lo operativo de recepción (`NewIngresoPage`, `PanelTimersActivos`, `DetalleIngresoModal`) casi no usa `3xs/2xs`, pero tiene muchos `text-xs` (11 px) en MAYÚSCULAS con tracking (total, adelanto, saldo) y botones a 11 px (Iniciar, Iniciar servicio).
- Historial, Pérdidas, gráficos y modales de venta están casi limpios: solo `text-xs` en metadatos/chips; el chip de filtro de Historial (táctil) merece subida.

## Tabla por archivo

Conteo de líneas con cada clase (`base+` = base/lg/xl/2xl/3xl). No hay `text-[Npx]` en todo el alcance.

| Archivo | 3xs | 2xs | xs | sm | base+ |
|---|---|---|---|---|---|
| components/ingresos/AddPersonasModal.tsx | 0 | 1 | 0 | 1 | 2 |
| components/ingresos/CustomerSelector.tsx | 0 | 1 | 3 | 2 | 2 |
| components/ingresos/DetalleIngresoModal.tsx | 0 | 3 | 4 | 8 | 1 |
| components/ingresos/NewCustomerModal.tsx | 0 | 0 | 1 | 3 | 1 |
| pages/ingresos/NewIngresoPage.tsx | 0 | 0 | 9 | 14 | 18 |
| components/reportes/AjusteAdminModal.tsx | 13 | 16 | 11 | 9 | 12 |
| components/reportes/DetalleVentaModal.tsx | 0 | 0 | 5 | 3 | 2 |
| components/reportes/SolicitarAjusteModal.tsx | 0 | 0 | 1 | 4 | 1 |
| components/reportes/MetodosPagoChart, ProductosChart, VentasChart | 0 | 0 | 0 | 1 c/u | 0 |
| components/timers/ExtenderTiempoModal.tsx | 0 | 0 | 2 | 0 | 3 |
| components/timers/NotificacionReservaModal.tsx | 0 | 0 | 0 | 1 | 10 |
| components/timers/PanelTimersActivos.tsx | 0 | 1 | 5 | 1 | 1 |
| components/timers/ServicioTimer.tsx | 0 | 1 | 0 | 1 | 0 |
| pages/HistorialVentasPage.tsx | 0 | 0 | 5 | 5 | 6 |
| pages/PerdidasPage.tsx | 0 | 0 | 0 | 7 | 3 |

Los gráficos (Recharts) fijan ejes/leyendas por props, no auditados aquí.

## Lista priorizada

### CRÍTICO

Importes <14 px:
- `AjusteAdminModal.tsx:322, 363` text-3xs (9) importe S/ de ítem -> text-sm. Riesgo medio (nombre con `max-w-[120px]`, fila flex).
- `AjusteAdminModal.tsx:800` text-2xs (10) precio S/ en tarjeta de producto -> text-sm. Riesgo medio (rejilla estrecha, `line-clamp-2 h-7`).
- `AjusteAdminModal.tsx:384` text-2xs fila «Pagado al Inicio (-)» (importe ya text-sm) -> etiqueta text-xs. Riesgo bajo.
- `AjusteAdminModal.tsx:279` text-xs filas de desglose con importes -> text-sm. Riesgo bajo.
- `AjusteAdminModal.tsx:398` text-3xs «Total Estimado», tracking 0.3em (el importe 3xl está bien) -> text-xs y tracking-widest. Riesgo medio.

MAYÚSCULAS con tracking <12 px:
- `AjusteAdminModal.tsx` 3xs (9 px) -> text-xs como mínimo: 321, 362 (nombres de ítem, tracking-tighter + truncate), 398, 627, 668, 687, 715, 799. Riesgo alto en 687/715/799 (rejilla).
- `AjusteAdminModal.tsx` 2xs (10 px) -> text-xs: 254, 264, 307, 348, 462, 566, 621, 730, 797, 814. Riesgo medio; bajar tracking de 254 (0.2em) a widest.
- `AjusteAdminModal.tsx:198, 212, 226, 240` text-xs + tracking-widest en las 4 tarjetas de acción -> text-sm. Riesgo medio (rejilla, texto corto).
- `AjusteAdminModal.tsx:473, 519, 551, 612` text-xs MAYÚSCULAS tracking-widest -> text-sm (473 y 612 son frases largas: saltarán de línea, aceptable).
- `NewIngresoPage.tsx:818` «Total cuenta» (xs, tracking .14em) -> text-sm; 926, 930, 955 «Adelanta / Queda debiendo» (xs, tracking .1em) -> text-sm. Riesgo bajo-medio: verificar que «Queda debiendo» no trunca en tablet.
- `NewIngresoPage.tsx:731` text-xs uppercase unidad -> text-sm. Riesgo bajo.
- `CustomerSelector.tsx:141` «Consultando RENIEC...» xs tracking-widest -> text-sm; 146 badge «DNI Encontrado» text-2xs font-black tracking-widest -> text-xs. Riesgo bajo.
- `ExtenderTiempoModal.tsx:78` text-xs MAYÚSCULAS tracking -> text-sm. Riesgo bajo.
- `PanelTimersActivos.tsx:95, 97` text-xs font-black uppercase (cliente y hora «Fin») -> text-sm. Riesgo medio: panel estrecho, nombres largos.

Botones <14 px:
- `DetalleIngresoModal.tsx:164` «Iniciar servicio» text-xs uppercase en h-9 -> text-sm y h-10. Riesgo bajo.
- `PanelTimersActivos.tsx:106` «Iniciar» text-xs en h-8 (32 px) -> text-sm y h-10, revisar px-3. Riesgo medio.
- `AjusteAdminModal.tsx:479` botones de método de pago text-xs -> text-sm; 737 botón text-3xs -> text-sm; 820 CTA text-xs con tracking-[0.3em] y px-12 -> text-sm con tracking-widest (con 0.3em desborda).
- `HistorialVentasPage.tsx:413` chips de filtro táctiles text-xs -> text-sm. Riesgo bajo (verificar wrap).

Inputs <16 px:
- `AjusteAdminModal.tsx:569, 628, 761` input/textarea text-sm (14) -> text-base (16). Riesgo bajo (569, 628), medio (761, tarjeta de rejilla). La línea 524 ya es text-3xl.
- `NewIngresoPage`, `NewCustomerModal`, `CustomerSelector` usan el componente `Input` (16 px); sin hallazgos.

### RECOMENDADO

- `DetalleIngresoModal.tsx:142` badge contador 2xs -> xs; 156 badge 2xs uppercase -> xs; 309 2xs uppercase -> xs; 206 xs uppercase aviso -> sm; 186 cuenta atrás (className text-xs sobre ServicioTimer) -> sm; 303 inicial en círculo w-8 h-8, tolerable.
- `AddPersonasModal.tsx:127` subtítulo de categoría 2xs -> xs.
- `ServicioTimer.tsx:133` etiqueta 2xs uppercase tracking-wider -> xs; la cuenta atrás text-sm font-mono -> text-base donde se lea a distancia. Riesgo medio: recibe `className` externo, revisar cada consumidor.
- `PanelTimersActivos.tsx:93` badge «No Iniciado» 2xs -> xs; 65 contador y 114 timer xs -> sm.
- `NewIngresoPage.tsx:115, 147` pastillas numéricas xs -> sm; 122 pista xs -> sm; 825 aviso con importes xs -> sm.
- `DetalleVentaModal.tsx:60-100` rótulos xs semibold -> sm; 100 «Total» -> sm/base.
- `HistorialVentasPage.tsx:223, 234, 256` código/serie mono xs (tolerable, subir a 12); 274 badge de tipo uppercase xs -> 12.
- `CustomerSelector.tsx:126, 149`, `NewCustomerModal.tsx:239`, `SolicitarAjusteModal.tsx:52`: ayudas xs -> sm si son operativas.
- `ExtenderTiempoModal.tsx:96` «Costo adicional previsto» xs (acompaña importe) -> sm.

### TOLERABLE

- `AjusteAdminModal.tsx:520, 613` ayudas 2xs -> mínimo xs; 622, 731 subtextos 3xs -> xs. Sin urgencia (modal de admin).
- text-xs de metadatos en Historial y modales de venta, si la escala sube a 12 px.
- `PerdidasPage.tsx` y `NotificacionReservaModal.tsx`: sin cambios.

## Riesgos

- Subir la escala en `index.css` (3xs/2xs/xs a 11/12/12) arregla la mayoría de este módulo sin tocar archivos, pero los MAYÚSCULAS con tracking 0.2em/0.3em de `AjusteAdminModal` (254, 398, 668, 820) crecerán mucho y pueden desbordar; bajar a tracking-widest.
- Desborde: rejillas de `AjusteAdminModal` (321/362/687/715/797-800) con truncate, `max-w-[120px]`, `line-clamp-2 h-7`; panel estrecho de `PanelTimersActivos` (95-114); resumen de cobro de `NewIngresoPage` (926-955) en tablet.
- Altura de botones: h-8/h-9 (PanelTimersActivos:106, DetalleIngresoModal:164) están bajo los 40 px táctiles; subir texto sin subir altura deja el botón apretado.
- `ServicioTimer` recibe `className` externo: cambiar su tamaño por defecto puede ser sobrescrito según el consumidor.
- Este alcance no contiene `TicketBoleta`; un cambio en tokens globales sí lo alteraría (ver docs/propuesta-tamano-letra.md).
- Gráficos Recharts: tamaños por props, fuera de esta auditoría.
