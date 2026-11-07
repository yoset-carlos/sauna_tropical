# Propuesta de colores y jerarquía de botones

Auditoría solo de lectura (2026-11-06). No se ha tocado código. **No se verificó en el navegador**: la app requiere login y backend; todo se basa en el código de `frontend/src` y en contrastes calculados con los hex reales de `index.css` (fórmula WCAG 2.1).

## Resumen

- Casi toda acción es verde sólido: 40 de 79 archivos usan `bg-sauna-green` sólido, hay 114 `<Button>` (7 sin variante, es decir primary) y ~124 `<button>` crudos, muchos también verdes. Nada distingue «cobrar» de «agregar un consumo» ni de «guardar».
- El **verde actual no cumple AA con texto blanco** (3,77:1) y el modo oscuro tampoco (2,54:1). Es un problema independiente del gusto: oscurecer el verde base lo arregla y además ayuda a diferenciar.
- Propuesta: mantener verde para la acción principal de cada pantalla (una sola), pasar el resto a blanco con borde (secundario), añadir **un acento petróleo** para acciones de apoyo/info y **un dorado** solo para «Cobrar / Finalizar», y reforzar el rojo en lo destructivo.
- Esfuerzo estimado: 1 día de tokens + `Button`; 2–3 días migrar los ~124 botones crudos y `ActiveAccountsPage`.

## Hallazgos

### Tokens (fuente: `frontend/src/index.css:76-113`, oscuro `:243-279`)
Nota: la tabla de la skill `sistema-visual` está desfasada (dice `#168047`, `#F6F8F7`); el valor real es `--color-sauna-green: #059669`, canvas `#F0FDF4`. Gana `index.css`.

### Uso del verde
| Medida | Cantidad |
|---|---|
| Archivos `.tsx` | 79 |
| Archivos con `bg-sauna-green*` sólido | 40 (los más cargados: `AjusteAdminModal` 22, `NewIngresoPage` 11, `CheckoutModal` 11, `DetalleReservaModal` 10, `ConsumoModal` 9) |
| Usos de `<Button>` | 114 (variantes explícitas: secondary 17, ghost 7, outline 3, primary 2; **7 sin variante = primary por defecto**) |
| `<button>` crudos fuera de `ui/Button` | 124 (varios replican el estilo verde a mano) |

1. **Todo compite en verde.** Ejemplos de botones verdes en la misma vista:
   - `CheckoutModal.tsx:442` (agregar pago), `:597` (agregar multa), `:870` y `:1066` (Finalizar y generar boleta, `h-12`): cuatro verdes sólidos casi idénticos en un modal.
   - `ConsumoModal.tsx:238,278,359` (selección de categoría/producto) comparten verde sólido con acciones.
   - `DetalleReservaModal.tsx:333,342,426,469`: chips de filtro, selección y CTA final, todos `bg-sauna-green`.
   - `ActiveAccountsPage.tsx:339` (Consumo, verde claro) y `:352-355` (Cobrar, verde sólido) en la misma fila; además las dos ramas del ternario de `:354-355` son idénticas (no distingue «cobrar» de «dar salida»).
   - Tarjeta destacada de `InicioResumen.tsx:68` y de `CajaPage.tsx:296` en verde sólido completo.
2. **Primary usado como «todo»:** `variant="primary"` casi no se declara (2) y la mayoría son botones sin variante, o `className="bg-sauna-green ..."` sobre un `Button` (`ReservasPage.tsx:108`, `DashboardPage.tsx:223`, `ErrorBoundary.tsx:66`) en vez de usar la variante.
3. **No hay dorado/acento:** el sistema solo tiene verde, warning, danger e info (`index.css:108-113`). «Cobrar» (la acción de dinero) no tiene identidad propia.
4. **Destructivo inconsistente:**
   - Bien: `Button variant="danger"` en `CajaPage.tsx:149` (cerrar caja), `AjusteAdminModal.tsx:648`, `FacturacionPage.tsx:562`, `StaffManagementPage.tsx:177`.
   - Mal: `RegistroMovimientoModal.tsx:48` usa `hover:bg-sauna-danger` (sin cambio visual en hover) y `PerdidasPage.tsx:123`, `ConsumoModal.tsx:337` igual; `ProductosPage.tsx:446` el eliminar es blanco con texto rojo (aceptable) pero hover idéntico al base. El `danger` de `Button` usa `hover:brightness-90`, no un token.
   - «Anular Registro» (`AjusteAdminModal.tsx:231-240`) es gris hasta el hover; solo entonces se ve rojo.
5. **Jerarquía:** `secondary` es gris-verde (`bg-sauna-control` `#ECFDF5`) casi igual al canvas `#F0FDF4`; `outline` (blanco, borde verde) se usa solo 3 veces. No hay botón blanco real.
6. **Navegación = verde:** `Sidebar.tsx:76-84` pinta activo, hover, icono y barra en verde; el mismo verde que las acciones.
7. **Altura táctil:** `Button` `md` es `min-h-9` (36 px, `Button.tsx:43`) y `sm` `min-h-8`; la regla es 40 px mínimo. Unos 48 botones/controles usan `h-7/h-8/h-9`. (Aparte del color, conviene corregirlo al tocar `Button`.)

### Contraste calculado
| Par | Ratio | Resultado |
|---|---|---|
| Texto blanco sobre `#059669` (primary, `Button.tsx:35`) | 3,77 | **Falla AA 4,5** (texto `text-sm`) |
| Blanco sobre `#047857` (hover) | 5,48 | Pasa |
| Badge success: `#059669` sobre `#ECFDF5` (`Badge.tsx:24`) | 3,58 | **Falla** |
| Texto verde `#059669` sobre canvas `#F0FDF4` (sidebar activo, `outline`) | 3,60 | **Falla** (pasa solo como componente grande 3:1) |
| `ink-muted #047857` sobre canvas | 5,24 | Pasa |
| Borde `border-strong #A7F3D0` sobre blanco | 1,28 | **Falla 3:1 componentes** (inputs/botones secundarios sin borde visible) |
| Borde `#D1FAE5` sobre blanco | 1,13 | Solo decorativo |
| Blanco sobre danger `#C2414B` | 5,06 | Pasa |
| Badge error `#C2414B` sobre `#FEF2F2` | 4,62 | Pasa justo |
| Warning `#A66A13` sobre blanco / sobre `#FFFBEB` | 4,48 / 4,32 | **Falla por poco** |
| Info `#1D4ED8` sobre blanco | 6,70 | Pasa |
| Oscuro: `on-accent` blanco `#FFFFFF` sobre `#10B981` (`index.css:266`) | 2,54 | **Falla** (la skill dice que debería ser oscuro; el CSS pone blanco) |
| Oscuro: `#04130E` sobre `#10B981` | 7,49 | Solución |
| `ActiveAccountsPage`: `text-gray-400` sobre blanco / gris-100 | 2,54 / 2,31 | **Falla**, con texto de 8–10 px |

### Colores fuera de tokens (76 coincidencias en `.tsx`)
- `pages/ActiveAccountsPage.tsx`: **40** clases `emerald-*`, `gray-*`, `rose-*`, `amber-*`, `neutral-*`, `bg-white`, `dark:` y tamaños `text-[8px]/[9px]/[10px]` (líneas 76-111, 184-354). Es la página principal de recepción y está fuera del sistema; no sigue el cambio de tema por tokens.
- `pages/DashboardPage.tsx:166,191,239`: `border-l-red-500/amber-500/emerald-500`.
- `pages/CajaPage.tsx:240,275`: `hover:text-white` en vez de `on-accent`.
- `InicioResumen.tsx:68` y `CajaPage.tsx:303-319`: `text-white`, `bg-white/20` (permitido solo sobre foto).
- Permitidos a propósito: `TicketBoleta.tsx`, `ReporteSesionModal.tsx` (ventana de impresión), `theme/paleta.ts`, `PanelPromocional.tsx` (sobre foto).

## Paleta propuesta

Se mantiene el verde como identidad. Máximo 2 acentos nuevos; todo lo demás son neutros y blanco.

| Token propuesto | Claro | Oscuro | Rol | Contraste (claro) |
|---|---|---|---|---|
| `sauna-green` (**cambia**) | `#047857` | `#10B981` | Primario, identidad | blanco sobre él 5,48 (hoy 3,77) |
| `sauna-green-hover` (**cambia**) | `#065F46` | `#34D399` | Hover primario | blanco 7,68 |
| `sauna-on-accent` oscuro (**cambia**) | `#FFFFFF` | `#04130E` | Texto sobre acento | oscuro 7,49 (hoy 2,54) |
| `sauna-accent` (nuevo, azul petróleo) | `#155E75` | `#67C7DB` | Acciones de apoyo: Imprimir, Ver detalle, Extender tiempo, Historial | blanco 7,27; sobre canvas 6,94; sobre `#ECFEFF` 6,99; oscuro sobre `#0C1219` 9,65 |
| `sauna-accent-hover` | `#164E63` | `#A5E1EE` | Hover | blanco 9,11 |
| `sauna-accent-soft` | `#ECFEFF` | `#0F2A33` | Fondo suave | — |
| `sauna-gold` (nuevo, dorado) | `#F5B82E` | `#F5B82E` | **Solo** Cobrar / Finalizar y generar boleta / Abrir caja | texto `#022C22` encima 8,50; oscuro sobre `#0C1219` 10,55. Contra blanco solo 1,78: lleva borde `#92400E` o sombra interna, no se apoya en el contraste de color |
| `sauna-gold-hover` | `#E8A50F` | `#FFC94D` | Hover | tinta encima 7,09 |
| `sauna-gold-ink` | `#92400E` | `#F5B82E` | Texto/icono dorado sobre claro | sobre blanco 7,09; sobre `#FEF3C7` 6,37 |
| `sauna-danger-strong` (nuevo) | `#B42318` | `#FF7D8E` | Destructivo sólido (reemplaza `brightness-90`) | blanco 6,57; sobre `#FEF2F2` 6,01 |
| `sauna-surface-btn` (blanco) | `#FFFFFF` | `#131A22` | Fondo de botón secundario | — |
| `sauna-border-strong` (**cambia**) | `#6EE7B7` → mejor `#34A07A` | `#2C3640` | Borde de input/botón secundario | `#34A07A` vs blanco ≈ 3,2 (debe recalcularse al fijar el valor final) |
| `sauna-warning` (**ajuste**) | `#8F5A0E` | `#FDB502` | Texto de aviso | sube de 4,48 a ≥5,5 |

Distribución recomendada: 60 % neutros/blanco, 30 % estructura (borde verde tenue, petróleo), 10 % verde + dorado + estados. El dorado nunca más de un botón visible por pantalla. El azul `info` (`#1D4ED8`) sigue reservado a SUNAT/Yape; el petróleo es distinto (verde-azulado, tono ~195°) para no mezclarse.

Riesgo de diseño: el dorado se acerca a «aviso/pendiente» (`warning`). Mitigación: warning solo como texto/fondo suave y con icono; dorado solo como relleno sólido con tinta oscura.

## Reglas de uso por tipo de botón

| Tipo | Estilo | Variante `Button` | Dónde se aplicaría (ejemplos reales) |
|---|---|---|---|
| Principal (1 por vista) | Verde sólido, texto `on-accent` | `primary` | Guardar/Crear: `NuevaReservaModal.tsx:471`, `NewIngresoPage.tsx` (confirmar ingreso), `LoginPage.tsx:183` |
| Cobrar / dinero | Dorado sólido, texto tinta | `money` (nueva) | `CheckoutModal.tsx:1066` (Finalizar y generar boleta), `ActiveAccountsPage.tsx:352` (Cobrar), `CajaPage.tsx` (abrir caja) |
| Secundario | Blanco, borde verde, texto `ink` (no verde claro) | `secondary` (rediseñado) | Cancelar/Regresar: `AjusteAdminModal.tsx:644`, `DialogoConfirmacion.tsx:146`, `FacturacionPage.tsx:558` |
| Apoyo / informativo | Blanco con borde y texto petróleo; hover `accent-soft` | `accent` (nueva, sobre `outline`) | Historial (`CajaPage`), Extender tiempo (`ExtenderTiempoModal`), Ver comprobante (`HistorialVentasPage.tsx:309`), Imprimir (`BoletaViewPage.tsx:56`) |
| Acción rápida en tarjeta | Blanco, borde `border-strong`, icono verde | `ghost`+borde | `ActiveAccountsPage.tsx:236,246,339` (Personas, Timer, Consumo) |
| Destructivo | Rojo sólido `danger-strong`; en listas: blanco con texto rojo y hover rojo | `danger` / `danger-outline` | `CajaPage.tsx:149,275` (cerrar caja, egreso), `PerdidasPage.tsx:123`, `ConsumoModal.tsx:337`, `ProductosPage.tsx:446`, Anular Registro (`AjusteAdminModal.tsx:231`: rojo suave visible siempre) |
| Terciario / ghost | Texto `ink-secondary`, sin fondo | `ghost` | Cerrar, enlaces |
| Filtros / selección | Blanco + borde; seleccionado = `green-soft` + borde verde (no sólido) | chip/segmentado | `DetalleReservaModal.tsx:333,342`, `ConsumoModal.tsx:238,278`, `DataTable.tsx:123` |
| Navegación activa | `green-soft` + texto `brand-strong`; sin competir con botones | — | `Sidebar.tsx:81` |
| Estados (badge) | Verde éxito / ámbar aviso / rojo error / azul digital / neutro, texto ≥ 4,5 | `Badge` | `Badge.tsx:24-28` |

## Antes / después por pantalla clave

- **Cuentas activas (`ActiveAccountsPage`)**: antes, tarjetas con 40 colores sueltos y dos botones verdes iguales (Consumo / Cobrar). Después: tokens, «Consumo» en blanco con borde verde, «Cobrar» en dorado con tinta oscura, acciones de cabecera blancas. La acción de dinero se reconoce al instante.
- **Checkout (`CheckoutModal`)**: antes, 4 verdes sólidos. Después: «Agregar pago/multa» secundarios (blanco), «Finalizar y generar boleta» dorado, h-12; estado deshabilitado/bloqueado sin cambio.
- **Caja (`CajaPage`)**: antes, tarjeta de estado verde sólida y botón cerrar rojo (ya bien). Después: tarjeta blanca con barra verde lateral (menos masa de verde), «Abrir caja» dorado, «Historial» petróleo, cerrar/egreso rojo.
- **Reservas / consumos (modales)**: chips de categoría y producto pasan de verde sólido a «blanco con borde; seleccionado en verde suave»; solo el CTA final queda sólido.
- **Inicio (`InicioResumen`)**: una sola tarjeta destacada sigue verde; el resto, blancas (ya lo son). Sin cambios mayores.
- **Sidebar**: activo en verde suave con texto oscuro (mejora contraste 3,6 a ≥ 7); sin barra y icono verdes a la vez.
- **Modo oscuro**: `on-accent` oscuro sobre verde, dorado y petróleo con luz propia.

## Cambios técnicos necesarios

1. `frontend/src/index.css`: ajustar `sauna-green`, `green-hover`, `border-strong`, `warning` y `on-accent` oscuro; añadir `accent*`, `gold*`, `danger-strong` en `@theme` (`:76`), en el bloque oscuro (`:243`) y en las dos copias de ese bloque (`:303`, `:337`: variantes por atributo `data-tema`). Tocar los tres sitios o se desincronizan.
2. `components/ui/Button.tsx`: nuevas variantes `money`, `accent`, `danger-outline`; rehacer `secondary` (blanco + borde); `danger` con token en vez de `brightness-90`; subir `md` a `min-h-10`.
3. `components/ui/Badge.tsx`: success con texto `green-hover`/`brand-strong` (3,58 a ≥ 5,4).
4. Migrar `<button>` crudos y `className="bg-sauna-green..."` sobre `Button` a variantes (~124 + ~12), empezando por `CheckoutModal`, `ActiveAccountsPage`, `ConsumoModal`, `DetalleReservaModal`, `AjusteAdminModal`.
5. Reescribir `ActiveAccountsPage` a tokens (40 clases).
6. `theme/paleta.ts` (gráficos) y la skill `sistema-visual` (tabla de tokens desfasada) se actualizan a mano.
7. **Esfuerzo:** tokens + Button + Badge ≈ 0,5–1 día; migración de pantallas ≈ 2–3 días; verificación visual en claro/oscuro, móvil y 3 roles ≈ 1 día.
8. **Riesgos:** (a) oscurecer el verde cambia todo el aspecto (revisar a ojo antes); (b) tres copias del bloque de tokens oscuros; (c) no tocar la zona de impresión (`@media screen`, ticket térmico); (d) el dorado puede confundirse con warning; (e) `npm run build` obligatorio antes de ver cambios (probar desde `dist`); (f) no aplicar `config:cache` ni tocar backend: no es necesario.

## Preguntas para el usuario / decisiones a aprobar

- [ ] ¿Aceptas oscurecer el verde base de `#059669` a `#047857` para cumplir contraste AA? (alternativa: dejar el verde y pasar a texto oscuro sobre verde, menos habitual)
- [ ] ¿Azul petróleo `#155E75` como acento de apoyo (Imprimir, Historial, Extender, Ver)? ¿O prefieres otro tono?
- [ ] ¿Dorado `#F5B82E` reservado solo a Cobrar / Finalizar / Abrir caja?
- [ ] ¿Los botones secundarios pasan a blanco con borde verde (en lugar del gris-verde actual)?
- [ ] ¿Las tarjetas destacadas (Inicio, Caja) dejan de ser verde sólido?
- [ ] ¿Chips de filtro/selección en «blanco + verde suave» en vez de verde sólido?
- [ ] ¿Incluimos el rediseño a tokens de `ActiveAccountsPage` en esta tanda?
- [ ] ¿Incluimos corregir alturas táctiles (`md` a 40 px) en la misma tanda?
- [ ] ¿Trabajo en rama nueva con PR (regla del proyecto) y primero solo tokens + `Button` para revisarlo en pantalla?
