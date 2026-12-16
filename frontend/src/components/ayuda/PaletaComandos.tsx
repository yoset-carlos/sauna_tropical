// frontend/src/components/ayuda/PaletaComandos.tsx
import { useId, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import api from '../../api/axios.config';
import { useAuthStore } from '../../store/useAuthStore';
import { useDialogoModal } from '../../hooks/useDialogoModal';
import { establecerTema, temaResuelto } from '../../theme/tema';
import { comandosDe, filtrarComandos, type Comando, type CuentaAbierta } from './comandos';

/**
 * El buscador de `Ctrl+K`.
 *
 * Va anclado arriba y sin cabecera, que es la forma en que la gente espera ver
 * un buscador de este tipo. Por eso no usa `ui/Modal`, que centra e impone un
 * título; la accesibilidad sí la comparte, vía `useDialogoModal`.
 */

export function PaletaComandos({ onCerrar, onAbrirAyuda }: { onCerrar: () => void; onAbrirAyuda: () => void }) {
    const panelRef = useRef<HTMLDivElement>(null);
    const listaId = useId();
    const navigate = useNavigate();
    const { currentRole, logout } = useAuthStore();

    const [consulta, setConsulta] = useState('');
    const [resaltado, setResaltado] = useState(0);

    useDialogoModal({ abierto: true, onCerrar, ref: panelRef });

    // Misma clave que Cuentas activas y que la precarga del menú: viniendo de
    // esa pantalla, abrir el buscador no dispara ninguna petición.
    const { data: cuentas } = useQuery<CuentaAbierta[]>({
        queryKey: ['activos'],
        queryFn: async () => (await api.get('/ingresos/activos')).data.data,
    });

    const comandos = useMemo(
        () => comandosDe({
            rol: currentRole?.nombre,
            cuentas: cuentas ?? [],
            navegar: (ruta) => { navigate(ruta); onCerrar(); },
            cerrarSesion: () => { logout(); navigate('/login'); },
            alternarTema: () => { establecerTema(temaResuelto() === 'oscuro' ? 'claro' : 'oscuro'); onCerrar(); },
            abrirAyuda: onAbrirAyuda,
        }),
        [currentRole, cuentas, navigate, logout, onCerrar, onAbrirAyuda]
    );

    const resultados = useMemo(() => filtrarComandos(comandos, consulta), [comandos, consulta]);

    // El resaltado puede quedar fuera de rango al escribir una letra más.
    const activo = Math.min(resaltado, Math.max(resultados.length - 1, 0));

    const mover = (delta: number) => {
        if (resultados.length === 0) return;
        const siguiente = (activo + delta + resultados.length) % resultados.length;
        setResaltado(siguiente);
        document.getElementById(`${listaId}-${siguiente}`)?.scrollIntoView({ block: 'nearest' });
    };

    const onKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'ArrowDown') { e.preventDefault(); mover(1); return; }
        if (e.key === 'ArrowUp') { e.preventDefault(); mover(-1); return; }
        if (e.key === 'Enter') {
            e.preventDefault();
            resultados[activo]?.ejecutar();
        }
    };

    return (
        <div className="fixed inset-0 z-70 print:hidden flex items-start justify-center px-4 pt-[12vh]">
            <motion.div
                className="absolute inset-0 bg-[var(--sauna-overlay)]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                onClick={onCerrar}
                aria-hidden="true"
            />

            <motion.div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-label="Buscar en el sistema"
                tabIndex={-1}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                onKeyDown={onKeyDown}
                className="relative w-full max-w-xl max-h-[85dvh] outline-none overflow-y-auto
                           rounded-modal bg-sauna-elevated border border-sauna-border sombra-flotante"
            >
                <div className="flex items-center gap-3 px-4 border-b border-sauna-border">
                    <Search className="w-4 h-4 shrink-0 text-sauna-ink-muted" aria-hidden="true" />
                    <input
                        autoFocus
                        value={consulta}
                        onChange={(e) => { setConsulta(e.target.value); setResaltado(0); }}
                        placeholder="Ir a una pantalla, buscar una cuenta…"
                        aria-label="Buscar"
                        role="combobox"
                        aria-expanded="true"
                        aria-controls={listaId}
                        aria-activedescendant={resultados.length ? `${listaId}-${activo}` : undefined}
                        className="flex-1 min-w-0 min-h-12 bg-transparent text-base text-sauna-ink
                                   placeholder:text-sauna-ink-muted outline-none"
                    />
                </div>

                {resultados.length === 0 ? (
                    <p className="px-4 py-6 text-center text-sm text-sauna-ink-muted">
                        Nada coincide con «{consulta}»
                    </p>
                ) : (
                    <ul id={listaId} role="listbox" className="max-h-[50vh] overflow-y-auto custom-scrollbar py-1.5">
                        {resultados.map((comando, i) => {
                            const nuevaSeccion = comando.seccion !== resultados[i - 1]?.seccion;

                            return (
                                <li key={comando.id}>
                                    {nuevaSeccion && (
                                        <p className="px-4 pt-2 pb-1 text-xs font-semibold uppercase tracking-wide text-sauna-ink-muted">
                                            {comando.seccion}
                                        </p>
                                    )}
                                    <Fila
                                        comando={comando}
                                        id={`${listaId}-${i}`}
                                        activo={i === activo}
                                        onResaltar={() => setResaltado(i)}
                                    />
                                </li>
                            );
                        })}
                    </ul>
                )}
            </motion.div>
        </div>
    );
}

interface FilaProps {
    comando: Comando;
    id: string;
    activo: boolean;
    onResaltar: () => void;
}

function Fila({ comando, id, activo, onResaltar }: FilaProps) {
    const Icono = comando.icono;

    return (
        <div
            id={id}
            role="option"
            aria-selected={activo}
            onMouseEnter={onResaltar}
            onClick={comando.ejecutar}
            className={`flex items-center gap-3 mx-1.5 px-2.5 min-h-11 rounded-control cursor-pointer
                        transition-colors duration-150
                        ${activo
                    ? 'bg-sauna-green-soft text-sauna-green font-semibold'
                    : 'text-sauna-ink-secondary'}`}
        >
            <Icono className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate text-sm">{comando.etiqueta}</span>
            {comando.detalle && (
                <span className="shrink-0 text-xs text-sauna-ink-muted cifras">{comando.detalle}</span>
            )}
        </div>
    );
}
