// frontend/src/theme/useTema.ts
import { useSyncExternalStore } from 'react';
import { establecerTema, leerPreferencia, suscribir, temaResuelto } from './tema';
import type { Tema, TemaResuelto } from './tema';

/**
 * Acceso al tema desde React.
 *
 * `useSyncExternalStore` y no zustand a propósito. La fuente de verdad no es
 * estado de React: son `localStorage`, `matchMedia` y el atributo del `<html>`
 * —tres fuentes externas—, y esta API existe justamente para eso. Además el
 * script antidestello de `index.html` necesita leer la clave sin el envoltorio
 * JSON que le pondría el `persist` de zustand.
 *
 * Las dos instantáneas devuelven cadenas primitivas, así que no hay riesgo del
 * bucle infinito clásico de `useSyncExternalStore` con objetos recién creados.
 */
export function useTema(): {
    preferencia: Tema;
    resuelto: TemaResuelto;
    establecerTema: (preferencia: Tema) => void;
} {
    const preferencia = useSyncExternalStore(suscribir, leerPreferencia, () => 'auto' as Tema);
    const resuelto = useSyncExternalStore(suscribir, temaResuelto, () => 'claro' as TemaResuelto);

    return { preferencia, resuelto, establecerTema };
}
