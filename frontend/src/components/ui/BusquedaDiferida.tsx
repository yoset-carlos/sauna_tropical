// frontend/src/components/ui/BusquedaDiferida.tsx
import { useEffect, useState, type ReactNode } from 'react';

interface Props {
    /**
     * Se llama cuando pasan `delay` ms sin escribir. Debe ser estable: el
     * `setX` de un `useState` lo es; una función creada en el render, no.
     */
    onBuscar: (texto: string) => void;
    delay?: number;
    /** Recibe el texto actual y cómo cambiarlo, y devuelve el input que quieras. */
    children: (texto: string, setTexto: (texto: string) => void) => ReactNode;
}

/**
 * Aísla el texto de un buscador para que teclear no re-renderice la pantalla.
 *
 * El problema que resuelve: si el `value` del input es estado de la página, cada
 * pulsación re-renderiza toda la lista. Medido en el Historial con 839 filas eran
 * **1,1-1,6 segundos de bloqueo por tecla**.
 *
 * Aquí el texto vive dentro de este componente, así que una pulsación solo
 * re-renderiza el input. La página se entera 250 ms después de que pares de
 * escribir, y solo entonces vuelve a filtrar.
 *
 * Se usa con *render prop* justamente para no imponer marcado: cada pantalla
 * conserva su propio input, con sus clases y sus iconos.
 *
 * ```tsx
 * const [busqueda, setBusqueda] = useState('');
 *
 * <BusquedaDiferida onBuscar={setBusqueda}>
 *     {(texto, setTexto) => (
 *         <input value={texto} onChange={(e) => setTexto(e.target.value)} />
 *     )}
 * </BusquedaDiferida>
 * ```
 */
export function BusquedaDiferida({ onBuscar, delay = 250, children }: Props) {
    const [texto, setTexto] = useState('');

    useEffect(() => {
        const id = setTimeout(() => onBuscar(texto), delay);
        return () => clearTimeout(id);
    }, [texto, delay, onBuscar]);

    return <>{children(texto, setTexto)}</>;
}
