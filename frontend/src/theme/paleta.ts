// frontend/src/theme/paleta.ts

/**
 * La paleta de los gráficos, en TypeScript.
 *
 * Es la única duplicación de valores que hay respecto a `index.css`, y no es un
 * descuido. Recharts pinta los colores como ATRIBUTOS DE PRESENTACIÓN del SVG
 * (`stroke="…"`, `fill="…"`), y ahí `var(--color-sauna-green)` no resuelve: el
 * navegador solo interpreta `var()` dentro de una declaración CSS.
 *
 * La alternativa sería leer las variables con `getComputedStyle`, pero eso
 * fuerza un recálculo de estilo síncrono, obliga a un `useEffect` con su
 * `useState` y deja un fotograma con los colores del tema anterior justo al
 * cambiar de tema — que es exactamente el parpadeo que se quiere evitar.
 *
 * ⚠ Si tocas un token de color en `index.css`, mira si tiene pareja aquí.
 */

/** Ejes, rejilla y superficie del tooltip. */
export const PALETA_GRAFICO = {
    claro: {
        rejilla: '#D1FAE5',        // = --color-sauna-border (emerald-100)
        eje: '#047857',            // = --color-sauna-ink-muted (emerald-700)
        serie: '#10B981',          // = --color-sauna-green-bright (emerald-500)
        cursor: '#ECFDF5',         // = --color-sauna-control (emerald-50)
        tooltipFondo: '#FFFFFF',   // = --color-sauna-elevated
        tooltipBorde: '#D1FAE5',
        tooltipTexto: '#022C22',   // = --color-sauna-ink (emerald-950)
    },
    oscuro: {
        rejilla: '#181F26',
        eje: '#98A4B1',
        serie: '#13806A',
        cursor: '#161E26',
        tooltipFondo: '#131A22',   // el tooltip flota: superficie elevada
        tooltipBorde: '#2C3640',
        tooltipTexto: '#F1F5FA',
    },
} as const;

/**
 * Paleta categórica: métodos de pago.
 *
 * Aquí el color es una ETIQUETA, no un estado. Por eso el azul de esta rampa no
 * es el `info` del sistema y no contradice la regla de «azul solo para
 * información digital»: nadie va a leer «efectivo» como un estado de error
 * porque su porción sea roja.
 */
export const PALETA_CATEGORICA = {
    claro: ['#0F5C4D', '#1F5F99', '#7A5602', '#D4304A', '#6D5BB5'],
    oscuro: ['#13806A', '#8FC6F5', '#FDB502', '#FF7D8E', '#A99AE8'],
} as const;

/**
 * Rampa secuencial de un solo tono, para rankings descendentes.
 * En claro desciende hacia el claro; en oscuro, hacia el oscuro.
 */
export const RAMPA_VERDE = {
    claro: ['#047857', '#059669', '#10B981', '#34D399', '#A7F3D0'],
    oscuro: ['#10B981', '#059669', '#047857', '#065F46', '#064E3B'],
} as const;
