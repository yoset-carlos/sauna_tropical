// frontend/src/components/layout/SelectorLetra.tsx
import { useLetra } from '../../theme/useLetra';
import type { Letra } from '../../theme/letra';

const OPCIONES: { valor: Letra; etiqueta: string; muestra: string }[] = [
    { valor: 'normal', etiqueta: 'Normal', muestra: 'text-sm' },
    { valor: 'grande', etiqueta: 'Grande', muestra: 'text-base' },
    { valor: 'muygrande', etiqueta: 'Muy grande', muestra: 'text-lg' },
];

/**
 * Selector de tamaño de letra, junto al de tema en el menú de perfil. Mismos
 * radios nativos que `SelectorTema`. La letra «Aa» de cada opción va fija en su
 * propio tamaño para que se vea lo que se elige. No cierra el menú: hay que ver
 * el cambio antes de decidir.
 */
export function SelectorLetra() {
    const { letra, establecerLetra } = useLetra();

    return (
        <fieldset className="px-2 py-1.5">
            <legend className="px-2 pb-1 text-xs font-semibold text-sauna-ink-muted">
                Tamaño de letra
            </legend>

            <div className="grid grid-cols-3 gap-1">
                {OPCIONES.map(({ valor, etiqueta, muestra }) => (
                    <div key={valor}>
                        <input
                            type="radio"
                            name="letra"
                            id={`letra-${valor}`}
                            className="peer sr-only"
                            checked={letra === valor}
                            onChange={() => establecerLetra(valor)}
                        />
                        <label
                            htmlFor={`letra-${valor}`}
                            className="flex min-h-10 flex-col items-center justify-center rounded-control cursor-pointer text-xs font-medium text-sauna-ink-secondary transition-colors duration-150 hover:bg-sauna-control peer-checked:bg-sauna-green-soft peer-checked:text-sauna-green peer-focus-visible:ring-2 peer-focus-visible:ring-sauna-green"
                        >
                            <span className={`${muestra} font-semibold leading-none`} aria-hidden="true">Aa</span>
                            {etiqueta}
                        </label>
                    </div>
                ))}
            </div>
        </fieldset>
    );
}
