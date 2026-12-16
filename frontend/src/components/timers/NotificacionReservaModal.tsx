// frontend/src/components/timers/NotificacionReservaModal.tsx
import { useId, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, Clock, User, Calendar, AlertOctagon, CheckCircle2 } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { useDialogoModal } from '../../hooks/useDialogoModal';


interface Props {
    isOpen: boolean;
    onClose: () => void;
    tipoAlerta: '10min' | '5min' | '1min';
    productoNombre: string;
    clienteNombre: string;
    horaFinEstimada: string;
    minutosRestantes: number;
}

export function NotificacionReservaModal({
    isOpen,
    onClose,
    tipoAlerta,
    productoNombre,
    clienteNombre,
    horaFinEstimada,
    minutosRestantes
}: Props) {
    const { currentRole } = useAuthStore();

    // Foco atrapado y Escape. Este aviso interrumpe la pantalla entera y es el
    // unico que se apila por encima de un modal, asi que si no atrapa el foco lo
    // deja suelto sobre un dialogo que ya no se ve.
    const dialogoRef = useRef<HTMLDivElement>(null);
    const tituloId = useId();
    useDialogoModal({ abierto: isOpen, onCerrar: onClose, ref: dialogoRef });

    // El corte va DESPUES de los hooks: llamarlos condicionalmente cambia su
    // numero entre renders y React lo rechaza.
    if (!isOpen) return null;

    const is1Min = tipoAlerta === '1min';
    const is5Min = tipoAlerta === '5min';

    const isCocina = currentRole?.nombre === 'COCINA';

    // Determine styles based on alert level AND role
    let fondoAcento, textColor, borderColor, title, message, lightBg;
    let mainBg = 'bg-sauna-elevated';
    let detailsBg = 'bg-sauna-control';
    let primaryText = 'text-sauna-ink';
    let secondaryText = 'text-sauna-ink-secondary';
    let accentText = 'text-sauna-ink-secondary';
    let borderStyle = 'border-sauna-border';

    if (isCocina) {
        fondoAcento = 'bg-sauna-green';
        textColor = 'text-sauna-green';
        borderColor = 'border-sauna-green/30';
        lightBg = 'bg-sauna-green/20';
        title = is1Min ? '¡TIEMPO POR TERMINAR!' : (is5Min ? '¡ATENCIÓN!' : 'AVISO DE TIEMPO');
        message = is1Min ? 'El servicio finalizará en menos de 1 minuto' : (is5Min ? 'Quedan 5 minutos para finalizar' : 'Quedan 10 minutos de servicio');

        mainBg = 'bg-sauna-elevated border border-sauna-green/30';
        detailsBg = 'bg-sauna-green-soft border border-sauna-green/20';
        primaryText = 'text-sauna-ink';
        secondaryText = 'text-sauna-ink-secondary';
        accentText = 'text-sauna-ink';
        borderStyle = 'border-sauna-green/20';
    } else if (is1Min) {
        fondoAcento = 'bg-sauna-danger';
        textColor = 'text-sauna-danger';
        borderColor = 'border-sauna-danger/20';
        lightBg = 'bg-sauna-danger-soft';
        title = '¡TIEMPO POR TERMINAR!';
        message = 'El servicio finalizará en menos de 1 minuto';
    } else if (is5Min) {
        fondoAcento = 'bg-sauna-warning';
        textColor = 'text-sauna-warning';
        borderColor = 'border-sauna-warning/20';
        lightBg = 'bg-sauna-warning-soft';
        title = '¡ATENCIÓN!';
        message = 'Quedan 5 minutos para finalizar';
    } else {
        fondoAcento = 'bg-sauna-green';
        textColor = 'text-sauna-green';
        borderColor = 'border-sauna-green/20';
        lightBg = 'bg-sauna-green-soft';
        title = 'AVISO DE TIEMPO';
        message = 'Quedan 10 minutos de servicio';
    }

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-80 flex items-center justify-center p-4">
                {/* Overlay oscuro */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-[var(--sauna-overlay)]"
                    aria-hidden="true"
                />

                {/* Modal Principal */}
                <motion.div
                    initial={{ scale: 0.9, opacity: 0, y: 20 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.9, opacity: 0, y: 20 }}
                    transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                    ref={dialogoRef}
                    role="alertdialog"
                    aria-modal="true"
                    aria-labelledby={tituloId}
                    tabIndex={-1}
                    className={`relative outline-none ${mainBg} rounded-modal sombra-flotante max-w-lg w-full max-h-full overflow-y-auto wrap-anywhere ${isCocina ? '' : 'border border-sauna-border'}`}
                >
                    {/* Cabecera: el color solido ES la senal de urgencia. */}
                    <div className={`relative p-8 overflow-hidden ${fondoAcento}`}>

                        {/* Content */}
                        <div className="relative z-10 flex flex-col items-center text-center space-y-4">

                            {/* Icon Container with Pulse for high urgency */}
                            <div className="relative">
                                {(is1Min || is5Min) && (
                                    <span className="absolute inset-0 rounded-full bg-sauna-on-accent/30 animate-ping"></span>
                                )}
                                <div className="bg-sauna-on-accent/15 p-4 rounded-card border border-sauna-on-accent/25 relative z-10">
                                    {is1Min ? (
                                        <AlertOctagon className="w-10 h-10 text-sauna-on-accent" />
                                    ) : (
                                        <Bell className="w-10 h-10 text-sauna-on-accent" />
                                    )}
                                </div>
                            </div>

                            <div>
                                <h2 id={tituloId} className="text-2xl md:text-3xl font-black text-sauna-on-accent uppercase tracking-tight">
                                    {title}
                                </h2>
                                <p className="text-sauna-on-accent/90 font-medium text-lg mt-1">
                                    {message}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Contenido */}
                    <div className="px-4 py-8 sm:px-8 space-y-8 relative z-20">
                        {/* Tiempo Restante - Central Feature */}
                        <div className="flex justify-center -mt-16 relative z-30">
                            <motion.div
                                initial={{ scale: 0.8 }}
                                animate={{ scale: 1 }}
                                transition={{ type: 'spring', bounce: 0.5 }}
                                className={`${mainBg} p-2 rounded-full sombra-flotante`}
                            >
                                <div className={`
                                    flex flex-col items-center justify-center w-36 h-36 rounded-full border-[6px] 
                                    ${borderColor} bg-sauna-surface relative overflow-hidden group
                                `}>
                                    <span className={`text-3xl font-black ${textColor} leading-none tracking-tighter z-10 cifras`}>
                                        {minutosRestantes}
                                    </span>
                                    <span className={`text-sm font-black ${textColor} uppercase tracking-[0.2em] mt-1 z-10`}>
                                        Minutos
                                    </span>
                                </div>
                            </motion.div>
                        </div>

                        {/* Detalles Card */}
                        <div className={`${detailsBg} rounded-card p-5 ${borderStyle} space-y-4`}>
                            <div className={`flex flex-wrap gap-2 items-center justify-between ${isCocina ? 'border-sauna-green/20' : 'border-sauna-border'} border-b pb-3 last:border-0 last:pb-0`}>
                                <div className="flex items-center gap-3">
                                    <div className={`p-2 rounded-control ${lightBg} ${textColor}`}>
                                        <Clock className="w-5 h-5" />
                                    </div>
                                    <span className={`text-base font-bold ${secondaryText} uppercase tracking-wide`}>Servicio</span>
                                </div>
                                <span className={`font-extrabold ${primaryText} text-xl text-right`}>{productoNombre}</span>
                            </div>

                            <div className={`flex flex-wrap gap-2 items-center justify-between ${isCocina ? 'border-sauna-green/20' : 'border-sauna-border'} border-b pb-3 last:border-0 last:pb-0`}>
                                <div className="flex items-center gap-3">
                                    <div className={`p-2 rounded-control ${lightBg} ${textColor}`}>
                                        <User className="w-5 h-5" />
                                    </div>
                                    <span className={`text-base font-bold ${secondaryText} uppercase tracking-wide`}>Cliente</span>
                                </div>
                                <span className={`font-bold ${accentText} text-lg text-right max-w-full wrap-anywhere`} title={clienteNombre}>
                                    {clienteNombre}
                                </span>
                            </div>

                            <div className="flex flex-wrap gap-2 items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className={`p-2 rounded-control ${lightBg} ${textColor}`}>
                                        <Calendar className="w-5 h-5" />
                                    </div>
                                    <span className={`text-base font-bold ${secondaryText} uppercase tracking-wide`}>Fin Estimado</span>
                                </div>
                                <span className={`font-black ${primaryText} text-xl text-right tracking-tight`}>{horaFinEstimada}</span>
                            </div>
                        </div>

                        {/* Botón */}
                        <motion.button
                            onClick={onClose}
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            className={`
                                w-full py-4 rounded-control font-black text-lg text-sauna-on-accent uppercase tracking-wider
                                ${fondoAcento} hover:opacity-90 transition-opacity flex items-center justify-center gap-2
                            `}
                        >
                            <span>Entendido</span>
                            <CheckCircle2 className="w-6 h-6 opacity-80" />
                        </motion.button>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
}
