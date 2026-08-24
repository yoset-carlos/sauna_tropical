// frontend/src/components/ui/EstadoVacio.tsx
import { clsx } from 'clsx';

interface EstadoVacioProps {
    /** Icono de lucide a 24 px. Opcional: sin él el bloque sigue leyéndose. */
    icono?: React.ReactNode;
    titulo: string;
    /** Por qué está vacío y qué haría falta para que no lo estuviera. */
    explicacion?: React.ReactNode;
    /** La acción que resuelve el vacío, si el rol puede ejecutarla. */
    accion?: React.ReactNode;
    /**
     * `favorable` para lo que está vacío porque las cosas van bien —ninguna
     * pérdida registrada, ningún comprobante rechazado—. Cambia el tono del
     * icono; el resto no se toca.
     */
    tono?: 'neutro' | 'favorable';
    className?: string;
}

/**
 * Estado vacío.
 *
 * `05_estados_transversales.md` pide que un vacío explique qué significa y
 * ofrezca la acción correcta. Lo que había era «No hay registros para mostrar»
 * dentro de `DataTable` y seis bloques escritos a mano fuera de ella, cada uno
 * con su marcado y su tono.
 *
 * La distinción de `tono` no es decorativa: sin pérdidas registradas es una
 * buena noticia, y pintarlo con el mismo gris de «no encontré nada» hace que se
 * lea como un fallo de carga.
 *
 * La acción se recibe montada en lugar de por texto y `onClick`: en varias
 * pantallas depende del rol, y a veces no hay ninguna —Cocina no registra
 * entradas—. Un `EstadoVacio` sin `accion` es un caso normal, no uno a medias.
 */
export function EstadoVacio({
    icono,
    titulo,
    explicacion,
    accion,
    tono = 'neutro',
    className,
}: EstadoVacioProps) {
    return (
        <div
            className={clsx(
                'flex flex-col items-center justify-center text-center px-6 py-12 gap-3',
                className
            )}
        >
            {icono && (
                <div
                    className={clsx(
                        'flex items-center justify-center w-12 h-12 rounded-full',
                        tono === 'favorable'
                            ? 'bg-sauna-green-soft text-sauna-green'
                            : 'bg-sauna-control text-sauna-ink-muted'
                    )}
                    aria-hidden="true"
                >
                    {icono}
                </div>
            )}

            <div className="space-y-1 max-w-sm">
                <p className="text-base font-semibold text-sauna-ink">{titulo}</p>
                {explicacion && (
                    <p className="text-sm text-sauna-ink-secondary">{explicacion}</p>
                )}
            </div>

            {accion && <div className="pt-1">{accion}</div>}
        </div>
    );
}
