// frontend/src/hooks/useEmpresa.ts
import { useQuery } from '@tanstack/react-query';
import api from '../api/axios.config';

export interface Empresa {
    nombre: string;
    ruc: string;
    direccion: string;
    telefono: string;
}

/**
 * Los datos del emisor, de la tabla `configuracion`.
 *
 * Existe para que el RUC del ticket tenga UNA fuente. Hasta el 2026-08-21 había
 * tres a la vez: el escrito a mano en `TicketBoleta.tsx`, el de `configuracion`
 * y el del emisor de la API de facturación, y ninguno mandaba sobre los otros.
 *
 * Cambia como mucho una vez al año, así que no se vuelve a pedir en toda la
 * sesión: sin esto se pediría en cada apertura del ticket, que en una caja son
 * decenas al día.
 */
export function useEmpresa() {
    return useQuery<Empresa>({
        queryKey: ['empresa'],
        queryFn: async () => (await api.get('/empresa')).data.data,
        staleTime: Infinity,
        gcTime: Infinity,
    });
}
