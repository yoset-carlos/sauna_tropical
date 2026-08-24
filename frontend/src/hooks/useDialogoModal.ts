// frontend/src/hooks/useDialogoModal.ts
import { useEffect } from 'react';

/** Todo lo que puede recibir el foco dentro del diálogo, en orden de tabulación. */
const FOCUSABLES = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
].join(',');

interface Opciones {
    abierto: boolean;
    onCerrar: () => void;
    /** El contenedor con `role="dialog"`. */
    ref: React.RefObject<HTMLElement | null>;
}

/**
 * El comportamiento común de cualquier superficie modal: bloquea el scroll de
 * fondo, atrapa el foco dentro, cierra con `Escape` y devuelve el foco al salir.
 *
 * Vivía dentro de `ui/Modal.tsx`. Se sacó aquí cuando el asistente de ayuda
 * añadió dos superficies más —el panel lateral y la paleta de comandos— que
 * necesitan exactamente esto y no pueden usar `Modal` como contenedor: una entra
 * desde el borde derecho y la otra va anclada arriba. Copiar setenta líneas de
 * accesibilidad para eso habría sido la peor de las opciones.
 *
 * El código es el de `Modal` movido tal cual, no una reescritura.
 */
export function useDialogoModal({ abierto, onCerrar, ref }: Opciones): void {
    useEffect(() => {
        if (abierto) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }

        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [abierto]);

    /**
     * Foco: se atrapa dentro y se devuelve al salir.
     *
     * Sin esto, tabular dentro de un cobro sacaba el foco al menú lateral que
     * está detrás del diálogo, y quien navega con teclado perdía el hilo de la
     * operación sin ninguna señal en pantalla.
     *
     * `Escape` vive en este mismo efecto porque comparte el listener y el ciclo
     * de vida: separarlos obligaba a registrar dos veces lo mismo.
     */
    useEffect(() => {
        if (!abierto) return;

        const anterior = document.activeElement as HTMLElement | null;

        // Manda `autofocus` si el diálogo lo declara; si no, el primer control;
        // y si no tiene ninguno, el diálogo mismo.
        //
        // Lo de `autofocus` no es cortesía con el atributo: el diálogo de la
        // boleta lo pone en «Imprimir» porque es lo que se hace el 99 % de las
        // veces nada más cobrar, y sin esta línea el foco caería en la aspa de
        // cerrar y un Enter de inercia tiraría el ticket a la basura.
        const preferido = ref.current?.querySelector<HTMLElement>('[autofocus]');
        const primero = preferido ?? ref.current?.querySelector<HTMLElement>(FOCUSABLES);
        (primero ?? ref.current)?.focus();

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onCerrar();
                return;
            }

            if (e.key !== 'Tab' || !ref.current) return;

            const focusables = Array.from(
                ref.current.querySelectorAll<HTMLElement>(FOCUSABLES)
            ).filter((el) => el.offsetParent !== null);

            if (focusables.length === 0) {
                e.preventDefault();
                return;
            }

            const primerControl = focusables[0];
            const ultimoControl = focusables[focusables.length - 1];
            const activo = document.activeElement;

            // Al llegar al extremo, se da la vuelta en lugar de salir del diálogo.
            if (e.shiftKey && (activo === primerControl || !ref.current.contains(activo))) {
                e.preventDefault();
                ultimoControl.focus();
            } else if (!e.shiftKey && activo === ultimoControl) {
                e.preventDefault();
                primerControl.focus();
            }
        };

        document.addEventListener('keydown', onKeyDown);

        return () => {
            document.removeEventListener('keydown', onKeyDown);
            anterior?.focus?.();
        };
    }, [abierto, onCerrar, ref]);
}
