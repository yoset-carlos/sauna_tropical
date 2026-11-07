// frontend/src/components/ui/CabeceraPagina.tsx
import { clsx } from 'clsx';

interface CabeceraPaginaProps {
    titulo: string;
    /** Una frase. Qué se hace aquí, no qué es esto. */
    descripcion?: React.ReactNode;
    /** Dato vivo que acompaña al título: «4 cuentas», «S/ 320 por cobrar». */
    contador?: React.ReactNode;
    /** Acciones de la pantalla. La principal, la última. */
    acciones?: React.ReactNode;
    className?: string;
}

/**
 * Cabecera de pantalla.
 *
 * Existe porque no existía: cada página escribía su propio `<h1>` y salieron
 * seis tamaños distintos —`text-2xl md:text-3xl font-extrabold`, `font-black`,
 * `font-semibold`, `text-xl md:text-2xl font-bold`, `text-lg font-bold`— más
 * dos títulos con emoji delante. Recorriendo el menú, cada pantalla parecía de
 * un producto diferente.
 *
 * Un solo `<h1>` por pantalla, en `text-xl` que sube a `text-2xl` en escritorio.
 * No hay tamaño mayor: el título no compite con la cifra de una cuenta.
 */
export function CabeceraPagina({
    titulo,
    descripcion,
    contador,
    acciones,
    className,
}: CabeceraPaginaProps) {
    return (
        <div
            className={clsx(
                'flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between',
                className
            )}
        >
            <div className="min-w-0">
                <div className="flex items-baseline gap-2 flex-wrap">
                    <h1 className="text-xl font-bold tracking-[-0.02em] text-sauna-ink md:text-2xl">
                        {titulo}
                    </h1>
                    {contador && (
                        <span className="text-sm text-sauna-ink-muted cifras">{contador}</span>
                    )}
                </div>
                {descripcion && (
                    <p className="mt-1 text-sm text-sauna-ink-secondary">{descripcion}</p>
                )}
            </div>

            {acciones && (
                <div className="flex items-center gap-2 shrink-0">{acciones}</div>
            )}
        </div>
    );
}
