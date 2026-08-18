// frontend/src/pages/auth/slides.ts
import { Wallet, Receipt, Clock, type LucideIcon } from 'lucide-react';

export interface SlideLogin {
    imagen: string;
    eyebrow: string;
    titulo: string;
    subtitulo: string;
    icono: LucideIcon;
}

/**
 * Los tres paneles del carrusel del login.
 *
 * Vive aparte del componente para que cambiar una foto o una frase no obligue a
 * tocar el JSX. Las fotos son ambientación genérica de un sauna, NO fotos del
 * local: cuando haya fotos reales basta con reemplazar los archivos de
 * `public/img/login/` conservando los nombres.
 *
 * Formato: cuadradas. El panel ocupa el 58 % del ancho a altura completa, y en
 * una pantalla 16:9 eso da 1,03:1 — prácticamente un cuadrado (0,58 × 16/9).
 *
 * Los textos hablan del SISTEMA, no de las instalaciones: esto es la puerta de
 * entrada para quien va a cobrar y cerrar caja, no un folleto para el cliente.
 */
export const SLIDES_LOGIN: SlideLogin[] = [
    {
        imagen: '/img/login/recepcion.webp',
        eyebrow: 'Control de caja',
        titulo: 'La caja cuadra al cerrar el turno',
        subtitulo:
            'Aperturas, arqueos y cierres con el detalle de cada movimiento, sin cuadernos ni hojas sueltas.',
        icono: Wallet,
    },
    {
        imagen: '/img/login/sauna.webp',
        eyebrow: 'Cobro con boleta',
        titulo: 'Del ingreso a la boleta en pocos clics',
        subtitulo:
            'Entradas, consumos y descuentos en una sola cuenta, lista para cobrar.',
        icono: Receipt,
    },
    {
        imagen: '/img/login/piscina.webp',
        eyebrow: 'Pensado para el turno',
        titulo: 'Hecho para quien lo usa todo el día',
        subtitulo:
            'Registrar una entrada, cobrar una cuenta o cerrar caja desde cualquier equipo.',
        icono: Clock,
    },
];
