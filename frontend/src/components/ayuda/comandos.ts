// frontend/src/components/ayuda/comandos.ts
import {
    LogOut,
    Moon,
    LifeBuoy,
    Printer,
    UserPlus,
    Wallet,
    Users,
    type LucideIcon,
} from 'lucide-react';
import { destinosDe, normalizaRol } from '../layout/navegacion';

/**
 * Lo que el buscador de `Ctrl+K` puede ofrecer.
 *
 * Tres fuentes y ninguna más. Una paleta que devuelve de todo deja de ser
 * rápida, y la gracia de esto es llegar antes que el ratón.
 */

export type Seccion = 'Ir a' | 'Acciones' | 'Cuentas abiertas';

export interface Comando {
    id: string;
    etiqueta: string;
    /** Segunda línea: el código de una cuenta, el grupo de una pantalla. */
    detalle?: string;
    seccion: Seccion;
    icono: LucideIcon;
    /** Lo que la gente escribe y no coincide con la etiqueta. */
    alias?: string[];
    ejecutar: () => void;
}

/** Una cuenta abierta, tal como la devuelve `/ingresos/activos`. */
export interface CuentaAbierta {
    id: number;
    codigo?: string;
    cliente_nombre?: string;
}

export interface ContextoComandos {
    rol?: string | null;
    navegar: (ruta: string) => void;
    cerrarSesion: () => void;
    alternarTema: () => void;
    abrirAyuda: () => void;
    cuentas: CuentaAbierta[];
}

const RECEPCION = ['ADMINISTRADOR', 'RECEPCIONISTA', 'GERENTE'];

/**
 * Las acciones rápidas.
 *
 * Solo navegación y cosas sin estado. Abrir desde aquí el diálogo de cobro o el
 * de cierre de caja obligaría a subir el estado de esas pantallas a un contexto
 * global, y eso es demasiado precio por ahorrar un clic.
 */
function accionesDe(ctx: ContextoComandos): Comando[] {
    const rol = normalizaRol(ctx.rol);

    const acciones: (Comando & { roles?: string[] })[] = [
        {
            id: 'accion:entrada',
            etiqueta: 'Registrar una entrada nueva',
            seccion: 'Acciones',
            icono: UserPlus,
            alias: ['cliente', 'abrir cuenta', 'ingreso'],
            roles: RECEPCION,
            ejecutar: () => ctx.navegar('/ingresos/nuevo'),
        },
        {
            id: 'accion:cobrar',
            etiqueta: 'Cobrar y finalizar una salida',
            seccion: 'Acciones',
            icono: Users,
            alias: ['pagar', 'checkout', 'cerrar cuenta'],
            roles: RECEPCION,
            ejecutar: () => ctx.navegar('/ingresos'),
        },
        {
            id: 'accion:caja',
            etiqueta: 'Abrir o cerrar el turno de caja',
            seccion: 'Acciones',
            icono: Wallet,
            alias: ['arqueo', 'turno', 'conteo'],
            roles: RECEPCION,
            ejecutar: () => ctx.navegar('/caja'),
        },
        {
            id: 'accion:reimprimir',
            etiqueta: 'Volver a imprimir un comprobante',
            seccion: 'Acciones',
            icono: Printer,
            alias: ['ticket', 'boleta', 'sunat', 'reimprimir'],
            roles: RECEPCION,
            ejecutar: () => ctx.navegar('/ingresos/historial'),
        },
        {
            id: 'accion:tema',
            etiqueta: 'Cambiar entre tema claro y oscuro',
            seccion: 'Acciones',
            icono: Moon,
            alias: ['modo', 'noche', 'color'],
            ejecutar: ctx.alternarTema,
        },
        {
            id: 'accion:ayuda',
            etiqueta: 'Ayuda y soporte',
            seccion: 'Acciones',
            icono: LifeBuoy,
            alias: ['atajos', 'whatsapp', 'problema', 'myn'],
            ejecutar: ctx.abrirAyuda,
        },
        {
            id: 'accion:salir',
            etiqueta: 'Cerrar sesión',
            seccion: 'Acciones',
            icono: LogOut,
            alias: ['salir', 'logout'],
            ejecutar: ctx.cerrarSesion,
        },
    ];

    // `roles` sobra en el resultado, pero quitarlo obligaría a copiar el objeto
    // campo a campo para nada: `Comando` no prohíbe propiedades de más.
    return acciones.filter((a) => !a.roles || a.roles.includes(rol));
}

export function comandosDe(ctx: ContextoComandos): Comando[] {
    // Los destinos salen de `navegacion.ts` y no de una lista propia: es la
    // única fuente de la matriz de permisos del menú, y duplicarla dejaría el
    // buscador descuadrado en cuanto alguien añada una pantalla.
    const destinos: Comando[] = destinosDe(ctx.rol).map((d) => ({
        id: `ir:${d.path}`,
        etiqueta: d.label,
        detalle: d.grupo,
        seccion: 'Ir a',
        icono: d.icon,
        alias: ALIAS_DE_RUTA[d.path],
        ejecutar: () => ctx.navegar(d.path),
    }));

    const cuentas: Comando[] = ctx.cuentas.map((c) => ({
        id: `cuenta:${c.id}`,
        etiqueta: c.cliente_nombre || 'Cliente general',
        detalle: c.codigo,
        seccion: 'Cuentas abiertas',
        icono: Users,
        alias: c.codigo ? [c.codigo] : undefined,
        // No hay ruta de detalle: el detalle de una cuenta es un diálogo dentro
        // de la lista. Llevar a la lista es lo más lejos que se puede llegar
        // siendo honesto.
        ejecutar: () => ctx.navegar('/ingresos'),
    }));

    return [...destinos, ...accionesDe(ctx), ...cuentas];
}

/** Lo que la gente escribe cuando busca una pantalla por lo que hace en ella. */
const ALIAS_DE_RUTA: Record<string, string[]> = {
    '/dashboard': ['resumen', 'panel', 'hoy'],
    '/ingresos/nuevo': ['entrada', 'cliente', 'abrir'],
    '/ingresos': ['dentro', 'cobrar', 'consumo', 'activas'],
    '/caja': ['arqueo', 'turno', 'efectivo', 'dinero'],
    '/ingresos/historial': ['historial', 'boleta', 'ticket', 'reimprimir', 'sunat', 'anular'],
    '/productos': ['stock', 'inventario', 'precio', 'almacen'],
    '/perdidas': ['merma', 'rotura', 'vencido'],
    '/reportes': ['graficos', 'estadisticas', 'ventas'],
    '/admin/personal': ['usuarios', 'empleados', 'roles'],
    '/admin/configuracion': ['tarifas', 'precios', 'empresa', 'ruc'],
    '/admin/facturacion': ['sunat', 'boleta electronica', 'credenciales'],
};

/** Sin tildes y en minúsculas: nadie escribe «Pérdidas» con acento al buscar. */
export function normalizar(texto: string): string {
    return texto.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
}

const ORDEN_SECCION: Record<Seccion, number> = {
    'Ir a': 0,
    Acciones: 1,
    'Cuentas abiertas': 2,
};

const TOPE_POR_SECCION = 6;
const TOPE_TOTAL = 12;

/**
 * Filtra y ordena.
 *
 * Sin librería de coincidencia difusa: con una decena de pantallas, siete
 * acciones y unas pocas cuentas abiertas, comparar cadenas ya normalizadas es
 * instantáneo y, sobre todo, se puede depurar leyendo. Un algoritmo listo aquí
 * solo añadiría resultados sorprendentes.
 *
 * Entra lo que contiene **todos** los términos escritos. Se ordena por lo cerca
 * que está la coincidencia del principio de la etiqueta, y a igualdad, por el
 * orden natural de las secciones.
 */
export function filtrarComandos(comandos: Comando[], consulta: string): Comando[] {
    const terminos = normalizar(consulta).split(/\s+/).filter(Boolean);

    const puntuados = comandos
        .map((comando) => {
            const etiqueta = normalizar(comando.etiqueta);
            const cesto = [etiqueta, normalizar(comando.detalle ?? ''), ...(comando.alias ?? []).map(normalizar)].join(' ');

            if (!terminos.every((t) => cesto.includes(t))) return null;

            const primero = terminos[0] ?? '';
            const rango = !primero || etiqueta.startsWith(primero)
                ? 0
                : etiqueta.split(' ').some((palabra) => palabra.startsWith(primero))
                    ? 1
                    : 2;

            return { comando, rango };
        })
        .filter((x): x is { comando: Comando; rango: number } => x !== null)
        .sort((a, b) => a.rango - b.rango || ORDEN_SECCION[a.comando.seccion] - ORDEN_SECCION[b.comando.seccion]);

    const porSeccion = new Map<Seccion, number>();
    const resultado: Comando[] = [];

    for (const { comando } of puntuados) {
        if (resultado.length >= TOPE_TOTAL) break;

        const usados = porSeccion.get(comando.seccion) ?? 0;
        if (usados >= TOPE_POR_SECCION) continue;

        porSeccion.set(comando.seccion, usados + 1);
        resultado.push(comando);
    }

    // Agrupadas para pintarlas con su rótulo, conservando el orden de relevancia
    // dentro de cada grupo.
    return [...resultado].sort(
        (a, b) => ORDEN_SECCION[a.seccion] - ORDEN_SECCION[b.seccion] || resultado.indexOf(a) - resultado.indexOf(b)
    );
}
