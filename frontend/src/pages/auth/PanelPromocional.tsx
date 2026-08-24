// frontend/src/pages/auth/PanelPromocional.tsx
import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { clsx } from 'clsx';
import { SLIDES_LOGIN } from './slides';
import { useMediaQuery } from '../../hooks/useMediaQuery';

const INTERVALO_MS = 5000;
const FIRMA = 'Desarrollado por MYN Systems';

/**
 * La firma aparece letra por letra y se rehace en cada cambio de slide (el
 * `key` del contenedor fuerza el remontaje). Con movimiento reducido se
 * muestra de golpe.
 */
function FirmaAnimada({ animar }: { animar: boolean }) {
    return (
        <p
            className="flex flex-wrap text-[22px] leading-none font-extrabold tracking-[0.14em] text-sauna-green-bright uppercase"
            aria-label={FIRMA}
        >
            {FIRMA.split('').map((caracter, indice) => (
                <motion.span
                    key={indice}
                    aria-hidden
                    className={clsx('inline-block', caracter === ' ' && 'whitespace-pre')}
                    initial={animar ? { opacity: 0, y: 12 } : false}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: indice * 0.038 }}
                >
                    {caracter}
                </motion.span>
            ))}
        </p>
    );
}

/**
 * Panel izquierdo del login: carrusel de ambientación a sangre.
 *
 * Solo se muestra a partir de `lg`. Por debajo de eso el formulario ocupa toda
 * la pantalla — en un celular una foto de fondo solo estorbaría, y así tampoco
 * se descargan tres imágenes que nadie va a ver.
 */
export function PanelPromocional() {
    const [actual, setActual] = useState(0);
    const menosMovimiento = useMediaQuery('(prefers-reduced-motion: reduce)');

    // `actual` va en las dependencias para reiniciar la cuenta cuando alguien
    // navega a mano: no debe saltar de slide justo después de darle a la flecha.
    useEffect(() => {
        if (menosMovimiento) return;
        const id = setInterval(
            () => setActual((i) => (i + 1) % SLIDES_LOGIN.length),
            INTERVALO_MS
        );
        return () => clearInterval(id);
    }, [menosMovimiento, actual]);

    const ir = (indice: number) =>
        setActual((indice + SLIDES_LOGIN.length) % SLIDES_LOGIN.length);

    const slide = SLIDES_LOGIN[actual];
    const Icono = slide.icono;

    return (
        <div className="relative hidden w-[58%] shrink-0 overflow-hidden lg:block">
            {SLIDES_LOGIN.map((s, indice) => (
                <img
                    key={s.imagen}
                    src={s.imagen}
                    alt=""
                    aria-hidden
                    loading={indice === 0 ? 'eager' : 'lazy'}
                    fetchPriority={indice === 0 ? 'high' : 'low'}
                    className={clsx(
                        'absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ease-in-out',
                        indice === actual ? 'opacity-100' : 'opacity-0'
                    )}
                />
            ))}

            {/* Dos velos: uno de abajo arriba para que el texto siempre tenga
                fondo, y otro en el canto derecho para fundir con el formulario. */}
            <div
                aria-hidden
                className="absolute inset-0 bg-gradient-to-t from-[#0c141b]/95 via-[#0c141b]/45 to-[#0c141b]/10"
            />
            <div
                aria-hidden
                className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-[#0c141b]/40"
            />

            <div className="relative z-10 flex h-full flex-col justify-between p-10 xl:p-14">
                <div className="flex flex-col gap-1">
                    {/* `w-auto`: el logo es casi cuadrado, no un wordmark alargado
                        como el del original. Con un ancho fijo `object-contain` lo
                        dejaba diminuto en medio de una caja vacía. */}
                    <img
                        src="/logo-tropical.png"
                        alt="Sauna Tropical"
                        className="h-16 w-auto object-contain object-left"
                    />
                    <p className="text-[0.62rem] font-bold tracking-[0.12em] text-white/45 uppercase">
                        Sistema de gestión
                    </p>
                </div>

                <div className="flex flex-col gap-7">
                    <div className="flex flex-col gap-3" aria-live="polite">
                        <div className="flex items-center gap-1.5 text-sauna-green-bright">
                            <Icono className="w-3.5 h-3.5" aria-hidden />
                            <span className="font-mono text-[0.68rem] font-bold tracking-[0.18em] uppercase">
                                {slide.eyebrow}
                            </span>
                        </div>

                        <h2 className="max-w-[22ch] text-[clamp(1.8rem,3vw,2.75rem)] leading-[1.15] font-bold tracking-[-0.03em] text-white">
                            {slide.titulo}
                        </h2>

                        <p className="max-w-[44ch] leading-relaxed text-white/65">
                            {slide.subtitulo}
                        </p>

                        {/* El `overflow-hidden` es la máscara de la animación: las
                            letras arrancan 12 px por debajo y suben hasta su sitio,
                            así que fuera de la caja no deben verse. */}
                        <div className="shrink-0 overflow-hidden pt-1">
                            <FirmaAnimada key={actual} animar={!menosMovimiento} />
                        </div>
                    </div>

                    <div className="flex items-center gap-5">
                        <div className="flex gap-2">
                            <button
                                type="button"
                                onClick={() => ir(actual - 1)}
                                aria-label="Ver el panel anterior"
                                className="flex w-11 h-11 items-center justify-center rounded-xl border border-white/10 bg-white/10 text-white/70 backdrop-blur-sm transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-sauna-green-bright focus-visible:outline-none active:scale-90"
                            >
                                <ChevronLeft className="w-[1.125rem] h-[1.125rem]" />
                            </button>
                            <button
                                type="button"
                                onClick={() => ir(actual + 1)}
                                aria-label="Ver el panel siguiente"
                                className="flex w-11 h-11 items-center justify-center rounded-xl border border-white/10 bg-white/10 text-white/70 backdrop-blur-sm transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-sauna-green-bright focus-visible:outline-none active:scale-90"
                            >
                                <ChevronRight className="w-[1.125rem] h-[1.125rem]" />
                            </button>
                        </div>

                        <div className="flex items-center gap-2">
                            {SLIDES_LOGIN.map((s, indice) => (
                                <button
                                    key={s.imagen}
                                    type="button"
                                    onClick={() => ir(indice)}
                                    aria-label={`Ver el panel ${indice + 1}: ${s.eyebrow}`}
                                    aria-current={indice === actual}
                                    className={clsx(
                                        'h-1.5 rounded-full transition-[width,background-color] duration-300 focus-visible:ring-2 focus-visible:ring-sauna-green-bright focus-visible:ring-offset-2 focus-visible:ring-offset-[#0c141b] focus-visible:outline-none',
                                        indice === actual ? 'w-8 bg-sauna-green-bright' : 'w-1.5 bg-white/25'
                                    )}
                                />
                            ))}
                        </div>

                        <span className="ml-auto text-sm font-bold text-white/30 tabular-nums">
                            {String(actual + 1).padStart(2, '0')} / {String(SLIDES_LOGIN.length).padStart(2, '0')}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}
