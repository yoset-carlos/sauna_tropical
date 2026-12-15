import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, KeyRound, Lock, Search, X } from 'lucide-react';
import { useCatalogoLlaves } from '../../hooks/useControlLlaves';
import { Button, Input, Spinner } from '../ui';

export function SelectorLlaves({
    value,
    onChange,
    focusId,
    personasCount,
}: {
    value: number[];
    onChange: (ids: number[]) => void;
    focusId?: string;
    personasCount?: number;
}) {
    const [texto, setTexto] = useState('');
    const [buscar, setBuscar] = useState('');
    const [page, setPage] = useState(1);
    const [names, setNames] = useState(new Map<number, string>());

    useEffect(() => {
        const timer = setTimeout(() => {
            setBuscar(texto);
            setPage(1);
        }, 200);
        return () => clearTimeout(timer);
    }, [texto]);

    const q = useCatalogoLlaves(true, buscar, page);

    const toggleLlave = (id: number, codigo: string, checked: boolean) => {
        setNames((prev) => new Map(prev).set(id, codigo));
        onChange(checked ? [...value, id] : value.filter((v) => v !== id));
    };

    const nombreDe = (id: number) =>
        names.get(id) || q.data?.data.find((l) => l.id === id)?.codigo || String(id);

    return (
        <fieldset className="min-w-0 space-y-3.5">
            <legend className="sr-only">Llaves numeradas</legend>

            {/* Buscador + leyenda cromática */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1 sm:max-w-xs">
                    <Input
                        id={focusId || 'buscar-llave'}
                        aria-label="Buscar código de llave"
                        placeholder="Filtrar casillero (05, A-01…) · F4"
                        value={texto}
                        onChange={(e) => setTexto(e.target.value)}
                        autoComplete="off"
                        icon={<Search className="size-4 text-sauna-ink-muted" />}
                    />
                    {texto && (
                        <button
                            type="button"
                            aria-label="Limpiar búsqueda de llaves"
                            onClick={() => setTexto('')}
                            className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-sauna-ink-muted hover:bg-sauna-surface hover:text-sauna-ink"
                        >
                            <X className="size-3.5" />
                        </button>
                    )}
                </div>

                {/* Leyenda clara de estados */}
                <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-sauna-ink-secondary">
                    <span className="inline-flex items-center gap-1.5">
                        <span className="size-2 rounded-full bg-emerald-500" /> Libre
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <span className="size-2 rounded-full bg-sky-400 ring-2 ring-sky-400/30" /> Elegida
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <span className="size-2 rounded-full bg-amber-500/80" /> En uso
                    </span>
                    {personasCount !== undefined && personasCount > 0 && (
                        <span className="rounded-full border border-sauna-border bg-sauna-control px-2.5 py-0.5 text-[11px] font-bold text-sauna-ink cifras">
                            {value.length} / {personasCount} {personasCount === 1 ? 'persona' : 'personas'}
                        </span>
                    )}
                </div>
            </div>

            {/* Estado vivo y chips removibles */}
            <div
                aria-live="polite"
                className={
                    'flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition-colors ' +
                    (value.length > 0
                        ? 'border-emerald-500/30 bg-emerald-500/8 text-emerald-800 dark:text-emerald-200'
                        : 'border-sauna-border bg-sauna-control/40 text-sauna-ink-secondary')
                }
            >
                <span className="font-semibold">
                    {value.length > 0
                        ? 'Seleccionadas: ' + value.map(nombreDe).join(', ')
                        : 'Sin llaves seleccionadas (opcional)'}
                </span>

                <AnimatePresence>
                    {value.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                            {value.map((id) => (
                                <motion.button
                                    key={id}
                                    type="button"
                                    layout
                                    initial={{ scale: 0.85, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    exit={{ scale: 0.85, opacity: 0 }}
                                    whileTap={{ scale: 0.92 }}
                                    onClick={() => onChange(value.filter((v) => v !== id))}
                                    className="mono inline-flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-600 px-2 py-0.5 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-emerald-500"
                                    title={`Quitar llave ${nombreDe(id)}`}
                                >
                                    <span>{nombreDe(id)}</span>
                                    <X className="size-3 opacity-85" />
                                </motion.button>
                            ))}
                        </div>
                    )}
                </AnimatePresence>
            </div>

            {/* Tablero táctil de casilleros */}
            {q.isLoading ? (
                <div className="flex items-center justify-center gap-2 py-8" role="status">
                    <Spinner size="md" />
                    <span className="text-xs font-medium text-sauna-ink-muted">Cargando llaves…</span>
                </div>
            ) : q.isError ? (
                <div
                    role="alert"
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sauna-danger/30 bg-sauna-danger-soft p-3 text-xs text-sauna-danger"
                >
                    <span>No se pudo consultar el catálogo de llaves.</span>
                    <Button type="button" variant="secondary" size="sm" onClick={() => q.refetch()}>
                        Reintentar
                    </Button>
                </div>
            ) : q.data?.total === 0 ? (
                <div className="rounded-xl border border-dashed border-sauna-border p-6 text-center text-xs text-sauna-ink-muted">
                    {buscar
                        ? `No hay llaves que coincidan con "${buscar}".`
                        : 'No hay llaves registradas en el catálogo.'}
                </div>
            ) : (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-6">
                    {q.data?.data.map((l) => {
                        const seleccionada = value.includes(l.id);
                        const disponible = l.disponibilidad === 'DISPONIBLE';
                        const bloqueada = !disponible && !seleccionada;

                        return (
                            <motion.label
                                key={l.id}
                                whileHover={bloqueada ? undefined : { y: -2 }}
                                whileTap={bloqueada ? undefined : { scale: 0.95 }}
                                className={
                                    'group relative flex min-h-[66px] select-none flex-col items-center justify-center gap-1 rounded-xl border p-2 text-center transition-all duration-150 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-sky-400 ' +
                                    (seleccionada
                                        ? 'cursor-pointer border-sky-400/80 bg-gradient-to-br from-emerald-500 via-teal-600 to-cyan-700 text-white shadow-md shadow-teal-600/25 ring-1 ring-sky-300/40'
                                        : disponible
                                          ? 'cursor-pointer border-sauna-border bg-sauna-control/45 text-sauna-ink hover:border-emerald-500/60 hover:bg-emerald-500/10'
                                          : 'cursor-not-allowed border-amber-500/20 bg-amber-500/[0.07] text-amber-700/75 opacity-60 dark:text-amber-300/75')
                                }
                            >
                                <input
                                    type="checkbox"
                                    className="peer sr-only"
                                    checked={seleccionada}
                                    disabled={bloqueada}
                                    onChange={(e) => toggleLlave(l.id, l.codigo, e.target.checked)}
                                />

                                {seleccionada ? (
                                    <span className="absolute top-1.5 right-1.5 flex size-4 items-center justify-center rounded-full bg-white text-teal-700 shadow-2xs">
                                        <Check className="size-2.5 stroke-[3]" />
                                    </span>
                                ) : !disponible ? (
                                    <Lock className="size-3.5 text-amber-500/80" />
                                ) : (
                                    <KeyRound className="size-3.5 text-emerald-600 transition-transform duration-150 group-hover:scale-110 dark:text-emerald-400" />
                                )}

                                <span className="mono text-sm font-black tracking-tight">{l.codigo}</span>

                                <span
                                    className={
                                        'text-[10px] font-bold uppercase tracking-wider ' +
                                        (seleccionada
                                            ? 'text-cyan-100'
                                            : disponible
                                              ? 'text-emerald-700/85 dark:text-emerald-400/90'
                                              : 'text-amber-700 dark:text-amber-300')
                                    }
                                >
                                    {seleccionada ? 'Elegida' : disponible ? 'Libre' : 'En uso'}
                                </span>
                            </motion.label>
                        );
                    })}
                </div>
            )}

            {/* Paginación */}
            {(q.data?.last_page || 1) > 1 && (
                <div className="flex items-center justify-between border-t border-sauna-border pt-3">
                    <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={page === 1}
                        onClick={() => setPage((p) => p - 1)}
                    >
                        Anterior
                    </Button>
                    <span className="text-xs font-semibold text-sauna-ink-secondary cifras">
                        Página {page} de {q.data?.last_page}
                    </span>
                    <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={page === (q.data?.last_page || 1)}
                        onClick={() => setPage((p) => p + 1)}
                    >
                        Siguiente
                    </Button>
                </div>
            )}
        </fieldset>
    );
}
