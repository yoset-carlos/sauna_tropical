// frontend/src/components/ayuda/EstadoSistema.tsx
import type { Fila, Tono } from './useResumenSistema';

/**
 * El semáforo del panel de ayuda. Solo pinta; los datos los reúne
 * `useResumenSistema`.
 */

/** El color nunca es la única señal: cada punto va acompañado de su texto. */
const PUNTO: Record<Tono, string> = {
    bien: 'bg-sauna-green',
    aviso: 'bg-sauna-warning',
    mal: 'bg-sauna-danger',
};

export function EstadoSistema({ filas }: { filas: Fila[] }) {
    return (
        <ul className="rounded-card border border-sauna-border bg-sauna-control divide-y divide-sauna-border">
            {filas.map((fila) => (
                <li key={fila.etiqueta} className="flex items-start gap-3 px-3 py-2.5">
                    <span
                        className={`w-2 h-2 rounded-full shrink-0 mt-1.5 ${PUNTO[fila.tono]}`}
                        aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                        <span className="block text-xs text-sauna-ink-muted">{fila.etiqueta}</span>
                        <span className="block text-sm text-sauna-ink cifras">{fila.valor}</span>
                    </span>
                </li>
            ))}
        </ul>
    );
}
