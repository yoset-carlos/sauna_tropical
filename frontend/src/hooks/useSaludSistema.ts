// frontend/src/hooks/useSaludSistema.ts
import { useSyncExternalStore } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../api/axios.config';

/**
 * ¿Responde el servidor, y a tiempo?
 *
 * Se apoya en `/health`, que es público y devuelve la hora del servidor. Esa
 * hora vale para algo más que confirmar que hay respuesta: comparada con la del
 * equipo delata un reloj desajustado, que es una causa silenciosa de líos
 * —comprobantes con hora imposible, temporizadores que no cuadran— y que nadie
 * sospecha hasta que alguien la mide.
 */

export interface Salud {
    ok: boolean;
    /** Ida y vuelta, en milisegundos. */
    latenciaMs: number;
    /** Cuánto se adelanta el reloj del equipo al del servidor, en segundos. */
    desfaseSeg: number;
}

/**
 * @param activo Solo consulta cuando el panel está abierto.
 *
 * Esto no es una optimización menor. El comentario de `App.tsx` documenta que
 * este proyecto llegó a hacer 32 peticiones por minuto en reposo y que costó
 * trabajo bajarlas; un sondeo de salud permanente devolvería parte de ese coste
 * a cambio de un dato que nadie está mirando. La salud se mide cuando alguien
 * pregunta por ella.
 */
export function useSaludSistema(activo: boolean) {
    return useQuery<Salud>({
        queryKey: ['salud'],
        queryFn: async () => {
            const t0 = performance.now();
            const res = await api.get('/health');
            const latenciaMs = Math.round(performance.now() - t0);

            // `timestamp` es un entero Unix, no una fecha ISO: lo hereda del
            // sistema anterior y el contrato lo conserva.
            const servidorSeg = Number(res.data.data.timestamp);

            return {
                ok: res.data.data.status === 'ok',
                latenciaMs,
                desfaseSeg: Math.round(Date.now() / 1000 - servidorSeg),
            };
        },
        enabled: activo,
        refetchInterval: 15_000,
        // Un fallo ES la respuesta que interesa mostrar. Con el `retry: 1`
        // global, un servidor caído tardaría el doble en reportarse.
        retry: 0,
        staleTime: 0,
        gcTime: 60_000,
    });
}

function suscribirConexion(alCambiar: () => void): () => void {
    window.addEventListener('online', alCambiar);
    window.addEventListener('offline', alCambiar);

    return () => {
        window.removeEventListener('online', alCambiar);
        window.removeEventListener('offline', alCambiar);
    };
}

/**
 * Si el equipo tiene red.
 *
 * `navigator.onLine` solo sabe si hay interfaz de red levantada, no si el
 * servidor contesta: por eso el panel muestra las dos cosas por separado. Un
 * `false` aquí es concluyente («no hay wifi»); un `true` no promete nada.
 */
export function useConexion(): boolean {
    return useSyncExternalStore(
        suscribirConexion,
        () => navigator.onLine,
        () => true,
    );
}
