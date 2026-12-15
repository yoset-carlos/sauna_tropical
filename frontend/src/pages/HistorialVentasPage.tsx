import { useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import {
    Eye,
    AlertTriangle,
    Calendar,
    Search,
    ArrowLeft,
    RefreshCcw,
    Pencil,
    Printer,
    Trash2
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Button, Badge, Spinner, DataTable, BusquedaDiferida } from '../components/ui';
import type { DataTableColumn } from '../components/ui';
import api from '../api/axios.config';
import { formatCurrency } from '../utils/exportUtils';
import { DetalleVentaModal } from '../components/reportes/DetalleVentaModal';
import { SolicitarAjusteModal } from '../components/reportes/SolicitarAjusteModal';
import AjusteAdminModal from '../components/reportes/AjusteAdminModal';
import { BoletaModal } from '../components/boletas/BoletaModal';
import { FILTROS_SUNAT, grupoSunat, presentarEstadoSunat } from '../components/boletas/estadoSunat';
import type { GrupoSunat } from '../components/boletas/estadoSunat';
import { useEsAdmin } from '../hooks/useEsAdmin';
import { useConfirmacion } from '../components/ui';

/** Una fila de `/reportes/detalle-movimientos`. */
interface Movimiento {
    id: number;
    ingreso_id: number;
    fecha: string | null;
    comprobante: string;
    cliente_nombre: string | null;
    metodo_pago: string;
    total: number;
}

/** Lo que el listado de estados devuelve por boleta. */
interface EstadoSunatFila {
    id: number;
    sunat_id: number | null;
    sunat_estado: string | null;
    sunat_numero: string | null;
}

export default function HistorialVentasPage() {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const isAdmin = useEsAdmin();
    const confirmar = useConfirmacion();

    const [dateRange, setDateRange] = useState({
        inicio: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
        fin: format(endOfMonth(new Date()), 'yyyy-MM-dd')
    });

    const [verDetalleId, setVerDetalleId] = useState<number | null>(null);
    const [ajusteData, setAjusteData] = useState<{ id: number, comprobante: string } | null>(null);
    const [ajusteAdminData, setAjusteAdminData] = useState<{ id: number, boleta_id: number, comprobante: string, total: number } | null>(null);
    const [busqueda, setBusqueda] = useState('');
    /*
     * El filtro puede venir en la URL (`?sunat=problema`). Lo usa el panel de
     * facturación para enlazar aquí ya filtrado: «hay 3 con problema» tiene que
     * poder pulsarse y llevar a esas tres.
     */
    const [filtroSunat, setFiltroSunat] = useState<GrupoSunat | 'todas'>(() => {
        const pedido = searchParams.get('sunat');
        return FILTROS_SUNAT.some((f) => f.valor === pedido) ? (pedido as GrupoSunat) : 'todas';
    });
    /* El ticket se abre en un diálogo encima de la tabla, no en una pestaña
       nueva: ver la cabecera de `BoletaModal`. */
    const [verTicketId, setVerTicketId] = useState<number | null>(null);

    const { data: movimientos, isLoading, refetch } = useQuery<Movimiento[]>({
        queryKey: ['historial-ventas', dateRange],
        queryFn: async () => {
            const res = await api.get(`/reportes/detalle-movimientos?inicio=${dateRange.inicio}&fin=${dateRange.fin}`);
            return res.data.data;
        }
    });

    /*
     * El estado SUNAT llega por su propia ruta y NO dentro de
     * `/reportes/detalle-movimientos`: esa está en el manifiesto del harness
     * A/B, que restaura una base anterior a la migración `sunat_*`. Ver
     * `BoletasController::sunatListado()`.
     *
     * Son dos consultas independientes a propósito: si esta falla, la tabla
     * sigue funcionando exactamente como antes de existir la facturación.
     */
    const { data: sunat } = useQuery<{ disponible: boolean; boletas: EstadoSunatFila[] }>({
        queryKey: ['historial-sunat', dateRange],
        queryFn: async () => {
            const res = await api.get(`/boletas/sunat/listado?inicio=${dateRange.inicio}&fin=${dateRange.fin}`);
            return res.data.data;
        },
        retry: false,
    });

    const sunatDisponible = sunat?.disponible === true;

    const mapaSunat = useMemo(
        () => new Map((sunat?.boletas ?? []).map((b) => [b.id, b])),
        [sunat]
    );

    const [isAnulando, setIsAnulando] = useState<number | null>(null);

    const handleAnular = async (ingresoId: number) => {
        if (!isAdmin) return;

        const { ok, motivo } = await confirmar({
            titulo: 'Anular esta venta',
            descripcion:
                'La boleta queda anulada, el stock vuelve a su sitio y el importe se descuenta de caja. '
                + 'No se puede deshacer. La anulación interna no da de baja el comprobante en SUNAT.',
            tono: 'peligro',
            textoConfirmar: 'Anular venta',
            motivo: 'obligatorio',
        });
        if (!ok) return;

        setIsAnulando(ingresoId);
        try {
            await api.post('/ingresos/anular', { id: ingresoId, motivo });
            toast.success('Registro anulado y caja sincronizada correctamente');
            refetch();
        } catch (cause) {
            const error = cause as import('axios').AxiosError<{error?: {message?: string}; message?: string}>;
            toast.error(error.response?.data?.message || 'Error al anular registro');
        } finally {
            setIsAnulando(null);
        }
    };

    // Detectar si viene con parámetro highlight para abrir el modal automáticamente
    useEffect(() => {
        const highlightId = searchParams.get('highlight');
        if (highlightId && movimientos && movimientos.length > 0) {
            const ingresoId = parseInt(String(highlightId));
            // Buscar la boleta correspondiente a este ingreso
            const boleta = movimientos.find((m) => m.ingreso_id === ingresoId);

            if (boleta) {
                // Abrir el modal de ajuste automáticamente
                if (isAdmin) {
                    setAjusteAdminData({
                        id: boleta.ingreso_id,
                        boleta_id: boleta.id,
                        comprobante: boleta.comprobante,
                        total: boleta.total
                    });
                } else {
                    setAjusteData({
                        id: boleta.ingreso_id,
                        comprobante: boleta.comprobante
                    });
                }

                // Limpiar el parámetro de la URL
                setSearchParams({});
                toast.success('Boleta encontrada - Puedes realizar el ajuste');
            } else {
                toast.error('No se encontró la boleta en el rango de fechas actual');
                setSearchParams({});
            }
        }
    }, [movimientos, isAdmin, searchParams, setSearchParams]);

    const handleRefresh = () => {
        refetch();
        toast.success("Tabla actualizada");
    };

    // Memoizado: en un mes normal son ~840 movimientos y este filtro se recorría
    // entero en cada render, no solo al cambiar la búsqueda.
    const filteredMovimientos = useMemo(() => movimientos?.filter((mov) => {
        // El filtro de comprobante va primero: descarta más y es más barato.
        if (filtroSunat !== 'todas' && grupoSunat(mapaSunat.get(mov.id)?.sunat_estado) !== filtroSunat) {
            return false;
        }

        if (!busqueda) return true;
        const term = busqueda.toLowerCase();
        return (
            mov.cliente_nombre?.toLowerCase().includes(term) ||
            mov.comprobante?.toLowerCase().includes(term) ||
            mov.metodo_pago?.toLowerCase().includes(term) ||
            mapaSunat.get(mov.id)?.sunat_numero?.toLowerCase().includes(term)
        );
    }), [movimientos, busqueda, filtroSunat, mapaSunat]);

    /*
     * Los contadores se calculan sobre el rango COMPLETO, no sobre lo que se ve:
     * un filtro que dijera «Con problema (0)» porque el buscador está puesto
     * escondería justo lo que hay que mirar.
     */
    const conteosSunat = useMemo(() => {
        const conteos: Record<GrupoSunat, number> = { emitidas: 0, cola: 0, problema: 0, sin: 0 };
        for (const mov of movimientos ?? []) {
            conteos[grupoSunat(mapaSunat.get(mov.id)?.sunat_estado)]++;
        }
        return conteos;
    }, [movimientos, mapaSunat]);

    const columnasHistorial: DataTableColumn<Movimiento>[] = [
        {
            key: 'fecha',
            header: 'Fecha / Hora',
            // Sobre la cadena ISO cruda, no sobre lo que se pinta: «24/08/2026»
            // ordenado como texto pone diciembre antes que febrero.
            ordenar: (mov) => mov.fecha ?? null,
            cell: (mov: Movimiento) => {
                const d = mov.fecha ? new Date(mov.fecha) : null;
                const valido = d && !isNaN(d.getTime());
                return (
                    <div className="flex flex-col md:items-start items-end">
                        <span className="font-black text-base text-sauna-ink-secondary">
                            {valido ? format(d!, 'dd/MM/yyyy') : '-'}
                        </span>
                        <span className="text-xs font-bold font-mono text-sauna-ink-muted">
                            {valido ? format(d!, 'HH:mm') : '-'}
                        </span>
                    </div>
                );
            },
        },
        {
            key: 'comprobante',
            header: 'Comprobante',
            cell: (mov: Movimiento) => (
                <Badge variant="neutral" className="font-mono text-xs">
                    {mov.comprobante}
                </Badge>
            ),
        },
        ...(sunatDisponible ? [{
            key: 'sunat',
            header: 'SUNAT',
            cell: (mov: Movimiento) => {
                const fila = mapaSunat.get(mov.id);

                // Sin estado no se pinta nada. Son las boletas anteriores al
                // módulo: no tienen comprobante ni van a tenerlo, y un badge
                // gris en 1.600 filas es ruido, no información.
                if (!fila?.sunat_estado) return <span className="text-sauna-ink-muted">—</span>;

                const { variant, texto } = presentarEstadoSunat(fila.sunat_estado);

                return (
                    <div className="flex flex-col items-start gap-1">
                        <Badge variant={variant} dots>{texto}</Badge>
                        {fila.sunat_numero && (
                            <span className="font-mono text-xs font-bold text-sauna-ink-muted">{fila.sunat_numero}</span>
                        )}
                    </div>
                );
            },
        }] : []),
        {
            key: 'cliente',
            header: 'Cliente',
            mobile: 'title',
            ordenar: (mov) => mov.cliente_nombre || null,
            cellClassName: 'font-black text-base text-sauna-ink-secondary',
            cell: (mov) => mov.cliente_nombre || 'Cliente General',
        },
        {
            key: 'metodo_pago',
            header: 'Método Pago',
            cell: (mov) => (
                <span className="text-xs font-bold px-2 py-1 rounded uppercase bg-sauna-control text-sauna-ink-secondary">
                    {mov.metodo_pago}
                </span>
            ),
        },
        {
            key: 'total',
            header: 'Total',
            align: 'right',
            ordenar: (mov) => Number(mov.total) || 0,
            mobile: 'meta',
            cellClassName: 'font-black text-sauna-ink',
            cell: (mov) => (
                <span className="font-black text-sauna-ink">{formatCurrency(mov.total)}</span>
            ),
        },
        {
            key: 'acciones',
            header: 'Acciones',
            align: 'center',
            mobile: 'actions',
            cell: (mov) => (
                <div className="flex items-center justify-center gap-2">
                    {/* El ticket, en un clic. Dentro lleva el estado del
                        comprobante, el PDF oficial de SUNAT y —si es
                        administrador— el reintento de emisión. */}
                    <button
                        className="flex size-9 shrink-0 items-center justify-center rounded-control bg-sauna-action-print text-sauna-accent hover:bg-sauna-accent hover:text-sauna-on-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green"
                        title="Imprimir / ver comprobante"
                        aria-label="Imprimir o ver el comprobante"
                        onClick={() => setVerTicketId(mov.id)}
                    >
                        <Printer className="size-4 shrink-0" />
                    </button>
                    <button
                        className="flex size-9 shrink-0 items-center justify-center rounded-control bg-sauna-action-info text-sauna-info hover:bg-sauna-info hover:text-sauna-on-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green"
                        title="Ver detalle"
                        aria-label="Ver el detalle de la venta"
                        onClick={() => setVerDetalleId(mov.id)}
                    >
                        <Eye className="size-4 shrink-0" />
                    </button>
                    <button
                        className="flex size-9 shrink-0 items-center justify-center rounded-control bg-sauna-action-warning text-sauna-warning hover:bg-sauna-warning hover:text-sauna-on-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green"
                        title={isAdmin ? 'Corregir venta' : 'Solicitar ajuste'}
                        aria-label={isAdmin ? 'Corregir esta venta' : 'Solicitar un ajuste de esta venta'}
                        onClick={() => isAdmin
                            ? setAjusteAdminData({ id: mov.ingreso_id, boleta_id: mov.id, comprobante: mov.comprobante, total: mov.total })
                            : setAjusteData({ id: mov.ingreso_id, comprobante: mov.comprobante })
                        }
                    >
                        {isAdmin ? <Pencil className="size-4 shrink-0" /> : <AlertTriangle className="size-4 shrink-0" />}
                    </button>
                    {isAdmin && (
                        <button
                            className="flex size-9 shrink-0 items-center justify-center rounded-control bg-sauna-action-danger text-sauna-danger hover:bg-sauna-danger hover:text-sauna-on-accent disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green"
                            title="Anular venta"
                            aria-label="Anular esta venta"
                            onClick={() => handleAnular(mov.ingreso_id)}
                            disabled={isAnulando === mov.ingreso_id}
                        >
                            {isAnulando === mov.ingreso_id ? <Spinner size="sm" /> : <Trash2 className="size-4 shrink-0" />}
                        </button>
                    )}
                </div>
            ),
        },
    ];

    return (
        <div className="space-y-5">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm" className="size-9 p-0" onClick={() => navigate(-1)} aria-label="Volver">
                            <ArrowLeft className="size-4 shrink-0" />
                        </Button>
                        <h1 className="text-xl font-bold tracking-tight text-sauna-ink">Ventas y comprobantes</h1>
                    </div>
                    <p className="pl-11 text-sm text-sauna-ink-secondary">Consulta tickets, estados SUNAT y solicitudes de ajuste.</p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center xl:justify-end">
                    <BusquedaDiferida onBuscar={setBusqueda}>
                        {(texto, setTexto) => (
                            <div className="relative w-full sm:w-64">
                                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-sauna-ink-muted" />
                                <input
                                    type="text"
                                    placeholder="Buscar cliente, boleta..."
                                    value={texto}
                                    onChange={(e) => setTexto(e.target.value)}
                                    className="h-9 w-full rounded-control bg-sauna-control pr-3 pl-9 text-base text-sauna-ink ring-1 ring-sauna-border outline-none focus:ring-2 focus:ring-sauna-green sm:text-sm"
                                />
                            </div>
                        )}
                    </BusquedaDiferida>

                    <Button
                        variant="secondary"
                        onClick={handleRefresh}
                        size="sm"
                        className="shrink-0"
                        title="Actualizar datos"
                    >
                        <RefreshCcw className="size-4 shrink-0" />
                        Actualizar
                    </Button>

                    <div className="flex min-w-0 flex-1 items-center gap-2 rounded-control bg-sauna-control px-2 ring-1 ring-sauna-border sm:flex-none">
                        <Calendar className="size-4 shrink-0 text-sauna-green" />
                        <input
                            type="date"
                            value={dateRange.inicio}
                            onChange={(e) => setDateRange(prev => ({ ...prev, inicio: e.target.value }))}
                            aria-label="Fecha inicial"
                            className="h-9 min-w-0 flex-1 bg-transparent p-1 text-base font-semibold text-sauna-ink outline-none sm:w-32 sm:flex-none sm:text-sm"
                        />
                        <span className="text-sauna-ink-muted font-bold shrink-0">→</span>
                        <input
                            type="date"
                            value={dateRange.fin}
                            onChange={(e) => setDateRange(prev => ({ ...prev, fin: e.target.value }))}
                            aria-label="Fecha final"
                            className="h-9 min-w-0 flex-1 bg-transparent p-1 text-base font-semibold text-sauna-ink outline-none sm:w-32 sm:flex-none sm:text-sm"
                        />
                    </div>
                </div>
            </div>

            {sunatDisponible && (
                <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0" role="group" aria-label="Filtrar por estado SUNAT">
                    {[{ valor: 'todas' as const, etiqueta: 'Todas', total: movimientos?.length ?? 0 },
                      ...FILTROS_SUNAT.map((f) => ({ ...f, total: conteosSunat[f.valor] }))
                    ].map(({ valor, etiqueta, total }) => (
                        <button
                            key={valor}
                            onClick={() => setFiltroSunat(valor)}
                            aria-pressed={filtroSunat === valor}
                            className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold ${
 filtroSunat === valor
 ? valor === 'emitidas' ? 'bg-sauna-green-soft text-sauna-green'
 : valor === 'cola' ? 'bg-sauna-warning-soft text-sauna-warning'
 : valor === 'problema' ? 'bg-sauna-danger-soft text-sauna-danger'
 : valor === 'sin' ? 'bg-sauna-info-soft text-sauna-info'
 : 'bg-sauna-accent-soft text-sauna-accent'
 : 'bg-sauna-control text-sauna-ink-secondary hover:bg-sauna-border'
 }`}
                        >
                            {etiqueta}
                            <span className={`ml-1.5 font-mono ${filtroSunat === valor ? 'opacity-80' : 'text-sauna-ink-muted'}`}>
                                {total}
                            </span>
                        </button>
                    ))}
                </div>
            )}

            <div>
                {isLoading ? (
                    <div className="p-12 flex justify-center">
                        <Spinner size="lg" />
                    </div>
                ) : (
                    <DataTable
                        rows={filteredMovimientos}
                        rowKey={(mov) => mov.id}
                        // Un mes normal son ~840 boletas, y ampliar el rango al
                        // año pasa de 1.600. El buscador filtra sobre el rango
                        // completo, no sobre la página visible.
                        pageSize={50}
                        minWidth="820px"
                        empty={
                            <div className="flex flex-col items-center gap-2">
                                <Search className="w-8 h-8 opacity-20" />
                                <p className="font-bold text-sm">No hay movimientos en este rango de fechas</p>
                            </div>
                        }
                        columns={columnasHistorial}
                    />
                )}
            </div>

            {/* Modales */}
            <DetalleVentaModal
                boletaId={verDetalleId}
                onClose={() => setVerDetalleId(null)}
            />

            <SolicitarAjusteModal
                ingresoId={ajusteData?.id || null}
                comprobante={ajusteData?.comprobante || ''}
                onClose={() => setAjusteData(null)}
            />

            {ajusteAdminData && <AjusteAdminModal
                isOpen={!!ajusteAdminData}
                boleta={ajusteAdminData}
                onClose={() => setAjusteAdminData(null)}
            />}

            <BoletaModal boletaId={verTicketId} onClose={() => setVerTicketId(null)} />
        </div>
    );
}
