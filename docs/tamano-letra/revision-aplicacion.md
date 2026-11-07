# Revisión de la aplicación del aumento de letra

Revisión solo de lectura sobre `git diff` (sin commits, sin build). Fecha: 2026-11-06.
Alcance: 41 archivos modificados en `frontend/src`; se ignoran `letra.ts`, `useLetra.ts`,
`SelectorLetra.tsx`, `main.tsx`, `index.html` (otro agente) y `pages/auth/*` (login).

## Veredicto global

**Aprobado con reparos menores.** No hay violaciones graves de la regla «solo clases de tamaño».
Se comprobó con un script que compara cada par de líneas -/+ de `git diff -U0` tras normalizar
`text-(3xs|2xs|xs|sm|base|lg|xl|[Npx])` y `tracking-*`: solo difieren 3 archivos (abajo).

## (a) Violaciones / desviaciones de la regla

| Archivo:línea | Hallazgo | Gravedad |
|---|---|---|
| `components/ui/Input.tsx:50` y `ui/Textarea.tsx:50` | `clsx('text-xs', error ? ...)` pasó a `clsx(error ? 'text-sm' : 'text-xs', error ? ...)`. Sigue siendo solo tamaño, pero se añadió una ternaria. `Select.tsx` usa `text-sm` fijo. | Menor. Más limpio: `text-sm` fijo como en Select. |
| `pages/ActiveAccountsPage.tsx:221` | Se **añadió** `text-sm` a un span que no tenía clase de tamaño (heredaba `text-xs`). Solo tamaño, pero cambia 12 a 14 px donde antes no había clase. | Menor; confirmar que es intencionado. |
| `pages/auth/PanelPromocional.tsx:88,92,164` | Cambia `#0c141b` por `#022C22` (color). | Fuera de alcance (login, lo lleva otro); se anota por si se mezcla con este lote. |
| `main.tsx:5,33` | Líneas nuevas (`iniciarLetra`). | Otro agente; ignorado. |

Ninguna otra línea cambia color, borde, radio, sombra, padding, altura, ancho, texto ni lógica.

## (b) Ticket de venta

- `git diff --stat -- frontend/src/components/boletas`: **vacío**. OK.
- `TicketBoleta.tsx:123`: el `div` raíz conserva `data-ticket`.
- El clon de impresión se marca con `data-ticket-print-root` (`TicketBoleta.tsx:73`) y es hijo de `body`.
- `index.css:720-731`: bloque `[data-ticket], [data-ticket-print-root]` fija 3xs 9, 2xs 10, xs 11, sm 14, base 16,
  lg 18, xl 22, 2xl 28, 3xl 34 px. Coincide con la escala original de `HEAD`. Cubre 3xs a 3xl.
- Funciona porque `@theme` (no `inline`) hace que las utilidades lean `var(--text-*)`; la declaración directa sobre el
  elemento gana a la heredada de `html[data-letra]`. El clon queda cubierto porque `[data-ticket-print-root]` fija las variables
  y las hereda su `[data-ticket]` interior.
- El bloque está **fuera** de `@media`, y el `@media print` (`index.css:638-707`) solo toca color, fondo, borde y visibilidad,
  no `font-size` ni `--text-*`: no anula la congelación. OK.
- Salvedad: `text-4xl` o superiores no se congelan (las boletas solo usan xs, sm, base, 2xs, 3xs).

## (c) Escala (px)

| Token | normal | grande | muy grande |
|---|---|---|---|
| 3xs | 11 (0.6875) | 12 | 13 |
| 2xs | 12 (0.75) | 13 | 14 |
| xs | 12 (0.75) | 13 | 14 |
| sm | 14 | 15 | 16 |
| base | 16 | 17 | 18 |
| lg | 18 | 19 | 20 |
| xl | 22 | 23 | 24 |
| 2xl | 28 | 29 | 30 |
| 3xl | 34 | 35 | 36 |

Monótona en cada columna y cada paso >= al nivel anterior. 2xs y xs coinciden en los tres niveles (esperado).
Normal cumple lo pedido (0.6875 / 0.75 / 0.75).

## (d) Riesgos de desborde

| Punto | Riesgo | Arreglo mínimo sugerido |
|---|---|---|
| `components/reportes/AjusteAdminModal.tsx:820` (CTA «Listo, Volver al Resumen») | **Alto en móvil**: `px-12` (96 px) + `tracking-[0.3em]` + 24 caracteres con `text-sm`. A 375 px no cabe. | `tracking-[0.3em]` a `tracking-widest` y `px-12` a `px-6 sm:px-12` (o `w-full sm:w-auto`). |
| `pages/ActiveAccountsPage.tsx:339` («Consumo») y `:352` («Cobrar» / «DAR SALIDA») | **Medio**: `flex-1` / `flex-[1.5]`, `text-sm uppercase tracking-wide`, sin `whitespace-nowrap`, `h-11` fija. En tarjeta estrecha «DAR SALIDA» puede partirse y salirse de `h-11`; más probable en muy grande. | `whitespace-nowrap` en ambos; si hace falta `px-2`. |
| `pages/ActiveAccountsPage.tsx:303-323` (pie «Total Personas», «Adelanto», «Saldado») | **Medio**: fila `justify-between` con etiqueta uppercase `tracking-wider` y badges a `text-sm`; sin `flex-wrap` ni `min-w-0`. | `flex-wrap gap-y-1` en `:303` y `:310`; `whitespace-nowrap` en el badge `:313`. |
| `pages/DashboardPage.tsx:215,223,258` (botones Rechazar, Aprobar, `h-6`) | **Bajo-medio**: `h-8 px-2/3 text-xs uppercase` con icono; `h-6` (24 px) con texto de 14 px en muy grande queda justo. | `whitespace-nowrap` en los botones; en `:258` `h-6` a `min-h-6 py-0.5`. |
| `pages/DashboardPage.tsx:250` | Bajo: `truncate max-w-[120px]`, solo se verá más corto. | Ninguno. |
| `components/caja/CierreCajaModal.tsx:177,188,194` | **Bajo**: `:177` ya lleva `truncate` y `min-w-0`. En `:188/:194` «Ventas en efectivo» puede partirse en 2 líneas (sin altura fija, no rompe). | Ninguno obligatorio. |
| `components/timers/PanelTimersActivos.tsx:65,93,106,114` | **Bajo**: botón `h-8 px-3 text-sm` cabe; badge «No Iniciado» puede forzar salto de línea. | Si se ve mal, `whitespace-nowrap` en `:106`. |
| `pages/ingresos/NewIngresoPage.tsx:926,930,955` | **Bajo**: etiquetas `text-xs uppercase tracking-[0.1em]` en `flex-wrap`, con `pr-18/20` ya reservado. `:818` «Total cuenta» (`text-sm tracking-[0.14em]`) algo justo en muy grande. | Ninguno; en `:818` considerar `tracking-widest`. |
| `components/reservas/CalendarioReservas.tsx` | **Medio**: celdas de reserva de `text-2xs`/`text-3xs` (10/9 px) a `text-xs` (12 px; 14 en muy grande) dentro de bloques de altura = duración. Una reserva corta (30 min) con nombre + hora + badge + adelanto puede desbordar en vertical. La cabecera de recurso pasa a `text-sm` uppercase y puede cortar nombres largos. | `overflow-hidden` y `leading-tight` en el contenedor de la reserva; `truncate` en el nombre del recurso. No tocar alturas. |
| `components/ui/DataTable.tsx` | Sin cambios en el archivo; escala por tokens. `minWidth` fijo da scroll horizontal; cabeceras con `whitespace-nowrap` ensanchan columnas (esperado). | Ninguno. |
| `components/ui/Button.tsx` (`sm`: `min-h-8 ... text-sm`) | Bajo: usa `min-h`, puede crecer. | Ninguno. |

## Veredicto por módulo

| Módulo | Veredicto |
|---|---|
| ui (Button, Input, Select, Textarea) | OK con reparo (ternaria en Input/Textarea) |
| layout (Header) | OK (el resto del diff es del otro agente) |
| caja (CierreCaja, HistorialCaja, CajaPage) | OK |
| cuentas (Checkout, Consumo, ServiceTimer) | OK |
| ActiveAccountsPage | **Con reparos**: botones 339/352, pie 303-323, línea 221 |
| ingresos (AddPersonas, CustomerSelector, DetalleIngreso, NewCustomer, NewIngresoPage) | OK |
| productos | OK |
| reportes (DetalleVenta, SolicitarAjuste, HistorialVentas) | OK |
| AjusteAdminModal | **Con reparos**: línea 820 |
| reservas (Calendario) | **Con reparos**: celdas de altura variable |
| reservas (DetalleReserva, NuevaReserva, ReservasPage) | OK |
| timers | OK |
| DashboardPage, InicioResumen | OK con reparo menor |
| admin (Facturacion, StaffManagement, Usuarios) | OK |
| BoletaViewPage, ErrorBoundary, BloqueSoporte | OK |
| boletas/* | OK, sin cambios (verificado) |
| auth/PanelPromocional | Fuera de alcance (contiene cambios de color) |

Rechazado: ninguno.

## (e) Restos de `text-3xs`, `text-2xs` y `text-[Npx]`

Fuera de `components/boletas`, `ReporteSesionModal` y `pages/auth` quedan **7 usos en componentes** (todos `text-2xs`),
más 8 líneas en `index.css` que son definiciones de tokens, no usos.

- `components/ErrorBoundary.tsx:47`
- `components/reportes/AjusteAdminModal.tsx:319` y `:360` (contador en cuadro `w-7 h-7`; 12 px cabe)
- `pages/ReportesPage.tsx:333, 337, 357, 383`
- `text-3xs`: 0 usos. `text-[Npx]`: 0 usos.
- `index.css:143,144` (normal), `:722,723` (ticket congelado), `:739,740` (grande), `:750,751` (muy grande).

Estos 7 ya suben por el piso global (2xs = 12 px). Pasarlos a `text-xs` daría el mismo valor y sería más homogéneo.
