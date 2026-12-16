import axios from 'axios';
import { useQuery } from '@tanstack/react-query';
import { apiBaseUrl } from '../api/axios.config';

export type IdentidadSauna = { nombre: string; logo?: string | null };

export const identidadSaunaKey = ['identidad-sauna', apiBaseUrl] as const;
export const identidadPredeterminada: IdentidadSauna = { nombre: 'Sauna' };

export function useIdentidadSauna() {
    return useQuery<IdentidadSauna>({
        queryKey: identidadSaunaKey,
        select: (data) => ({ ...data, nombre: data.nombre?.trim() || identidadPredeterminada.nombre }),
        queryFn: async ({ signal }) => (await axios.get<IdentidadSauna>(apiBaseUrl + '/auth/identidad', { signal })).data,
        staleTime: 0,
    });
}
