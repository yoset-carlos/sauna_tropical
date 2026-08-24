// frontend/src/components/ayuda/contenidoAyuda.ts
import { normalizaRol } from '../layout/navegacion';

/**
 * Lo que el panel de ayuda cuenta de cada pantalla.
 *
 * **Si cambias un atajo de teclado en una pantalla, cámbialo también aquí.** Los
 * atajos de `pages/ingresos/NewIngresoPage.tsx` están transcritos a mano y nada
 * en el compilador los ata a su implementación. Una ayuda que miente es peor que
 * no tener ayuda: quien la lee deja de confiar en el resto.
 *
 * Los títulos salen del nombre del menú (`layout/navegacion.ts`), no del `<h1>`
 * de cada página: varias siguen sin refactorizar —Caja todavía se anuncia como
 * «Módulo de Caja»— y ese texto va a cambiar.
 *
 * El lenguaje es el del negocio, no el del modelo de datos: «Cuenta activa»,
 * «Comprobante», «Finalizar salida».
 */

export interface Atajo {
    /** Las teclas tal como se pintan, una por `<kbd>`. */
    teclas: string[];
    /** Qué hace, en presente. */
    que: string;
}

export interface AyudaPantalla {
    /** Ruta exacta; la resolución va de la más específica a la menos. */
    ruta: string;
    titulo: string;
    /** Una o dos frases: qué es esta pantalla y, si ayuda, qué NO es. */
    resumen: string;
    /** Lo que se hace aquí a diario, en orden. */
    pasos?: string[];
    atajos?: Atajo[];
    /**
     * Si está, esta variante solo la ven estos roles y gana sobre la entrada sin
     * `roles` de la misma ruta. Existe por Cocina, que en Cuentas activas ve una
     * pantalla distinta: la misma lista, pero sin un solo importe.
     */
    roles?: string[];
}

/** Los que valen en cualquier pantalla. Se pintan siempre al final. */
export const ATAJOS_GLOBALES: Atajo[] = [
    { teclas: ['Ctrl', 'K'], que: 'Buscar una pantalla, una acción o una cuenta abierta' },
    { teclas: ['Esc'], que: 'Cerrar el buscador, este panel o el diálogo que esté abierto' },
];

export const AYUDA: AyudaPantalla[] = [
    {
        ruta: '/dashboard',
        titulo: 'Inicio',
        resumen: 'El resumen del día: cuánta gente hay dentro, cuánto se ha cobrado y cómo está la caja. Es una foto para mirar, no una pantalla donde se registre nada.',
        pasos: [
            'Las cifras se actualizan solas; no hace falta recargar la página.',
            '«Personas dentro» cuenta las personas de las cuentas que siguen abiertas, no las del día entero.',
            '«Total caja» es lo acumulado del turno abierto. Con la caja cerrada no hay turno que acumular.',
            'Para hacer algo con una cuenta, entra por Cuentas activas: aquí solo se consulta.',
        ],
    },
    {
        ruta: '/ingresos/nuevo',
        titulo: 'Nueva entrada',
        resumen: 'Abre la cuenta de un cliente que acaba de llegar: cuántas personas y de qué tarifa, cuántas llaves se entregan, y si adelanta algo del pago.',
        pasos: [
            'Toca la tarjeta de una tarifa para sumar una persona. Nadie es adulto por defecto: hay que elegirlo.',
            'El DNI es opcional. Sin él la cuenta sale a nombre de «Cliente general», y se puede identificar más tarde.',
            'Las llaves entregadas se cuentan aquí y se devuelven al cobrar. De eso depende que la cuenta se pueda cerrar.',
            'Se pueden añadir productos ya, antes de que entren, o dejarlo para después desde Cuentas activas.',
            'Si no adelanta nada, la cuenta se cobra entera al salir.',
            'Al registrar, la pantalla te lleva a Cuentas activas con la cuenta ya abierta.',
        ],
        atajos: [
            { teclas: ['F2'], que: 'Ir a la búsqueda de productos' },
            { teclas: ['F3'], que: 'Ir al DNI del cliente y seleccionar lo escrito' },
            { teclas: ['F4'], que: 'Ir al número de llaves y seleccionar lo escrito' },
            { teclas: ['F8'], que: 'Abrir o cerrar el adelanto, ya relleno con el total' },
            { teclas: ['1', '…', '9'], que: 'Sumar una persona a la tarifa número N' },
            { teclas: ['Shift', '1-9'], que: 'Restar una persona de esa tarifa' },
            { teclas: ['Enter'], que: 'Registrar la entrada, si el cursor no está en un campo' },
            { teclas: ['↑', '↓'], que: 'Moverse por los resultados de producto; Enter lo añade' },
            { teclas: ['Esc'], que: 'Cerrar el adelanto o vaciar la búsqueda de productos' },
        ],
    },
    {
        ruta: '/ingresos/historial',
        titulo: 'Ventas y comprobantes',
        resumen: 'Las cuentas ya cerradas. Aquí se vuelve a imprimir un comprobante, se consulta su estado en SUNAT y se corrigen los errores de una venta cobrada.',
        pasos: [
            'El rango de fechas empieza en el mes en curso; cámbialo si buscas algo más antiguo.',
            'Cada venta muestra su comprobante y si la boleta electrónica llegó a SUNAT.',
            'Desde el detalle se vuelve a imprimir el ticket o la boleta, sin cobrar otra vez.',
            'Corregir una venta cerrada o anularla es cosa del administrador, y pide un motivo.',
        ],
    },
    {
        ruta: '/ingresos',
        titulo: 'Cuentas activas',
        resumen: 'Los clientes que están dentro ahora mismo. Desde aquí se les anota lo que consumen y se les cobra al salir.',
        pasos: [
            'Busca por nombre del cliente o por código de cuenta.',
            '«Consumo» anota productos, alquileres y servicios. Si el servicio lleva tiempo, su temporizador aparece en la tarjeta.',
            '«Personas» sube y también baja la cantidad de una tarifa, por si entraron o salieron acompañantes.',
            'El botón verde dice el importe real: es lo que aún se debe, con el adelanto ya descontado. Si la cuenta ya está pagada, dice «Cerrar».',
            'Al finalizar la salida se recogen las llaves, se elige el comprobante y se cobra.',
            'Un artículo que no vuelve se marca como perdido y suma su penalidad a la cuenta.',
        ],
    },
    {
        ruta: '/ingresos',
        roles: ['COCINA'],
        titulo: 'Cuentas activas',
        resumen: 'Las cuentas abiertas a las que puedes anotar consumos. Los importes no se muestran: el dinero lo lleva Recepción.',
        pasos: [
            'Busca la cuenta por el nombre del cliente o por su código.',
            '«Consumo» anota en esa cuenta lo que sale de cocina.',
            'Si el producto lleva tiempo de servicio, su temporizador aparece en la tarjeta en cuanto lo anotas.',
            'Lo que acabas de anotar se puede deshacer; lo antiguo lo corrige Recepción.',
        ],
    },
    {
        ruta: '/caja',
        titulo: 'Caja',
        resumen: 'El dinero del turno: con cuánto se abrió, qué entró y salió, y con cuánto se cierra.',
        pasos: [
            'Abre la caja al empezar el turno. Con la caja cerrada no se puede cobrar ni registrar movimientos.',
            '«Ingreso» y «Gasto» son movimientos manuales de efectivo. Lo que se cobra en una cuenta entra solo.',
            'El neto esperado es el efectivo que debería haber en el cajón, no el total vendido: Yape y tarjeta no pasan por ahí.',
            'Cerrar el turno pide contar el dinero. El conteo se guarda una sola vez; si hubo un error de verdad, un administrador lo libera con «Reabrir conteo».',
            '«Historial» abre los turnos anteriores y sus reportes para volver a imprimirlos.',
        ],
    },
    {
        ruta: '/productos',
        titulo: 'Productos',
        resumen: 'El inventario: qué hay, a cuánto se vende y cuánto queda. Lo que se anota aquí es lo que Cuentas activas ofrece al añadir un consumo.',
        pasos: [
            'Busca por nombre o por código; el filtro por categoría acota la lista.',
            '«Abastecer / Ajustar stock» corrige la cantidad disponible y deja constancia del motivo.',
            'Un producto por debajo de su mínimo se avisa en la campana del encabezado.',
            'Cambiar un precio afecta a las cuentas que se abran a partir de ese momento, no a las ya abiertas.',
        ],
    },
    {
        ruta: '/perdidas',
        titulo: 'Pérdidas',
        resumen: 'Lo que se rompe, vence o desaparece sin haberse vendido. Sale del inventario y queda registrado para que el arqueo cuadre.',
        pasos: [
            'Registrar una pérdida descuenta el stock y pide un motivo: vencimiento, rotura, lo que sea.',
            'No es lo mismo que un artículo perdido por un cliente: eso se marca en su cuenta y le suma una penalidad.',
        ],
    },
    {
        ruta: '/reportes',
        titulo: 'Reportes',
        resumen: 'Las cifras del negocio por rango de fechas: ventas por día, productos más vendidos y reparto por método de pago.',
        pasos: [
            'El rango arranca en el mes en curso. Cámbialo y los gráficos se recalculan a la vez.',
            'Los importes son de ventas ya cobradas; las cuentas abiertas todavía no cuentan.',
        ],
    },
    {
        ruta: '/admin/personal',
        titulo: 'Personal',
        resumen: 'Las personas que pueden entrar al sistema y con qué rol lo hacen.',
        pasos: [
            'El rol decide lo que cada quien ve y puede hacer: Recepción, Cocina, Gerente o Administrador.',
            'Quien ya no trabaja aquí se desactiva; no se borra, porque su nombre está en ventas y turnos pasados.',
        ],
    },
    {
        ruta: '/admin/configuracion',
        titulo: 'Configuración',
        resumen: 'Las tarifas de entrada y los datos del negocio que salen impresos en cada comprobante.',
        pasos: [
            'Cambiar una tarifa afecta a las entradas que se registren a partir de ese momento, nunca a las cuentas ya abiertas.',
            'El nombre, el RUC y la dirección de aquí son los que aparecen en el ticket y en la boleta electrónica: un error se propaga a todo lo que se imprima.',
        ],
    },
    {
        ruta: '/admin/facturacion',
        titulo: 'Facturación electrónica',
        resumen: 'La conexión con SUNAT: credenciales, serie de las boletas y estado de lo enviado.',
        pasos: [
            'Si SUNAT rechaza una boleta, el cobro interno sigue siendo válido: son dos cosas distintas.',
            'Lo que quede pendiente de enviar se reintenta desde Ventas y comprobantes, en el detalle de cada venta.',
        ],
    },
];

/**
 * La ayuda de una ruta, para un rol.
 *
 * Se queda con la coincidencia más larga —así `/ingresos/nuevo` gana a
 * `/ingresos` sin que haya que mantener una tabla de prioridades a mano— y
 * dentro de esa ruta prefiere la variante declarada para el rol.
 */
export function ayudaDe(pathname: string, rol?: string | null): AyudaPantalla | undefined {
    const r = normalizaRol(rol);

    const candidatas = AYUDA
        .filter((a) => pathname === a.ruta || pathname.startsWith(a.ruta + '/'))
        .sort((a, b) => b.ruta.length - a.ruta.length);

    const mejorRuta = candidatas[0]?.ruta;
    if (!mejorRuta) return undefined;

    const deEsaRuta = candidatas.filter((a) => a.ruta === mejorRuta);

    return deEsaRuta.find((a) => a.roles?.includes(r)) ?? deEsaRuta.find((a) => !a.roles);
}
