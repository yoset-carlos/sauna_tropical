// frontend/src/api/prefetch.ts
import type { QueryClient } from '@tanstack/react-query';
import { format, startOfMonth, endOfMonth, startOfToday } from 'date-fns';
import api from './axios.config';

/**
 * Precarga de datos al pasar el ratón por el menú.
 *
 * Todas las pantallas piden sus datos al montarse, así que entre el clic y el
 * contenido siempre había una espera. Aquí se lanza esa misma petición cuando el
 * puntero entra en el enlace: para cuando se hace clic, React Query ya tiene la
 * respuesta en caché y la pantalla aparece pintada.
 *
 * **Las claves y los rangos por defecto tienen que coincidir exactamente con los
 * de cada página.** Si no coinciden, no rompe nada —la pantalla simplemente
 * vuelve a pedir los datos— pero la precarga no sirve de nada. Cuando cambies el
 * `queryKey` de una pantalla, cámbialo también aquí.
 */

/** Todas las páginas devuelven `res.data.data`; el sobre de la API es uniforme. */
const traer = (url: string) => async () => (await api.get(url)).data.data;

/** Rango por defecto de Reportes e Historial: el mes en curso. */
const mesEnCurso = () => ({
    inicio: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
    fin: format(endOfMonth(new Date()), 'yyyy-MM-dd'),
});

type Consulta = { queryKey: unknown[]; queryFn: () => Promise<unknown> };

function consultasDe(path: string): Consulta[] {
    switch (path) {
        case '/dashboard':
            return [{ queryKey: ['dashboard-metrics'], queryFn: traer('/dashboard/metrics') }];

        case '/ingresos':
            return [{ queryKey: ['activos'], queryFn: traer('/ingresos/activos') }];

        case '/ingresos/historial': {
            const r = mesEnCurso();
            return [{
                queryKey: ['historial-ventas', r],
                queryFn: traer(`/reportes/detalle-movimientos?inicio=${r.inicio}&fin=${r.fin}`),
            }];
        }

        case '/reservas': {
            const hoy = format(startOfToday(), 'yyyy-MM-dd');
            return [{ queryKey: ['reservas', hoy], queryFn: traer(`/reservas?fecha=${hoy}`) }];
        }

        case '/caja':
            return [
                { queryKey: ['caja-sesion'], queryFn: traer('/caja/sesion-actual') },
                { queryKey: ['caja-movimientos'], queryFn: traer('/caja/movimientos') },
            ];

        case '/productos':
            return [
                { queryKey: ['productos'], queryFn: traer('/productos') },
                { queryKey: ['categorias'], queryFn: traer('/categorias') },
            ];

        case '/reportes': {
            const r = mesEnCurso();
            return [
                { queryKey: ['reportes', 'ventas', r], queryFn: traer(`/reportes/ventas-diarias?inicio=${r.inicio}&fin=${r.fin}`) },
                { queryKey: ['reportes', 'productos', r], queryFn: traer(`/reportes/productos-vendidos?inicio=${r.inicio}&fin=${r.fin}`) },
                { queryKey: ['reportes', 'metodos', r], queryFn: traer(`/reportes/metodos-pago?inicio=${r.inicio}&fin=${r.fin}`) },
                { queryKey: ['reportes', 'gerencial', r], queryFn: traer(`/reportes/gerencial?inicio=${r.inicio}&fin=${r.fin}`) },
            ];
        }

        case '/admin/personal':
            return [
                { queryKey: ['users'], queryFn: traer('/admin/users') },
                { queryKey: ['roles'], queryFn: traer('/admin/roles') },
            ];

        case '/admin/configuracion':
            return [
                { queryKey: ['tarifas'], queryFn: traer('/tarifas') },
                { queryKey: ['config'], queryFn: traer('/admin/config') },
            ];

        default:
            return [];
    }
}

/**
 * Lanza las consultas de una ruta si no están ya en caché.
 *
 * `prefetchQuery` no hace nada si el dato sigue fresco, así que pasar el ratón
 * varias veces por el mismo enlace no genera peticiones repetidas. Los errores
 * se tragan a propósito: esto es una optimización, y si falla la pantalla lo
 * volverá a intentar por su cuenta y mostrará el error como siempre.
 */
export function precargarRuta(queryClient: QueryClient, path: string): void {
    for (const consulta of consultasDe(path)) {
        queryClient.prefetchQuery({ ...consulta, staleTime: 30_000 }).catch(() => {});
    }
}
