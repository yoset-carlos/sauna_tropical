---
name: sistema-visual
description: >-
  Sistema visual de Sauna Tropical: tokens, tipografía, radios, alturas táctiles
  y reglas de movimiento del frontend. Úsala SIEMPRE que vayas a escribir o
  modificar cualquier `.tsx` o `.css` bajo `frontend/`, o cuando aparezcan las
  palabras UI, diseño, estilos, Tailwind, tokens, colores, animación, modal,
  drawer, tarjeta, botón, tabla o badge. Manda sobre cualquier skill genérica
  de diseño.
---

# Sistema visual — Sauna Tropical

Fuente de verdad: `refactorizar_ui/04_sistema_visual.md` (decisiones) y
`frontend/src/index.css` (implementación). Si esta skill y esos archivos se
contradicen, ganan ellos y hay que corregir esta skill.

## Antes que nada: qué producto es este

No es una landing ni un dashboard de portfolio. Lo usa **una recepcionista de
pie, en un mostrador, durante toda una jornada**, y una cocina desde una laptop.

> «Operativa, tranquila y precisa: como un mostrador bien organizado. Debe
> sentirse estable durante el uso repetido, no espectacular. La interfaz no
> debe pedir atención sobre sí misma.» — `00_alcance_y_principios.md`

Esa frase es el criterio de aceptación de todo lo visual. Una pantalla que
impresiona en una captura y cansa a las 200 repeticiones está mal hecha.

## Esta skill manda sobre las genéricas

Si `frontend-design`, `tailwind-v4-shadcn`, `motion` o cualquier otra skill de
diseño sugiere algo que choque con lo de abajo, **gana lo de abajo**. En
concreto, de esas skills se aprovecha la parte técnica (sintaxis de Tailwind v4,
API de Motion, accesibilidad) y se ignora la parte estética (hero sections,
parallax, scroll reveals, gradientes, dark mode, shadcn/Radix).

## Tokens: se usan por utilidad, nunca por hex

Están declarados en `@theme` dentro de `index.css` con prefijo `--color-`, que
es lo que hace que Tailwind v4 genere las utilidades. **Un `emerald-600` suelto
en un componente es un bug**: la corrección es traerlo al bloque `@theme`, no
añadir otro hex.

| Utilidad | Claro | Oscuro | Uso |
|---|---|---|---|
| `bg-sauna-canvas` | `#F6F8F7` | `#0B120F` | Fondo general de la aplicación |
| `bg-sauna-surface` | `#FFFFFF` | `#141F1A` | Tarjetas, header, paneles |
| `bg-sauna-elevated` | `#FFFFFF` | `#1C2823` | Modal, drawer, menú, tooltip, aviso |
| `bg-sauna-control` | `#F1F5F2` | `#232F29` | Fondo de campos y controles |
| `border-sauna-border` | `#E3EAE6` | `#2C3A34` | Límites suaves |
| `border-sauna-border-strong` | `#CBD8D1` | `#46564E` | Borde de `input` y `select` |
| `text-sauna-ink` | `#14231B` | `#E6EDE9` | Texto principal |
| `text-sauna-ink-secondary` | `#526158` | `#A9B8B0` | Texto secundario |
| `text-sauna-ink-muted` | `#6B7A71` | `#8A9B91` | Metadatos |
| `bg-sauna-green` | `#168047` | `#35AE68` | Acción e identidad |
| `bg-sauna-green-hover` | `#11683A` | `#46C077` | Hover de la acción principal |
| `bg-sauna-green-soft` | `#ECF8F0` | `#14311F` | Selección y estado activo |
| `text-sauna-on-accent` | `#FFFFFF` | `#071310` | Texto sobre relleno de acento |
| `text-sauna-warning` | `#A66A13` | `#E0A34A` | Pendientes |
| `bg-sauna-warning-soft` | `#FFFBEB` | `#33260F` | Fondo de aviso pendiente |
| `text-sauna-danger` | `#C2414B` | `#F0808C` | Error, pérdida, anulación |
| `bg-sauna-danger-soft` | `#FEF2F2` | `#35181B` | Fondo de error |
| `text-sauna-info` | `#1D4ED8` | `#7FB4F5` | Información digital (SUNAT, Yape) |
| `bg-sauna-info-soft` | `#EFF6FF` | `#15263E` | Fondo de información digital |
| `text-sauna-green-bright` | `#35AE68` | `#35AE68` | Verde sobre fotografía; **no** sigue al tema |

Fuera de `--color-`, y por tanto sin utilidad propia: `--sauna-overlay` (el velo
de modales, se usa como `bg-[var(--sauna-overlay)]`) y `--sauna-sombra-menu` /
`--sauna-sombra-flotante`, expuestas como las clases `.sombra-menu` y
`.sombra-flotante`.

## Los dos temas

Existen desde el 2026-08-21. La preferencia (`claro` / `oscuro` / `auto`) vive en
`localStorage` bajo `sauna:tema`; `src/theme/tema.ts` resuelve `auto` contra
`prefers-color-scheme` y escribe `claro` u `oscuro` en `<html data-tema>`. El
selector está en el menú de perfil del header (`layout/SelectorTema.tsx`).

**No se estiliza con `dark:`, se estiliza con tokens.** El bloque
`html[data-tema="oscuro"]` de `index.css` redefine las variables y con eso cambia
toda la aplicación, alpha incluido. `dark:` está declarado pero es el último
recurso, para lo que no es color de token (la opacidad de una fotografía). Si te
descubres escribiendo `dark:bg-*`, casi siempre significa que falta un token.

Cinco reglas que salen de tener dos temas:

1. **`text-white` sobre un relleno de acento es un bug.** En oscuro el verde sube
   de luz y el blanco encima da 2.8:1. Va `text-sauna-on-accent`. Blanco solo
   sobre fotografía.
2. **`surface` y `elevated` no son lo mismo.** Lo que flota —modal, drawer, menú,
   tooltip, aviso— usa `elevated`: en oscuro un diálogo no puede ser del mismo
   color que la tarjeta que tapa. En claro coinciden y no se nota.
3. **El velo de un modal es `bg-[var(--sauna-overlay)]`**, nunca `bg-sauna-ink/40`:
   en oscuro la tinta es casi blanca y el velo sería un fogonazo.
4. **En claro se eleva con sombra; en oscuro, con luz.** Usa `.sombra-menu` y
   `.sombra-flotante`, que cambian de estrategia solas. Las `shadow-*` de
   Tailwind llevan el negro incrustado y no se pueden retintar.
5. **Una tarjeta de color invertido es un tema dentro del tema.** Si de verdad
   hace falta —una fila de total—, su texto va con `text-sauna-canvas`, que es el
   opuesto exacto de `ink` en ambos temas. Nunca `ink-muted` ni el verde de marca.

**Impresión: zona congelada.** El bloque oscuro vive dentro de `@media screen`,
así que al imprimir los tokens vuelven solos a los valores claros. Si alguien lo
saca de ahí, el ticket térmico sale en negro. `boletas/TicketBoleta.tsx` usa
`bg-white` / `text-black` literales **a propósito** y no se tokeniza; la ventana
`window.open` de `caja/ReporteSesionModal.tsx` tampoco.

**Gráficos.** Recharts pinta con atributos de presentación SVG, donde `var()` no
resuelve. Sus colores salen de `src/theme/paleta.ts` vía `useTemaGrafico()`. Es la
única duplicación de hex permitida, y hay que mantenerla sincronizada a mano.

**Distribución obligatoria: 60 % superficies neutras, 30 % estructura y
controles, 10 % verde y estados.** El verde identifica acción, selección y
estado favorable; no tiñe todas las tarjetas.

Azul solo si identifica información digital concreta (p. ej. boleta
electrónica). No hay morado: es de la referencia de Fula, no de este producto.

## Tipografía

- Familia: **Nunito Sans** (`--font-sans`). Nunca Orbitron en contenido funcional.
- Escala cerrada, sobrescribe la de Tailwind — no hay una segunda escala:
  `text-xs` 11 · `text-sm` 14 · `text-base` 16 · `text-lg` 18 · `text-xl` 22 · `text-2xl` 28.
- **Dinero, cantidades y temporizadores llevan la clase `.cifras`** (cifras
  tabulares). Sin ella, un total que baja de 100,00 a 99,00 desplaza los dígitos
  y el ojo lo lee como un salto en una pantalla que se recalcula sola.

## Espaciado, radios y altura táctil

- Unidad base 4 px.
- `rounded-control` (8 px) — botones, campos, badges.
- `rounded-card` (14 px) — tarjetas y paneles.
- `rounded-modal` (18 px) — modales y drawers.
- Altura mínima de interacción **40 px** (`min-h-10`), objetivo accesible
  **44 px** (`min-h-11`). Expuestas como `--sauna-touch` y `--sauna-touch-lg`.
  Es la única regla que no se relaja por estética.

## Movimiento

| Elemento | Duración |
|---|---|
| Botones | 100–160 ms |
| Menús y popovers | 150–200 ms |
| Drawer y modal | 200–280 ms |

- Cuando haya movimiento, se anima **solo `transform` y `opacity`**.
- Los cambios de color van con `transition-colors`, nunca `transition-all`.
- Hover de tarjeta: borde y tono. Elevación máxima 1–2 px; en listas largas,
  ninguna (media línea de texto de elevación convierte una lista de cuentas
  activas en un oleaje).
- `prefers-reduced-motion` ya está resuelto globalmente al final de `index.css`
  con `!important`. No lo dupliques por componente; si usas Motion, envuelve con
  `MotionConfig reducedMotion="user"` y no inventes otro mecanismo.

## Prohibido explícitamente

Glassmorphism · gradientes decorativos · shimmer permanente · sombras de color ·
elevaciones grandes en hover · `transition: all` · brillo en botones ·
desplazamiento vertical en hover de botón · parallax · scroll reveals ·
tarjetas de métricas repetidas automáticamente · `Salir` visible de forma
permanente.

> El modo oscuro **sí existe** desde el 2026-08-21. Si encuentras esta lista
> citada en otro sitio prohibiéndolo, está desactualizada.

La sombra se reserva para lo que **flota de verdad**: modal, drawer y menú.
Todo lo demás es superficie sólida con borde tenue.

## Primitivos: se reutilizan, no se reinventan

`frontend/src/components/ui/` ya tiene `Button`, `Input`, `Select`, `Card`,
`Badge`, `Modal`, `DataTable`, `Spinner` y `BusquedaDiferida`, exportados desde
`ui/index.ts`. Están comentados con la razón de cada decisión.

- Antes de crear un componente visual nuevo, comprueba que no exista ahí.
- **No introduzcas shadcn/ui ni Radix**: sustituirlos sería tirar ese trabajo.
- `Modal` ya atrapa el foco, lo devuelve al cerrar y escucha `Escape`. No
  reimplementes eso.
- Si `Card` lleva `group` y `overflow-hidden`, no los quites: varias pantallas
  cuelgan de ahí controles con `group-hover:opacity-100`.

## Lenguaje de la interfaz

Palabras del negocio, no del modelo de datos: `Cuenta activa`, `Corregir pago`,
`Finalizar salida`, `Volver a imprimir`, `Comprobante` (con `Ticket` y `Boleta
electrónica`). Ver `00_alcance_y_principios.md`.

## Antes de dar por terminada una pantalla

Del método de `06_plan_de_implementacion.md`:

1. Typecheck y build (`cd frontend && npm run build`).
2. Verificación visual en escritorio **y** móvil.
3. Probar con los tres roles: Recepción, Cocina, Administrador.
4. No presentes una UI como terminada si su acción principal escribe datos
   incorrectos.
