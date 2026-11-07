# Tamaño de letra: boletas e impresión

Auditoría solo de lectura (código; no se imprimió en papel ni se abrió el navegador). Alcance: `components/boletas/*`, `pages/BoletaViewPage.tsx`, `components/caja/ReporteSesionModal.tsx` y el CSS de impresión.

## Resumen

- `TicketBoleta` depende **por completo de los tokens globales** (`text-3xs/2xs/xs/sm/base` = 9/10/11/14/16 px). Subir `--text-3xs/2xs/xs` en `index.css`, o añadir `data-letra`, **cambiaría el ticket térmico** (letra más ancha, menos caracteres por línea, más saltos de línea).
- El reporte de caja impreso (`window.open`) **no depende de los tokens**: usa CSS propio en px. El modal en pantalla sí. Además, por cómo se construye la ventana, el papel sale casi sin estilos (riesgo 3).
- Blindaje mínimo: un bloque `[data-ticket]` en `index.css` que fije `--text-*` en px; vale para pantalla, vista previa y copia de impresión. La legibilidad del ticket se evalúa aparte: 11 px (8,25 pt) es justo; 9-10 px (6,75-7,5 pt) son pequeños para papel térmico.

## Hechos del código que condicionan el análisis

- `index.css:143-151` define la escala en `@theme` (no `inline`): cada utilidad emite `font-size: var(--text-*)`. Redefinir la variable en un ancestro reescala todo lo de debajo.
- No hay `font-size` en `html`; `body` (`index.css:308`) no fija tamaño. `rem` = tamaño del navegador (16 px).
- El ticket se copia en `beforeprint` a `<body>` > `[data-ticket-print-root]` (`TicketBoleta.tsx:68-77`), **fuera de `.app-pos`**. Los tokens viven en `:root`, así que la copia los sigue heredando (y heredaría `html[data-letra]`).
- `@media print` (`index.css:638-707`): `@page { size: 80mm auto; margin: 0 }`, padding de 4 mm, color/fondo/bordes forzados a negro/blanco. **No toca ningún `font-size` ni `--text-*`.**
- Papel fijo de 80 mm; no hay soporte de 58 mm (`max-w-[80mm]` en `TicketBoleta.tsx:124`, `BoletaModal.tsx:128,133`, `BoletaViewPage.tsx:43,64,68`; `@page` y `width: 80mm` en CSS).

## Tabla de clases por archivo

TOKEN = depende de `--text-*` global. PX = px fijo propio.

### `components/boletas/TicketBoleta.tsx` (papel térmico): todo TOKEN, ningún px fijo

| Línea | Clase | Px hoy | Qué es |
|---|---|---|---|
| 124 | `text-xs` | 11 | Raíz del ticket; lo que no declare tamaño hereda 11 (`font-mono`) |
| 128 | `text-base` | 16 | Nombre del negocio |
| 129 | `text-xs` | 11 | RUC, celular, dirección |
| 154 | `text-2xs` | 10 | «Boleta de Venta Electrónica» |
| 157 | `text-sm` | 14 | Número SUNAT |
| 161 | `text-3xs` | **9** | «N.º interno» |
| 169 | `text-xs` | 11 | Fecha, boleta, cliente, DNI |
| 201 | `text-xs` | 11 | Tabla de ítems |
| 227 | `text-xs` | 11 | Subtotal, descuento, adelanto |
| 247 | `text-sm` | 14 | TOTAL A PAGAR |
| 252 | `text-2xs` | **10** | Método de pago, efectivo, yape (importes) |
| 272 | `text-xs` | 11 | «¡Gracias por su preferencia!» |
| 281 | `text-3xs` | **9** | Leyenda SUNAT obligatoria (MAYÚSCULAS) |

### Otros archivos de boletas (solo pantalla; deben subir con los tokens)

| Archivo:línea | Clase | Px hoy | Tipo |
|---|---|---|---|
| BoletaModal:86, PdfModal:59 | `text-base` | 16 | TOKEN (títulos) |
| BoletaModal:90,112; PdfModal:76 | `text-xs` | 11 | TOKEN |
| BoletaModal:111; PdfModal:83 | `text-sm` | 14 | TOKEN |
| BoletaModal:128,133 | `max-w-[80mm]` | n/a | PX (ancho del papel, no letra) |
| ComprobanteSunat:127,140,147,153,165,177 | `text-xs` | 11 | TOKEN |
| ComprobanteSunat:136 | `text-sm` | 14 | TOKEN |
| BoletaViewPage:47,56 | `text-xs` | 11 | TOKEN (botones, con `print-hidden` en la línea 43) |

### `components/caja/ReporteSesionModal.tsx`

**A) Marcado del modal (pantalla; es lo que se vuelca a la ventana de impresión): todo TOKEN.**

| Líneas | Clase | Px hoy | Dónde |
|---|---|---|---|
| 110 | `text-xl` | 22 | «SAUNA TROPICAL» |
| 115 | `text-2xl` | 28 | Número de acta |
| 114, 141, 239, 243, 248, 254 | `text-2xs` | **10** | «Acta de Cierre», Badge de estado, rótulos de método de pago |
| 275-281, 334-338 | `text-2xs` | **10** | Cabeceras de tablas de ventas y gastos |
| 111, 126-147, 166-169, 220, 272, 306, 331, 357, 374-379 | `text-xs` | 11 | Subtítulo, datos de operación, cabeceras del cuadre, cuerpo de tablas, notas |
| 99, 121, 124, 158, 163, 209, 216, 234, 268, 309, 327, 360 | `text-sm` | 14 | Botón, títulos de sección, cuadre, totales |
| 221 | `text-base` | 16 | Diferencia |
| 210, 217, 240, 244, 249, 255 | `text-lg` | 18 | Importes del cuadre y desglose |

**B) CSS propio de la ventana `window.open` (líneas 41-75): PX fijo, inmune a los tokens.**

| Línea | Regla | Px |
|---|---|---|
| 43 | `body` | 13 |
| 45-48 | `.titulo` 18, `.subtitulo` 11, `.acta-num` 24, `.acta-label` 10 | 10-24 |
| 50, 53, 54 | `.seccion-titulo` 13, `.dato-label` 12, `.dato-valor` 12 | 12-13 |
| 56, 57 | `th` 11, `td` 12 | 11-12 |
| 61, 63-65 | `.total-row td` 13, `.saldo-teorico td` 14, `.saldo-fisico td` 14, `.diferencia td` 13 | 13-14 |
| 68-70 | `.mov-table th` 10, `.mov-table td` 11, `.badge` 10 | 10-11 |

### Otro CSS de impresión

- `index.css:638-707`: `@media print` del ticket, sin tamaños de letra.
- `pages/ReportesPage.tsx:394-408`: `<style>` de impresión A4; no fija letra, así que ese A4 **sí hereda los tokens** (fuera de alcance, pero le afecta lo mismo).

## Riesgos

1. **El ticket cambia si se suben los tokens (opción c del informe).** `3xs` 9→11 (+22 %), `2xs` 10→12 (+20 %), `xs` 11→12 (+9 %). En monoespaciada, a 12 px cada carácter mide ~7,2 px = 1,9 mm: de unos 41 a unos 38 caracteres en los 72 mm útiles. Descripciones que ya no caben (CANT y TOTAL son `nowrap`), la leyenda SUNAT (línea 281, MAYÚSCULAS) pasa de 2 a 3 líneas, más papel por cobro. Nada se rompe de forma dura, pero el documento tributario deja de parecerse al que el cajero conoce.
2. **El ticket cambia con `data-letra` (opción d).** La copia de impresión está bajo `<body>` y `data-letra` iría en `<html>`, así que hereda igual. El informe propone envolver los overrides en `@media screen`: eso protege el papel pero **la vista previa de `BoletaModal` quedaría distinta del papel real** (el cajero vería un ticket grande y saldría uno pequeño). Hay que blindar el ticket también en pantalla, no solo en `print`.
3. **Hallazgo previo, independiente de la propuesta: el reporte de caja impreso sale casi sin estilos.** `handlePrint` (líneas 34-79) vuelca `printContent.innerHTML` en una ventana en blanco que **no carga la hoja de Tailwind**. El CSS inline define clases (`.header`, `.titulo`, `.seccion`, `.datos-grid`, `.badge`...) que **el marcado no usa**; el marcado usa utilidades Tailwind (`flex`, `grid`, `font-black`, `bg-sauna-ink`...) que en esa ventana no existen. Solo aplican las reglas por elemento (`body`, `table`, `th`, `td`) y `.text-right`/`.text-center` (coinciden por casualidad con nombres Tailwind). Deducido del código, no verificado imprimiendo: se pierden cabecera en dos columnas, grids, colores de estado y la fila oscura del saldo teórico; los títulos h2/h3 caen al tamaño por defecto del navegador. Los tokens no influyen aquí: subirlos ni empeora ni mejora este papel. Es deuda a anotar, no parte de este cambio.
4. **El modal del reporte en pantalla sí sube con los tokens.** Cabeceras de tabla a 10 px (275-281, 334-338) y rótulos de método de pago mejoran con la propuesta: efecto deseado (las tablas ya tienen `min-w` y scroll horizontal).
5. **`rem` frente a px.** Si el blindaje se escribe en `rem`, el ticket variaría con el tamaño de letra del navegador del cajero. Para papel, px.

## Blindaje propuesto (sin aplicar)

### 1. Recomendado: anular los tokens dentro de `[data-ticket]`

Pegar en `frontend/src/index.css`, **fuera** de cualquier `@media` (tras `body { ... }` en la línea 312, o junto al bloque del ticket cerca de la 633):

```css
/*
 * El ticket térmico fija su propia escala, en px, ajena a la del resto de la
 * aplicación. Papel de 80 mm: lo probado en la impresora no debe cambiar porque
 * alguien suba `--text-*` o elija «letra grande». Va sin @media a propósito: así
 * la vista previa del diálogo se ve igual que el papel. Funciona también en la
 * copia de `[data-ticket-print-root]`, porque `data-ticket` viaja en el clon
 * (cloneNode(true)).
 */
[data-ticket] {
  --text-3xs: 9px;
  --text-2xs: 10px;
  --text-xs: 11px;
  --text-sm: 14px;
  --text-base: 16px;
}
```

Por qué funciona: las utilidades resuelven `var(--text-xs)` en el elemento donde se usan; declarada en `[data-ticket]`, la variable gana sobre `:root` y sobre `html[data-letra]` para ese elemento y sus descendientes (incluido el propio raíz, que lleva `text-xs`). No hay que tocar `TicketBoleta.tsx` ni `@media print`. Esos valores son los de hoy: no cambia nada. Comprobado: `index.css` no define `--text-*--line-height`, y el ticket fija sus `leading-*`.

### 2. Alternativa sin CSS global: px literales en `TicketBoleta.tsx`

| Líneas | Hoy | Sustituir por |
|---|---|---|
| 124, 129, 169, 201, 227, 272 | `text-xs` | `text-[11px]` |
| 154, 252 | `text-2xs` | `text-[10px]` |
| 161, 281 | `text-3xs` | `text-[9px]` |
| 128 | `text-base` | `text-[16px]` |
| 157, 247 | `text-sm` | `text-[14px]` |

Más ruido en el componente y el sistema visual prefiere tokens; la opción 1 es más limpia.

### 3. Con `data-letra`

Mantener los overrides de letra dentro de `@media screen` (como propone `propuesta-tamano-letra.md`; así tampoco cambia el A4 de Reportes) **y** dejar el bloque `[data-ticket]`, que cubre la vista previa. No compiten: `[data-ticket]` está en un descendiente.

### 4. Reporte de caja

No necesita blindaje contra tokens. Opcional y aparte: copiar al `win.document` las hojas de estilo de la app, o reescribir el marcado con las clases `.header/.seccion/...` que el CSS inline ya declara, para que el papel se parezca a la pantalla.

## Recomendación sobre la legibilidad del ticket (separada de la UI)

CSS a 96 px/pulgada (1 px = 0,265 mm; 1 pt = 1,333 px). Una térmica de 203 dpi imprime ~8 puntos por mm.

| Tamaño | pt | Alto aprox. | Uso actual |
|---|---|---|---|
| 9 px | 6,75 | ~2,4 mm | Leyenda SUNAT, N.º interno |
| 10 px | 7,5 | ~2,6 mm | Rótulo de comprobante, métodos de pago |
| 11 px | 8,25 | ~2,9 mm | Cuerpo general |
| 14 px | 10,5 | ~3,7 mm | Número SUNAT, total |

- **Cuerpo a 11 px: aceptable.** **Total a 14 px: bien.**
- **9 px en la leyenda SUNAT y 10 px en los métodos de pago: conviene subir.** Con tildes, «Ñ» y números 6/8/0 en mayúsculas, a 9 px los glifos empiezan a pegarse con cabezal sucio o papel viejo. La leyenda es obligatoria y la lee quien consulta en SUNAT; efectivo/Yape son dinero. Referencia habitual en 80 mm: cuerpo 8-10 pt, leyendas no menos de 7 pt.
- Subir todo no es gratis: a 12 px caben ~38 caracteres por línea en vez de ~41.

Propuesta: mantener el ticket separado de la UI y subir solo lo pequeño.

```css
[data-ticket] {
  --text-3xs: 10px;   /* antes 9: leyenda SUNAT y N.º interno */
  --text-2xs: 11px;   /* antes 10: rótulo de comprobante y métodos de pago */
  --text-xs: 11px;
  --text-sm: 14px;
  --text-base: 16px;
}
```

Así nada baja de 10 px (solo la leyenda), el cuerpo no cambia y la longitud de línea y el papel casi no varían. **Antes de fijarlo, imprimir una prueba en la térmica real** con una boleta de 8-10 ítems de nombres largos: cabezal y papel pesan más que 1 px. Subir el cuerpo a 12 px es decisión de producto (más papel, más líneas). Si algún día se admite 58 mm, hay que volver a medir: el ancho de 80 mm está cableado en 5 sitios.

## Decisiones para el usuario

- [ ] ¿Se aplica primero el blindaje `[data-ticket]` (en px, sin `@media`) y después se tocan los tokens globales?
- [ ] ¿El ticket sube lo pequeño (9→10 y 10→11 px) o queda idéntico al de hoy? Requiere impresión de prueba.
- [ ] ¿El reporte de caja impreso (casi sin estilos) se arregla aparte o se deja?
