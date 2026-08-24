// frontend/src/theme/useTemaGrafico.ts
import { useMemo } from 'react';
import { useTema } from './useTema';
import { PALETA_CATEGORICA, PALETA_GRAFICO, RAMPA_VERDE } from './paleta';

/**
 * Los colores del gráfico según el tema activo.
 *
 * Un gráfico que use esto se repinta solo al cambiar de tema, porque `useTema`
 * se suscribe al mismo estado que el resto de la aplicación.
 */
export function useTemaGrafico() {
    const { resuelto } = useTema();

    return useMemo(
        () => ({
            ...PALETA_GRAFICO[resuelto],
            categorica: PALETA_CATEGORICA[resuelto],
            rampaVerde: RAMPA_VERDE[resuelto],
            esOscuro: resuelto === 'oscuro',
        }),
        [resuelto]
    );
}
