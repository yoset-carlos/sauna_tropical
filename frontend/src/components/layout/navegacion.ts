// frontend/src/components/layout/navegacion.ts
import {
    Home,
    UserPlus,
    Users,
    Wallet,
    Receipt,
    Package,
    PackageX,
    BarChart3,
    UserCog,
    Settings,
    ReceiptText,
    type LucideIcon,
} from 'lucide-react';

/**
 * Los destinos de la aplicación, en un solo sitio.
 *
 * Antes vivían duplicados y descuadrados: `Sidebar` listaba siete entradas y
 * filtraba a Cocina con una lista literal de rutas; `MobileNav` listaba otras
 * cuatro y no filtraba nada, así que desde el móvil Cocina llegaba a Caja. Con
 * una sola fuente, añadir un destino o cambiar quién lo ve es un cambio en un
 * fichero, y las tres superficies —barra lateral, drawer y barra inferior—
 * quedan obligadas a coincidir.
 *
 * Esto **no es seguridad**: es lo que el usuario ve. Quien escriba la URL a mano
 * choca con `SoloRoles` en `Router.tsx`, y quien llame a la API choca con
 * `RequiereRol` en el servidor, que es la barrera que cuenta.
 */

/** Grupos del documento de arquitectura de información. */
export type GrupoNav = 'Operación' | 'Gestión' | 'Administración';

export interface DestinoNav {
    label: string;
    path: string;
    icon: LucideIcon;
    grupo: GrupoNav;
    /** Roles que lo ven. */
    roles: string[];
    /**
     * Candidato a la barra inferior del móvil. El documento advierte de no
     * duplicar todo el menú entre drawer y barra inferior: abajo va lo
     * frecuente, el resto se busca en el drawer. `destinosMovil()` recorta
     * además a los cuatro primeros del rol.
     */
    enMovil?: boolean;
    /**
     * Etiqueta corta para la barra inferior. A 390 px cada destino dispone de
     * unos 90 px: «Cuentas activas» se cortaría a media palabra.
     */
    labelMovil?: string;
}

const RECEPCION = ['ADMINISTRADOR', 'RECEPCIONISTA', 'GERENTE'];
const ADMIN = ['ADMINISTRADOR'];
const TODOS = ['ADMINISTRADOR', 'RECEPCIONISTA', 'GERENTE', 'COCINA'];

/**
 * Reservas no está aquí a propósito.
 *
 * La ficha del módulo 13 pide ocultarlo de la navegación **sin eliminar** la
 * ruta, el componente ni la tabla: no tiene uso real hoy, pero reactivarlo es
 * una decisión de negocio pendiente. `/reservas` sigue registrada y protegida
 * en `Router.tsx`; simplemente ya no se llega desde ningún menú.
 */
export const DESTINOS: DestinoNav[] = [
    // ── Operación ──
    { label: 'Inicio', path: '/dashboard', icon: Home, grupo: 'Operación', roles: RECEPCION, enMovil: true },
    { label: 'Nueva entrada', path: '/ingresos/nuevo', icon: UserPlus, grupo: 'Operación', roles: RECEPCION, enMovil: true, labelMovil: 'Entrada' },
    { label: 'Cuentas activas', path: '/ingresos', icon: Users, grupo: 'Operación', roles: TODOS, enMovil: true, labelMovil: 'Cuentas' },
    { label: 'Caja', path: '/caja', icon: Wallet, grupo: 'Operación', roles: RECEPCION, enMovil: true },

    // ── Gestión ──
    // La ruta sigue siendo `/ingresos/historial`; el nombre que ve el usuario ya
    // no. «Historial / Reajuste» describía dos módulos técnicos; «Ventas y
    // comprobantes» describe lo que la persona va a hacer allí. Renombrar la
    // ruta es cosa del módulo 08.
    { label: 'Ventas y comprobantes', path: '/ingresos/historial', icon: Receipt, grupo: 'Gestión', roles: RECEPCION },
    { label: 'Productos', path: '/productos', icon: Package, grupo: 'Gestión', roles: TODOS, enMovil: true },
    { label: 'Pérdidas', path: '/perdidas', icon: PackageX, grupo: 'Gestión', roles: ['ADMINISTRADOR', 'RECEPCIONISTA'] },
    { label: 'Reportes', path: '/reportes', icon: BarChart3, grupo: 'Gestión', roles: RECEPCION },

    // ── Administración ──
    { label: 'Personal', path: '/admin/personal', icon: UserCog, grupo: 'Administración', roles: ADMIN },
    { label: 'Configuración', path: '/admin/configuracion', icon: Settings, grupo: 'Administración', roles: ADMIN },
    { label: 'Facturación electrónica', path: '/admin/facturacion', icon: ReceiptText, grupo: 'Administración', roles: ADMIN },
];

export const ORDEN_GRUPOS: GrupoNav[] = ['Operación', 'Gestión', 'Administración'];

/**
 * Normaliza el nombre del rol tal y como llega del token o del store.
 *
 * `ADMIN` se traduce a `ADMINISTRADOR` por la misma razón que lo contempla
 * `useEsAdmin()`: el nombre del rol no ha sido estable en este sistema y en la
 * base de datos hoy figura como `ADMINISTRADOR`. Sin esta traducción, un token
 * viejo dejaría a su dueño sin el grupo de Administración.
 */
export function normalizaRol(nombre: string | null | undefined): string {
    const r = (nombre ?? '').toUpperCase();
    return r === 'ADMIN' ? 'ADMINISTRADOR' : r;
}

export function esCocina(rol: string | null | undefined): boolean {
    return normalizaRol(rol) === 'COCINA';
}

/** Los destinos que este rol puede ver, en el orden declarado arriba. */
export function destinosDe(rol: string | null | undefined): DestinoNav[] {
    const r = normalizaRol(rol);
    return DESTINOS.filter((d) => d.roles.includes(r));
}

/** Los destinos de este rol agrupados, sin grupos vacíos. */
export function gruposDe(rol: string | null | undefined): { grupo: GrupoNav; destinos: DestinoNav[] }[] {
    const visibles = destinosDe(rol);

    return ORDEN_GRUPOS
        .map((grupo) => ({ grupo, destinos: visibles.filter((d) => d.grupo === grupo) }))
        .filter(({ destinos }) => destinos.length > 0);
}

/** Cuántos destinos caben legibles en la barra inferior a 390 px. */
const MAX_MOVIL = 4;

/**
 * Los destinos de la barra inferior del móvil para este rol.
 *
 * Se recorta a `MAX_MOVIL` en el orden declarado arriba —los de Operación
 * primero—, así que lo que cae fuera es siempre lo menos frecuente y sigue
 * estando en el drawer.
 */
export function destinosMovil(rol: string | null | undefined): DestinoNav[] {
    return destinosDe(rol).filter((d) => d.enMovil).slice(0, MAX_MOVIL);
}

/**
 * Dónde aterriza cada rol al entrar.
 *
 * Cocina no tiene nada que hacer en un resumen financiero: su trabajo empieza
 * en la lista de cuentas a las que añadir consumos.
 */
export function inicioDe(rol: string | null | undefined): string {
    return esCocina(rol) ? '/ingresos' : '/dashboard';
}
