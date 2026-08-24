// frontend/src/components/ayuda/useResumenSistema.ts
import { useQuery } from '@tanstack/react-query';
import api from '../../api/axios.config';
import { useAuthStore } from '../../store/useAuthStore';
import { esCocina } from '../layout/navegacion';
import { useConexion, useSaludSistema } from '../../hooks/useSaludSistema';

/**
 * Las señales que pinta el semáforo del panel de ayuda.
 *
 * Sirven para convertir «no funciona» en un dato antes de que nadie llame. Las
 * cuatro explican casi cualquier incidencia rara: no hay red, el servidor no
 * contesta, la caja está cerrada, o el reloj del equipo va desajustado.
 */

export type Tono = 'bien' | 'aviso' | 'mal';

export interface Fila {
    etiqueta: string;
    valor: string;
    tono: Tono;
}

export interface ResumenSistema {
    filas: Fila[];
    /** Ya resumido, para el mensaje de soporte. */
    conexion: string;
    /** `undefined` en los roles que no manejan dinero. */
    caja?: string;
}

/**
 * @param activo Solo consulta con el panel abierto.
 *
 * Esto no es una optimización menor. El comentario de `App.tsx` documenta que
 * este proyecto llegó a hacer 32 peticiones por minuto en reposo y que costó
 * trabajo bajarlas; un sondeo permanente devolvería parte de ese coste a cambio
 * de un dato que nadie está mirando.
 *
 * La consulta de caja reutiliza la `queryKey` que ya usan el encabezado, la
 * pantalla de Caja y la precarga del menú, así que para quien maneja dinero el
 * dato **ya está en caché** y abrir el panel no genera ni una petición.
 */
export function useResumenSistema(activo: boolean): ResumenSistema {
    const { currentRole } = useAuthStore();
    const manejaCaja = !esCocina(currentRole?.nombre);

    const enLinea = useConexion();
    const { data: salud, isError: saludFallo } = useSaludSistema(activo && enLinea);

    const { data: sesionCaja } = useQuery({
        queryKey: ['caja-sesion'],
        queryFn: async () => (await api.get('/caja/sesion-actual')).data.data,
        enabled: activo && manejaCaja,
    });

    const filas: Fila[] = [];

    filas.push(
        enLinea
            ? { etiqueta: 'Este equipo', valor: 'Con conexión', tono: 'bien' }
            : { etiqueta: 'Este equipo', valor: 'Sin conexión a la red', tono: 'mal' }
    );

    let conexion: string;

    if (!enLinea) {
        conexion = 'el equipo está sin red';
        filas.push({ etiqueta: 'Servidor', valor: 'No se puede comprobar', tono: 'aviso' });
    } else if (saludFallo) {
        conexion = 'hay red, pero el servidor no responde';
        filas.push({ etiqueta: 'Servidor', valor: 'No responde', tono: 'mal' });
    } else if (!salud) {
        conexion = 'comprobando';
        filas.push({ etiqueta: 'Servidor', valor: 'Comprobando…', tono: 'aviso' });
    } else if (salud.latenciaMs >= 800) {
        conexion = `en línea, servidor lento (${salud.latenciaMs} ms)`;
        filas.push({ etiqueta: 'Servidor', valor: `Responde lento · ${salud.latenciaMs} ms`, tono: 'aviso' });
    } else {
        conexion = `en línea, servidor ${salud.latenciaMs} ms`;
        filas.push({ etiqueta: 'Servidor', valor: `Responde · ${salud.latenciaMs} ms`, tono: 'bien' });
    }

    let caja: string | undefined;

    if (manejaCaja) {
        if (sesionCaja) {
            const apertura = aperturaDe(sesionCaja.fecha_apertura);
            caja = apertura ? `abierta ${apertura.texto}` : 'abierta';
            // Un turno abierto de otro día no es normalidad: es un cierre que no
            // se hizo, y el arqueo de hoy va a arrastrarlo.
            filas.push({
                etiqueta: 'Caja',
                valor: apertura?.deOtroDia
                    ? `${capitalizar(caja)} · sin cerrar`
                    : capitalizar(caja),
                tono: apertura?.deOtroDia ? 'aviso' : 'bien',
            });
        } else {
            // Ámbar y no rojo: fuera de turno, la caja cerrada es lo normal.
            caja = 'cerrada';
            filas.push({ etiqueta: 'Caja', valor: 'Cerrada · no se puede cobrar', tono: 'aviso' });
        }
    }

    // Solo se menciona el reloj cuando está mal de verdad. Dos minutos de margen
    // absorben la latencia de la petición sin dar falsos avisos.
    if (salud && Math.abs(salud.desfaseSeg) > 120) {
        const minutos = Math.round(Math.abs(salud.desfaseSeg) / 60);
        const sentido = salud.desfaseSeg > 0 ? 'adelantado' : 'atrasado';
        filas.push({
            etiqueta: 'Reloj del equipo',
            valor: `Va ${minutos} min ${sentido} respecto al servidor`,
            tono: 'aviso',
        });
    }

    return { filas, conexion, caja };
}

/**
 * Cuándo se abrió la caja, dicho como lo diría una persona.
 *
 * La fecha importa y no solo la hora: «abierta desde las 23:06» leído a las
 * 22:31 parece un error del reloj, cuando lo que pasa es que el turno de ayer
 * quedó sin cerrar. `sesionAbierta()` en el servidor coge la última sesión
 * ABIERTA sea del día que sea, así que este caso ocurre de verdad.
 */
function aperturaDe(fecha: unknown): { texto: string; deOtroDia: boolean } | null {
    if (typeof fecha !== 'string') return null;

    const partes = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}:\d{2})/.exec(fecha);
    if (!partes) return null;

    const [, anio, mes, dia, hora] = partes;
    const hoy = new Date();

    const esHoy =
        hoy.getFullYear() === Number(anio) &&
        hoy.getMonth() + 1 === Number(mes) &&
        hoy.getDate() === Number(dia);

    return esHoy
        ? { texto: `desde las ${hora}`, deOtroDia: false }
        : { texto: `desde el ${dia}/${mes} a las ${hora}`, deOtroDia: true };
}

function capitalizar(texto: string): string {
    return texto.charAt(0).toUpperCase() + texto.slice(1);
}
