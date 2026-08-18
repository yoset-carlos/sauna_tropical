// frontend/src/components/timers/NotificacionReservaModal.tsx
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, Clock, User, Calendar, AlertOctagon, CheckCircle2 } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';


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
    if (!isOpen) return null;

    const is1Min = tipoAlerta === '1min';
    const is5Min = tipoAlerta === '5min';

    const { currentRole } = useAuthStore();
    const isCocina = currentRole?.nombre === 'COCINA';

    // Determine styles based on alert level AND role
    let gradientFrom, gradientTo, textColor, borderColor, title, message, shadowColor, lightBg;
    let mainBg = 'bg-white';
    let detailsBg = 'bg-stone-50';
    let primaryText = 'text-stone-900';
    let secondaryText = 'text-stone-500';
    let accentText = 'text-stone-700';
    let borderStyle = 'border-stone-100';

    if (isCocina) {
        gradientFrom = 'from-emerald-600';
        gradientTo = 'to-teal-600';
        textColor = 'text-emerald-200';
        borderColor = 'border-emerald-500/30';
        shadowColor = 'emerald-500';
        lightBg = 'bg-emerald-400/20';
        title = is1Min ? '¡TIEMPO POR TERMINAR!' : (is5Min ? '¡ATENCIÓN!' : 'AVISO DE TIEMPO');
        message = is1Min ? 'El servicio finalizará en menos de 1 minuto' : (is5Min ? 'Quedan 5 minutos para finalizar' : 'Quedan 10 minutos de servicio');

        // Dark/Transparent Theme overrides
        mainBg = 'bg-slate-900/95 backdrop-blur-xl border border-emerald-500/30';
        detailsBg = 'bg-emerald-900/40 border border-emerald-500/20';
        primaryText = 'text-white';
        secondaryText = 'text-emerald-200/70';
        accentText = 'text-white/90';
        borderStyle = 'border-emerald-500/20';
    } else if (is1Min) {
        gradientFrom = 'from-rose-600';
        gradientTo = 'to-red-600';
        textColor = 'text-rose-600';
        borderColor = 'border-rose-100';
        shadowColor = 'rose-600';
        lightBg = 'bg-rose-50';
        title = '¡TIEMPO POR TERMINAR!';
        message = 'El servicio finalizará en menos de 1 minuto';
    } else if (is5Min) {
        gradientFrom = 'from-orange-500';
        gradientTo = 'to-amber-500';
        textColor = 'text-orange-600';
        borderColor = 'border-orange-100';
        shadowColor = 'orange-500';
        lightBg = 'bg-orange-50';
        title = '¡ATENCIÓN!';
        message = 'Quedan 5 minutos para finalizar';
    } else {
        gradientFrom = 'from-emerald-500';
        gradientTo = 'to-teal-600';
        textColor = 'text-emerald-600';
        borderColor = 'border-emerald-100';
        shadowColor = 'emerald-600';
        lightBg = 'bg-emerald-50';
        title = 'AVISO DE TIEMPO';
        message = 'Quedan 10 minutos de servicio';
    }

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
                {/* Overlay oscuro */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-stone-900/60 backdrop-blur-sm"
                />

                {/* Modal Principal */}
                <motion.div
                    initial={{ scale: 0.9, opacity: 0, y: 20 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.9, opacity: 0, y: 20 }}
                    transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                    className={`relative ${mainBg} rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden ${isCocina ? '' : 'border border-stone-100'}`}
                >
                    {/* Header with Gradient */}
                    <div className={`
                        relative p-8 overflow-hidden
                        bg-gradient-to-br ${gradientFrom} ${gradientTo}
                    `}>
                        {/* Animated Mesh Gradients/Globs */}
                        <motion.div
                            initial={{ scale: 0.8, opacity: 0.5 }}
                            animate={{ scale: 1.2, opacity: 0.8 }}
                            transition={{ duration: 3, repeat: Infinity, repeatType: "reverse" }}
                            className="absolute -top-10 -right-10 w-40 h-40 bg-white/20 rounded-full blur-3xl z-0"
                        />
                        <motion.div
                            initial={{ scale: 1, opacity: 0.3 }}
                            animate={{ scale: 1.5, opacity: 0.6 }}
                            transition={{ duration: 4, repeat: Infinity, repeatType: "reverse", delay: 1 }}
                            className="absolute -bottom-10 -left-10 w-40 h-40 bg-black/10 rounded-full blur-3xl z-0"
                        />

                        {/* Content */}
                        <div className="relative z-10 flex flex-col items-center text-center space-y-4">

                            {/* Icon Container with Pulse for high urgency */}
                            <div className="relative">
                                {(is1Min || is5Min) && (
                                    <span className="absolute inset-0 rounded-full bg-white/30 animate-ping"></span>
                                )}
                                <div className="bg-white/20 p-4 rounded-2xl backdrop-blur-md shadow-lg border border-white/30 relative z-10">
                                    {is1Min ? (
                                        <AlertOctagon className="w-10 h-10 text-white drop-shadow-md" />
                                    ) : (
                                        <Bell className="w-10 h-10 text-white drop-shadow-md" />
                                    )}
                                </div>
                            </div>

                            <div>
                                <h2 className="text-2xl md:text-3xl font-black text-white uppercase tracking-tight drop-shadow-sm">
                                    {title}
                                </h2>
                                <p className="text-white/90 font-medium text-lg mt-1">
                                    {message}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Contenido */}
                    <div className={`p-8 space-y-8 ${isCocina ? 'bg-transparent' : 'bg-white'} relative z-20`}>
                        {/* Tiempo Restante - Central Feature */}
                        <div className="flex justify-center -mt-16 relative z-30">
                            <motion.div
                                initial={{ scale: 0.8 }}
                                animate={{ scale: 1 }}
                                transition={{ type: 'spring', bounce: 0.5 }}
                                className={`${mainBg} p-2 rounded-full shadow-2xl`}
                            >
                                <div className={`
                                    flex flex-col items-center justify-center w-36 h-36 rounded-full border-[6px] 
                                    ${borderColor} ${isCocina ? 'bg-transparent' : 'bg-white'} relative overflow-hidden group
                                `}>
                                    {/* Inner gradient flush */}
                                    <div className={`absolute inset-0 opacity-10 bg-gradient-to-b ${gradientFrom} ${gradientTo}`} />

                                    <span className={`text-6xl font-black ${isCocina ? 'text-white' : textColor} leading-none tracking-tighter z-10`}>
                                        {minutosRestantes}
                                    </span>
                                    <span className={`text-sm font-black ${isCocina ? 'text-white/70' : textColor} uppercase tracking-[0.2em] mt-1 z-10`}>
                                        Minutos
                                    </span>
                                </div>
                            </motion.div>
                        </div>

                        {/* Detalles Card */}
                        <div className={`${detailsBg} rounded-2xl p-5 ${borderStyle} shadow-inner space-y-4`}>
                            <div className={`flex items-center justify-between ${isCocina ? 'border-emerald-500/20' : 'border-stone-100'} border-b pb-3 last:border-0 last:pb-0`}>
                                <div className="flex items-center gap-3">
                                    <div className={`p-2 rounded-lg ${lightBg} ${textColor}`}>
                                        <Clock className="w-5 h-5" />
                                    </div>
                                    <span className={`text-base font-bold ${secondaryText} uppercase tracking-wide`}>Servicio</span>
                                </div>
                                <span className={`font-extrabold ${primaryText} text-xl text-right`}>{productoNombre}</span>
                            </div>

                            <div className={`flex items-center justify-between ${isCocina ? 'border-emerald-500/20' : 'border-stone-100'} border-b pb-3 last:border-0 last:pb-0`}>
                                <div className="flex items-center gap-3">
                                    <div className={`p-2 rounded-lg ${lightBg} ${textColor}`}>
                                        <User className="w-5 h-5" />
                                    </div>
                                    <span className={`text-base font-bold ${secondaryText} uppercase tracking-wide`}>Cliente</span>
                                </div>
                                <span className={`font-bold ${accentText} text-lg text-right max-w-[180px] truncate`} title={clienteNombre}>
                                    {clienteNombre}
                                </span>
                            </div>

                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className={`p-2 rounded-lg ${lightBg} ${textColor}`}>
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
                                w-full py-4 rounded-xl font-black text-lg text-white uppercase tracking-wider shadow-lg shadow-${shadowColor}/30
                                bg-gradient-to-r ${gradientFrom} ${gradientTo}
                                hover:shadow-xl transition-all flex items-center justify-center gap-2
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
