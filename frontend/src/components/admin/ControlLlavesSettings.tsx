import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
    AlertCircle,
    ArrowRight,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Hash,
    History,
    KeyRound,
    Layers,
    Plus,
    Search,
    ShieldCheck,
    SlidersHorizontal,
    Wrench,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios.config';
import { Badge, Button, Card, Input, Modal, Spinner } from '../ui';
import {
    mensajeLlaves,
    useCatalogoLlaves,
    useControlLlaves,
    type ConfigLlaves,
    type Llave,
    type Pagina,
} from '../../hooks/useControlLlaves';

function varianteEstado(estado: string): 'success' | 'warning' | 'error' | 'neutral' {
    if (estado === 'ACTIVA') return 'success';
    if (estado === 'MANTENIMIENTO') return 'warning';
    if (estado === 'PERDIDA') return 'error';
    return 'neutral';
}

function textoEstado(estado: string): string {
    if (estado === 'ACTIVA') return 'Activa';
    if (estado === 'MANTENIMIENTO') return 'Mantenimiento';
    if (estado === 'DESACTIVADA') return 'Desactivada';
    if (estado === 'PERDIDA') return 'Perdida';
    return estado;
}

export function ControlLlavesSettings() {
    const navigate = useNavigate();
    const qc = useQueryClient();
    const q = useControlLlaves();
    const [draft, setDraft] = useState<ConfigLlaves | null>(null);
    const c = draft || q.data;

    // Registro individual y por rango
    const [codigo, setCodigo] = useState('');
    const [prefijo, setPrefijo] = useState('');
    const [desde, setDesde] = useState(1);
    const [hasta, setHasta] = useState(20);
    const [ceros, setCeros] = useState(2);
    const [preview, setPreview] = useState<string[]>([]);

    // Catálogo y filtros
    const [buscar, setBuscar] = useState('');
    const [page, setPage] = useState(1);

    // Modal cambiar estado de llave
    const [llaveEdit, setLlaveEdit] = useState<Llave | null>(null);
    const [nuevoEstado, setNuevoEstado] = useState('ACTIVA');
    const [motivoEstado, setMotivoEstado] = useState('');

    // Modal historial de llave
    const [historiaLlave, setHistoriaLlave] = useState<Llave | null>(null);
    const [histPage, setHistPage] = useState(1);

    const catalogo = useCatalogoLlaves(q.data?.modalidad === 'NUMERACION', buscar, page);

    const history = useQuery<
        Pagina<{
            id: number;
            tipo: string;
            created_at: string;
            usuario_id: number;
            ingreso_id: number | null;
            observaciones: string;
            penalidad: string | null;
        }>
    >({
        queryKey: ['llaves', 'historial', historiaLlave?.id ?? null, histPage],
        queryFn: async () =>
            (await api.get('/llaves/historial', { params: { llave_id: historiaLlave?.id, page: histPage } })).data.data,
        enabled: historiaLlave !== null,
    });

    const mutation = useMutation({
        mutationFn: async ({ url, payload }: { url: string; payload: unknown }) =>
            (await api.post('/llaves/' + url, payload)).data.data,
        onSuccess: async (data, vars) => {
            if (vars.url === 'catalogo' && (vars.payload as { vista_previa?: boolean }).vista_previa) {
                setPreview(data.codigos);
                return;
            }
            if (vars.url === 'config') setDraft(null);
            if (vars.url === 'catalogo') {
                setCodigo('');
                setPreview([]);
            }
            if (vars.url === 'estado') {
                setLlaveEdit(null);
                setMotivoEstado('');
            }
            await qc.invalidateQueries({ queryKey: ['llaves'] });
            toast.success('Cambios guardados');
        },
        onError: (e) => toast.error(mensajeLlaves(e)),
    });

    const range = () => ({ desde, hasta, ceros, prefijo });

    if (q.isLoading) {
        return (
            <Card>
                <div className="flex items-center justify-center gap-3 py-10" role="status">
                    <Spinner size="md" />
                    <span className="text-sm font-medium text-sauna-ink-secondary">Cargando control de llaves…</span>
                </div>
            </Card>
        );
    }

    if (!c) {
        return (
            <Card>
                <div className="flex flex-wrap items-center justify-between gap-3 py-4" role="alert">
                    <div className="flex items-center gap-2 text-sm text-sauna-danger">
                        <AlertCircle className="size-4 shrink-0" />
                        <span>No se pudo consultar la configuración de llaves.</span>
                    </div>
                    <Button type="button" variant="secondary" size="sm" onClick={() => q.refetch()}>
                        Reintentar
                    </Button>
                </div>
            </Card>
        );
    }

    const abrirModalEstado = (l: Llave) => {
        setLlaveEdit(l);
        setNuevoEstado(l.estado_operativo === 'PERDIDA' ? 'ACTIVA' : l.estado_operativo);
        setMotivoEstado('');
    };

    return (
        <div className="space-y-5">
            {/* 1. Configuración general de modalidad y penalidad */}
            <Card>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-sauna-border pb-4">
                    <div className="flex items-center gap-3">
                        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sauna-green-soft text-sauna-green">
                            <KeyRound className="size-5" />
                        </span>
                        <div>
                            <h2 className="text-base font-bold text-sauna-ink sm:text-lg">
                                Control de llaves y candados
                            </h2>
                            <p className="text-xs text-sauna-ink-secondary">
                                Elige cómo se entregan y devuelven las llaves en recepción.
                            </p>
                        </div>
                    </div>

                    <Button
                        type="button"
                        disabled={!draft || mutation.isPending}
                        onClick={() => mutation.mutate({ url: 'config', payload: c })}
                    >
                        {mutation.isPending ? 'Guardando…' : 'Guardar control de llaves'}
                    </Button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                    <button
                        type="button"
                        onClick={() => setDraft({ ...c, modalidad: 'CANTIDAD' })}
                        className={
                            'flex cursor-pointer items-start gap-3 rounded-card border p-4 text-left transition-colors ' +
                            (c.modalidad === 'CANTIDAD'
                                ? 'border-sauna-green bg-sauna-green-soft/60 ring-1 ring-sauna-green/30'
                                : 'border-sauna-border bg-sauna-control/50 hover:bg-sauna-control')
                        }
                    >
                        <span
                            className={
                                'mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg ' +
                                (c.modalidad === 'CANTIDAD'
                                    ? 'bg-sauna-green text-sauna-on-accent'
                                    : 'bg-sauna-surface text-sauna-ink-muted')
                            }
                        >
                            <Layers className="size-4" />
                        </span>
                        <div className="min-w-0">
                            <p className="text-sm font-bold text-sauna-ink">Por cantidad de candados</p>
                            <p className="mt-0.5 text-xs text-sauna-ink-secondary">
                                Solo registra cuántas llaves se entregan por ingreso, sin código individual.
                            </p>
                        </div>
                    </button>

                    <button
                        type="button"
                        onClick={() => setDraft({ ...c, modalidad: 'NUMERACION' })}
                        className={
                            'flex cursor-pointer items-start gap-3 rounded-card border p-4 text-left transition-colors ' +
                            (c.modalidad === 'NUMERACION'
                                ? 'border-sauna-green bg-sauna-green-soft/60 ring-1 ring-sauna-green/30'
                                : 'border-sauna-border bg-sauna-control/50 hover:bg-sauna-control')
                        }
                    >
                        <span
                            className={
                                'mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg ' +
                                (c.modalidad === 'NUMERACION'
                                    ? 'bg-sauna-green text-sauna-on-accent'
                                    : 'bg-sauna-surface text-sauna-ink-muted')
                            }
                        >
                            <Hash className="size-4" />
                        </span>
                        <div className="min-w-0">
                            <p className="text-sm font-bold text-sauna-ink">Por número de llave</p>
                            <p className="mt-0.5 text-xs text-sauna-ink-secondary">
                                Control individual por código (ej. A-01), disponibilidad en tiempo real e historial.
                            </p>
                        </div>
                    </button>
                </div>

                <p className="mt-3 text-xs text-sauna-ink-muted">
                    Para cambiar de modalidad, cierra las cuentas abiertas y resuelve las devoluciones pendientes. Los
                    ingresos antiguos conservan su historial.
                </p>

                <div className="mt-4 flex flex-col gap-3 rounded-card border border-sauna-border bg-sauna-control/50 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-sauna-ink">
                        <input
                            type="checkbox"
                            className="size-4 accent-sauna-green"
                            checked={!!c.penalidad_activa}
                            onChange={(e) => setDraft({ ...c, penalidad_activa: e.target.checked })}
                        />
                        <span>Aplicar penalidad por pérdida de llave</span>
                    </label>

                    {!!c.penalidad_activa && (
                        <div className="w-full sm:w-52">
                            <Input
                                id="penalidad-llave"
                                label="Penalidad por llave (S/)"
                                type="number"
                                min="0.01"
                                step="0.01"
                                value={c.penalidad_importe || ''}
                                onChange={(e) => setDraft({ ...c, penalidad_importe: e.target.value })}
                            />
                        </div>
                    )}
                </div>
            </Card>

            {/* 2. Administración del catálogo (solo en NUMERACION) */}
            {q.data?.modalidad === 'NUMERACION' && (
                <>
                    <div className="grid gap-5 lg:grid-cols-2">
                        {/* Registro individual */}
                        <Card>
                            <div className="mb-3 flex items-center gap-2">
                                <Plus className="size-4 text-sauna-green" />
                                <h3 className="text-sm font-bold text-sauna-ink sm:text-base">
                                    Registrar llave individual
                                </h3>
                            </div>
                            <p className="mb-4 text-xs text-sauna-ink-secondary">
                                Agrega una llave puntual con su código físico (ej. A-01, C-12).
                            </p>
                            <div className="flex flex-wrap items-end gap-2.5">
                                <div className="min-w-40 flex-1">
                                    <Input
                                        id="codigo-nueva-llave"
                                        label="Código de llave"
                                        value={codigo}
                                        maxLength={32}
                                        onChange={(e) => setCodigo(e.target.value)}
                                        placeholder="Ej. A-01"
                                    />
                                </div>
                                <Button
                                    type="button"
                                    disabled={mutation.isPending || !codigo.trim()}
                                    onClick={() => mutation.mutate({ url: 'catalogo', payload: { codigo } })}
                                >
                                    Registrar llave
                                </Button>
                            </div>
                        </Card>

                        {/* Generador por rango */}
                        <Card>
                            <div className="mb-3 flex items-center gap-2">
                                <SlidersHorizontal className="size-4 text-sauna-green" />
                                <h3 className="text-sm font-bold text-sauna-ink sm:text-base">
                                    Generar llaves por rango
                                </h3>
                            </div>
                            <p className="mb-4 text-xs text-sauna-ink-secondary">
                                Crea hasta 500 llaves consecutivas de una sola vez. Si algún código ya existe, no se
                                crea ninguno.
                            </p>

                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                <Input
                                    id="prefijo-llaves"
                                    label="Prefijo"
                                    placeholder="A-"
                                    value={prefijo}
                                    onChange={(e) => {
                                        setPrefijo(e.target.value);
                                        setPreview([]);
                                    }}
                                />
                                <Input
                                    id="desde-llaves"
                                    label="Desde"
                                    type="number"
                                    min="0"
                                    value={desde}
                                    onChange={(e) => {
                                        setDesde(Number(e.target.value));
                                        setPreview([]);
                                    }}
                                />
                                <Input
                                    id="hasta-llaves"
                                    label="Hasta"
                                    type="number"
                                    min="0"
                                    value={hasta}
                                    onChange={(e) => {
                                        setHasta(Number(e.target.value));
                                        setPreview([]);
                                    }}
                                />
                                <Input
                                    id="ceros-llaves"
                                    label="Dígitos"
                                    type="number"
                                    min="1"
                                    max="8"
                                    value={ceros}
                                    onChange={(e) => {
                                        setCeros(Number(e.target.value));
                                        setPreview([]);
                                    }}
                                />
                            </div>

                            <div className="mt-4 flex flex-wrap items-center gap-2.5">
                                <Button
                                    type="button"
                                    variant="secondary"
                                    size="sm"
                                    disabled={mutation.isPending}
                                    onClick={() =>
                                        mutation.mutate({ url: 'catalogo', payload: { ...range(), vista_previa: true } })
                                    }
                                >
                                    Ver códigos antes de crear
                                </Button>
                                {preview.length > 0 && (
                                    <Button
                                        type="button"
                                        size="sm"
                                        disabled={mutation.isPending}
                                        onClick={() => mutation.mutate({ url: 'catalogo', payload: range() })}
                                    >
                                        Crear {preview.length} llaves
                                    </Button>
                                )}
                            </div>

                            {preview.length > 0 && (
                                <div className="mt-3 max-h-28 overflow-auto rounded-control border border-sauna-border bg-sauna-control p-2.5">
                                    <div className="flex flex-wrap gap-1.5">
                                        {preview.map((cod) => (
                                            <span
                                                key={cod}
                                                className="mono rounded-md border border-sauna-border bg-sauna-surface px-2 py-0.5 text-xs font-semibold text-sauna-ink"
                                            >
                                                {cod}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </Card>
                    </div>

                    {/* Catálogo y acciones por llave */}
                    <Card>
                        <div className="mb-4 flex flex-col gap-3 border-b border-sauna-border pb-4 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <h3 className="text-base font-bold text-sauna-ink">
                                    Catálogo de llaves{' '}
                                    {catalogo.data?.total !== undefined && (
                                        <span className="text-sm font-semibold text-sauna-ink-muted cifras">
                                            ({catalogo.data.total})
                                        </span>
                                    )}
                                </h3>
                                <p className="text-xs text-sauna-ink-secondary">
                                    Consulta el estado actual de cada llave, revisa su historial o cámbiala a
                                    mantenimiento/desactivada.
                                </p>
                            </div>

                            <div className="w-full sm:w-64">
                                <Input
                                    id="buscar-catalogo-llaves"
                                    aria-label="Buscar código"
                                    placeholder="Buscar código…"
                                    icon={<Search className="size-4" />}
                                    value={buscar}
                                    onChange={(e) => {
                                        setBuscar(e.target.value);
                                        setPage(1);
                                    }}
                                />
                            </div>
                        </div>

                        {catalogo.isError && (
                            <p role="alert" className="mb-3 rounded-control bg-sauna-danger-soft p-3 text-sm text-sauna-danger">
                                No se pudo cargar el catálogo de llaves.
                            </p>
                        )}

                        {catalogo.isLoading ? (
                            <div className="flex items-center justify-center py-8">
                                <Spinner size="md" />
                            </div>
                        ) : !catalogo.data?.data.length ? (
                            <div className="rounded-control border border-dashed border-sauna-border py-10 text-center">
                                <p className="text-sm font-semibold text-sauna-ink">No hay llaves registradas</p>
                                <p className="mt-1 text-xs text-sauna-ink-muted">
                                    {buscar
                                        ? 'No se encontraron códigos con ese criterio.'
                                        : 'Registra una llave individual o genera un rango arriba para empezar.'}
                                </p>
                            </div>
                        ) : (
                            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                                {catalogo.data.data.map((l) => {
                                    const ocupada = l.disponibilidad === 'OCUPADA';
                                    return (
                                        <div
                                            key={l.id}
                                            className="flex flex-col justify-between gap-3 rounded-card border border-sauna-border bg-sauna-control/40 p-3.5 transition-colors hover:border-sauna-green/40"
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <strong className="mono text-base font-bold text-sauna-ink">
                                                        {l.codigo}
                                                    </strong>
                                                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                                        <Badge variant={varianteEstado(l.estado_operativo)} dots>
                                                            {textoEstado(l.estado_operativo)}
                                                        </Badge>
                                                        <Badge variant={ocupada ? 'warning' : 'neutral'}>
                                                            {ocupada ? 'Ocupada' : 'Disponible'}
                                                        </Badge>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-2 border-t border-sauna-border/70 pt-2.5">
                                                <Button
                                                    type="button"
                                                    variant="secondary"
                                                    size="sm"
                                                    icon={<History className="size-3.5" />}
                                                    onClick={() => {
                                                        setHistoriaLlave(l);
                                                        setHistPage(1);
                                                    }}
                                                >
                                                    Historial
                                                </Button>

                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    disabled={mutation.isPending || ocupada}
                                                    title={
                                                        ocupada
                                                            ? 'No se puede cambiar el estado mientras la llave esté ocupada'
                                                            : `Cambiar estado de ${l.codigo}`
                                                    }
                                                    icon={<Wrench className="size-3.5" />}
                                                    onClick={() => abrirModalEstado(l)}
                                                >
                                                    {ocupada ? 'En uso' : 'Cambiar estado'}
                                                </Button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {/* Paginación */}
                        {(catalogo.data?.last_page || 1) > 1 && (
                            <div className="mt-4 flex items-center justify-between border-t border-sauna-border pt-4">
                                <Button
                                    type="button"
                                    variant="secondary"
                                    size="sm"
                                    disabled={page === 1}
                                    onClick={() => setPage((p) => p - 1)}
                                    icon={<ChevronLeft className="size-4" />}
                                >
                                    Anterior
                                </Button>
                                <span className="text-xs font-semibold text-sauna-ink-secondary cifras">
                                    Página {page} de {catalogo.data?.last_page || 1}
                                </span>
                                <Button
                                    type="button"
                                    variant="secondary"
                                    size="sm"
                                    disabled={page >= (catalogo.data?.last_page || 1)}
                                    onClick={() => setPage((p) => p + 1)}
                                    suffix={<ChevronRight className="size-4" />}
                                >
                                    Siguiente
                                </Button>
                            </div>
                        )}
                    </Card>

                    {/* Permisos especiales: ahora viven en Personal -> Editar */}
                    <Card>
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-start gap-3">
                                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-300">
                                    <ShieldCheck className="size-5" />
                                </span>
                                <div>
                                    <h3 className="text-sm font-bold text-sauna-ink sm:text-base">
                                        Permisos especiales de trabajadores
                                    </h3>
                                    <p className="mt-0.5 text-xs text-sauna-ink-secondary">
                                        Ahora se configuran directamente desde <strong>Personal → Editar → Roles y Permisos</strong> para tenerlos a mano junto a los roles de cada trabajador.
                                    </p>
                                </div>
                            </div>
                            <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                className="shrink-0"
                                suffix={<ArrowRight className="size-4" />}
                                onClick={() => navigate('/admin/personal')}
                            >
                                Ir a Personal
                            </Button>
                        </div>
                    </Card>
                </>
            )}

            {/* Modal para cambiar estado de llave (con motivo claro en el mismo diálogo) */}
            {llaveEdit && (
                <Modal
                    isOpen={!!llaveEdit}
                    onClose={() => setLlaveEdit(null)}
                    title={`Cambiar estado · Llave ${llaveEdit.codigo}`}
                    size="md"
                >
                    <div className="space-y-4">
                        <div className="flex items-center justify-between rounded-control border border-sauna-border bg-sauna-control p-3">
                            <span className="text-xs font-semibold text-sauna-ink-secondary">Estado actual</span>
                            <Badge variant={varianteEstado(llaveEdit.estado_operativo)} dots>
                                {textoEstado(llaveEdit.estado_operativo)}
                            </Badge>
                        </div>

                        <label className="block space-y-1.5 text-sm font-semibold text-sauna-ink-secondary">
                            <span>Nuevo estado</span>
                            <select
                                aria-label={'Estado de ' + llaveEdit.codigo}
                                className="min-h-10 w-full rounded-[10px] border border-sauna-border-strong bg-sauna-control px-3 py-2 text-sm text-sauna-ink outline-none focus:border-sauna-green focus:ring-2 focus:ring-sauna-green/30"
                                value={nuevoEstado}
                                onChange={(e) => setNuevoEstado(e.target.value)}
                            >
                                <option value="ACTIVA">Activa / recuperada</option>
                                <option value="MANTENIMIENTO">Mantenimiento</option>
                                <option value="DESACTIVADA">Desactivada</option>
                            </select>
                        </label>

                        <Input
                            id="nota-estado-llave"
                            label="Motivo u observaciones *"
                            placeholder="Ej. Cambio de chapa, llave doblada, recuperada en vestuario..."
                            value={motivoEstado}
                            onChange={(e) => setMotivoEstado(e.target.value)}
                            maxLength={2000}
                        />

                        <div className="flex flex-col-reverse gap-2 border-t border-sauna-border pt-4 sm:flex-row sm:justify-end">
                            <Button type="button" variant="secondary" onClick={() => setLlaveEdit(null)}>
                                Cancelar
                            </Button>
                            <Button
                                type="button"
                                disabled={mutation.isPending || !motivoEstado.trim()}
                                icon={<CheckCircle2 className="size-4" />}
                                onClick={() =>
                                    mutation.mutate({
                                        url: 'estado',
                                        payload: {
                                            llave_id: llaveEdit.id,
                                            estado_operativo: nuevoEstado,
                                            observaciones: motivoEstado.trim(),
                                        },
                                    })
                                }
                            >
                                Confirmar cambio
                            </Button>
                        </div>
                    </div>
                </Modal>
            )}

            {/* Modal historial de llave */}
            {historiaLlave && (
                <Modal
                    isOpen={!!historiaLlave}
                    onClose={() => setHistoriaLlave(null)}
                    title={`Historial · Llave ${historiaLlave.codigo}`}
                    size="lg"
                >
                    <div className="space-y-4">
                        {history.isLoading ? (
                            <div className="flex justify-center py-8">
                                <Spinner size="md" />
                            </div>
                        ) : history.isError ? (
                            <p role="alert" className="rounded-control bg-sauna-danger-soft p-3 text-sm text-sauna-danger">
                                No se pudo consultar el historial de esta llave.
                            </p>
                        ) : !history.data?.data.length ? (
                            <p className="py-6 text-center text-sm text-sauna-ink-muted">
                                Aún no hay movimientos registrados para esta llave.
                            </p>
                        ) : (
                            <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
                                {history.data.data.map((e) => (
                                    <div
                                        key={e.id}
                                        className="rounded-control border border-sauna-border bg-sauna-control/60 p-3 text-sm"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <strong className="font-bold text-sauna-ink">{e.tipo}</strong>
                                            <span className="text-xs text-sauna-ink-muted cifras">{e.created_at}</span>
                                        </div>
                                        <p className="mt-1 text-xs text-sauna-ink-secondary">
                                            Cuenta: {e.ingreso_id || '—'} · Trabajador #{e.usuario_id}
                                            {e.penalidad ? ` · Penalidad S/ ${e.penalidad}` : ''}
                                        </p>
                                        {e.observaciones && (
                                            <p className="mt-1 text-xs text-sauna-ink-muted">{e.observaciones}</p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sauna-border pt-4">
                            <div className="flex items-center gap-2">
                                <Button
                                    type="button"
                                    variant="secondary"
                                    size="sm"
                                    disabled={histPage === 1}
                                    onClick={() => setHistPage((p) => p - 1)}
                                >
                                    Anterior
                                </Button>
                                <span className="text-xs font-semibold text-sauna-ink-muted cifras">
                                    {histPage} / {history.data?.last_page || 1}
                                </span>
                                <Button
                                    type="button"
                                    variant="secondary"
                                    size="sm"
                                    disabled={histPage >= (history.data?.last_page || 1)}
                                    onClick={() => setHistPage((p) => p + 1)}
                                >
                                    Siguiente
                                </Button>
                            </div>
                            <Button type="button" variant="secondary" onClick={() => setHistoriaLlave(null)}>
                                Cerrar
                            </Button>
                        </div>
                    </div>
                </Modal>
            )}
        </div>
    );
}
