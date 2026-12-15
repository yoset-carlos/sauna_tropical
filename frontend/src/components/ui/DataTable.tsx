// frontend/src/components/ui/DataTable.tsx
import React, { useMemo, useState, type ReactNode } from 'react';
import { clsx } from 'clsx';
import { ChevronDown, ChevronsUpDown, ChevronUp } from 'lucide-react';
import { useIsTabletUp } from '../../hooks/useMediaQuery';

/**
 * Cómo se comporta la columna por debajo de `md`, donde la tabla se convierte
 * en una lista de tarjetas (una por fila):
 *
 *  - `title`   → encabezado destacado de la tarjeta (sin etiqueta).
 *  - `meta`    → se muestra junto al título, alineado a la derecha.
 *  - `actions` → va al pie de la tarjeta, ocupando todo el ancho.
 *  - `row`     → par etiqueta–valor en el cuerpo. Es el comportamiento por defecto.
 *  - `hidden`  → no se muestra en móvil (para columnas redundantes o decorativas).
 */
export type DataTableMobileRole = 'title' | 'meta' | 'actions' | 'row' | 'hidden';

export interface DataTableColumn<T> {
    key: string;
    /** Cabecera de la tabla. También se usa como etiqueta en la tarjeta móvil. */
    header: ReactNode;
    cell: (row: T, index: number) => ReactNode;
    align?: 'left' | 'center' | 'right';
    mobile?: DataTableMobileRole;
    /** Clases extra para la celda (`td`) en la vista de tabla. */
    cellClassName?: string;
    /** Clases extra para la cabecera (`th`). */
    headerClassName?: string;
    /**
     * Valor por el que ordena esta columna. Declararlo la vuelve ordenable.
     *
     * Va aparte de `cell` porque `cell` devuelve JSX -«S/ 1.234,50» dentro de un
     * `<span>`- y de ahi no sale un valor comparable. Aqui se devuelve el dato
     * crudo: el numero, la fecha en ISO o el texto.
     *
     * `null` y `undefined` van SIEMPRE al final, suba o baje el orden: una fila
     * sin dato no es «la mas pequena», es una fila sin dato.
     */
    ordenar?: (row: T) => string | number | null | undefined;
}

interface DataTableProps<T> {
    columns: DataTableColumn<T>[];
    rows: T[] | undefined;
    rowKey: (row: T, index: number) => string | number;
    /** Contenido a mostrar cuando no hay filas. */
    empty?: ReactNode;
    /**
     * Ancho mínimo de la tabla en escritorio. Sin él, `w-full` encoge la tabla
     * al contenedor y `overflow-x-auto` nunca llega a activarse.
     */
    minWidth?: string;
    /** Clases de la fila `<tr>` del `thead`. */
    theadRowClassName?: string;
    /** Clases del `<tbody>`. */
    tbodyClassName?: string;
    /** Clases de cada `<tr>` del cuerpo. */
    rowClassName?: string | ((row: T, index: number) => string);
    /** Clases de cada tarjeta en la vista móvil. */
    cardClassName?: string;
    /**
     * Clases base de cada `<th>`. Se sobreescriben por tabla para conservar
     * exactamente el aspecto que ya tenía en escritorio.
     */
    headerCellClassName?: string;
    /** Clases base de cada `<td>`. */
    bodyCellClassName?: string;
    /**
     * Fila de totales. En la tabla se renderiza como `<tfoot>` (las celdas
     * las aporta quien llama); en móvil, como un bloque al final de la lista.
     */
    footer?: { tableRow: ReactNode; card: ReactNode; className?: string };
    onRowClick?: (row: T, index: number) => void;
    /**
     * Filas por página. **Opcional y desactivado por defecto**: sin él la tabla
     * pinta todas las filas, que es como se comportan las demás pantallas.
     *
     * Solo lo usa Productos, con 277 filas. Ojo si lo activas en una tabla con
     * `footer`: los totales los calcula quien llama sobre el conjunto completo,
     * así que seguirán refiriéndose a todas las filas, no a la página visible.
     */
    pageSize?: number;
}

const alignToTextClass = {
    left: 'text-left',
    center: 'text-center',
    right: 'text-right',
} as const;

/**
 * Números de página a mostrar: siempre la primera y la última, y una ventana
 * alrededor de la actual. `null` es un hueco (…). Con seis páginas o menos
 * salen todas.
 */
function paginasVisibles(actual: number, total: number): (number | null)[] {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

    const cerca = [actual - 1, actual, actual + 1].filter((p) => p > 1 && p < total);
    const paginas = [1, ...cerca, total];

    return paginas.flatMap((p, i) => {
        const anterior = paginas[i - 1];
        return anterior !== undefined && p - anterior > 1 ? [null, p] : [p];
    });
}

function BotonPagina({
    children,
    activa = false,
    ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { activa?: boolean }) {
    return (
        <button
            type="button"
            {...props}
            className={clsx(
                'min-w-10 h-10 px-2.5 rounded-control text-sm font-semibold transition-colors duration-150',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green',
                'disabled:opacity-30 disabled:cursor-not-allowed',
                activa
                    ? 'bg-sauna-green-soft text-sauna-brand-strong'
                    : 'bg-sauna-surface text-sauna-ink-secondary border border-sauna-border hover:bg-sauna-control disabled:hover:bg-sauna-surface'
            )}
        >
            {children}
        </button>
    );
}

const DEFAULT_THEAD_ROW = 'bg-sauna-control text-sauna-ink-muted border-sauna-border border-b';
const DEFAULT_TBODY = 'divide-y divide-sauna-border';
const DEFAULT_ROW = 'hover:bg-sauna-green-soft transition-colors duration-150 group';
const DEFAULT_HEADER_CELL = 'px-3 py-2.5 lg:px-4 font-semibold whitespace-nowrap text-xs';
const DEFAULT_BODY_CELL = 'px-3 py-3 lg:px-4';

export function DataTable<T>({
    columns,
    rows,
    rowKey,
    empty,
    minWidth = '720px',
    theadRowClassName = DEFAULT_THEAD_ROW,
    tbodyClassName = DEFAULT_TBODY,
    rowClassName = DEFAULT_ROW,
    cardClassName,
    headerCellClassName = DEFAULT_HEADER_CELL,
    bodyCellClassName = DEFAULT_BODY_CELL,
    footer,
    onRowClick,
    pageSize,
}: DataTableProps<T>) {
    const sinOrdenar = useMemo(() => rows ?? [], [rows]);

    const [orden, setOrden] = useState<{ key: string; asc: boolean } | null>(null);

    const data = useMemo(() => {
        if (!orden) return sinOrdenar;
        const col = columns.find((c) => c.key === orden.key);
        if (!col?.ordenar) return sinOrdenar;

        const extraer = col.ordenar;
        // Copia: ordenar la prop en su sitio mutaria la caché de React Query.
        return [...sinOrdenar].sort((a, b) => {
            const va = extraer(a);
            const vb = extraer(b);

            // Los huecos, al final en los dos sentidos.
            const aVacio = va === null || va === undefined || va === '';
            const bVacio = vb === null || vb === undefined || vb === '';
            if (aVacio && bVacio) return 0;
            if (aVacio) return 1;
            if (bVacio) return -1;

            let cmp: number;
            if (typeof va === 'number' && typeof vb === 'number') {
                cmp = va - vb;
            } else {
                // `numeric` para que «B001-9» quede antes que «B001-10», y
                // `es` para que la ene y los acentos caigan donde toca.
                cmp = String(va).localeCompare(String(vb), 'es', { numeric: true });
            }
            return orden.asc ? cmp : -cmp;
        });
    }, [sinOrdenar, orden, columns]);

    const [pagina, setPagina] = useState(1);

    const alternarOrden = (key: string) => {
        setOrden((previo) =>
            previo?.key === key
                ? (previo.asc ? { key, asc: false } : null)   // asc → desc → sin orden
                : { key, asc: true }
        );
        setPagina(1);
    };

    const totalPaginas = pageSize ? Math.max(1, Math.ceil(data.length / pageSize)) : 1;

    // Al filtrar cambia el número de filas y la página en la que estabas puede
    // haber dejado de existir. Volver a la primera es lo esperable al buscar.
    const [previous, setPrevious] = useState({ pageSize, length: data.length });
    if (previous.pageSize !== pageSize || previous.length !== data.length) {
        setPrevious({ pageSize, length: data.length });
        setPagina(1);
    }

    const paginaValida = Math.min(pagina, totalPaginas);
    const desde = pageSize ? (paginaValida - 1) * pageSize : 0;
    const visibles = pageSize ? data.slice(desde, desde + pageSize) : data;

    // Antes se construían las dos vistas y CSS ocultaba la que no tocaba
    // (`md:hidden` / `hidden md:block`). El navegador no pinta la oculta, pero
    // React sí la reconcilia entera en cada render. Con las 277 filas de
    // Productos eso eran 14.681 nodos invisibles, el 52 % de la página.
    const esTabla = useIsTabletUp();

    const resolveRowClass = (row: T, index: number) =>
        typeof rowClassName === 'function' ? rowClassName(row, index) : rowClassName;

    const emptyState = empty ?? (
        <p className="text-sm text-sauna-ink-muted">No hay registros para mostrar</p>
    );

    if (data.length === 0 && !footer) {
        return <div className="px-6 py-12 text-center text-sauna-ink-muted">{emptyState}</div>;
    }

    const titleCol = columns.find((c) => c.mobile === 'title');
    const metaCols = columns.filter((c) => c.mobile === 'meta');
    const actionCols = columns.filter((c) => c.mobile === 'actions');
    const bodyCols = columns.filter(
        (c) => c.mobile !== 'title' && c.mobile !== 'meta' && c.mobile !== 'actions' && c.mobile !== 'hidden'
    );

    return (
        <>
            {/* ───────── Móvil: una tarjeta por fila ───────── */}
            {!esTabla && (
            <div className="divide-y divide-sauna-border">
                {visibles.map((row, index) => (
                    <div
                        key={rowKey(row, index)}
                        onClick={onRowClick ? () => onRowClick(row, index) : undefined}
                        className={clsx(
                            'p-4 space-y-3',
                            onRowClick && 'cursor-pointer active:bg-sauna-green-soft',
                            cardClassName
                        )}
                    >
                        {(titleCol || metaCols.length > 0) && (
                            <div className="flex items-start justify-between gap-3">
                                {titleCol && (
                                    <div className="min-w-0 font-semibold text-sauna-ink">
                                        {titleCol.cell(row, index)}
                                    </div>
                                )}
                                {metaCols.length > 0 && (
                                    <div className="shrink-0 text-right space-y-1">
                                        {metaCols.map((col) => (
                                            <div key={col.key}>{col.cell(row, index)}</div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {bodyCols.length > 0 && (
                            <dl className="space-y-1.5">
                                {bodyCols.map((col) => (
                                    <div key={col.key} className="flex items-start justify-between gap-3">
                                        <dt className="shrink-0 text-xs font-semibold uppercase tracking-wide text-sauna-ink-muted pt-0.5">
                                            {col.header}
                                        </dt>
                                        <dd className="min-w-0 text-right text-sm text-sauna-ink-secondary">
                                            {col.cell(row, index)}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        )}

                        {actionCols.map((col) => (
                            <div key={col.key} className="pt-1">
                                {col.cell(row, index)}
                            </div>
                        ))}
                    </div>
                ))}

                {data.length === 0 && (
                    <div className="px-6 py-12 text-center text-sauna-ink-muted">{emptyState}</div>
                )}

                {footer && <div className={footer.className}>{footer.card}</div>}
            </div>
            )}

            {/* ───────── Tablet y escritorio: la tabla de siempre ───────── */}
            {esTabla && (
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse" style={{ minWidth }}>
                    <thead>
                        <tr className={theadRowClassName}>
                            {columns.map((col) => {
                                const activa = orden?.key === col.key;
                                return (
                                    <th
                                        key={col.key}
                                        aria-sort={
                                            !col.ordenar ? undefined
                                                : activa ? (orden!.asc ? 'ascending' : 'descending')
                                                    : 'none'
                                        }
                                        className={clsx(
                                            headerCellClassName,
                                            alignToTextClass[col.align ?? 'left'],
                                            col.headerClassName
                                        )}
                                    >
                                        {col.ordenar ? (
                                            <button
                                                type="button"
                                                onClick={() => alternarOrden(col.key)}
                                                className={clsx(
                                                    'inline-flex items-center gap-1 min-h-6 -my-1 py-1 rounded-control',
                                                    'transition-colors duration-150 hover:text-sauna-ink',
                                                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green',
                                                    activa && 'text-sauna-green'
                                                )}
                                            >
                                                {col.header}
                                                {/* El icono siempre ocupa sitio, tambien sin ordenar:
                                                    si apareciera al pulsar, la cabecera daria un salto. */}
                                                {!activa ? <ChevronsUpDown className="w-3 h-3 opacity-40" aria-hidden="true" />
                                                    : orden!.asc ? <ChevronUp className="w-3 h-3" aria-hidden="true" />
                                                        : <ChevronDown className="w-3 h-3" aria-hidden="true" />}
                                            </button>
                                        ) : col.header}
                                    </th>
                                );
                            })}
                        </tr>
                    </thead>
                    <tbody className={tbodyClassName}>
                        {visibles.map((row, index) => (
                            <tr
                                key={rowKey(row, index)}
                                onClick={onRowClick ? () => onRowClick(row, index) : undefined}
                                className={clsx(resolveRowClass(row, index), onRowClick && 'cursor-pointer')}
                            >
                                {columns.map((col) => (
                                    <td
                                        key={col.key}
                                        className={clsx(
                                            bodyCellClassName,
                                            alignToTextClass[col.align ?? 'left'],
                                            col.cellClassName
                                        )}
                                    >
                                        {col.cell(row, index)}
                                    </td>
                                ))}
                            </tr>
                        ))}
                        {data.length === 0 && (
                            <tr>
                                <td colSpan={columns.length} className="px-6 py-12 text-center text-sauna-ink-muted">
                                    {emptyState}
                                </td>
                            </tr>
                        )}
                    </tbody>
                    {footer && <tfoot className={footer.className}>{footer.tableRow}</tfoot>}
                </table>
            </div>
            )}

            {pageSize && totalPaginas > 1 && (
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 py-4 border-t border-sauna-border">
                    <p className="text-xs font-semibold uppercase tracking-wide text-sauna-ink-muted cifras">
                        {desde + 1}–{Math.min(desde + pageSize, data.length)} de {data.length}
                    </p>

                    <div className="flex items-center gap-1.5 self-center sm:self-auto">
                        <BotonPagina
                            onClick={() => setPagina(paginaValida - 1)}
                            disabled={paginaValida === 1}
                            aria-label="Página anterior"
                        >
                            ‹
                        </BotonPagina>

                        {paginasVisibles(paginaValida, totalPaginas).map((p, i) =>
                            p === null ? (
                                <span key={`hueco-${i}`} className="px-1 text-sauna-ink-muted">…</span>
                            ) : (
                                <BotonPagina
                                    key={p}
                                    onClick={() => setPagina(p)}
                                    activa={p === paginaValida}
                                    aria-label={`Página ${p}`}
                                    aria-current={p === paginaValida ? 'page' : undefined}
                                >
                                    {p}
                                </BotonPagina>
                            )
                        )}

                        <BotonPagina
                            onClick={() => setPagina(paginaValida + 1)}
                            disabled={paginaValida === totalPaginas}
                            aria-label="Página siguiente"
                        >
                            ›
                        </BotonPagina>
                    </div>
                </div>
            )}
        </>
    );
}
