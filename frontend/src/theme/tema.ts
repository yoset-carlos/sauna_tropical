// frontend/src/theme/tema.ts

/**
 * El núcleo del tema, sin React.
 *
 * Hay dos conceptos que conviene no confundir:
 *
 * - La PREFERENCIA tiene tres valores y es lo que el usuario elige:
 *   claro, oscuro o automático. Vive en `localStorage`.
 * - El TEMA RESUELTO tiene dos y es lo que se pinta: claro u oscuro. Vive en
 *   `document.documentElement.dataset.tema`.
 *
 * Resolver «automático» aquí, en JavaScript, y escribir siempre un valor
 * concreto en el DOM es lo que permite que `index.css` tenga un único bloque
 * oscuro en vez de dos copias (una por clase, otra dentro de un `@media`).
 *
 * La clave se guarda como CADENA PLANA, no como JSON. Es deliberado: el script
 * antidestello de `index.html` tiene que leer este mismo valor desde el `<head>`,
 * antes de que exista React, y ahí no puede permitirse un `JSON.parse`. Por eso
 * el tema no usa el `persist` de zustand como hace `useAuthStore`.
 */

export type Tema = 'claro' | 'oscuro' | 'auto';
export type TemaResuelto = 'claro' | 'oscuro';

/** Sincronizada a mano con el script antidestello de `frontend/index.html`. */
export const CLAVE_TEMA = 'sauna:tema';

const CONSULTA_OSCURO = '(prefers-color-scheme: dark)';

const oyentes = new Set<() => void>();
let enganchado = false;

function consultaSistema(): MediaQueryList | null {
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia(CONSULTA_OSCURO)
        : null;
}

/**
 * `localStorage` no siempre está disponible: Chrome en incógnito con las cookies
 * de terceros bloqueadas lanza `SecurityError` incluso al LEER, no solo al
 * escribir. De ahí el `try/catch` en las dos direcciones.
 */
export function leerPreferencia(): Tema {
    try {
        const guardado = localStorage.getItem(CLAVE_TEMA);
        if (guardado === 'claro' || guardado === 'oscuro' || guardado === 'auto') {
            return guardado;
        }
    } catch {
        /* Sin almacenamiento se trabaja en automático y no se recuerda nada. */
    }
    return 'auto';
}

export function resolver(preferencia: Tema): TemaResuelto {
    if (preferencia !== 'auto') return preferencia;
    return consultaSistema()?.matches ? 'oscuro' : 'claro';
}

/** El único punto del sistema que escribe el tema en el DOM. */
export function aplicar(preferencia: Tema): void {
    const resuelto = resolver(preferencia);
    const oscuro = resuelto === 'oscuro';
    document.documentElement.dataset.tema = resuelto;
    document.documentElement.classList.toggle('dark', oscuro);
}

/**
 * El DOM es la fuente de verdad del tema resuelto, no un estado de React: el
 * script del `<head>` ya lo dejó escrito antes de que React montara, así que
 * leerlo de ahí evita que el primer render discrepe de lo que se ve en pantalla.
 */
export function temaResuelto(): TemaResuelto {
    const actual = document.documentElement.dataset.tema;
    if (actual === 'oscuro' || actual === 'claro') return actual;
    if (document.documentElement.classList.contains('dark')) return 'oscuro';
    return resolver(leerPreferencia());
}

function emitir(): void {
    oyentes.forEach((oyente) => oyente());
}

export function establecerTema(preferencia: Tema): void {
    try {
        localStorage.setItem(CLAVE_TEMA, preferencia);
    } catch {
        /* La elección vale para esta sesión aunque no se pueda recordar. */
    }
    aplicar(preferencia);
    emitir();
}

/**
 * Engancha las dos fuentes externas que pueden cambiar el tema sin que nadie
 * toque el selector:
 *
 * - El tema del sistema operativo, para que «automático» reaccione en vivo sin
 *   recargar la página.
 * - El evento `storage`, que sincroniza las pestañas entre sí. Recepción abre
 *   dos a menudo. Ojo: `storage` NO se dispara en la pestaña que escribió, por
 *   eso `establecerTema` emite por su cuenta.
 */
function engancharFuentes(): void {
    if (enganchado) return;
    enganchado = true;

    consultaSistema()?.addEventListener('change', () => {
        if (leerPreferencia() === 'auto') {
            aplicar('auto');
            emitir();
        }
    });

    window.addEventListener('storage', (evento) => {
        if (evento.key === CLAVE_TEMA) {
            aplicar(leerPreferencia());
            emitir();
        }
    });
}

/**
 * Se llama una vez desde `main.tsx`.
 *
 * El script del `<head>` ya dejó el atributo puesto, así que esto no evita
 * ningún destello. Lo que hace es enganchar los oyentes SIEMPRE, y no solo
 * cuando se monta un componente que use `useTema`: si no, en el acceso o en la
 * vista de boleta —donde no hay selector de tema— «automático» se quedaría
 * congelado en el valor que tuviera el sistema al abrir la pestaña.
 */
export function iniciarTema(): void {
    aplicar(leerPreferencia());
    engancharFuentes();
}

/** Suscripción para `useSyncExternalStore`. */
export function suscribir(alCambiar: () => void): () => void {
    oyentes.add(alCambiar);
    engancharFuentes();

    return () => {
        oyentes.delete(alCambiar);
    };
}
