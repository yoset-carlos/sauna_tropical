// frontend/src/components/ayuda/diagnostico.ts

/**
 * El mensaje que se le manda a soporte.
 *
 * La idea es que nadie tenga que escribir «no funciona» y esperar a que le
 * pregunten quién es, dónde estaba y a qué hora. Todo eso ya va dentro, y la
 * persona solo añade su frase al final.
 */

/**
 * El teléfono de soporte, en el formato que exige `wa.me`: prefijo de país
 * pegado (51 es Perú) y ni un `+` ni un espacio. Con cualquiera de los dos,
 * WhatsApp abre el chat en blanco sin decir por qué.
 */
export const TELEFONO_SOPORTE = '51932501425';

/** El mismo número, para leerlo en pantalla. */
export const TELEFONO_SOPORTE_LEGIBLE = '+51 932 501 425';

export interface DatosDiagnostico {
    nombre?: string;
    usuario?: string;
    rol?: string;
    /** El nombre de la pantalla tal como lo ve la persona. */
    pantalla: string;
    ruta: string;
    /** Estado de la conexión, ya resumido. Ver `EstadoSistema`. */
    conexion: string;
    /** Estado de la caja, o `undefined` si este rol no la maneja. */
    caja?: string;
}

/**
 * Navegador y versión, sin librerías.
 *
 * El orden de la alternancia importa y no es intercambiable: Edge y Opera
 * incluyen «Chrome» en su cadena de agente, y Chrome incluye «Safari». Se
 * comprueban de más específico a más genérico.
 */
export function detectarNavegador(): string {
    const ua = navigator.userAgent;

    const marcas: [RegExp, string][] = [
        [/Edg\/(\d+)/, 'Edge'],
        [/OPR\/(\d+)/, 'Opera'],
        [/Firefox\/(\d+)/, 'Firefox'],
        [/Chrome\/(\d+)/, 'Chrome'],
        [/Version\/(\d+).*Safari/, 'Safari'],
    ];

    for (const [patron, nombre] of marcas) {
        const encontrado = patron.exec(ua);
        if (encontrado) return `${nombre} ${encontrado[1]}`;
    }

    return 'Navegador desconocido';
}

/** El sistema operativo, con la API moderna cuando existe. */
export function detectarSistema(): string {
    const conDatos = navigator as Navigator & { userAgentData?: { platform?: string } };
    const plataforma = conDatos.userAgentData?.platform || navigator.platform;
    return plataforma || 'sistema desconocido';
}

/**
 * La fecha y la hora de Lima, no las del equipo.
 *
 * `timeZone` va explícito a propósito: media operación corre en tabletas con la
 * zona horaria mal puesta, y un soporte que lee una hora inventada busca en el
 * tramo equivocado del registro.
 */
export function horaDeLima(): string {
    return new Intl.DateTimeFormat('es-PE', {
        timeZone: 'America/Lima',
        dateStyle: 'short',
        timeStyle: 'short',
    }).format(new Date());
}

/**
 * El texto completo.
 *
 * El saludo va primero porque es lo que se lee de un vistazo en la lista de
 * chats. El bloque de datos va con una línea por dato: en WhatsApp se lee mucho
 * mejor que un párrafo. Y `Mi consulta:` cierra el mensaje **con un espacio
 * final** porque WhatsApp deja el cursor justo detrás del texto prellenado: la
 * persona escribe donde toca sin tener que moverlo.
 */
export function construirDiagnostico(d: DatosDiagnostico): string {
    const lineas = [
        'Hola, escribo desde el sistema Sauna Tropical.',
        '',
        `Usuario: ${d.nombre || 'sin identificar'}${d.usuario ? ` (${d.usuario})` : ''}`,
        `Rol: ${d.rol || 'sin rol'}`,
        `Pantalla: ${d.pantalla} — ${d.ruta}`,
        `Fecha y hora: ${horaDeLima()} (Lima)`,
        `Versión: ${__APP_VERSION__} · compilada el ${__APP_COMPILACION__}`,
        `Equipo: ${detectarNavegador()} · ${detectarSistema()} · ${window.innerWidth}×${window.innerHeight}`,
        `Conexión: ${d.conexion}`,
    ];

    // Cocina no maneja dinero, así que su mensaje no lleva esta línea.
    if (d.caja) lineas.push(`Caja: ${d.caja}`);

    lineas.push('', 'Mi consulta: ');

    return lineas.join('\n');
}

/**
 * `encodeURIComponent` convierte los saltos de línea en `%0A`, que `wa.me`
 * respeta. El mensaje ronda los 400 caracteres, muy por debajo de cualquier
 * límite de URL.
 */
export function urlWhatsApp(mensaje: string): string {
    return `https://wa.me/${TELEFONO_SOPORTE}?text=${encodeURIComponent(mensaje)}`;
}
