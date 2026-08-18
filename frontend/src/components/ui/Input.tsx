// frontend/src/components/ui/Input.tsx
import { forwardRef } from 'react';
import { clsx } from 'clsx';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
    helperText?: string;
    icon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
    ({ label, error, helperText, icon, className, ...props }, ref) => {
        return (
            <div className="w-full space-y-2">
                {label && (
                    <label className="text-sm font-bold text-slate-700 ml-1">
                        {label}
                    </label>
                )}
                <div className="relative flex items-center group">
                    {icon && (
                        <div className="absolute left-4 z-10 text-slate-400 group-focus-within:text-emerald-500 transition-colors">
                            {icon}
                        </div>
                    )}
                    <input
                        ref={ref}
                        className={clsx(
                            'w-full py-3.5 bg-white/50 backdrop-blur-sm border rounded-2xl outline-none transition-all duration-300',
                            'placeholder:text-slate-400 text-slate-900 font-medium',
                            icon ? 'pl-11 pr-4' : 'px-4',
                            error
                                ? 'border-red-500 ring-2 ring-red-100 focus:ring-red-200'
                                : 'border-slate-200 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 hover:border-emerald-300',
                            className
                        )}
                        {...props}
                    />
                </div>
                {(error || helperText) && (
                    <p className={clsx('text-xs ml-1 font-medium', error ? 'text-red-500' : 'text-slate-500')}>
                        {error || helperText}
                    </p>
                )}
            </div>
        );
    }
);
