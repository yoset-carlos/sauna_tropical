// frontend/src/pages/auth/LoginPage.tsx
import { useState, forwardRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { clsx } from 'clsx';
import { Loader2, Lock, User, type LucideIcon } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import api from '../../api/axios.config';
import toast from 'react-hot-toast';
import { PanelPromocional } from './PanelPromocional';

const loginSchema = z.object({
    username: z.string().min(3, 'Usuario demasiado corto'),
    password: z.string().min(4, 'Contraseña demasiado corta'),
});

type LoginForm = z.infer<typeof loginSchema>;

interface CampoLoginProps extends React.InputHTMLAttributes<HTMLInputElement> {
    id: string;
    etiqueta: string;
    icono: LucideIcon;
    error?: string;
}

/**
 * Campo alto con icono y etiqueta en versalitas.
 *
 * No reutiliza `components/ui/Input` a propósito: ese primitivo está pintado
 * para el tema claro (fondo blanco translúcido, texto slate-900, etiqueta
 * slate-700) y ponerlo en oscuro exigiría más overrides que escribir el campo.
 * Además `Input` compone con `clsx`, que concatena sin resolver conflictos de
 * Tailwind, así que los overrides solo ganarían por el orden de la hoja.
 */
const CampoLogin = forwardRef<HTMLInputElement, CampoLoginProps>(
    ({ id, etiqueta, icono: Icono, error, className, ...props }, ref) => (
        <div className="space-y-1.5">
            <label
                htmlFor={id}
                className="ml-0.5 block text-[0.62rem] font-black tracking-[0.14em] text-slate-400 uppercase"
            >
                {etiqueta}
            </label>
            <div className="relative">
                <Icono
                    aria-hidden
                    className="pointer-events-none absolute top-1/2 left-4 w-4 h-4 -translate-y-1/2 text-slate-400"
                />
                <input
                    id={id}
                    ref={ref}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? `${id}-error` : undefined}
                    className={clsx(
                        'w-full h-13 rounded-xl border-[1.5px] bg-[#0c141b] pr-4 pl-11 text-base font-medium text-slate-100 outline-none transition-colors',
                        'placeholder:text-slate-500',
                        error
                            ? 'border-rose-400/60 focus:border-rose-400 focus:ring-3 focus:ring-rose-400/25'
                            : 'border-white/15 focus:border-lime-400 focus:ring-3 focus:ring-lime-400/35',
                        className
                    )}
                    {...props}
                />
            </div>
            {error && (
                <p id={`${id}-error`} className="text-xs text-rose-400">
                    {error}
                </p>
            )}
        </div>
    )
);

/**
 * El login es la única pantalla del sistema que va en oscuro. Es un momento de
 * marca a pantalla completa, con foto a sangre detrás, y en claro el texto
 * sobre la imagen se quedaría sin contraste. El `h-dvh` + `overflow-hidden`
 * tapa el degradado claro que `index.css` pinta en `body`; no hay que tocar
 * esa hoja para nada.
 */
export default function LoginPage() {
    const [isLoading, setIsLoading] = useState(false);
    const [serverError, setServerError] = useState<string | null>(null);
    const navigate = useNavigate();
    const setAuth = useAuthStore((state) => state.setAuth);

    const { register, handleSubmit, formState: { errors } } = useForm<LoginForm>({
        resolver: zodResolver(loginSchema),
    });

    const onSubmit = async (data: LoginForm) => {
        setIsLoading(true);
        setServerError(null);
        try {
            const response = await api.post('/auth/login', data);
            const { user, roles, access_token } = response.data.data;

            setAuth(user, roles, access_token);

            if (roles.length > 1) {
                navigate('/role-selection');
            } else {
                navigate('/dashboard');
            }
            toast.success('¡Bienvenido de nuevo!');
        } catch (error: any) {
            console.error('Login error:', error);
            // El error va en línea y no en un toast: el toast desaparece solo y
            // en una pantalla de entrada conviene que el motivo se quede a la
            // vista junto al formulario que hay que corregir.
            setServerError(
                error.response?.data?.error?.message || error.message || 'Error al iniciar sesión'
            );
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex h-dvh overflow-hidden bg-[#0c141b] text-slate-100">
            <PanelPromocional />

            <div className="flex flex-1 items-center justify-center overflow-y-auto border-l border-white/10 bg-[#151e27] p-6">
                <div className="flex w-full max-w-sm flex-col gap-8">
                    <div className="flex flex-col items-center gap-4">
                        <div className="rounded-2xl border border-white/10 bg-[#0c141b] px-8 py-6 shadow-xl shadow-lime-400/25">
                            <img
                                src="/logo-tropical.png"
                                alt="Sauna Tropical"
                                className="h-24 w-auto object-contain"
                            />
                        </div>
                        <div className="text-center">
                            <h1 className="text-2xl font-bold tracking-[-0.035em]">Iniciar sesión</h1>
                            <p className="mt-1 text-sm text-slate-400">
                                Ingresa tus credenciales para entrar al sistema.
                            </p>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-3.5">
                        <CampoLogin
                            id="username"
                            etiqueta="Usuario"
                            icono={User}
                            placeholder="Nombre de usuario"
                            autoComplete="username"
                            autoFocus
                            error={errors.username?.message}
                            {...register('username')}
                        />

                        <CampoLogin
                            id="password"
                            etiqueta="Contraseña"
                            icono={Lock}
                            type="password"
                            placeholder="Tu contraseña"
                            autoComplete="current-password"
                            error={errors.password?.message}
                            {...register('password')}
                        />

                        {serverError && (
                            <motion.div
                                role="alert"
                                initial={{ opacity: 0, y: -8 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="flex items-center gap-2.5 rounded-xl border border-rose-400/25 bg-rose-400/10 px-4 py-3"
                            >
                                <span aria-hidden className="w-1.5 h-1.5 shrink-0 rounded-full bg-rose-400" />
                                <p className="text-sm font-semibold text-rose-400">{serverError}</p>
                            </motion.div>
                        )}

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="mt-1 flex h-13 w-full items-center justify-center rounded-xl bg-lime-400 text-xs font-black tracking-[0.12em] text-[#1a2e05] uppercase shadow-lg shadow-lime-400/25 transition-colors hover:bg-lime-300 focus-visible:ring-3 focus-visible:ring-lime-400/40 focus-visible:outline-none active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50"
                        >
                            {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Iniciar sesión'}
                        </button>
                    </form>

                    <p className="border-t border-white/10 pt-4 text-center text-xs text-slate-400/60">
                        © {new Date().getFullYear()} Sauna Tropical · Desarrollado por MYN Systems.
                    </p>
                </div>
            </div>
        </div>
    );
}
