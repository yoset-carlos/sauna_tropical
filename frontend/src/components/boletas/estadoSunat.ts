// frontend/src/components/boletas/estadoSunat.ts

/**
 * Cómo se lee un `sunat_estado` en pantalla.
 *
 * Vivía dentro de `ComprobanteSunat`, que era su único cliente. Ahora la tabla
 * de «Ventas y comprobantes» pinta lo mismo, y dos copias del mapa se separan el
 * día que la API devuelva un estado nuevo: entonces un sitio diría «Anulada» y
 * el otro el nombre crudo de la columna.
 *
 * Los estados salen de dos sitios: los que pone este sistema (`pendiente`,
 * `enviando`, `error`, `revisar`, `omitido`) y los que llegan tal cual de la API
 * de facturación (`pendiente`, `enviado`, `aceptado`, `rechazado`, `anulado`,
 * `anulacion_en_proceso` — ver `05-Boletas.md` de su documentación).
 */

export type VarianteBadge = 'success' | 'warning' | 'error' | 'info' | 'neutral';

export const PRESENTACION_SUNAT: Record<string, { variant: VarianteBadge; texto: string }> = {
    /*
     * `pendiente` y `enviado` NO son errores: son las dos fases normales de un
     * envío asíncrono. Pintarlos de rojo enseñaría a los cajeros a ignorar el
     * rojo, que es justo lo contrario de lo que hace falta el día que sí falla.
     */
    pendiente: { variant: 'warning', texto: 'En cola' },
    enviando: { variant: 'warning', texto: 'Enviando' },
    enviado: { variant: 'warning', texto: 'En SUNAT' },
    aceptado: { variant: 'success', texto: 'Aceptada por SUNAT' },
    rechazado: { variant: 'error', texto: 'Rechazada por SUNAT' },
    anulado: { variant: 'neutral', texto: 'Anulada' },
    anulacion_en_proceso: { variant: 'warning', texto: 'Anulación en curso' },
    revisar: { variant: 'error', texto: 'Requiere revisión' },
    error: { variant: 'error', texto: 'No emitida' },
    // El cajero decidió cobrar sin comprobante. No es un fallo, es una
    // decisión — de ahí el gris y no el rojo— pero sí se puede revertir.
    omitido: { variant: 'neutral', texto: 'Sin comprobante' },
};

/** Un estado desconocido se enseña con su nombre crudo antes que en blanco. */
export function presentarEstadoSunat(estado: string) {
    return PRESENTACION_SUNAT[estado] ?? { variant: 'neutral' as const, texto: estado };
}

/**
 * Los cuatro grupos por los que se filtra el historial.
 *
 * `rechazado` va en `problema` y no en `emitidas` a propósito: tiene número,
 * pero no vale. Y `anulado` también, porque «emitidas» se usa para responder
 * «¿qué hay vivo ante SUNAT?».
 */
export type GrupoSunat = 'emitidas' | 'cola' | 'problema' | 'sin';

const GRUPOS: Record<GrupoSunat, readonly string[]> = {
    emitidas: ['enviado', 'aceptado'],
    cola: ['pendiente', 'enviando'],
    problema: ['error', 'rechazado', 'revisar', 'anulado', 'anulacion_en_proceso'],
    sin: ['omitido'],
};

/**
 * `null` es «esta boleta no tiene comprobante ni va a tenerlo»: o es anterior al
 * módulo, o se cobró con la emisión apagada. Cae en `sin` junto a `omitido`,
 * que es la misma pregunta desde el punto de vista de quien mira la pantalla.
 */
export function grupoSunat(estado: string | null | undefined): GrupoSunat {
    if (!estado) return 'sin';

    const grupo = (Object.keys(GRUPOS) as GrupoSunat[]).find((g) => GRUPOS[g].includes(estado));

    // Un estado nuevo de la API no puede desaparecer de la tabla: se enseña en
    // «Con problema», que es donde alguien lo va a mirar.
    return grupo ?? 'problema';
}

export const FILTROS_SUNAT: { valor: GrupoSunat; etiqueta: string }[] = [
    { valor: 'emitidas', etiqueta: 'Emitidas' },
    { valor: 'cola', etiqueta: 'En cola' },
    { valor: 'problema', etiqueta: 'Con problema' },
    { valor: 'sin', etiqueta: 'Sin comprobante' },
];
