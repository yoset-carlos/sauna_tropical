// frontend/src/pages/auth/LoginPage.tsx
import { Modal } from '../../components/ui/Modal';
import { useState, forwardRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { clsx } from 'clsx';
import axios from 'axios';
import { Waves, Loader2, Lock, User, type LucideIcon } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import api, { apiBaseUrl } from '../../api/axios.config';
import toast from 'react-hot-toast';
import { PanelPromocional } from './PanelPromocional';
import { identidadPredeterminada, useIdentidadSauna } from '../../hooks/useIdentidadSauna';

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
                className="ml-0.5 block text-2xs font-semibold tracking-[0.14em] text-sauna-ink-secondary uppercase"
            >
                {etiqueta}
            </label>
            <div className="relative">
                <Icono
                    aria-hidden
                    className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-sauna-ink-muted sm:size-4"
                />
                <input
                    id={id}
                    ref={ref}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? `${id}-error` : undefined}
                    className={clsx(
                        'h-13 w-full rounded-xl bg-sauna-control pr-4 pl-11 text-base font-medium text-sauna-ink ring-1 outline-none',
                        'placeholder:text-sauna-ink-muted',
                        error
                            ? 'ring-sauna-danger/40 focus:ring-2 focus:ring-sauna-danger'
                            : 'ring-sauna-border-strong focus:ring-2 focus:ring-sauna-green',
                        className
                    )}
                    {...props}
                />
            </div>
            {error && (
                <p id={`${id}-error`} className="text-xs text-sauna-danger">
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
    const [replaced, setReplaced] = useState(() => sessionStorage.getItem('sesion-reemplazada') === '1');
    const dismiss = () => {
        sessionStorage.removeItem('sesion-reemplazada');
        setReplaced(false);
    };
    const [isLoading, setIsLoading] = useState(false);
    const [serverError, setServerError] = useState<string | null>(null);
    const [temporary, setTemporary] = useState('');
    const { data: identity = identidadPredeterminada } = useIdentidadSauna();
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

            if (response.data.data.primer_acceso) {
                setTemporary(access_token);
                return;
            }
            setAuth(user, roles, access_token);

            if (roles.length > 1) {
                navigate('/role-selection');
            } else {
                navigate('/dashboard');
            }
            toast.success('¡Bienvenido de nuevo!');
        } catch (error: unknown) {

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

    if (temporary) return <main className="min-h-dvh grid place-items-center p-5 bg-sauna-canvas text-sauna-ink">
        <form className="w-full max-w-md rounded-2xl p-7 shadow-xl bg-sauna-surface space-y-5" onSubmit={async e => {
            e.preventDefault();
            const data = Object.fromEntries(new FormData(e.currentTarget));
            setIsLoading(true);
            setServerError(null);
            try {
                await axios.post(apiBaseUrl + '/auth/primer-acceso', data, {headers:{Authorization:'Bearer '+temporary}});
                toast.success('Contraseña guardada. Ingresa con tu nueva clave.');
                setTemporary('');
            } catch (err) {
                setServerError(axios.isAxiosError(err) && err.response?.status === 422
                    ? 'Confirma que ambas claves coincidan y sean distintas de la temporal.'
                    : 'No se pudo cambiar la clave. Vuelve a iniciar sesión o solicita otra temporal.');
            } finally { setIsLoading(false); }
        }}>
            <h1 className="font-bold text-2xl">Crea tu contraseña</h1>
            <p>Para comenzar a operar, reemplaza tu clave temporal por una de al menos 10 caracteres.</p>
            <CampoLogin id="password" etiqueta="Nueva contraseña" icono={Lock} type="password" name="password" autoComplete="new-password" required minLength={10} maxLength={72}/>
            <CampoLogin id="password_confirmation" etiqueta="Repite la contraseña" icono={Lock} type="password" name="password_confirmation" autoComplete="new-password" required minLength={10} maxLength={72}/>
            {serverError && <p role="alert">{serverError}</p>}
            <button disabled={isLoading} className="bg-emerald-800 text-white p-3 rounded-xl w-full">Guardar contraseña</button>
            <button type="button" onClick={()=>{setTemporary('');setServerError(null)}}>Volver al inicio</button>
        </form>
    </main>;

    return (
        <div className="isolate flex h-dvh overflow-hidden bg-sauna-canvas text-sauna-ink antialiased">
            <Modal isOpen={replaced} onClose={dismiss} title="Sesión finalizada" size="sm">
                <p>Tu cuenta ha iniciado sesión en otro dispositivo. Por seguridad, esta sesión se ha cerrado. Si no reconoces este acceso, comunícate con tu administrador.</p>
                <button type="button" onClick={dismiss} className="mt-5 w-full rounded-lg bg-sauna-ink px-4 py-3 font-semibold text-white">
                    Volver al inicio de sesión
                </button>
            </Modal>
            <PanelPromocional identidad={identity} />

            <div className="flex flex-1 items-center justify-center overflow-y-auto border-l border-sauna-border bg-sauna-canvas p-4 sm:p-6">
                <div className="flex w-full max-w-md flex-col gap-8 rounded-modal bg-sauna-surface border border-sauna-border p-6 sombra-flotante sm:p-8">
                    <div className="flex flex-col items-center gap-4">
                        <div className="flex flex-col items-center gap-2 px-8 py-3 text-center">
                            {identity.logo ? <img src={identity.logo} alt="" className="h-24 w-auto object-contain" /> : <Waves aria-hidden size={48} />}
                            <strong className="text-xl">{identity.nombre}</strong>
                        </div>
                        <div className="text-center">
                            <h1 className="text-balance text-2xl font-semibold tracking-tight text-sauna-ink">Iniciar sesión</h1>
                            <p className="mt-1 text-pretty text-base text-sauna-ink-secondary">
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
                                className="flex items-center gap-2.5 rounded-xl bg-sauna-danger-soft px-4 py-3 ring-1 ring-sauna-danger/20"
                            >
                                <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-sauna-danger" />
                                <p className="text-sm font-semibold text-sauna-danger">{serverError}</p>
                            </motion.div>
                        )}

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="mt-1 flex h-13 w-full items-center justify-center rounded-xl bg-sauna-green text-xs font-semibold tracking-[0.12em] text-sauna-on-accent uppercase transition-colors hover:bg-sauna-green-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sauna-green disabled:pointer-events-none disabled:opacity-50  disabled:shadow-none"
                        >
                            {isLoading ? <Loader2 className="size-5 animate-spin" /> : 'Iniciar sesión'}
                        </button>
                    </form>

                    <p className="border-t border-sauna-border pt-4 text-center text-xs text-sauna-ink-secondary">
                        © {new Date().getFullYear()} {identity.nombre} · Desarrollado por MYN Systems.
                    </p>
                </div>
            </div>
        </div>
    );
}
