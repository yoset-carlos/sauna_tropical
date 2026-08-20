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

| Token | Valor inicial | Uso |
|---|---|---|
| `--sauna-canvas` | `#F6F8F7` | Fondo general |
| `--sauna-surface` | `#FFFFFF` | Tarjetas, header y paneles |
| `--sauna-ink` | `#14231B` | Texto principal |
| `--sauna-ink-secondary` | `#526158` | Texto secundario |
| `--sauna-ink-muted` | `#819087` | Metadatos |
| `--sauna-border` | `#E3EAE6` | Límites suaves |
| `--sauna-control` | `#F1F5F2` | Fondo de campos |
| `--sauna-green` | `#168047` | Acción e identidad |
| `--sauna-green-hover` | `#11683A` | Hover principal |
| `--sauna-green-soft` | `#ECF8F0` | Selección/activo |
| `--sauna-warning` | `#B7791F` | Pendientes |
| `--sauna-danger` | `#C2414B` | Error/pérdida/anulación |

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

