// frontend/src/pages/auth/LoginPage.tsx
import { useState, forwardRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { clsx } from 'clsx';
import axios from 'axios';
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

interface LoginErrorResponse {
    error?: {
        message?: string;
    };
}

interface CampoLoginProps extends React.InputHTMLAttributes<HTMLInputElement> {
    id: string;
    etiqueta: string;
    icono: LucideIcon;
    error?: string;
}

/** Campo alto con icono y estados de foco/error propios del acceso. */
const CampoLogin = forwardRef<HTMLInputElement, CampoLoginProps>(
    ({ id, etiqueta, icono: Icono, error, className, ...props }, ref) => (
        <div className="space-y-1.5">
            <label
                htmlFor={id}
                className="ml-0.5 block text-[0.62rem] font-semibold tracking-[0.14em] text-neutral-600 uppercase"
            >
                {etiqueta}
            </label>
            <div className="relative">
                <Icono
                    aria-hidden
                    className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-neutral-400 sm:size-4"
                />
                <input
                    id={id}
                    ref={ref}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? `${id}-error` : undefined}
                    className={clsx(
                        'h-13 w-full rounded-xl bg-white pr-4 pl-11 text-base font-medium text-neutral-950 shadow-sm ring-1 outline-none',
                        'placeholder:text-neutral-400',
                        error
                            ? 'ring-rose-500/40 focus:ring-2 focus:ring-rose-500'
                            : 'ring-black/10 focus:ring-2 focus:ring-lime-500',
                        className
                    )}
                    {...props}
                />
            </div>
            {error && (
                <p id={`${id}-error`} className="text-xs text-rose-600">
                    {error}
                </p>
            )}
        </div>
    )
);

/**
 * El login usa un fondo cálido tomado del amarillo y verde del logo. El
 * formulario queda en una superficie clara independiente para conservar el
 * contraste, mientras el carrusel mantiene su tratamiento fotográfico oscuro.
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
        } catch (error: unknown) {
            console.error('Login error:', error);
            // El error va en línea y no en un toast: el toast desaparece solo y
            // en una pantalla de entrada conviene que el motivo se quede a la
            // vista junto al formulario que hay que corregir.
            setServerError(
                (axios.isAxiosError<LoginErrorResponse>(error)
                    ? error.response?.data?.error?.message || error.message
                    : error instanceof Error
                      ? error.message
                      : null) || 'Error al iniciar sesión'
            );
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="isolate flex h-dvh overflow-hidden bg-[#f5f1e7] text-neutral-950 antialiased">
            <PanelPromocional />

            <div className="flex flex-1 items-center justify-center overflow-y-auto border-l border-black/5 bg-[radial-gradient(circle_at_12%_10%,rgb(190_242_100_/_0.34),transparent_36%),radial-gradient(circle_at_92%_88%,rgb(250_204_21_/_0.20),transparent_40%),#f5f1e7] p-4 sm:p-6">
                <div className="flex w-full max-w-md flex-col gap-8 rounded-3xl bg-white/90 p-6 shadow-[0_0_0_1px_rgb(0_0_0_/_0.05),0_20px_50px_-24px_rgb(68_64_60_/_0.35)] backdrop-blur-sm sm:p-8">
                    <div className="flex flex-col items-center gap-4">
                        <div className="rounded-2xl bg-[#101b24] px-8 py-6 shadow-lg shadow-lime-500/15 ring-1 ring-black/10">
                            <img
                                src="/logo-tropical.png"
                                alt="Sauna Tropical"
                                className="h-24 w-auto object-contain"
                            />
                        </div>
                        <div className="text-center">
                            <h1 className="text-balance text-2xl font-semibold tracking-tight text-neutral-950">Iniciar sesión</h1>
                            <p className="mt-1 text-pretty text-base text-neutral-500">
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
                                className="flex items-center gap-2.5 rounded-xl bg-rose-50 px-4 py-3 ring-1 ring-rose-600/15"
                            >
                                <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-rose-600" />
                                <p className="text-sm font-semibold text-rose-700">{serverError}</p>
                            </motion.div>
                        )}

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="mt-1 flex h-13 w-full items-center justify-center rounded-xl bg-lime-400 text-xs font-semibold tracking-[0.12em] text-lime-950 uppercase shadow-lg shadow-lime-500/20 transition-transform hover:bg-lime-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-500 active:scale-[0.96] disabled:pointer-events-none disabled:bg-lime-200 disabled:text-lime-700 disabled:shadow-none"
                        >
                            {isLoading ? <Loader2 className="size-5 animate-spin" /> : 'Iniciar sesión'}
                        </button>
                    </form>

                    <p className="border-t border-black/10 pt-4 text-center text-xs text-neutral-500">
                        © {new Date().getFullYear()} Sauna Tropical · Desarrollado por MYN Systems.
                    </p>
                </div>
            </div>
        </div>
    );
}
