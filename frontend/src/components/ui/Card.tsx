// frontend/src/components/ui/Card.tsx
import { clsx } from 'clsx';

interface CardProps {
    children: React.ReactNode;
    className?: string;
    onClick?: () => void;
    hoverable?: boolean;
    noBackground?: boolean;
}

export function Card({ children, className, onClick, hoverable = false, noBackground = false }: CardProps) {
    return (
        <div
            onClick={onClick}
            className={clsx(
                !noBackground && 'glass-card',
                'rounded-3xl p-4 md:p-6 relative overflow-hidden group',
                hoverable && 'cursor-pointer',
                className
            )}
        >
            {/* Optional subtle gradient glow effect on hover */}
            {hoverable && (
                <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/0 via-emerald-500/5 to-teal-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
            )}
            <div className={clsx('relative z-10', !className?.includes('p-0') && 'h-full flex flex-col')}>
                {children}
            </div>
        </div>
    );
}
