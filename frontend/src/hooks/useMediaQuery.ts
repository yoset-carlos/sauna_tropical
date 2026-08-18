// frontend/src/hooks/useMediaQuery.ts
import { useEffect, useState } from 'react';

/**
 * Suscribe un componente a una media query de CSS.
 * Se usa para decidir en JS lo que no se puede resolver solo con clases,
 * como que la sidebar colapsada del escritorio no afecte al drawer móvil.
 */
export function useMediaQuery(query: string): boolean {
    const [matches, setMatches] = useState(() =>
        typeof window !== 'undefined' ? window.matchMedia(query).matches : false
    );

    useEffect(() => {
        const mql = window.matchMedia(query);
        const onChange = (e: MediaQueryListEvent) => setMatches(e.matches);

        setMatches(mql.matches);
        mql.addEventListener('change', onChange);
        return () => mql.removeEventListener('change', onChange);
    }, [query]);

    return matches;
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
