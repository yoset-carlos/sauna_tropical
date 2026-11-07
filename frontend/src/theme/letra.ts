// frontend/src/theme/letra.ts

/**
 * Preferencia «Tamaño de letra», calcada de `tema.ts`.
 *
 * `normal` no escribe nada en el DOM: vale la escala de `@theme` en `index.css`.
 * `grande` y `muygrande` ponen `data-letra` en `<html>` y `index.css` reescala
 * los tokens `--text-*`. El ticket de venta queda fuera: `[data-ticket]` fija
 * sus propios tamaños.
 *
 * Cadena plana en localStorage, por la misma razón que el tema: el script
 * antidestello de `index.html` la lee antes de que exista React.
 */
export type Letra = 'normal' | 'grande' | 'muygrande';

/** Sincronizada a mano con el script antidestello de `frontend/index.html`. */
export const CLAVE_LETRA = 'sauna:letra';

const oyentes = new Set<() => void>();
let enganchado = false;

export function leerLetra(): Letra {
    try {
        const guardado = localStorage.getItem(CLAVE_LETRA);
        if (guardado === 'normal' || guardado === 'grande' || guardado === 'muygrande') {
            return guardado;
        }
    } catch {
        /* Sin almacenamiento se trabaja en normal y no se recuerda nada. */
    }
    return 'normal';
}

function aplicarLetra(letra: Letra): void {
    if (letra === 'normal') {
        delete document.documentElement.dataset.letra;
    } else {
        document.documentElement.dataset.letra = letra;
    }
}

function emitir(): void {
    oyentes.forEach((oyente) => oyente());
}

export function establecerLetra(letra: Letra): void {
    try {
        localStorage.setItem(CLAVE_LETRA, letra);
    } catch {
        /* La elección vale para esta sesión aunque no se pueda recordar. */
    }
    aplicarLetra(letra);
    emitir();
}

/** Se llama una vez desde `main.tsx`; sincroniza pestañas con el evento `storage`. */
export function iniciarLetra(): void {
    aplicarLetra(leerLetra());
    if (enganchado) return;
    enganchado = true;
    window.addEventListener('storage', (evento) => {
        if (evento.key === CLAVE_LETRA) {
            aplicarLetra(leerLetra());
            emitir();
        }
    });
}

export function suscribirLetra(alCambiar: () => void): () => void {
    oyentes.add(alCambiar);
    return () => oyentes.delete(alCambiar);
}
