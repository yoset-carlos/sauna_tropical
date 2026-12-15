// frontend/src/hooks/useMediaQuery.ts
import { useSyncExternalStore, useMemo } from 'react';

/**
 * Suscribe un componente a una media query de CSS.
 * Se usa para decidir en JS lo que no se puede resolver solo con clases,
 * como que la sidebar colapsada del escritorio no afecte al drawer móvil.
 */
export function useMediaQuery(query: string): boolean {
    const media = useMemo(() => typeof window === "undefined" ? null : window.matchMedia(query), [query]);
    return useSyncExternalStore(
        notify => {
            media?.addEventListener("change", notify);
            return () => media?.removeEventListener("change", notify);
        },
        () => media?.matches ?? false,
        () => false
    );
}

/** Coincide con el breakpoint `lg` de Tailwind (1024px), donde la sidebar deja de ser drawer. */
export function useIsDesktop(): boolean {
    return useMediaQuery('(min-width: 1024px)');
}

/**
 * Coincide con el breakpoint `md` de Tailwind (768px), donde `DataTable` pasa de
 * tarjetas a tabla. Hacerlo en JS y no solo con `md:hidden` evita construir las
 * dos representaciones a la vez: con 277 productos eso eran 14.681 nodos de más.
 */
export function useIsTabletUp(): boolean {
    return useMediaQuery('(min-width: 768px)');
}
