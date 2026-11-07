// frontend/src/theme/useLetra.ts
import { useSyncExternalStore } from 'react';
import { establecerLetra, leerLetra, suscribirLetra } from './letra';
import type { Letra } from './letra';

export function useLetra(): { letra: Letra; establecerLetra: (letra: Letra) => void } {
    const letra = useSyncExternalStore(suscribirLetra, leerLetra, () => 'normal' as Letra);
    return { letra, establecerLetra };
}
