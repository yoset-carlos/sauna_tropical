# Auditoría de tamaño de letra: Productos, Admin y UI compartida

Solo lectura (código). Escala real: 3xs=9, 2xs=10, xs=11, sm=14, base=16 px. Criterios: >=12 px metadatos, >=14 px texto operativo, >=16 px campos e importes. No se editó código.

## Resumen

- El módulo casi no usa `3xs` ni `[Npx]`: el problema son los **primitivos de `ui/*` en `text-xs` (11 px)** (Button sm, Badge, cabecera y etiquetas de DataTable, mensajes de error/ayuda de Input/Select/Textarea), que se propagan a todo el sistema (46 `Button size="sm"`, 37 `<Badge`, 7 páginas con DataTable).
- Críticos propios: costo en S/ a 10 px (`ProductosPage:369`), `Button sm` a 11 px con 32 px de alto, MAYÚSCULAS con tracking a 10 px en Login y ErrorBoundary, `Textarea` a 14 px (campo <16), botón del Login a 11 px.
- Con la propuesta "subir piso" (xs 11->12, 2xs 10->12, 3xs 9->11) se arregla ~80 % por token; el resto son cambios puntuales de clase (abajo). Importes y botones deberían subir a `text-sm`/`text-base` por clase, no por token.

## Tabla por archivo

Conteos de clases (3xs / 2xs / [Npx] / xs / sm / base o mayor).

| Archivo | 3xs | 2xs | [Npx] | xs | sm | base+ | Lo más pequeño |
|---|---|---|---|---|---|---|---|
| ui/Badge.tsx | 0 | 0 | 0 | 1 | 0 | 0 | `:42` todo badge a 11 px |
| ui/Button.tsx | 0 | 0 | 0 | 1 | 2 | 0 | `:49` size sm = xs + `min-h-8` |
| ui/Input.tsx | 0 | 0 | 0 | 1 | 1 | 1 | `:50` ayuda/error 11 px; campo hereda 16 (OK) |
| ui/Select.tsx | 0 | 0 | 0 | 1 | 1 | 1 | `:45` error 11 px |
| ui/Textarea.tsx | 0 | 0 | 0 | 1 | 2 | 0 | `:40` campo a 14 px; `:50` ayuda 11 |
| ui/DataTable.tsx | 0 | 0 | 0 | 3 | 4 | 0 | `:135` cabecera 11; `:271` dt móvil MAYÚSC 11; `:380` MAYÚSC 11 |
| ui/Card, Modal, Spinner, BusquedaDiferida | 0 | 0 | 0 | 0 | 0 | 0-2 | Modal título lg/xl (OK) |
| ui/DialogoConfirmacion.tsx | 0 | 0 | 0 | 0 | 1 | 0 | `:122` cuerpo 14 (OK) |
| ui/CabeceraPagina, EstadoVacio | 0 | 0 | 0 | 0 | 1-2 | 1-9 | OK |
| productos/AjusteStockModal.tsx | 0 | 0 | 0 | 3 | 7 | 4 | `:59,63` etiquetas MAYÚSC 11; `:132` alerta 11 |
| productos/ProductoFormModal.tsx | 0 | 0 | 0 | 6 | 17 | 8 | `:155` botón 11 px y 32 px de alto; `:288,307,347,359,383` ayudas 11 |
| staff/StaffEditModal.tsx | 0 | 0 | 0 | 0 | 2 | 0 | OK |
| ayuda/* (7 archivos) | 0 | 0 | 0 | 8 | 8 | 4 | `PaletaComandos:127`, `PanelAyuda:178` rótulos MAYÚSC 11; `PanelAyuda:192` chip 11 |
| ErrorBoundary.tsx | 0 | 3 | 0 | 1 | 0 | 1 | `:57,82` MAYÚSC tracking-widest 10; `:47` versión 10 |
| pages/ProductosPage.tsx | 0 | 5 | 0 | 7 | 7 | 5 | `:369` costo S/ 10; `:321,344` badges 10; `:384` 10; `:367` "(Alq)" 10 |
| admin/FacturacionPage.tsx | 0 | 1 | 0 | 9 | 21 | 0 | `:599` MAYÚSC 10; `:511` MAYÚSC 11; ayudas 11 |
| admin/ConfiguracionPage.tsx | 0 | 0 | 0 | 1 | 11 | 2 | `:232` código mono 11 |
| admin/StaffManagementPage.tsx | 0 | 0 | 0 | 1 | 1 | 0 | `:158` botón activar 11 px, 32 px de alto |
| admin/UsuariosPage.tsx | 0 | 0 | 0 | 3 | 6 | 1 | `:146` chip rol 11; `:156,165` botones 11 |
| auth/LoginPage.tsx | 0 | 1 | 0 | 3 | 1 | 3 | `:42` etiqueta MAYÚSC tracking 10; `:183` botón entrar 11 MAYÚSC tracking; `:68,189` 11 |
| auth/PanelPromocional.tsx | 0 | 1 | 0 | 1 | 1 | 1 | `:105` MAYÚSC tracking 10; `:114` 11 |
| auth/RoleSelectionPage.tsx | 0 | 0 | 0 | 0 | 1 | 3 | OK |
| BoletaViewPage.tsx | 0 | 0 | 0 | 2 | 0 | 0 | `:47,56` botones 11 px (uno MAYÚSC) |
| InicioResumen.tsx | 0 | 0 | 0 | 2 | 14 | 2 | `:68` nota de indicador 11; `:72` detalle 11 |

Otras pantallas fuera de este alcance suman 17 usos de 3xs/2xs (layout, timers, boletas, ingresos, reportes, reservas, pérdidas, historial); los cubren otros módulos.

## Lista priorizada

### Crítico

| # | Archivo:línea | Qué es | Actual -> sugerido | Desborde |
|---|---|---|---|---|
| 1 | ui/Button.tsx:49 | Botón sm (46 usos) | `text-xs min-h-8` -> `text-sm min-h-10` | Medio: barras de acciones pueden envolver; revisar `flex-wrap` |
| 2 | ProductosPage.tsx:369 | Costo S/ (importe) | `text-2xs` -> `text-sm cifras` | Bajo |
| 3 | ProductosPage.tsx:367 | "(Alq)" junto a precio | `text-2xs` -> `text-xs` (12) | Bajo |
| 4 | auth/LoginPage.tsx:183 | Botón Entrar, MAYÚSC + tracking 0.12em | `text-xs` -> `text-sm` | Bajo (ancho completo) |
| 5 | auth/LoginPage.tsx:42 | Etiquetas de campo MAYÚSC tracking 0.14em | `text-2xs` -> `text-xs`; mejor `text-sm` y tracking a 0.06em | Bajo |
| 6 | ErrorBoundary.tsx:57,82 | Título y botón "ver detalle" MAYÚSC tracking-widest | `text-2xs` -> `text-xs`; el botón (:82) a `text-sm` (es táctil) | Bajo |
| 7 | ui/Textarea.tsx:40 | Campo de texto | `text-sm` -> `text-base` (coherente con Input) | Bajo; filas algo más altas |
| 8 | ProductoFormModal.tsx:155 | Botón 11 px, 32 px | `text-xs min-h-8` -> `text-sm min-h-10` | Bajo |
| 9 | StaffManagementPage.tsx:158 | Botón activar/desactivar | `text-xs min-h-8` -> `text-sm min-h-10` | Bajo |
| 10 | UsuariosPage.tsx:156,165 | Botones editar/desactivar (`flex-1`) | `text-xs` -> `text-sm` | Bajo (flex-1) |
| 11 | BoletaViewPage.tsx:47,56 | Botones imprimir/volver | `text-xs` -> `text-sm` | Bajo |
| 12 | ui/DataTable.tsx:271,380; AjusteStockModal.tsx:59,63 | Etiquetas MAYÚSC a 11 px | 12 vía token (mínimo); `text-sm` en `dt` móvil si hay ancho | Bajo |

### Recomendado

| Archivo:línea | Qué es | Cambio |
|---|---|---|
| ui/Badge.tsx:42 | Badge global (37 usos) | `text-xs` -> 12 vía token; `text-sm` solo para estados operativos. Riesgo de pastillas en tablas estrechas |
| ui/DataTable.tsx:135 | Cabecera de tabla | `text-xs` -> 12 (token) o `text-sm` en tablas con poco texto. Riesgo: scroll horizontal por `minWidth` |
| ui/Input.tsx:50, Select.tsx:45, Textarea.tsx:50 | Ayuda/error | error `text-xs` -> `text-sm`; ayuda 12 |
| ProductosPage.tsx:321,344,384 | Badges/metadato 10 px | `text-2xs` -> `text-xs` (12 con token) |
| ProductosPage.tsx:345,415,430 | Categoría y texto de botones "Abastecer"/"Salida" | `text-xs` -> `text-sm` |
| ProductosPage.tsx:327,339,392 | Código/unidad en mono | 12 vía token |
| ProductoFormModal.tsx:288,307,347,359,383 | Ayudas de formulario | `text-xs` -> `text-sm` (modal con espacio) |
| AjusteStockModal.tsx:132 | Alerta de error | `text-xs` -> `text-sm` |
| FacturacionPage.tsx:282,522 | Avisos de acción | `text-xs` -> `text-sm` |
| FacturacionPage.tsx:255,369,394,412,487,553 | Notas | 12 vía token |
| FacturacionPage.tsx:511,599 | MAYÚSC 11/10 | `:599` `text-2xs` -> `text-xs`; `:511` 12 vía token |
| UsuariosPage.tsx:146 | Chip de rol | 12 vía token |
| InicioResumen.tsx:68 | Nota bajo cifra de indicador | `text-xs` -> `text-sm`; `:72` 12 |
| LoginPage.tsx:68,189 | Error y pie | `:68` -> `text-sm`; `:189` 12 |
| PanelPromocional.tsx:105,114 | Rótulos MAYÚSC sobre fondo oscuro | `text-2xs` -> `text-xs` |
| PaletaComandos.tsx:127, PanelAyuda.tsx:178 | Rótulos de sección MAYÚSC 11 | 12 vía token |
| BloqueSoporte.tsx:57; PanelAyuda.tsx:167,192; EstadoSistema.tsx:26 | Textos de ayuda | 12 vía token; `BloqueSoporte:57` -> `text-sm` |

### Tolerable (dejar en 11-12 tras subir el piso)

- `ErrorBoundary.tsx:47` versión en badge (10 -> 12 por token).
- `ConfiguracionPage.tsx:232` código monoespaciado.
- `PaletaComandos.tsx:173` detalle de comando, `PanelAyuda:167` pie.
- Cuerpos en `text-sm` (14) en Modal, DialogoConfirmacion, EstadoVacio, PanelAyuda, ConfiguracionPage: OK según criterio.

## Evaluación de primitivos

- **Button**: md/lg ya en 14 (OK, aunque `min-h-9` = 36 px queda bajo los 40 táctiles); sm es el problema (11 px, 32 px). Subir sm arrastra altura y afecta a 46 usos.
- **Badge**: 11 px único; se usa para estado operativo ("Disponible", métodos de pago), no solo metadato. Mínimo 12.
- **Input/Select**: campo 16 px en móvil (`max-sm:text-base`) y hereda el tamaño del cuerpo en escritorio; verificar que el cuerpo sea 16 px efectivo. Etiquetas 14 (OK). Ayuda/error 11: subir.
- **Textarea**: único campo a 14 px; incoherente con Input.
- **Card, Modal, Spinner, DialogoConfirmacion**: sin problemas (título 18/22, cuerpo 14).
- **DataTable**: cabecera y etiquetas móviles a 11 px MAYÚSC; cuerpo 14 (OK); paginación 14.

## Riesgos de desborde

- `Button sm` a 14/40 px: barras de acciones de fila (Productos `:415,430`, Usuarios, Staff) pueden envolver; confirmar `flex-wrap` o `flex-1`.
- Badges a 12 px en celdas de DataTable de Productos (tipo/categoría/estado): Badge ya es `whitespace-nowrap`; el riesgo es ensanchar la columna y activar scroll horizontal.
- Cabecera DataTable a 12 con `whitespace-nowrap` y `minWidth`: posible scroll horizontal en las 7 pantallas con DataTable; revisar Productos, Usuarios, Historial, Reportes.
- Login: MAYÚSC con tracking 0.14em a 12 px ensancha las etiquetas; reducir tracking.
- Subir el token `xs` afecta también a `TicketBoleta` (ver `docs/propuesta-tamano-letra.md`): blindar antes de tocar `index.css`.
- `Textarea` a 16 px: filas ~14 % más altas; en modales con `max-h` hay más scroll interno.
