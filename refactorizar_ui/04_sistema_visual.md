# 04 — Sistema visual

## Referencia

Archivo: `referencia/fula_dashboard_referencia.png`.

Se revisó también el sitio de referencia en escritorio, una pantalla operativa y su drawer móvil. Las medidas observadas fueron aproximadamente:

- Header: 64 px.
- Sidebar: 280 px.
- Fondo: gris muy claro.
- Elemento activo: superficie violeta clara, radio moderado y línea vertical.
- Formularios: una superficie blanca con campos alineados y una acción dominante.
- Tipografía de la referencia: Nunito Sans.

## Qué se adopta

- Proporción clara entre navegación y contenido.
- Superficies sólidas.
- Jerarquía sobria.
- Bordes tenues.
- Radios moderados.
- Navegación agrupada.
- Drawer móvil.
- Un solo acento de marca.

## Qué no se copia

- Morado.
- Marca o contenido de Fula.
- Sistema de créditos.
- Botón negro como identidad principal.
- La repetición automática de tarjetas de métricas.
- La visibilidad permanente de `Salir`.

## Mundo visual de Sauna Tropical

### Dominio

Recepción, llave, casillero, ticket térmico, caja física, agua, vapor, tiempo de servicio y control de salida.

### Color natural

- Blanco de papel térmico.
- Gris cálido del mostrador.
- Verde tropical de marca.
- Verde pálido para selección.
- Carbón para texto.
- Ámbar para pendientes.
- Rojo controlado para pérdida/error.
- Azul solo cuando identifique información digital específica.

### Firma del producto

Una línea/riel de estado verde que conecta navegación activa, cuenta seleccionada y progreso Entrada → Dentro → Salida. Debe aparecer con moderación y tener significado operativo.

## Tokens propuestos

Los valores son punto de partida y deben verificarse visualmente antes de consolidarse:

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `--sauna-canvas` | `#F6F8F7` | `#0B120F` | Fondo general |
| `--sauna-surface` | `#FFFFFF` | `#141F1A` | Tarjetas, header y paneles |
| `--sauna-elevated` | `#FFFFFF` | `#1C2823` | Modal, drawer, menú, tooltip |
| `--sauna-ink` | `#14231B` | `#E6EDE9` | Texto principal |
| `--sauna-ink-secondary` | `#526158` | `#A9B8B0` | Texto secundario |
| `--sauna-ink-muted` | `#6B7A71` | `#8A9B91` | Metadatos |
| `--sauna-border` | `#E3EAE6` | `#2C3A34` | Límites suaves |
| `--sauna-border-strong` | `#CBD8D1` | `#46564E` | Borde de campo |
| `--sauna-control` | `#F1F5F2` | `#232F29` | Fondo de campos |
| `--sauna-green` | `#168047` | `#35AE68` | Acción e identidad |
| `--sauna-green-hover` | `#11683A` | `#46C077` | Hover principal |
| `--sauna-green-soft` | `#ECF8F0` | `#14311F` | Selección/activo |
| `--sauna-on-accent` | `#FFFFFF` | `#071310` | Texto sobre relleno de acento |
| `--sauna-warning` | `#A66A13` | `#E0A34A` | Pendientes |
| `--sauna-warning-soft` | `#FFFBEB` | `#33260F` | Fondo de aviso |
| `--sauna-danger` | `#C2414B` | `#F0808C` | Error/pérdida/anulación |
| `--sauna-danger-soft` | `#FEF2F2` | `#35181B` | Fondo de error |
| `--sauna-info` | `#1D4ED8` | `#7FB4F5` | Información digital |
| `--sauna-info-soft` | `#EFF6FF` | `#15263E` | Fondo de información digital |
| `--sauna-green-bright` | `#35AE68` | `#35AE68` | Verde sobre fotografía |

Los valores originales de `ink-muted` (`#819087`) y `warning` (`#B7791F`) daban
3.35:1 y 3.64:1 sobre blanco, por debajo del 4.5:1 que pide AA para texto normal.
Se corrigieron al consolidar los dos temas.

## Tema oscuro

El lienzo es lo más oscuro y las superficies suben de luz: la jerarquía se
invierte respecto al claro, y las tarjetas se elevan con luz en vez de con
sombra. Por eso existe `elevated`, y por eso `on-accent` deja de ser blanco.

La preferencia (claro / oscuro / automático) se guarda por dispositivo y el
sistema arranca siguiendo al del equipo. **Lo que se imprime no sigue al tema
nunca**: el bloque oscuro vive dentro de `@media screen`, así que en el papel los
tokens vuelven solos a sus valores claros.

## Distribución de color

- 60 % superficies neutrales.
- 30 % estructura secundaria y controles.
- 10 % verde y estados semánticos.

El verde no debe teñir todas las tarjetas. Identifica acción, selección y estado favorable.

## Profundidad

Estrategia principal: superficies sólidas y bordes suaves. Sombra mínima únicamente cuando un elemento flota realmente, como modal, drawer o menú.

Eliminar o evitar:

- Glassmorphism.
- Gradientes decorativos.
- Shimmer permanente.
- Sombras de color.
- Elevaciones grandes al hacer hover.
- `transition: all`.

## Tipografía

- Prioridad: legibilidad operativa.
- No usar Orbitron para contenido funcional.
- La elección final de familia debe verificarse junto con el login; Nunito Sans es compatible con la referencia y más legible que una tipografía ornamental.
- Escala inicial: 11, 14, 16, 18, 22 y 28 px.
- Valores monetarios, cantidades y temporizadores usan números tabulares.

## Espaciado y radios

- Unidad base: 4 px.
- Controles: radio 8–10 px.
- Tarjetas: radio 12–16 px.
- Modales/drawers: radio 16–20 px donde corresponda.
- Altura mínima de interacción: 40 px; objetivo accesible 44 px.

## Movimiento

- Botones: 100–160 ms.
- Menús y popovers: 150–200 ms.
- Drawer/modal: 200–280 ms.
- Animar solo `transform` y `opacity` cuando haya movimiento.
- Hover de tarjetas de ingreso: borde/tono y elevación máxima de 1–2 px.
- Respetar `prefers-reduced-motion`.

## Login

Conservar las fotografías actuales (`sauna.webp`, `recepcion.webp`, `piscina.webp`) y su función narrativa. No reemplazarlas por la imagen de Fula. La referencia de Fula se aplica al lenguaje de la aplicación, no al contenido fotográfico del acceso.

