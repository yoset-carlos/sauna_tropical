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
        rejilla: '#E3EAE6',        // = --color-sauna-border
        eje: '#6B7A71',            // = --color-sauna-ink-muted
        serie: '#168047',          // = --color-sauna-green
        cursor: '#F1F5F2',         // = --color-sauna-control
        tooltipFondo: '#FFFFFF',   // = --color-sauna-elevated
        tooltipBorde: '#E3EAE6',
        tooltipTexto: '#14231B',   // = --color-sauna-ink
    },
    oscuro: {
        rejilla: '#2C3A34',
        eje: '#8A9B91',
        serie: '#35AE68',
        cursor: '#232F29',
        tooltipFondo: '#1C2823',   // el tooltip flota: superficie elevada
        tooltipBorde: '#2C3A34',
        tooltipTexto: '#E6EDE9',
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
    claro: ['#168047', '#1D4ED8', '#A66A13', '#C2414B', '#6D5BB5'],
    oscuro: ['#35AE68', '#7FB4F5', '#E0A34A', '#F0808C', '#A99AE8'],
} as const;

/**
 * Rampa secuencial de un solo tono, para rankings descendentes.
 * En claro desciende hacia el claro; en oscuro, hacia el oscuro.
 */
export const RAMPA_VERDE = {
    claro: ['#168047', '#3FA96B', '#78C296', '#A9D8BF', '#D3ECDF'],
    oscuro: ['#35AE68', '#2C9155', '#237443', '#1B5A34', '#144427'],
} as const;
