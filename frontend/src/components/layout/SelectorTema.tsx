// frontend/src/components/layout/SelectorTema.tsx
import { Sun, Moon, Monitor } from 'lucide-react';
import { useTema } from '../../theme/useTema';
import type { Tema } from '../../theme/tema';

const OPCIONES: { valor: Tema; etiqueta: string; Icono: typeof Sun }[] = [
    { valor: 'claro', etiqueta: 'Claro', Icono: Sun },
    { valor: 'oscuro', etiqueta: 'Oscuro', Icono: Moon },
    { valor: 'auto', etiqueta: 'Automático', Icono: Monitor },
];

/**
 * Selector de tema, dentro del menú de perfil.
 *
 * Radios NATIVOS y no un `role="radiogroup"` escrito a mano: un grupo ARIA
 * correcto obliga a implementar tabulación móvil, flechas y `aria-checked` por
 * tu cuenta, y todo eso el navegador ya lo hace con `<input type="radio">` y un
 * `name` compartido. El `<fieldset>` con su `<legend>` da el nombre accesible
 * del grupo.
 *
 * La opción activa se marca con fondo y con color —dos señales, no solo el
 * tono—, por la misma razón por la que `Badge` tiene puntos: el color no puede
 * ser la única señal.
 *
 * Elegir tema NO cierra el menú, y es a propósito: el usuario tiene que ver el
 * cambio antes de decidir si se queda con él.
 */
export function SelectorTema() {
    const { preferencia, establecerTema } = useTema();

    return (
        <fieldset className="px-2 py-1.5">
            <legend className="px-2 pb-1 text-xs font-semibold text-sauna-ink-muted">
                Tema
            </legend>

            <div className="grid grid-cols-3 gap-1">
                {OPCIONES.map(({ valor, etiqueta, Icono }) => (
                    <div key={valor}>
                        <input
                            type="radio"
                            name="tema"
                            id={`tema-${valor}`}
                            className="peer sr-only"
                            checked={preferencia === valor}
                            onChange={() => establecerTema(valor)}
                        />
                        <label
                            htmlFor={`tema-${valor}`}
                            className="flex min-h-10 flex-col items-center justify-center gap-1 rounded-control cursor-pointer text-xs font-medium text-sauna-ink-secondary transition-colors duration-150 hover:bg-sauna-control peer-checked:bg-sauna-green-soft peer-checked:text-sauna-green peer-focus-visible:ring-2 peer-focus-visible:ring-sauna-green"
                        >
                            <Icono className="w-4 h-4" aria-hidden="true" />
                            {etiqueta}
                        </label>
                    </div>
                ))}
            </div>
        </fieldset>
    );
}
