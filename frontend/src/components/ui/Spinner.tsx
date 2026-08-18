// frontend/src/components/ui/Spinner.tsx
import { clsx } from 'clsx';

interface SpinnerProps {
    size?: 'sm' | 'md' | 'lg';
    className?: string;
}

export function Spinner({ size = 'md', className }: SpinnerProps) {
    const sizes = {
        sm: 'w-4 h-4 border-2',
        md: 'w-8 h-8 border-3',
        lg: 'w-12 h-12 border-4',
    };

    return (
        <div
            className={clsx(
                'animate-spin rounded-full border-stone-200 border-t-emerald-500',
                sizes[size],
                className
            )}
        />
    );
}
