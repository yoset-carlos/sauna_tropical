// frontend/src/components/ui/Button.tsx
import { forwardRef } from 'react';
import { clsx } from 'clsx';
import { Spinner } from './Spinner';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline';
    size?: 'sm' | 'md' | 'lg';
    isLoading?: boolean;
    icon?: React.ReactNode;
    suffix?: React.ReactNode;
    fullWidth?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
    ({ className, variant = 'primary', size = 'md', isLoading, icon, suffix, children, disabled, fullWidth, ...props }, ref) => {
        const baseStyles = 'inline-flex items-center justify-center font-bold tracking-wide rounded-2xl transition-all duration-300 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed relative overflow-hidden group';

        const variants = {
            primary: 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/50 hover:-translate-y-0.5 border border-white/10',
            secondary: 'bg-white text-slate-700 border border-slate-200 hover:border-emerald-300 hover:text-emerald-600 hover:shadow-lg hover:shadow-emerald-500/10',
            danger: 'bg-gradient-to-r from-red-500 to-pink-600 text-white shadow-lg shadow-red-500/30 hover:shadow-red-500/50 hover:-translate-y-0.5 border border-white/10',
            ghost: 'text-slate-500 hover:bg-slate-100 hover:text-slate-900',
            outline: 'border-2 border-emerald-500 text-emerald-600 hover:bg-emerald-50',
        };

        const sizes = {
            sm: 'px-4 py-2 text-xs gap-1.5',
            md: 'px-6 py-3 text-sm gap-2',
            lg: 'px-8 py-4 text-base gap-3',
        };

        return (
            <button
                ref={ref}
                className={clsx(
                    baseStyles,
                    variants[variant],
                    sizes[size],
                    fullWidth && 'w-full',
                    className
                )}
                disabled={disabled || isLoading}
                {...props}
            >
                {/* Shine effect for primary/danger */}
                {(variant === 'primary' || variant === 'danger') && (
                    <div className="absolute inset-0 -translate-x-full group-hover:animate-[shimmer_1.5s_infinite] bg-gradient-to-r from-transparent via-white/20 to-transparent z-0" />
                )}

                <span className="relative z-10 flex items-center gap-2">
                    {isLoading ? <Spinner size="sm" className="text-current" /> : icon}
                    {children}
                    {!isLoading && suffix}
                </span>
            </button>
        );
    }
);
