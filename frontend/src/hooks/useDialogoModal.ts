// frontend/src/hooks/useDialogoModal.ts
import { useEffect, useRef } from 'react';

/** Todo lo que puede recibir el foco dentro del diálogo, en orden de tabulación. */
const FOCUSABLES = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
].join(',');

let modalesAbiertos = 0;
let overflowAnterior = '';

interface Opciones {
    abierto: boolean;
    onCerrar: () => void;
    /** El contenedor con `role="dialog"`. */
    ref: React.RefObject<HTMLElement | null>;
    suspendido?: React.RefObject<boolean>;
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
 */
export function useDialogoModal({ abierto, onCerrar, ref, suspendido }: Opciones): void {
    useEffect(() => {
        if (!abierto) return;
        if (modalesAbiertos === 0) overflowAnterior = document.body.style.overflow;
        modalesAbiertos += 1;
        document.body.style.overflow = 'hidden';

        return () => {
            modalesAbiertos -= 1;
            if (modalesAbiertos === 0) document.body.style.overflow = overflowAnterior;
        };
    }, [abierto]);

    /*
     * `onCerrar` casi nunca es estable: los diálogos lo declaran en línea o lo
     * reconstruyen en cada render (`cerrarYLimpiar` del cierre de caja, sin ir
     * más lejos). Mientras el efecto del foco dependía de él, CADA PULSACIÓN DE
     * TECLA lo desmontaba y lo volvía a montar, y al volver a montarse el foco
     * saltaba fuera del campo. En el cierre de caja eso se veía así: se teclea
     * un dígito, el foco se va al aspa de cerrar y no hay manera de escribir el
     * segundo. La referencia deja el efecto atado solo a `abierto`.
     */
    const onCerrarRef = useRef(onCerrar);
    useEffect(() => {
        onCerrarRef.current = onCerrar;
    });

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

        const dialogo = ref.current;
        const anterior = document.activeElement as HTMLElement | null;
        const dentro = !!anterior && !!dialogo?.contains(anterior);

        // Manda lo que React ya haya enfocado dentro del diálogo; si no hay
        // nada, el primer control; y si no tiene ninguno, el diálogo mismo.
        //
        // Respetar ese foco previo no es un capricho: es lo que hace valer el
        // `autoFocus` de cada diálogo —el de «Imprimir» en la boleta, el del
        // campo de efectivo en el cierre de caja—. React NO escribe el atributo
        // `autofocus` en el DOM: lo trata como caso especial y llama a `focus()`
        // al montar, durante el commit, o sea antes de que corra este efecto.
        // Aquí había un `querySelector('[autofocus]')` que por eso no encontraba
        // nunca nada, y el foco acababa invariablemente en el aspa de cerrar:
        // justo el accidente que ese código decía estar evitando.
        if (!dentro) {
            (dialogo?.querySelector<HTMLElement>(FOCUSABLES) ?? dialogo)?.focus();
        }

        // Solo se devuelve el foco a algo de FUERA del diálogo. Si ya estaba
        // dentro, al cerrar ese nodo habrá desaparecido y devolvérselo no
        // haría nada.
        const aDevolver = dentro ? null : anterior;

        const onKeyDown = (e: KeyboardEvent) => {
            if (suspendido?.current) return;
            if (e.key === 'Escape') {
                onCerrarRef.current();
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
            aDevolver?.focus?.();
        };
    }, [abierto, ref, suspendido]);
}
