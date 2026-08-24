// frontend/src/pages/admin/FacturacionPage.tsx
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
    AlertTriangle,
    Activity,
    Building2,
    CheckCircle2,
    KeyRound,
    Plug,
    ReceiptText,
    Save,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Badge, Button, Card, Input, Modal, Select, Spinner } from '../../components/ui';
import api from '../../api/axios.config';
import { PRESENTACION_SUNAT, grupoSunat } from '../../components/boletas/estadoSunat';
import type { GrupoSunat } from '../../components/boletas/estadoSunat';

/**
 * El apartado de facturación electrónica.
 *
 * Existe para que poner unas credenciales nuevas sea una tarea de
 * administración y no un despliegue por SSH, y sobre todo para poder ver
 * **contra qué emisor se está emitiendo** antes de encender nada: hoy el tenant
 * configurado es de pruebas y sus comprobantes no tienen validez fiscal, cosa
 * que hasta ahora no decía ninguna pantalla.
 *
 * El API Secret nunca llega aquí. El backend devuelve `tiene_secreto` y ya; el
 * campo se deja vacío salvo que se quiera cambiar.
 */

interface Origenes {
    url: string;
    api_key: string;
    api_secret: string;
    serie: string;
    formato_pdf: string;
    habilitado: string;
}

interface ConfigFacturacion {
    url: string;
    api_key: string;
    serie: string;
    formato_pdf: string;
    habilitado: boolean;
    timeout: number;
    timeout_pdf: number;
    tiene_secreto: boolean;
    secreto_ilegible: boolean;
    origen: Origenes;
    ultima_prueba: { fecha: string; ruc: string; razon_social: string; entorno: string } | null;
    ruc_empresa: string;
}

interface Prueba {
    ok: boolean;
    mensaje: string;
    ruc?: string;
    razon_social?: string;
    entorno?: string;
    plan?: string;
    avisos: string[];
}

interface Diagnostico {
    habilitada: boolean;
    cola: Record<string, number>;
    sunat: { disponible?: boolean; circuit?: string; fallas?: number; entorno?: string } | null;
    /* Lo aplana `FacturacionConfigController::normalizarPlan()`: la API no
       devuelve la forma que documenta. */
    plan: {
        plan: string;
        documentos_usados: number;
        limite_mensual: number | null;
        ilimitado: boolean;
        resetea_en: string | null;
    } | null;
}

/** El sobre de error del backend, tal y como lo arma `App\Support\Legacy`. */
function mensajeDeError(e: unknown, porDefecto: string): string {
    if (typeof e === 'object' && e !== null && 'response' in e) {
        const r = e as { response?: { data?: { error?: { message?: string } } } };
        return r.response?.data?.error?.message ?? porDefecto;
    }
    return porDefecto;
}

const FORMATOS = [
    { value: 'ticket-80', label: 'Ticket 80 mm (la impresora del sauna)' },
    { value: 'ticket-58', label: 'Ticket 58 mm' },
    { value: 'a4', label: 'A4' },
    { value: 'a5', label: 'A5' },
];

export default function FacturacionPage() {
    const queryClient = useQueryClient();

    /*
     * `null` significa «no lo he tocado, usa lo que dice el servidor».
     *
     * Es lo que evita el efecto que sembraba el formulario cuando llegaba la
     * consulta: sin él no hay parpadeo, ni renders en cascada, y volver a
     * `null` después de guardar deja mandar otra vez a la respuesta fresca.
     */
    const [url, setUrl] = useState<string | null>(null);
    const [serie, setSerie] = useState<string | null>(null);
    const [formato, setFormato] = useState<string | null>(null);
    const [habilitado, setHabilitado] = useState<boolean | null>(null);

    // Estas dos siempre empiezan vacías: la key llega enmascarada y el secreto
    // no llega en absoluto.
    const [apiKey, setApiKey] = useState('');
    const [secreto, setSecreto] = useState('');
    const [cambiarSecreto, setCambiarSecreto] = useState(false);

    /*
     * La última prueba de ESTA sesión. El interruptor no se puede encender sin
     * ella. El backend vuelve a comprobarlo por su cuenta —esto es comodidad,
     * no seguridad—, pero evita que alguien descubra que no puede encender
     * después de haber rellenado todo.
     */
    const [prueba, setPrueba] = useState<Prueba | null>(null);
    const [avisosPorConfirmar, setAvisosPorConfirmar] = useState<string[] | null>(null);

    const { data: config, isLoading } = useQuery<ConfigFacturacion>({
        queryKey: ['facturacion-config'],
        queryFn: async () => (await api.get('/facturacion/config')).data.data,
    });

    const { data: diagnostico } = useQuery<Diagnostico>({
        queryKey: ['facturacion-diagnostico'],
        queryFn: async () => (await api.get('/facturacion/diagnostico')).data.data,
        retry: false,
    });

    const probar = useMutation<Prueba>({
        mutationFn: async () => (await api.post('/facturacion/probar', cuerpoCredenciales())).data.data,
        onSuccess: (res) => {
            setPrueba(res);
            if (res.ok) {
                toast.success('Conexión correcta');
            } else {
                toast.error(res.mensaje);
            }
        },
        onError: (e) => toast.error(mensajeDeError(e, 'No se pudo probar la conexión')),
    });

    const guardar = useMutation({
        mutationFn: (confirmar: boolean) => api.post('/facturacion/config', { ...cuerpoCompleto(), confirmar }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['facturacion-config'] });
            queryClient.invalidateQueries({ queryKey: ['facturacion-diagnostico'] });
            // El modal de cobro pregunta por su cuenta si el módulo está activo.
            queryClient.invalidateQueries({ queryKey: ['facturacion'] });

            // Se devuelve el mando al servidor: lo que responda ahora es la verdad.
            setUrl(null);
            setSerie(null);
            setFormato(null);
            setHabilitado(null);
            setApiKey('');
            setSecreto('');
            setCambiarSecreto(false);
            setAvisosPorConfirmar(null);
            toast.success('Configuración guardada');
        },
        onError: (e) => {
            const mensaje = mensajeDeError(e, 'No se pudo guardar');

            // 409: la conexión funciona pero hay avisos. El backend los devuelve
            // en el mensaje; el diálogo los repite antes de insistir.
            if (typeof e === 'object' && e !== null && 'response' in e
                && (e as { response?: { status?: number } }).response?.status === 409) {
                setAvisosPorConfirmar(prueba?.avisos?.length ? prueba.avisos : [mensaje]);
                return;
            }

            toast.error(mensaje);
        },
    });

    // Lo que se enseña: lo tocado, o lo que hay en uso.
    const urlV = url ?? config?.url ?? '';
    const serieV = serie ?? config?.serie ?? '';
    const formatoV = formato ?? config?.formato_pdf ?? 'ticket-80';
    const habilitadoV = habilitado ?? config?.habilitado ?? false;

    /** Solo lo que el administrador ha escrito de verdad. */
    function cuerpoCredenciales() {
        const cuerpo: Record<string, string> = {};
        if (url !== null && url !== config?.url) cuerpo.url = url;
        if (apiKey.trim()) cuerpo.api_key = apiKey.trim();
        if (secreto.trim()) cuerpo.api_secret = secreto.trim();
        return cuerpo;
    }

    function cuerpoCompleto() {
        return {
            ...cuerpoCredenciales(),
            url: urlV,
            serie: serieV,
            formato_pdf: formatoV,
            habilitado: habilitadoV,
        };
    }

    if (isLoading) return <div className="flex h-96 items-center justify-center"><Spinner size="lg" /></div>;

    const emisor = prueba?.ok ? prueba : config?.ultima_prueba ?? null;
    const entorno = emisor && 'entorno' in emisor ? emisor.entorno : undefined;
    const rucEmisor = emisor && 'ruc' in emisor ? emisor.ruc : undefined;
    const rucDistinto = !!rucEmisor && !!config?.ruc_empresa && rucEmisor !== config.ruc_empresa;

    // Encender exige una prueba correcta de esta sesión. Apagar, no: parar
    // siempre puede hacerse.
    const puedeEncender = prueba?.ok === true;

    return (
        <div className="space-y-8 animate-in fade-in duration-500 max-w-4xl mx-auto">
            <div>
                <h1 className="text-2xl md:text-3xl font-extrabold text-sauna-ink tracking-tight">Facturación electrónica</h1>
                <p className="text-sauna-ink-secondary font-medium">
                    Conexión con la API que firma las boletas y las manda a SUNAT
                </p>
            </div>

            {/* ── 1. Conexión ─────────────────────────────────────────────── */}
            <Card className="p-0 overflow-hidden">
                <Cabecera icono={<Plug className="w-5 h-5 text-sauna-green" />} titulo="Conexión con la API" />

                <div className="p-6 space-y-5">
                    <Campo etiqueta="Base URL" origen={config?.origen.url}>
                        <Input
                            value={urlV}
                            onChange={(e) => { setUrl(e.target.value); setPrueba(null); }}
                            placeholder="https://api.ejemplo.com/api/v1"
                            className="font-mono text-sm"
                        />
                    </Campo>

                    <Campo etiqueta="API Key" origen={config?.origen.api_key}>
                        <Input
                            value={apiKey}
                            onChange={(e) => { setApiKey(e.target.value); setPrueba(null); }}
                            placeholder={config?.api_key || 'Sin configurar'}
                            className="font-mono text-sm"
                        />
                        <p className="text-[11px] text-sauna-ink-muted mt-1">
                            Déjalo vacío para conservar la que está en uso.
                        </p>
                    </Campo>

                    <Campo etiqueta="API Secret" origen={config?.origen.api_secret}>
                        {cambiarSecreto ? (
                            <Input
                                type="password"
                                value={secreto}
                                onChange={(e) => { setSecreto(e.target.value); setPrueba(null); }}
                                placeholder="Pega aquí el secreto"
                                className="font-mono text-sm"
                                autoFocus
                            />
                        ) : (
                            <div className="flex items-center gap-3">
                                <span className="flex-1 px-3 py-2 rounded-control border border-sauna-border bg-sauna-control text-sauna-ink-secondary text-sm">
                                    {config?.tiene_secreto ? '•••••••••••••••• guardado' : 'Sin configurar'}
                                </span>
                                <Button variant="outline" size="sm" onClick={() => setCambiarSecreto(true)}>
                                    Cambiar
                                </Button>
                            </div>
                        )}
                        <p className="flex gap-1.5 text-[11px] text-sauna-ink-muted mt-1 leading-snug">
                            <KeyRound className="w-3.5 h-3.5 shrink-0 mt-px" />
                            <span>
                                La API solo enseña el secreto <strong>una vez</strong>, al crear o regenerar las
                                credenciales. Aquí tampoco se muestra: si lo pierdes, hay que regenerarlo y el
                                anterior queda inválido.
                            </span>
                        </p>
                    </Campo>

                    {config?.secreto_ilegible && (
                        <p className="flex gap-2 text-sm text-sauna-danger">
                            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                            <span>
                                Hay un secreto guardado pero no se puede descifrar (la <code>APP_KEY</code> del
                                servidor ha cambiado). Vuelve a introducirlo.
                            </span>
                        </p>
                    )}

                    <div className="pt-2">
                        <Button
                            variant="secondary"
                            icon={<Plug className="w-4 h-4" />}
                            onClick={() => probar.mutate()}
                            isLoading={probar.isPending}
                        >
                            Probar conexión
                        </Button>
                    </div>

                    {prueba && !prueba.ok && (
                        <p className="flex gap-2 text-sm text-sauna-danger">
                            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                            <span>{prueba.mensaje}</span>
                        </p>
                    )}
                </div>
            </Card>

            {/* ── 2. Emisor ───────────────────────────────────────────────── */}
            <Card className="p-0 overflow-hidden">
                <Cabecera icono={<Building2 className="w-5 h-5 text-sauna-green" />} titulo="Emisor" />

                <div className="p-6 space-y-3">
                    {!emisor ? (
                        <p className="text-sm text-sauna-ink-secondary">
                            Prueba la conexión para ver a nombre de quién se emiten las boletas.
                        </p>
                    ) : (
                        <>
                            <div className="flex flex-wrap items-center gap-3">
                                <span className="font-mono font-bold text-sauna-ink">{rucEmisor}</span>
                                <span className="text-sauna-ink-secondary">{emisor.razon_social}</span>
                                <Badge variant={entorno === 'production' ? 'success' : 'warning'} dots>
                                    {entorno === 'production' ? 'Producción' : `Entorno ${entorno}`}
                                </Badge>
                            </div>

                            {entorno !== 'production' && (
                                <p className="flex gap-2 text-sm text-sauna-warning">
                                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                                    <span>
                                        Los comprobantes que emita este emisor <strong>no tienen validez fiscal</strong>.
                                        Sirven para probar.
                                    </span>
                                </p>
                            )}

                            {rucDistinto && (
                                <p className="flex gap-2 text-sm text-sauna-danger">
                                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                                    <span>
                                        Este RUC no es el de la empresa (<span className="font-mono">{config?.ruc_empresa}</span>),
                                        que es el que imprime el ticket. Las boletas saldrían a nombre de otro.
                                    </span>
                                </p>
                            )}

                            {prueba?.ok && prueba.avisos.length === 0 && (
                                <p className="flex gap-2 text-sm text-sauna-green">
                                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                                    <span>Todo correcto: es el emisor de la empresa y está en producción.</span>
                                </p>
                            )}

                            {!prueba && config?.ultima_prueba && (
                                <p className="text-[11px] text-sauna-ink-muted">
                                    Última comprobación: {config.ultima_prueba.fecha}
                                </p>
                            )}
                        </>
                    )}
                </div>
            </Card>

            {/* ── 3. Emisión ──────────────────────────────────────────────── */}
            <Card className="p-0 overflow-hidden">
                <Cabecera icono={<ReceiptText className="w-5 h-5 text-sauna-green" />} titulo="Emisión" />

                <div className="p-6 space-y-5">
                    <label className="flex items-start gap-3 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={habilitadoV}
                            disabled={!habilitadoV && !puedeEncender}
                            onChange={(e) => setHabilitado(e.target.checked)}
                            className="mt-1 w-4 h-4 accent-sauna-green disabled:opacity-40"
                        />
                        <span>
                            <span className="font-bold text-sauna-ink block">Emitir boletas electrónicas al cobrar</span>
                            <span className="text-[12px] text-sauna-ink-secondary">
                                {habilitadoV || puedeEncender
                                    ? 'Con esto apagado, el cobro funciona igual pero no se manda nada a SUNAT.'
                                    : 'Prueba la conexión antes de poder activarlo.'}
                            </span>
                        </span>
                    </label>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <Campo etiqueta="Serie" origen={config?.origen.serie}>
                            <Input
                                value={serieV}
                                onChange={(e) => setSerie(e.target.value.toUpperCase())}
                                placeholder="B001"
                                className="font-mono text-sm"
                            />
                            <p className="text-[11px] text-sauna-ink-muted mt-1">
                                Una boleta lleva serie «B» y tres dígitos. Es la serie <em>de la API</em>, con su
                                propio correlativo: no tiene que ver con el número interno del ticket.
                            </p>
                        </Campo>

                        <Campo etiqueta="Formato del PDF" origen={config?.origen.formato_pdf}>
                            <Select
                                value={formatoV}
                                onChange={(e) => setFormato(e.target.value)}
                                options={FORMATOS}
                            />
                        </Campo>
                    </div>

                    <div className="pt-2">
                        <Button
                            icon={<Save className="w-4 h-4" />}
                            onClick={() => guardar.mutate(false)}
                            isLoading={guardar.isPending}
                        >
                            Guardar cambios
                        </Button>
                    </div>
                </div>
            </Card>

            {/* ── 4. Cómo va ──────────────────────────────────────────────── */}
            <Card className="p-0 overflow-hidden">
                <Cabecera icono={<Activity className="w-5 h-5 text-sauna-green" />} titulo="Cómo va" />

                <div className="p-6 space-y-6">
                    <div>
                        <h4 className="text-xs font-bold text-sauna-ink-secondary uppercase tracking-wider mb-3">
                            Boletas de este sistema
                        </h4>
                        {!diagnostico || Object.keys(diagnostico.cola).length === 0 ? (
                            <p className="text-sm text-sauna-ink-secondary">Todavía no hay comprobantes.</p>
                        ) : (
                            <div className="flex flex-wrap gap-2">
                                {Object.entries(diagnostico.cola)
                                    .filter(([estado]) => estado !== 'sin_estado')
                                    .map(([estado, total]) => {
                                        const p = PRESENTACION_SUNAT[estado] ?? { variant: 'neutral' as const, texto: estado };
                                        const grupo: GrupoSunat = grupoSunat(estado);

                                        return (
                                            <Link
                                                key={estado}
                                                to={`/ingresos/historial?sunat=${grupo}`}
                                                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-sauna-border hover:bg-sauna-control transition-colors"
                                            >
                                                <Badge variant={p.variant} dots>{p.texto}</Badge>
                                                <span className="font-mono font-bold text-sauna-ink">{total}</span>
                                            </Link>
                                        );
                                    })}
                            </div>
                        )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <h4 className="text-xs font-bold text-sauna-ink-secondary uppercase tracking-wider mb-2">
                                SUNAT
                            </h4>
                            {!diagnostico?.sunat ? (
                                <p className="text-sm text-sauna-ink-secondary">Sin datos de la API.</p>
                            ) : (
                                <div className="space-y-1">
                                    <Badge variant={diagnostico.sunat.disponible ? 'success' : 'error'} dots>
                                        {diagnostico.sunat.disponible ? 'Disponible' : 'No disponible'}
                                    </Badge>
                                    <p className="text-[11px] text-sauna-ink-muted">
                                        Circuito {diagnostico.sunat.circuit} · {diagnostico.sunat.fallas ?? 0} fallos
                                    </p>
                                </div>
                            )}
                        </div>

                        <div>
                            <h4 className="text-xs font-bold text-sauna-ink-secondary uppercase tracking-wider mb-2">
                                Plan
                            </h4>
                            {!diagnostico?.plan ? (
                                <p className="text-sm text-sauna-ink-secondary">Sin datos de la API.</p>
                            ) : (
                                <div className="space-y-1">
                                    <p className="font-bold text-sauna-ink">
                                        {diagnostico.plan.documentos_usados}
                                        <span className="text-sauna-ink-secondary font-medium">
                                            {diagnostico.plan.ilimitado || diagnostico.plan.limite_mensual === null
                                                ? ' comprobantes este mes'
                                                : ` de ${diagnostico.plan.limite_mensual} este mes`}
                                        </span>
                                    </p>
                                    {diagnostico.plan.plan && (
                                        <p className="text-[11px] text-sauna-ink-muted uppercase">
                                            Plan {diagnostico.plan.plan}
                                            {diagnostico.plan.resetea_en && ` · se renueva el ${diagnostico.plan.resetea_en}`}
                                        </p>
                                    )}
                                    {/* Un plan agotado responde 429 y el emisor NO lo reintenta:
                                        ese día las boletas fallarían sin explicación en ninguna
                                        otra pantalla. */}
                                    {!diagnostico.plan.ilimitado
                                        && diagnostico.plan.limite_mensual !== null
                                        && diagnostico.plan.documentos_usados >= diagnostico.plan.limite_mensual * 0.9 && (
                                        <p className="flex gap-1.5 text-[11px] text-sauna-warning leading-snug">
                                            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-px" />
                                            <span>Queda poco cupo. Agotado, la API deja de aceptar comprobantes.</span>
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </Card>

            {/* Confirmar el encendido cuando el emisor no es el esperado. */}
            <Modal
                isOpen={avisosPorConfirmar !== null}
                onClose={() => setAvisosPorConfirmar(null)}
                title="Confirma antes de activar"
            >
                <div className="space-y-4">
                    <p className="text-sm text-sauna-ink-secondary">
                        La conexión funciona, pero hay cosas que conviene mirar dos veces antes de empezar a
                        emitir comprobantes:
                    </p>
                    <ul className="space-y-2">
                        {(avisosPorConfirmar ?? []).map((aviso) => (
                            <li key={aviso} className="flex gap-2 text-sm text-sauna-danger">
                                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                                <span>{aviso}</span>
                            </li>
                        ))}
                    </ul>
                    <p className="text-[12px] text-sauna-ink-muted">
                        Un comprobante emitido ante SUNAT no se borra: para revertirlo hace falta una nota de
                        crédito o un resumen de anulación.
                    </p>
                    <div className="flex justify-end gap-3 pt-2">
                        <Button variant="secondary" onClick={() => setAvisosPorConfirmar(null)}>
                            Cancelar
                        </Button>
                        <Button
                            variant="danger"
                            onClick={() => guardar.mutate(true)}
                            isLoading={guardar.isPending}
                        >
                            Activar de todos modos
                        </Button>
                    </div>
                </div>
            </Modal>
        </div>
    );
}

function Cabecera({ icono, titulo }: { icono: React.ReactNode; titulo: string }) {
    return (
        <div className="px-6 py-4 bg-sauna-control border-b border-sauna-border flex items-center gap-3">
            <div className="p-2 bg-sauna-surface rounded-lg shadow-sm border border-sauna-border">{icono}</div>
            <h3 className="font-bold text-sauna-ink-secondary tracking-wide">{titulo}</h3>
        </div>
    );
}

/**
 * Un campo con su etiqueta y de dónde sale el valor.
 *
 * El origen importa: sin él, quien ve una URL en pantalla no sabe si es la que
 * guardó o la que sigue viniendo del `.env` del servidor, y son cosas distintas
 * el día que algo no cuadra.
 */
function Campo({ etiqueta, origen, children }: { etiqueta: string; origen?: string; children: React.ReactNode }) {
    return (
        <div>
            <div className="flex items-center gap-2 mb-1 ml-1">
                <label className="text-xs font-bold text-sauna-ink-secondary uppercase tracking-wider">
                    {etiqueta}
                </label>
                {origen === 'env' && (
                    <span className="text-[10px] font-bold text-sauna-ink-muted uppercase" title="Viene del .env del servidor, no de aquí">
                        del .env
                    </span>
                )}
            </div>
            {children}
        </div>
    );
}
