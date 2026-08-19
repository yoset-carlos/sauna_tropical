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
    Trash2
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Card, Button, Badge, Spinner, DataTable, BusquedaDiferida } from '../components/ui';
import type { DataTableColumn } from '../components/ui';
import api from '../api/axios.config';
import { formatCurrency } from '../utils/exportUtils';
import { DetalleVentaModal } from '../components/reportes/DetalleVentaModal';
import { SolicitarAjusteModal } from '../components/reportes/SolicitarAjusteModal';
import AjusteAdminModal from '../components/reportes/AjusteAdminModal';
import { useEsAdmin } from '../hooks/useEsAdmin';

export default function HistorialVentasPage() {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const isAdmin = useEsAdmin();

    const [dateRange, setDateRange] = useState({
        inicio: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
        fin: format(endOfMonth(new Date()), 'yyyy-MM-dd')
    });

    const [verDetalleId, setVerDetalleId] = useState<number | null>(null);
    const [ajusteData, setAjusteData] = useState<{ id: number, comprobante: string } | null>(null);
    const [ajusteAdminData, setAjusteAdminData] = useState<{ id: number, boleta_id: number, comprobante: string, total: number } | null>(null);
    const [busqueda, setBusqueda] = useState('');

    const { data: movimientos, isLoading, refetch } = useQuery({
        queryKey: ['historial-ventas', dateRange],
        queryFn: async () => {
            const res = await api.get(`/reportes/detalle-movimientos?inicio=${dateRange.inicio}&fin=${dateRange.fin}`);
            return res.data.data;
        }
    });

    /*
     * El estado ante SUNAT viaja en una consulta aparte y se cruza por
     * `boleta_id`. Aparte porque `/reportes/detalle-movimientos` está portado
     * del sistema viejo y su respuesta está fijada por el harness de contrato:
     * añadirle un campo sería una divergencia que habría que declarar.
     */
    const { data: estadoSunat } = useQuery({
        queryKey: ['historial-sunat', dateRange],
        queryFn: async () => {
            const res = await api.get(`/boletas/sunat/resumen?desde=${dateRange.inicio}&hasta=${dateRange.fin}`);
            return res.data.data as {
                habilitada: boolean;
                boletas: Record<number, { estado: string; numero_completo: string | null; sunat_description: string | null; ultimo_error: string | null }>;
            };
        },
    });

    const [isAnulando, setIsAnulando] = useState<number | null>(null);

    const handleAnular = async (ingresoId: number) => {
        if (!isAdmin) return;
        if (!window.confirm('⚠️ ¿ESTÁS SEGURO? Esta acción anulará la boleta, restaurará el stock y descontará el monto de la caja. Esta acción no se puede deshacer.')) return;

        setIsAnulando(ingresoId);
        try {
            await api.post('/ingresos/anular', { id: ingresoId });
            toast.success('Registro anulado y caja sincronizada correctamente');
            refetch();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Error al anular registro');
        } finally {
            setIsAnulando(null);
        }
    };

    // Detectar si viene con parámetro highlight para abrir el modal automáticamente
    useEffect(() => {
        const highlightId = searchParams.get('highlight');
        if (highlightId && movimientos && movimientos.length > 0) {
            const ingresoId = parseInt(highlightId);
            // Buscar la boleta correspondiente a este ingreso
            const boleta = movimientos.find((m: any) => m.ingreso_id === ingresoId);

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
    const filteredMovimientos = useMemo(() => movimientos?.filter((mov: any) => {
        if (!busqueda) return true;
        const term = busqueda.toLowerCase();
        return (
            mov.cliente_nombre?.toLowerCase().includes(term) ||
            mov.comprobante?.toLowerCase().includes(term) ||
            mov.metodo_pago?.toLowerCase().includes(term)
        );
    }), [movimientos, busqueda]);

    const columnasHistorial: DataTableColumn<any>[] = [
        {
            key: 'fecha',
            header: 'Fecha / Hora',
            cell: (mov) => {
                const d = mov.fecha ? new Date(mov.fecha) : null;
                const valido = d && !isNaN(d.getTime());
                return (
                    <div className="flex flex-col md:items-start items-end">
                        <span className="font-black text-base text-stone-700">
                            {valido ? format(d!, 'dd/MM/yyyy') : '-'}
                        </span>
                        <span className="text-xs font-bold font-mono text-stone-400">
                            {valido ? format(d!, 'HH:mm') : '-'}
                        </span>
                    </div>
                );
            },
        },
        {
            key: 'comprobante',
            header: 'Comprobante',
            cell: (mov) => {
                /*
                 * Dos números por venta, y no son el mismo: arriba el
                 * correlativo interno de siempre, debajo el que le dio SUNAT.
                 * La numeración electrónica la lleva la API de facturación y no
                 * tiene por qué coincidir con la de `boletas.numero`.
                 */
                const sunat = estadoSunat?.boletas?.[mov.id];

                return (
                    <div className="flex flex-col items-start gap-1">
                        <Badge variant="neutral" className="font-mono text-xs">
                            {mov.comprobante}
                        </Badge>
                        {sunat && <EtiquetaSunat sunat={sunat} />}
                    </div>
                );
            },
        },
        {
            key: 'cliente',
            header: 'Cliente',
            mobile: 'title',
            cellClassName: 'font-black text-base text-stone-600',
            cell: (mov) => mov.cliente_nombre || 'Cliente General',
        },
        {
            key: 'metodo_pago',
            header: 'Método Pago',
            cell: (mov) => (
                <span className="text-xs font-bold px-2 py-1 rounded uppercase bg-stone-100 text-stone-500">
                    {mov.metodo_pago}
                </span>
            ),
        },
        {
            key: 'total',
            header: 'Total',
            align: 'right',
            mobile: 'meta',
            cellClassName: 'font-black text-stone-800',
            cell: (mov) => (
                <span className="font-black text-stone-800">{formatCurrency(mov.total)}</span>
            ),
        },
        {
            key: 'acciones',
            header: 'Acciones',
            align: 'center',
            mobile: 'actions',
            cell: (mov) => (
                <div className="flex items-center justify-center gap-2">
                    <button
                        className="h-9 w-9 flex items-center justify-center rounded-xl transition-all shadow-sm bg-emerald-50 text-emerald-600 hover:bg-emerald-100 hover:scale-105 border border-emerald-200"
                        title="Ver Detalle"
                        onClick={() => setVerDetalleId(mov.id)}
                    >
                        <Eye className="w-5 h-5" />
                    </button>
                    <button
                        className="h-9 w-9 flex items-center justify-center rounded-xl transition-all shadow-sm bg-amber-50 text-amber-600 hover:bg-amber-100 hover:scale-105 border border-amber-200"
                        title={isAdmin ? "Ajustar Venta" : "Solicitar Ajuste"}
                        onClick={() => isAdmin
                            ? setAjusteAdminData({ id: mov.ingreso_id, boleta_id: mov.id, comprobante: mov.comprobante, total: mov.total })
                            : setAjusteData({ id: mov.ingreso_id, comprobante: mov.comprobante })
                        }
                    >
                        {isAdmin ? <Pencil className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
                    </button>
                    {isAdmin && (
                        <button
                            className="h-9 w-9 flex items-center justify-center rounded-xl transition-all shadow-sm bg-red-50 text-red-600 hover:bg-red-100 hover:scale-105 border border-red-200"
                            title="Anular / Eliminar de Caja"
                            onClick={() => handleAnular(mov.ingreso_id)}
                            disabled={isAnulando === mov.ingreso_id}
                        >
                            {isAnulando === mov.ingreso_id ? <Spinner size="sm" /> : <Trash2 className="w-5 h-5" />}
                        </button>
                    )}
                </div>
            ),
        },
    ];

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <Button variant="ghost" className="p-0 h-auto hover:bg-transparent" onClick={() => navigate(-1)}>
                            <ArrowLeft className="w-6 h-6 text-stone-400 hover:text-stone-800 transition-colors" />
                        </Button>
                        <h1 className="text-2xl md:text-3xl font-extrabold text-stone-900 leading-tight">Historial de Boletas</h1>
                    </div>
                    <p className="text-stone-500 font-medium pl-8">Auditoría detallada de tickets y solicitudes de ajuste</p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <BusquedaDiferida onBuscar={setBusqueda}>
                        {(texto, setTexto) => (
                            <div className="relative w-full sm:w-auto">
                                <Search className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400`} />
                                <input
                                    type="text"
                                    placeholder="Buscar cliente, boleta..."
                                    value={texto}
                                    onChange={(e) => setTexto(e.target.value)}
                                    className={`pl-9 pr-4 py-2 rounded-xl text-sm focus:ring-2 w-full sm:w-64 bg-white border border-stone-200 text-stone-700 focus:ring-emerald-500 focus:border-emerald-500`}
                                />
                            </div>
                        )}
                    </BusquedaDiferida>

                    <Button
                        variant="secondary"
                        onClick={handleRefresh}
                        className={`h-10 px-4 shrink-0 bg-white hover:bg-stone-50 border-stone-200 text-stone-600`}
                        title="Actualizar datos"
                    >
                        <RefreshCcw className="w-4 h-4 mr-2" />
                        Actualizar
                    </Button>

                    <div className={`flex flex-1 sm:flex-none min-w-0 items-center gap-2 sm:gap-3 p-2 rounded-2xl border shadow-sm bg-white border-stone-200`}>
                        <Calendar className={`w-5 h-5 ml-1 sm:ml-2 shrink-0 text-emerald-500`} />
                        <input
                            type="date"
                            value={dateRange.inicio}
                            onChange={(e) => setDateRange(prev => ({ ...prev, inicio: e.target.value }))}
                            className="bg-transparent border-none text-sm font-bold text-stone-700 focus:ring-0 min-w-0 flex-1 sm:flex-none sm:w-32 p-1"
                        />
                        <span className="text-stone-300 font-bold shrink-0">→</span>
                        <input
                            type="date"
                            value={dateRange.fin}
                            onChange={(e) => setDateRange(prev => ({ ...prev, fin: e.target.value }))}
                            className="bg-transparent border-none text-sm font-bold text-stone-700 focus:ring-0 min-w-0 flex-1 sm:flex-none sm:w-32 p-1"
                        />
                    </div>
                </div>
            </div>

            <Card
                className={`overflow-hidden p-0 transition-all border-none shadow-xl shadow-stone-900/5 bg-white`}>
                {isLoading ? (
                    <div className="p-12 flex justify-center">
                        <Spinner size="lg" />
                    </div>
                ) : (
                    <DataTable
                        rows={filteredMovimientos}
                        rowKey={(mov: any) => mov.id}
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
            </Card>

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

            <AjusteAdminModal
                isOpen={!!ajusteAdminData}
                boleta={ajusteAdminData}
                onClose={() => setAjusteAdminData(null)}
            />
        </div>
    );
}

/**
 * El estado de la boleta electrónica, en una etiqueta.
 *
 * Lo que importa de un vistazo es distinguir tres cosas: la que ya está en
 * SUNAT, la que va en camino —se resuelve sola— y la que necesita que alguien
 * mire. Las dos últimas son las que se ven tras una caída, y confundirlas es
 * quedarse con ventas sin comprobante sin enterarse.
 */
function EtiquetaSunat({ sunat }: {
    sunat: { estado: string; numero_completo: string | null; sunat_description: string | null; ultimo_error: string | null }
}) {
    type Pinta = { variant: 'success' | 'warning' | 'error' | 'info' | 'neutral'; texto: string };

    const porEstado: Record<string, Pinta> = {
        ACEPTADA: { variant: 'success', texto: 'SUNAT' },
        EMITIDA: { variant: 'info', texto: 'enviada' },
        ANULADA: { variant: 'neutral', texto: 'anulada' },
        ANULACION_EN_PROCESO: { variant: 'warning', texto: 'anulando' },
        PENDIENTE: { variant: 'warning', texto: 'en camino' },
        RECHAZADA: { variant: 'error', texto: 'rechazada' },
        AGOTADA: { variant: 'error', texto: 'sin emitir' },
        REQUIERE_NOTA_CREDITO: { variant: 'error', texto: 'requiere NC' },
    };

    const pinta: Pinta = porEstado[sunat.estado] ?? { variant: 'neutral', texto: sunat.estado.toLowerCase() };

    return (
        // El `title` va en el envoltorio: `Badge` no acepta atributos sueltos, y
        // el motivo del rechazo no cabe en la celda pero sí en el tooltip.
        <span title={sunat.sunat_description || sunat.ultimo_error || undefined}>
            <Badge variant={pinta.variant} className="font-mono text-[10px]">
                {sunat.numero_completo ? `${sunat.numero_completo} · ${pinta.texto}` : pinta.texto}
            </Badge>
        </span>
    );
}
