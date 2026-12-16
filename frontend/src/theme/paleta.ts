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

// Valores comunes al panel operativo y los informes.
export const GRAFICO_OSCURO = {
    esOscuro: true,
    rejilla: '#344350',      // = --color-sauna-border
    eje: '#9AA7B4',          // = --color-sauna-ink-muted
    serie: '#2DD4BF',        // = --color-sauna-brand
    cursor: '#1F2A35',       // = --color-sauna-control
    tooltipFondo: '#1A242E', // = --color-sauna-elevated
    tooltipBorde: '#6B8190', // = --color-sauna-border-strong
    tooltipTexto: '#F1F5FA', // = --color-sauna-ink
    categorica: {
        Efectivo: '#22D3EE',      // = --pago-efectivo
        Yape: '#C4A0FF',          // = --pago-yape
        Plin: '#699CFF',          // = --pago-plin
        Transferencia: '#F09DDA', // = --pago-transferencia
        Tarjeta: '#CFDCE6',       // = --pago-tarjeta
    },
    rampaVerde: [
        '#5EEAD4', // = --color-sauna-brand-hover
        '#2DD4BF', // = --color-sauna-brand
        '#26B9A7', // = --sauna-rampa-3
        '#209F92', // = --sauna-rampa-4
        '#188479', // = --sauna-rampa-5
    ],
} as const;

/** Ejes, rejilla y superficie del tooltip. */
export const PALETA_GRAFICO = {
    claro: {
        rejilla: '#DCE4E1',        // = --color-sauna-border
        eje: '#086B51',            // = --color-sauna-ink-muted
        serie: '#10B981',          // = --color-sauna-green-bright (emerald-500)
        cursor: '#F1F4F3',         // = --color-sauna-control
        tooltipFondo: '#FFFFFF',   // = --color-sauna-elevated
        tooltipBorde: '#DCE4E1',
        tooltipTexto: '#172C29',   // = --color-sauna-ink
    },
    oscuro: GRAFICO_OSCURO,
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
    oscuro: Object.values(GRAFICO_OSCURO.categorica),
} as const;

/**
 * Rampa secuencial de un solo tono, para rankings descendentes.
 * En claro desciende hacia el claro; en oscuro, hacia el oscuro.
 */
export const RAMPA_VERDE = {
    claro: ['#047857', '#059669', '#10B981', '#34D399', '#A7F3D0'],
    oscuro: GRAFICO_OSCURO.rampaVerde,
} as const;

export function colorMedioOscuro(nombre: string) {
    const clave = nombre.trim().toLowerCase();
    return Object.entries(GRAFICO_OSCURO.categorica)
        .find(([medio]) => medio.toLowerCase() === clave)?.[1] ?? GRAFICO_OSCURO.eje;
}
