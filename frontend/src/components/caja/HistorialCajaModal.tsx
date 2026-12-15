import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Calendar, CheckCircle2, Clock, FileSpreadsheet, FileText, Lock, Search, Unlock } from 'lucide-react';
import api from '../../api/axios.config';
import { Badge, DataTable, Input, Modal, Spinner } from '../ui';
import { ReporteSesionModal } from './ReporteSesionModal';

interface SesionCaja {
    id: number;
    fecha_apertura: string;
    username_apertura: string;
    fecha_cierre: string;
    username_cierre: string;
    estado: string;
    total_ventas_count: number;
    total_egresos_count: number;
    monto_final: number;
}

interface HistorialCajaModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const isValidDate = (dateString: string | null | undefined): boolean => {
    if (!dateString) return false;
    if (dateString.startsWith('0000-00-00')) return false;
    try {
        const date = new Date(dateString);
        return !isNaN(date.getTime());
    } catch {
        return false;
    }
};

export function HistorialCajaModal({ isOpen, onClose }: HistorialCajaModalProps) {
    const [selectedSesionId, setSelectedSesionId] = useState<number | null>(null);
    const [filtroEstado, setFiltroEstado] = useState<'TODAS' | 'ABIERTA' | 'CERRADA'>('TODAS');
    const [busqueda, setBusqueda] = useState('');

    const { data: sesiones, isLoading } = useQuery<SesionCaja[]>({
        queryKey: ['caja-historial'],
        queryFn: async () => {
            const res = await api.get('/caja/sesiones');
            return res.data.data;
        },
        enabled: isOpen,
    });

    const lista = useMemo(() => sesiones ?? [], [sesiones]);
    const abiertas = lista.filter((s) => s.estado === 'ABIERTA').length;
    const cerradas = lista.filter((s) => s.estado === 'CERRADA').length;
    const ultimaCerrada = lista.find((s) => s.estado === 'CERRADA');

    const filtradas = useMemo(() => {
        const q = busqueda.trim().toLowerCase();
        return lista.filter((s) => {
            if (filtroEstado !== 'TODAS' && s.estado !== filtroEstado) return false;
            if (!q) return true;
            const idStr = `#${s.id.toString().padStart(5, '0')}`;
            return (
                idStr.toLowerCase().includes(q) ||
                String(s.id).includes(q) ||
                (s.username_apertura || '').toLowerCase().includes(q) ||
                (s.username_cierre || '').toLowerCase().includes(q)
            );
        });
    }, [lista, filtroEstado, busqueda]);

    const estiloFiltro = (val: 'TODAS' | 'ABIERTA' | 'CERRADA') => {
        const activo = filtroEstado === val;
        if (!activo) {
            return 'border-sauna-border bg-sauna-surface text-sauna-ink-secondary hover:border-sky-400/40 hover:bg-sauna-control hover:text-sauna-ink';
        }
        if (val === 'ABIERTA') {
            return 'border-emerald-500 bg-emerald-600 text-white shadow-sm shadow-emerald-500/25';
        }
        if (val === 'CERRADA') {
            return 'border-amber-500 bg-amber-500 text-slate-950 shadow-sm shadow-amber-500/25';
        }
        return 'border-sky-500 bg-sky-600 text-white shadow-sm shadow-sky-500/25';
    };

    return (
        <>
            <Modal isOpen={isOpen} onClose={onClose} title="Historial de Sesiones de Caja" size="2xl">
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center gap-3 py-14">
                        <Spinner size="lg" />
                        <p className="text-xs font-semibold text-sauna-ink-secondary">
                            Consultando sesiones y actas de arqueo…
                        </p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {/* Tarjetas superiores con acento cromático legible en modo oscuro y claro */}
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <div className="flex items-center gap-3.5 rounded-card border border-emerald-500/30 bg-gradient-to-br from-emerald-500/12 via-emerald-500/4 to-transparent p-3.5">
                                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-emerald-500/20 text-emerald-600 ring-1 ring-emerald-500/30 dark:text-emerald-300">
                                    <FileText className="size-5" />
                                </span>
                                <div>
                                    <p className="text-xs font-semibold text-emerald-800/80 dark:text-emerald-200/80">
                                        Turnos registrados
                                    </p>
                                    <p className="text-xl font-black text-sauna-ink cifras">{lista.length}</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3.5 rounded-card border border-sky-500/30 bg-gradient-to-br from-sky-500/12 via-sky-500/4 to-transparent p-3.5">
                                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-sky-500/20 text-sky-600 ring-1 ring-sky-500/30 dark:text-sky-300">
                                    {abiertas > 0 ? <Unlock className="size-5" /> : <CheckCircle2 className="size-5" />}
                                </span>
                                <div>
                                    <p className="text-xs font-semibold text-sky-800/80 dark:text-sky-200/80">
                                        Estado de sesiones
                                    </p>
                                    <p className="text-sm font-bold text-sauna-ink cifras">
                                        <span className="text-emerald-600 dark:text-emerald-400">
                                            {abiertas} abierta{abiertas === 1 ? '' : 's'}
                                        </span>{' '}
                                        ·{' '}
                                        <span>
                                            {cerradas} cerrada{cerradas === 1 ? '' : 's'}
                                        </span>
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3.5 rounded-card border border-amber-500/30 bg-gradient-to-br from-amber-500/12 via-amber-500/4 to-transparent p-3.5">
                                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-amber-500/20 text-amber-700 ring-1 ring-amber-500/30 dark:text-amber-300">
                                    <Lock className="size-5" />
                                </span>
                                <div>
                                    <p className="text-xs font-semibold text-amber-800/80 dark:text-amber-200/80">
                                        Último cierre arqueado
                                    </p>
                                    <p className="text-xl font-black text-amber-700 dark:text-amber-300 cifras">
                                        {ultimaCerrada?.monto_final !== undefined && ultimaCerrada?.monto_final !== null
                                            ? `S/ ${parseFloat(String(ultimaCerrada.monto_final)).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`
                                            : '—'}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Barra de búsqueda y filtros con color activo claro */}
                        <div className="flex flex-col gap-3 rounded-card border border-sauna-border bg-sauna-control/50 p-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="w-full sm:max-w-xs">
                                <Input
                                    id="buscar-sesion-caja"
                                    placeholder="Buscar por #turno o cajero…"
                                    value={busqueda}
                                    onChange={(e) => setBusqueda(e.target.value)}
                                    icon={<Search className="size-4 text-sauna-ink-muted" />}
                                />
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                                {(
                                    [
                                        ['TODAS', `Todas (${lista.length})`],
                                        ['ABIERTA', `Abiertas (${abiertas})`],
                                        ['CERRADA', `Cerradas (${cerradas})`],
                                    ] as const
                                ).map(([val, label]) => (
                                    <button
                                        key={val}
                                        type="button"
                                        onClick={() => setFiltroEstado(val)}
                                        className={
                                            'min-h-9 cursor-pointer rounded-[10px] border px-3.5 py-1.5 text-xs font-bold transition-all duration-150 ' +
                                            estiloFiltro(val)
                                        }
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <DataTable
                            rows={filtradas}
                            rowKey={(sesion: SesionCaja) => sesion.id}
                            minWidth="860px"
                            tbodyClassName="divide-y divide-sauna-border [&_tr]:transition-colors [&_tr:hover]:bg-sky-500/[0.06] dark:[&_tr:hover]:bg-sky-400/[0.08]"
                            empty={
                                <p className="py-8 text-center text-sm text-sauna-ink-muted">
                                    No hay sesiones de caja que coincidan con el filtro actual.
                                </p>
                            }
                            columns={[
                                {
                                    key: 'id',
                                    header: 'N° Turno',
                                    mobile: 'title',
                                    headerClassName: 'rounded-l-control',
                                    cell: (sesion: SesionCaja) => (
                                        <span className="mono inline-flex items-center rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-xs font-black text-emerald-700 dark:text-emerald-300">
                                            #{sesion.id.toString().padStart(5, '0')}
                                        </span>
                                    ),
                                },
                                {
                                    key: 'fecha',
                                    header: 'Fecha',
                                    mobile: 'meta',
                                    cellClassName: 'font-semibold text-sauna-ink-secondary cifras',
                                    cell: (sesion: SesionCaja) => (
                                        <span className="inline-flex items-center gap-1.5">
                                            <Calendar className="size-3.5 text-sky-600 dark:text-sky-400" />
                                            {isValidDate(sesion.fecha_apertura)
                                                ? format(new Date(sesion.fecha_apertura), 'dd/MM/yyyy', { locale: es })
                                                : '--'}
                                        </span>
                                    ),
                                },
                                {
                                    key: 'apertura',
                                    header: 'Apertura',
                                    cell: (sesion: SesionCaja) => (
                                        <div className="flex flex-col items-end md:items-start">
                                            <span className="inline-flex items-center gap-1 text-sm font-bold text-sauna-ink cifras">
                                                <Clock className="size-3 text-emerald-600 dark:text-emerald-400" />
                                                {isValidDate(sesion.fecha_apertura)
                                                    ? format(new Date(sesion.fecha_apertura), 'HH:mm', { locale: es })
                                                    : '--'}
                                            </span>
                                            <span className="text-xs font-medium uppercase tracking-tight text-sauna-ink-muted">
                                                {sesion.username_apertura || 'ADMIN'}
                                            </span>
                                        </div>
                                    ),
                                },
                                {
                                    key: 'cierre',
                                    header: 'Cierre',
                                    cell: (sesion: SesionCaja) => (
                                        <div className="flex flex-col items-end md:items-start">
                                            <span
                                                className={
                                                    'text-sm font-bold cifras ' +
                                                    (isValidDate(sesion.fecha_cierre)
                                                        ? 'text-sauna-ink'
                                                        : 'text-emerald-600 dark:text-emerald-400')
                                                }
                                            >
                                                {isValidDate(sesion.fecha_cierre)
                                                    ? format(new Date(sesion.fecha_cierre), 'HH:mm', { locale: es })
                                                    : 'En curso'}
                                            </span>
                                            <span className="text-xs font-medium uppercase tracking-tight text-sauna-ink-muted">
                                                {sesion.username_cierre || (sesion.estado === 'CERRADA' ? 'ADMIN' : '—')}
                                            </span>
                                        </div>
                                    ),
                                },
                                {
                                    key: 'estado',
                                    header: 'Estado',
                                    cell: (sesion: SesionCaja) => (
                                        <Badge variant={sesion.estado === 'ABIERTA' ? 'success' : 'neutral'} dots>
                                            {sesion.estado}
                                        </Badge>
                                    ),
                                },
                                {
                                    key: 'ventas',
                                    header: 'Ventas',
                                    align: 'center',
                                    cell: (sesion: SesionCaja) => (
                                        <span className="inline-flex min-w-9 justify-center rounded-md border border-emerald-500/25 bg-emerald-500/12 px-2 py-0.5 text-xs font-black text-emerald-700 dark:text-emerald-300 cifras">
                                            +{sesion.total_ventas_count || 0}
                                        </span>
                                    ),
                                },
                                {
                                    key: 'gastos',
                                    header: 'Gastos',
                                    align: 'center',
                                    cell: (sesion: SesionCaja) => (
                                        <span className="inline-flex min-w-9 justify-center rounded-md border border-rose-500/25 bg-rose-500/12 px-2 py-0.5 text-xs font-black text-rose-700 dark:text-rose-300 cifras">
                                            -{sesion.total_egresos_count || 0}
                                        </span>
                                    ),
                                },
                                {
                                    key: 'saldo',
                                    header: 'Saldo Final',
                                    align: 'right',
                                    cellClassName: 'font-black text-amber-700 dark:text-amber-300 cifras',
                                    cell: (sesion: SesionCaja) =>
                                        sesion.monto_final !== null && sesion.monto_final !== undefined
                                            ? `S/ ${parseFloat(String(sesion.monto_final)).toLocaleString('es-PE', {
                                                  minimumFractionDigits: 2,
                                                  maximumFractionDigits: 2,
                                              })}`
                                            : '—',
                                },
                                {
                                    key: 'acciones',
                                    header: 'Acta / Reporte',
                                    align: 'center',
                                    mobile: 'actions',
                                    headerClassName: 'rounded-r-control',
                                    cell: (sesion: SesionCaja) => (
                                        <button
                                            type="button"
                                            onClick={() => setSelectedSesionId(sesion.id)}
                                            className="inline-flex min-h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-[10px] border border-sky-400/40 bg-sky-500/15 px-3.5 py-1.5 text-xs font-bold whitespace-nowrap text-sky-700 shadow-2xs transition-all duration-150 hover:-translate-y-0.5 hover:border-sky-400 hover:bg-sky-500 hover:text-white hover:shadow-md hover:shadow-sky-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 active:translate-y-0 dark:text-sky-300 dark:hover:bg-sky-500 dark:hover:text-white md:w-auto"
                                        >
                                            <FileSpreadsheet className="size-3.5 shrink-0" />
                                            <span>Ver reporte</span>
                                        </button>
                                    ),
                                },
                            ]}
                        />
                    </div>
                )}
            </Modal>

            {/* Modal de Reporte Detallado */}
            <ReporteSesionModal
                isOpen={!!selectedSesionId}
                onClose={() => setSelectedSesionId(null)}
                sesionId={selectedSesionId}
            />
        </>
    );
}
