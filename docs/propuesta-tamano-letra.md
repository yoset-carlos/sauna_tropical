# Propuesta: tamaño de letra del frontend

Auditoría solo de lectura (código, sin tocar nada). No se pudo verificar en el navegador integrado: requiere login y backend; el análisis se basa en el código y en `frontend/src/index.css`.

## Resumen

- El usuario tiene razón: la escala real empieza en **9 px** (`text-3xs`) y 10 px (`text-2xs`), y `text-xs` es 11 px. Hay **133 usos de `text-3xs`/`text-2xs`** más 10 tamaños arbitrarios `text-[8..11px]` (<12 px).
- El tamaño raíz es el del navegador (16 px; no hay `font-size` en `html`/`body`), así que `rem` escala bien si se toca.
- Lo más grave: etiquetas en MAYÚSCULAS con tracking a 8–10 px, e importes en S/ a 9–11 px (reservas, ajuste admin).
- Recomendación: **c + d**. Subir el piso de la escala (9/10/11 → 11/12/12) en `index.css` y añadir una preferencia «Tamaño de letra» (normal/grande/muy grande) con `data-letra`, siguiendo el patrón de `sauna:tema`.
- Aviso crítico: `TicketBoleta` usa `text-xs/2xs/3xs`; cualquier cambio de tokens **cambiaría el ticket térmico** salvo que se blinde (ver «Pantallas a revisar»).

## Situación actual

Escala real en `index.css` (`@theme`, líneas 143-151):

| Token | px reales | Usos (.tsx) | Criterio recomendado | Estado |
|---|---|---|---|---|
| `text-3xs` | 9 | 40 | mín. 12 | Fuera de criterio |
| `text-2xs` | 10 | 93 | mín. 12 | Fuera de criterio |
| `text-xs` | 11 | 219 | 12 metadatos | Algo corto |
| `text-sm` | 14 | 299 | 14 operativo | OK |
| `text-base` | 16 | 74 | 16 importes/campos | OK |
| `text-lg` / `xl` / `2xl` / `3xl` | 18 / 22 / 28 / 34 | 42 / 34 / 28 / 10 | títulos | OK |
| `text-[8px]` | 8 | 3 | — | Todo en ActiveAccountsPage |
| `text-[9px]` | 9 | 1 | — | idem |
| `text-[10px]` | 10 | 5 | — | idem |
| `text-[11px]` | 11 | 1 | — | idem |

Otros datos:
- Total <12 px: 40 + 93 + 10 arbitrarios = **143** usos; con `text-xs` (11 px) sube a 362.
- 164 líneas combinan `uppercase` con un tamaño ≤11 px; 44 de ellas además llevan `tracking-*` con `2xs/3xs`.
- Familia operativa: IBM Plex Sans (`.app-pos`), peso 500, `letter-spacing -0.006em`.
- Primitivos: `Button` sm=`text-xs` (11) con `min-h-8` (32 px, bajo los 40 px mínimos del sistema), md/lg=`text-sm`; `Badge` = `text-xs`; cabecera de `DataTable` = `text-xs` (`DataTable.tsx:135`); `Input` desktop hereda 16 px y en móvil `max-sm:text-base` (correcto); mensajes de error/ayuda de Input/Select/Textarea = `text-xs`.
- `TicketBoleta` (impresión) usa `text-xs`, `text-2xs`, `text-3xs` (`TicketBoleta.tsx:124,129,154,161,169`).
- Nota: `ActiveAccountsPage` aún conserva clases legacy (`text-gray-*`, `emerald-*`) y los tamaños arbitrarios; es la pantalla operativa principal.

## Dónde está lo más pequeño

Líneas con `text-3xs/2xs/[Npx]` (<12 px), por archivo:

| Archivo | Líneas | Ejemplos (archivo:línea) |
|---|---|---|
| `components/reportes/AjusteAdminModal.tsx` | 29 | 254, 264, 307 (títulos MAYÚSCULAS 10 px); 321-322, 362-363 (9 px); 398 |
| `components/reservas/NuevaReservaModal.tsx` | 20 | — |
| `components/caja/ReporteSesionModal.tsx` | 18 | — |
| `components/reservas/DetalleReservaModal.tsx` | 17 | 296 («A cuenta de S/», 9 px); 372 (importe S/, 9 px); 387 |
| `pages/ActiveAccountsPage.tsx` | 10 | 216 (10), 225 (9), 271/287/306 (8 px MAYÚSCULAS tracking), 309 (11 px, personas), 313/318 (10) |
| `pages/DashboardPage.tsx` | 6 | — |
| `components/reservas/CalendarioReservas.tsx` | 6 | 110 (importe S/ a 9 px) |
| `pages/ProductosPage.tsx` | 5 | 369 (costo S/ a 10 px) |
| `pages/CajaPage.tsx` | 3 | 360, 368, 380 (badge y etiqueta de movimiento, 10 px) |
| `components/cuentas/CheckoutModal.tsx` | 2 | 383, 411 (10 px); además 30 usos de `text-xs` |

Pantallas operativas clave (conteo de tamaños):
- `ActiveAccountsPage`: 2 `xs`, 5 `sm`, 1 `base`, 2 `xl`, 1 `2xl` + 10 arbitrarios <12 px. Lo pequeño está en la tarjeta de cuenta (la pantalla que más se mira).
- `CheckoutModal`: 30 `xs`, 31 `sm`, 2 `2xs`, 3 `lg`, 1 `3xl`.
- `ConsumoModal`: 6 `xs`, 5 `sm`, ninguno <11.
- `CajaPage`: 8 `xs`, 13 `sm`, 3 `2xs`, 4 `2xl`.
- `NewIngresoPage`: sin tamaños de la escala (hereda); 9 usos de `xs/2xs/3xs` en el árbol `pages/ingresos`.
- `Sidebar`: `text-base` (nombre), `text-xs` (metadato y rótulos de sección MAYÚSCULAS 11 px, línea 169), items según estado.
- `Header`: 8 `sm`, 4 `xs`.

## Qué es crítico y qué es tolerable

**Crítico (corregir sí o sí):**
- Etiquetas MAYÚSCULAS + `tracking-widest` en 8 px (`ActiveAccountsPage:271,287,306`): ilegibles a un brazo.
- Importes en S/ a 9–10 px (`DetalleReservaModal:372`, `CalendarioReservas:110`, `ProductosPage:369`, `AjusteAdminModal`): el dinero debería ser ≥14 px (idealmente 16).
- Cantidad de personas a 11 px (`ActiveAccountsPage:309`) y adelanto/saldo secundarios.
- `Button size="sm"` a 11 px con 32 px de alto: es táctil.

**Tolerable (puede quedar en 11–12 px):**
- Metadatos no operativos: costo en listados de admin, ids, códigos en monoespaciada, pie de reportes.
- Cabeceras de tabla de escritorio (11 px, pero MAYÚSCULAS cortas; subir a 12 es suficiente).
- Rótulos de sección del Sidebar (11 → 12).
- Ticket térmico: no se toca (papel físico, tamaño propio).

## Opciones

| Opción | Efecto estimado | Esfuerzo | Riesgo |
|---|---|---|---|
| a) Subir toda la escala un paso en `index.css` (11→12, 14→15, 16→17...) | Global y inmediato; +1 px en todo | 1 archivo, ~10 líneas | Desbordes en tarjetas, tablas anchas, badges; **cambia el ticket** si no se blinda; alturas `min-h-*` no escalan con el texto |
| b) Subir `html { font-size }` (p. ej. 17 px = 106 %) | Escala texto Y paddings, márgenes, anchos `rem`, radios, alturas (`min-h-10` = 42,5 px) | 1 línea | Alto: cambia todo el layout; empuja tablas anchas y modales (`max-w-*rem`); afecta al ticket y al login |
| c) Subir el piso: `3xs` 9→11, `2xs` 10→12, `xs` 11→12 y migrar los `text-[8..11px]` a tokens | Elimina todo lo <11/12; el resto de la escala no se mueve | `index.css` + 10 líneas en `ActiveAccountsPage`; sin cambios en el resto (los tokens ya se usan) | Medio-bajo: desbordes en pastillas y calendario (9→11 es +22 %); ticket (blindar) |
| d) Preferencia «Tamaño de letra» (normal/grande/muy grande) con `data-letra` | Decide cada usuario/terminal; cero cambio por defecto | ~4 archivos, ~60 líneas (ver abajo) | Bajo por defecto; en «grande» mismos desbordes de (a), pero opcional |
| e) c + d | Piso digno para todos + ajuste personal | Suma de ambos | Bajo-medio; recomendado |

### Cómo se implementaría (d)

1. `frontend/src/theme/letra.ts` (nuevo, calcado de `tema.ts`): `type Letra = 'normal'|'grande'|'muygrande'`, `CLAVE_LETRA = 'sauna:letra'` (cadena plana), `leerPreferencia()` con `try/catch`, `aplicar(letra)` que escribe `document.documentElement.dataset.letra`.
2. `frontend/index.html`: ampliar el script antidestello (el mismo que lee `sauna:tema`) para fijar `data-letra` antes de React.
3. `frontend/src/index.css`, justo bajo `@theme`, y **dentro de `@media screen`** para no afectar a impresión:

```css
@media screen {
  html[data-letra="grande"] {
    --text-3xs: 0.75rem; --text-2xs: 0.8125rem; --text-xs: 0.8125rem;
    --text-sm: 0.9375rem; --text-base: 1.0625rem; --text-lg: 1.1875rem;
    --text-xl: 1.4375rem; --text-2xl: 1.8125rem; --text-3xl: 2.1875rem;
  }
  html[data-letra="muygrande"] { /* +2 px sobre normal */ }
}
```

   Se puede hacer porque `@theme` (no `inline`) emite `font-size: var(--text-*)`; redefinir la variable reescala todas las utilidades, igual que el tema oscuro.
4. `frontend/src/components/layout/SelectorLetra.tsx` (nuevo) junto a `SelectorTema.tsx`, y montarlo en `Header.tsx:198` (menú de perfil). Tres botones con ≥44 px.
5. `useLetra.ts` (opcional, patrón de `useTema.ts`) y arranque en `main.tsx`.
- Esfuerzo: unas 2-3 horas incluida la revisión visual. No toca componentes existentes.

## Recomendación concreta

**Paso 1 (opción c)** en `frontend/src/index.css` (`@theme`):

| Token | Antes | Después |
|---|---|---|
| `--text-3xs` | 0.5625rem (9) | 0.6875rem (11) |
| `--text-2xs` | 0.625rem (10) | 0.75rem (12) |
| `--text-xs` | 0.6875rem (11) | 0.75rem (12) |
| `--text-sm` | 0.875rem (14) | 0.875rem (14) sin cambio |
| `--text-base` .. `--text-3xl` | sin cambio | sin cambio |

Y en `ActiveAccountsPage.tsx` (216, 225, 271, 287, 306, 309, 313, 318): `text-[8px]` → `text-2xs`, `text-[9px]`/`text-[10px]` → `text-2xs`, `text-[11px]` → `text-xs`. Los importes S/ a 9–10 px (`DetalleReservaModal:296,372`, `CalendarioReservas:110`, `ProductosPage:369`) → `text-sm` con `cifras`.

Con esto `3xs`, `2xs` y `xs` casi colapsan en dos pasos (11 y 12): conviene a medio plazo unificar `3xs` → `2xs`.

**Paso 2 (opción d):** preferencia con estos valores en `data-letra="grande"`: `3xs/2xs/xs` 12/13/13, `sm` 15, `base` 17, `lg` 19, `xl` 23, `2xl` 29, `3xl` 35; y «muy grande» +1 px más (13/14/14, 16, 18...). El predeterminado queda en «normal» (paso 1).

**Paso 3:** `Button size="sm"`: `text-xs` → `text-sm` y `min-h-8` → `min-h-10` (altura táctil del sistema). Es un cambio de tamaño de letra que arrastra la altura; decidir con el usuario.

Blindar ticket: `TicketBoleta` debe fijar sus tamaños con valores literales (p. ej. `text-[11px]`) o con clases propias en `[data-ticket]`, para que ni el paso 1 ni `data-letra` los modifiquen. En `index.css` el bloque `@media print` ya existe y es el sitio para anular `--text-*` dentro de `[data-ticket-print-root]`.

## Pantallas a revisar

- **Tarjetas de Cuentas activas** (`ActiveAccountsPage`): la que más riesgo tiene; filas con metadatos en una línea (`truncate`), grid de columnas y botón «COBRAR S/ x». Revisar con 3-4 dígitos de importe y nombre largo.
- **CheckoutModal**: 30 `text-xs` + 31 `text-sm`; revisar el desglose y los chips de método de pago.
- **ConsumoModal**, **CajaPage** (movimientos con badges `2xs`), **NewIngresoPage**.
- **Tablas anchas** (`DataTable` con `minWidth`): reportes, historial, productos; al subir 1 px puede aparecer scroll horizontal. Vista de tarjetas móvil de `DataTable` (líneas 250-290).
- **AjusteAdminModal** (29 usos pequeños), **modales de reservas** y **CalendarioReservas** (celdas con S/ a 9 px: celda estrecha, riesgo de desborde).
- **Sidebar/Header/MobileNav**: etiquetas inferiores del menú móvil.
- **Ticket térmico (80 mm) y `ReporteSesionModal`**: NO deben cambiar. El reporte abre `window.open` con CSS propio en px (13/18 px), no se ve afectado por los tokens; el ticket sí (usa tokens).
- Probar en claro y oscuro, escritorio y móvil, y con roles Recepción/Cocina/Admin.

## Preguntas / decisiones para el usuario

- [ ] ¿Aplicamos solo el paso 1 (subir el piso a 11/12 px), o también la preferencia por usuario (paso 2)?
- [ ] ¿«Normal» sube de 14 a 15 px el texto operativo por defecto, o se deja en 14 y solo el modo «grande» lo sube?
- [ ] ¿Los importes en S/ de reservas, calendario y productos pasan a mínimo 14 px aunque la celda se apriete?
- [ ] ¿`Button size="sm"` sube a 14 px y 40 px de alto?
- [ ] ¿Unificamos `text-3xs` en `text-2xs` para quedarnos con una escala más corta?
- [ ] ¿Confirmas que el ticket y el reporte de caja no se tocan (se blindan con tamaños fijos)?
- [ ] ¿Quién puede cambiar la preferencia: cada usuario en su perfil o fijarla por equipo del mostrador?
- [ ] ¿Quieres que la limpieza de clases legacy (`text-gray-*`, `emerald-*`) de `ActiveAccountsPage` vaya en el mismo PR o aparte?
