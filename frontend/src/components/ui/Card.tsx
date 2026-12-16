// frontend/src/components/ui/Card.tsx
import { clsx } from 'clsx';

interface CardProps {
    children: React.ReactNode;
    className?: string;
    onClick?: () => void;
    hoverable?: boolean;
    noBackground?: boolean;
}

/**
 * Superficie del sistema.
 *
 * Sólida y con borde tenue, sin cristal esmerilado ni sombra: el documento
 * visual reserva la sombra para lo que flota de verdad —modal, drawer, menú—.
 *
 * `hoverable` se queda en borde y tono. Antes elevaba la tarjeta media línea de
 * texto, y en una lista de cuentas activas eso convertía el paso del ratón en
 * un oleaje.
 */
export function Card({ children, className, onClick, hoverable = false, noBackground = false }: CardProps) {
    return (
        <div
            onClick={onClick}
            className={clsx(
                !noBackground && 'sauna-card bg-sauna-surface border border-sauna-tarjeta shadow-[var(--sauna-sombra-menu)]',
                // `group` y `overflow-hidden` no son decorativos: varias pantallas
                // revelan controles con `group-hover:opacity-100` colgando de esta
                // tarjeta, y recortan aquí sus adornos absolutos. Quitarlos dejaría
                // botones invisibles y elementos desbordados.
                'rounded-card p-4 md:p-5 relative overflow-hidden group',
                hoverable && 'cursor-pointer transition-colors duration-150 hover:border-sauna-green hover:bg-sauna-green-soft',
                className
            )}
        >
            <div className={clsx(!className?.includes('p-0') && 'h-full flex flex-col')}>
                {children}
            </div>
        </div>
    );
}
