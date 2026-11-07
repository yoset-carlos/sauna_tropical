# Auditoría de tamaño de letra: módulo Cuentas

Solo lectura. Escala real: 3xs=9, 2xs=10, xs=11, sm=14, base=16, lg=18, xl=22, 2xl=28, 3xl=34 px. Criterios: ≥12 metadatos, ≥14 texto operativo, ≥16 campos e importes.

## Resumen

- Lo peor del módulo está en `pages/ActiveAccountsPage.tsx` (tarjeta de cuenta, la pantalla más mirada): 8 px en MAYÚSCULAS con tracking, 10 px en los botones táctiles Consumo/Cobrar, importes de Tiempo/Balance a 14 px y adelanto a 10 px.
- `CheckoutModal` no baja de 10 px, pero tiene 30 usos de `text-xs` (11 px): etiquetas MAYÚSCULAS con tracking 0.14em, etiquetas de campo, chips de importes y 3 inputs de importe a 14 px.
- Casi todo se arregla con el paso 1 de la propuesta (subir el piso de tokens) más migrar 10 `text-[Npx]`. `ExtenderTiempoModal` vive en `components/timers/` (fuera de alcance; solo 2 `text-xs`, líneas 78 y 96).

## Conteo por archivo

| Archivo | 3xs | 2xs | `[Npx]` | xs | sm | base o más |
|---|---|---|---|---|---|---|
| `components/cuentas/CheckoutModal.tsx` | 0 | 2 | 0 | 30 | 31 | 8 |
| `components/cuentas/ConsumoModal.tsx` | 0 | 0 | 0 | 6 | 5 | 5 |
| `components/cuentas/ServiceTimer.tsx` | 0 | 1 | 0 | 0 | 1 | 0 |
| `pages/ActiveAccountsPage.tsx` | 0 | 0 | 10 (8px x3, 9px x1, 10px x5, 11px x1) | 2 | 5 | 4 |

`ExtenderTiempoModal` no está en `components/cuentas/`; está en `components/timers/ExtenderTiempoModal.tsx`.

## Tabla de elementos pequeños

### pages/ActiveAccountsPage.tsx

| Línea | Elemento | Actual | Sugerido | Desborde |
|---|---|---|---|---|
| 271, 287 | Etiquetas «Tiempo» / «Balance» (MAYÚSCULAS, tracking-widest) | 8 px | `text-[8px]` → `text-xs` | Bajo: grid de 2 columnas, palabras cortas |
| 306 | «Total Personas» (MAYÚSCULAS, tracking-widest) | 8 px | `text-[8px]` → `text-xs`, `tracking-wider` | Medio: comparte fila con «Adelanto» |
| 309 | «N personas» | 11 px | `text-[11px]` → `text-sm` | Bajo |
| 313 | Badge «Adelanto: S/ x.xx» (importe) | 10 px | `text-[10px]` → `text-sm` | Medio: fila 303-323; permitir `flex-wrap` |
| 318 | Badge «Saldado» | 10 px | `text-[10px]` → `text-xs` | Bajo |
| 216-218 | Estado «ACTIVO» (MAYÚSCULAS tracking-widest) | 10 px | contenedor `text-[10px]` → `text-xs` | Bajo |
| 221-223 | Hora de ingreso | 10 px (hereda de 216) | añadir `text-sm` | Bajo |
| 225 | Código del ingreso (mono, truncate) | 9 px | `text-[9px]` → `text-xs` | Bajo: ya hay `truncate` |
| 339 | Botón «Consumo» (h-11, MAYÚSCULAS, tracking-widest) | 10 px | `text-[10px]` → `text-sm`, `tracking-wide` | Medio: dos botones 1:1,5 en tarjeta estrecha |
| 352 | Botón «Cobrar S/ x» / «Dar salida» (lleva importe) | 10 px | `text-[10px]` → `text-sm`, `tracking-wide` | Medio-alto: «COBRAR S/ 1234.50» en `flex-[1.5]` |
| 276, 296 | Tiempo y Balance (importe S/) | 14 px | `text-sm` → `text-base` | Bajo |
| 516 | «Columnas» | 11 px | `text-xs` → `text-sm` | Bajo |

El `text-xs` de la línea 303 solo lo hereda el contenedor; los hijos lo sobreescriben. Los botones de cabecera 236/246/258 son 32x32 solo icono (tema táctil, no de letra).

### components/cuentas/CheckoutModal.tsx

| Línea | Elemento | Actual | Sugerido | Desborde |
|---|---|---|---|---|
| 383 | Badge en lista | 10 px | `text-2xs` → `text-xs` | Bajo |
| 411 | Badge MAYÚSCULAS tracking-wide | 10 px | `text-2xs` → `text-xs` | Bajo |
| 407, 514, 619, 656, 706, 758, 779, 810 | Títulos de sección y subtotal (MAYÚSCULAS, tracking 0.14em) | 11 px | 12 vía token (paso 1); no pasar de 12 por el tracking | Bajo-medio: 706/758 comparten fila con importes |
| 971, 976 | «Falta» / «Vuelto» junto a importe `text-lg` | 11 px | `text-xs` → `text-sm` | Bajo |
| 520, 566, 606, 830, 884, 914, 931 | Etiquetas de campo | 11 px | `text-xs` → `text-sm` | Bajo-medio: 830/884 con `mb-0.5` |
| 570 | Input «Monto de la multa» | 14 px | `text-sm` → `text-base` | Bajo |
| 607 | Input motivo (texto) | 14 px | `text-sm` → `text-base` | Bajo (h-10) |
| 917, 934 | Inputs Descuento / Recargo (importe) | 14 px | `text-sm` → `text-base` | Medio: 2 columnas con prefijo «S/» |
| 569, 916, 933 (y 832, 886) | Prefijo «S/» | 14 px | `text-sm` → `text-base` junto a su input | Bajo |
| 833, 887 | Efectivo / Yape (importe principal) | 22 px | OK | - |
| 434, 476, 630 | Metadatos de ítem | 11 px | 12 tolerable; ideal `text-sm` | Bajo |
| 659 | `#id` del ingreso | 11 px | 12 tolerable | - |
| 674 | Número de ítem en cuadrito `w-6 h-6` | 11 px | 12; 14 no cabe con 2 dígitos | Medio |
| 715 | Chip «xN» cantidad | 11 px | `text-xs` → `text-sm` | Bajo |
| 784, 789 | Chips de deuda / pagado (importes) | 11 px | `text-xs` → `text-sm` | Medio: en cabecera junto al título |
| 1004 | Texto de ayuda de boleta | 11 px | 12 / `text-sm` | Bajo |
| 1026 | Estado de boleta (`font-bold`) | 11 px | `text-xs` → `text-sm` | Bajo |
| 1051 | Aviso warning | 11 px | `text-xs` → `text-sm` (mensaje operativo) | Bajo |

### components/cuentas/ConsumoModal.tsx

| Línea | Elemento | Actual | Sugerido | Desborde |
|---|---|---|---|---|
| 354 | Pie de tarjeta: «Stock: n» / «AGOTADO» (MAYÚSCULAS tracking-wider) | 11 px | `text-xs` → 12 (token); AGOTADO ideal `text-sm` | Medio: grid de tarjetas |
| 393 | Contador en círculo `w-5 h-5` | 11 px | 12; revisar 2 dígitos | Medio |
| 396, 402 | Resumen de ítems (truncate) | 11 px | `text-xs` → `text-sm` | Bajo |
| 407 | «N productos agregados» | 11 px | `text-xs` → `text-sm` | Bajo |
| 413 | «Total» (MAYÚSCULAS) junto a `text-xl` | 11 px | `text-xs` → `text-sm` | Bajo |
| 348 | Precio de tarjeta | 18 px | OK | - |
| 237, 277 | Chips de categoría | 14 px | OK | - |

### components/cuentas/ServiceTimer.tsx

| Línea | Elemento | Actual | Sugerido | Desborde |
|---|---|---|---|---|
| 42 | Etiqueta del timer (MAYÚSCULAS, tracking-widest) | 10 px | `text-2xs` → `text-xs` | Bajo-medio: sin `truncate` con nombres largos |
| 51 | Cuenta atrás | 14 px | `text-sm` → `text-base` | Bajo |

## Lista priorizada

### Crítico

1. `ActiveAccountsPage.tsx:352` Cobrar/Dar salida con importe a 10 px: `text-[10px]` → `text-sm`, `tracking-widest` → `tracking-wide`.
2. `ActiveAccountsPage.tsx:339` Consumo a 10 px: `text-[10px]` → `text-sm`.
3. `ActiveAccountsPage.tsx:271, 287, 306` MAYÚSCULAS + tracking-widest a 8 px: `text-[8px]` → `text-xs`.
4. `ActiveAccountsPage.tsx:313` importe «Adelanto» a 10 px → `text-sm`.
5. `ActiveAccountsPage.tsx:276, 296` importes Tiempo/Balance a 14 px → `text-base`.
6. `CheckoutModal.tsx:570, 917, 934` inputs de importe a 14 px → `text-base` (y 607).
7. `CheckoutModal.tsx:784, 789` chips de importes a 11 px → `text-sm`.
8. `CheckoutModal.tsx:407, 514, 619, 656, 706, 758, 779, 810, 971, 976` MAYÚSCULAS con tracking 0.14em a 11 px → 12 vía token; 971/976 a `text-sm`.
9. `ActiveAccountsPage.tsx:309` personas a 11 px → `text-sm`.

### Recomendado

- `ActiveAccountsPage.tsx:216-223, 318`: estado, hora y «Saldado» → `text-xs`; hora `text-sm`.
- `CheckoutModal.tsx:520, 566, 606, 830, 884, 914, 931` etiquetas de campo → `text-sm`.
- `CheckoutModal.tsx:715, 1026, 1051` → `text-sm`; 383 y 411 → `text-xs`.
- `ConsumoModal.tsx:354, 396, 402, 407, 413` → `text-sm` (354 tolerable en 12).
- `ServiceTimer.tsx:42` → `text-xs`; 51 → `text-base`.
- `ActiveAccountsPage.tsx:516` → `text-sm`.

### Tolerable (12 px basta)

- `ActiveAccountsPage.tsx:225` código mono (9 → `text-xs`).
- `CheckoutModal.tsx:434, 476, 630, 659, 674`.
- `ConsumoModal.tsx:393`.

## Riesgos de desborde

- Fila `ActiveAccountsPage.tsx:303-323` (Total Personas + N personas + Adelanto/Saldado): la más apretada; necesita `flex-wrap` o menos `gap`. Probar con adelanto de 4 dígitos.
- Botones 339/352: `flex-1` / `flex-[1.5]` con ancho de tarjeta variable. `text-sm` + `tracking-widest` en «COBRAR S/ 1234.50» probablemente desborda: bajar tracking y usar `whitespace-nowrap`; la altura `h-11` es fija.
- Cabeceras de sección de `CheckoutModal` (706, 758, 779-789) comparten fila con chips/importes: `flex-wrap` si suben a 14 px.
- Inputs 917/934 en 2 columnas con prefijo «S/»: 14 → 16 px quita ~14 % de ancho útil; riesgo bajo-medio.
- Círculos fijos `w-5 h-5` (ConsumoModal:393) y `w-6 h-6` (CheckoutModal:674): con 12 px caben 2 dígitos; con 14 px no.
- Esta auditoría asume que el paso 1 (tokens 3xs/2xs/xs → 11/12/12) se aplica antes; los `text-[Npx]` y los `text-sm` → `text-base` son independientes de él.
- `ActiveAccountsPage` conserva clases legacy (`text-gray-*`, `emerald-*`, `font-black`); no se toca aquí (solo tamaño).
- El ticket de impresión (`TicketBoleta`) está fuera de este alcance y no debe cambiar.
