// frontend/src/components/ayuda/PanelAyuda.tsx
import { useId, useRef } from 'react';
import { motion } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { useDialogoModal } from '../../hooks/useDialogoModal';
import { ATAJOS_GLOBALES, ayudaDe, type Atajo } from './contenidoAyuda';
import { EstadoSistema } from './EstadoSistema';
import { useResumenSistema } from './useResumenSistema';
import { BloqueSoporte } from './BloqueSoporte';
import { construirDiagnostico } from './diagnostico';

/**
 * El panel de ayuda: un cajón que entra por la derecha.
 *
 * No usa `ui/Modal` como contenedor, y no por descuido. La ayuda es material de
 * consulta que se lee **en paralelo** a la pantalla de detrás; un diálogo
 * centrado taparía justo la parte que la persona está intentando entender, y
 * además se leería como una interrupción cuando lo que hubo fue una pregunta.
 * Entrar desde el borde donde vive el botón es lo que lo hace sentir «lo que
 * abrí» y no «lo que me saltó».
 *
 * Lo que sí reutiliza de `Modal` es su accesibilidad, vía `useDialogoModal`:
 * foco atrapado, scroll bloqueado y foco devuelto al cerrar. `Escape` es la
 * excepción: lo atiende `AsistenteMYN`, que intercepta el teclado antes que
 * nadie para que los atajos de la pantalla de debajo no se disparen.
 */

interface Props {
    onCerrar: () => void;
    onAbrirBuscador: () => void;
}

export function PanelAyuda({ onCerrar, onAbrirBuscador }: Props) {
    const panelRef = useRef<HTMLElement>(null);
    const tituloId = useId();
    const { pathname } = useLocation();
    const { user, currentRole } = useAuthStore();

    // El componente solo existe mientras el panel está abierto: lo monta y lo
    // desmonta `AsistenteMYN` dentro de un `AnimatePresence`.
    useDialogoModal({ abierto: true, onCerrar, ref: panelRef });

    const ayuda = ayudaDe(pathname, currentRole?.nombre);
    const resumen = useResumenSistema(true);

    const mensaje = construirDiagnostico({
        nombre: user?.nombre_completo,
        usuario: user?.username,
        rol: currentRole?.nombre,
        pantalla: ayuda?.titulo ?? 'sin identificar',
        ruta: pathname,
        conexion: resumen.conexion,
        caja: resumen.caja,
    });

    return (
        <div className="fixed inset-0 z-[70] print:hidden">
            <motion.div
                className="absolute inset-0 bg-[var(--sauna-overlay)]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={onCerrar}
                aria-hidden="true"
            />

            <motion.aside
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={tituloId}
                tabIndex={-1}
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ duration: 0.24, ease: [0.32, 0.72, 0, 1] }}
                className="absolute right-0 top-0 h-full w-full sm:w-[26rem] max-w-full outline-none
                           flex flex-col overflow-hidden
                           bg-sauna-elevated border-l border-sauna-border sombra-flotante
                           rounded-none sm:rounded-l-modal"
            >
                <header className="flex items-center gap-3 px-4 h-14 shrink-0 border-b border-sauna-border">
                    <img src="/logo-myn.png?v=1" alt="" aria-hidden="true" className="w-6 h-6 object-contain shrink-0" />
                    <h2 id={tituloId} className="text-lg font-semibold text-sauna-ink min-w-0 truncate">
                        Ayuda y soporte
                    </h2>
                    <button
                        onClick={onCerrar}
                        aria-label="Cerrar"
                        className="shrink-0 ml-auto p-2 rounded-control transition-colors duration-150 text-sauna-ink-muted hover:bg-sauna-control hover:text-sauna-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </header>

                <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-4 space-y-5">
                    <section>
                        <Rotulo>Estado del sistema</Rotulo>
                        <EstadoSistema filas={resumen.filas} />
                    </section>

                    <section>
                        <Rotulo>Buscar en el sistema</Rotulo>
                        <button
                            onClick={onAbrirBuscador}
                            className="flex items-center gap-3 w-full min-h-11 px-3 rounded-control
                                       border border-sauna-border bg-sauna-control text-left
                                       transition-colors duration-150 hover:border-sauna-green
                                       focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green"
                        >
                            <Search className="w-4 h-4 shrink-0 text-sauna-ink-muted" />
                            <span className="flex-1 text-sm text-sauna-ink-secondary">
                                Ir a una pantalla o buscar una cuenta
                            </span>
                            <Teclas teclas={['Ctrl', 'K']} />
                        </button>
                    </section>

                    <section>
                        <Rotulo>En esta pantalla</Rotulo>

                        {ayuda ? (
                            <div className="rounded-card border border-sauna-border bg-sauna-control p-3">
                                <h3 className="text-base font-semibold text-sauna-ink">{ayuda.titulo}</h3>
                                <p className="mt-1 text-sm text-sauna-ink-secondary">{ayuda.resumen}</p>

                                {ayuda.pasos && (
                                    <ul className="mt-3 space-y-1.5">
                                        {ayuda.pasos.map((paso) => (
                                            <li key={paso} className="flex gap-2 text-sm text-sauna-ink-secondary">
                                                <span aria-hidden="true" className="text-sauna-green shrink-0">·</span>
                                                <span className="min-w-0">{paso}</span>
                                            </li>
                                        ))}
                                    </ul>
                                )}

                                {ayuda.atajos && (
                                    <div className="mt-4 pt-3 border-t border-sauna-border">
                                        <Rotulo>Atajos de esta pantalla</Rotulo>
                                        <ListaAtajos atajos={ayuda.atajos} />
                                    </div>
                                )}
                            </div>
                        ) : (
                            <p className="rounded-card border border-sauna-border bg-sauna-control p-3 text-sm text-sauna-ink-secondary">
                                Todavía no hay ayuda escrita para esta pantalla. Escríbenos y te contamos.
                            </p>
                        )}
                    </section>

                    <section>
                        <Rotulo>Atajos de todo el sistema</Rotulo>
                        <div className="rounded-card border border-sauna-border bg-sauna-control p-3">
                            <ListaAtajos atajos={ATAJOS_GLOBALES} />
                        </div>
                    </section>
                </div>

                {/* El pie es fijo: por larga que sea la ayuda, pedir soporte
                    está siempre a un toque. */}
                <footer className="shrink-0 border-t border-sauna-border p-4 pb-safe">
                    <BloqueSoporte mensaje={mensaje} />
                    <p className="mt-3 text-xs text-sauna-ink-muted text-center">
                        Sistema desarrollado por MYN · v{__APP_VERSION__}
                    </p>
                </footer>
            </motion.aside>
        </div>
    );
}

function Rotulo({ children }: { children: React.ReactNode }) {
    return (
        <h3 className="text-xs font-semibold uppercase tracking-wide text-sauna-ink-muted mb-2">
            {children}
        </h3>
    );
}

function Teclas({ teclas }: { teclas: string[] }) {
    return (
        <span className="flex items-center gap-1 shrink-0">
            {teclas.map((tecla, i) => (
                <kbd
                    key={`${tecla}-${i}`}
                    className="inline-flex items-center justify-center min-h-6 min-w-6 px-1.5
                               rounded-control border border-sauna-border-strong bg-sauna-elevated
                               text-xs font-semibold text-sauna-ink-secondary cifras"
                >
                    {tecla}
                </kbd>
            ))}
        </span>
    );
}

function ListaAtajos({ atajos }: { atajos: Atajo[] }) {
    return (
        <ul className="space-y-1.5">
            {atajos.map((atajo) => (
                <li key={atajo.que} className="flex items-start gap-3">
                    <span className="shrink-0 w-24">
                        <Teclas teclas={atajo.teclas} />
                    </span>
                    <span className="min-w-0 flex-1 text-sm text-sauna-ink-secondary">{atajo.que}</span>
                </li>
            ))}
        </ul>
    );
}
