// frontend/src/components/ayuda/AsistenteMYN.tsx
import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { BotonFlotanteMYN } from './BotonFlotanteMYN';
import { PanelAyuda } from './PanelAyuda';
import { PaletaComandos } from './PaletaComandos';

/**
 * El asistente: el botón flotante y las dos superficies que abre.
 *
 * Se monta una sola vez, en `MainLayout`. Eso ya lo deja fuera del acceso, de la
 * elección de rol y de la vista de boleta —que se imprime—, porque esas rutas
 * cuelgan fuera del layout en `Router.tsx`. No hace falta ninguna condición.
 */

/**
 * Las teclas que la pantalla de debajo no debe recibir mientras hay algo
 * abierto encima.
 *
 * Nueva entrada escucha F2, F3, F4 y F8 en `window`, y las atiende **antes** de
 * comprobar si el cursor está dentro de un campo. Sin este aislamiento, pulsar
 * F4 con el buscador abierto movería el foco al campo de llaves de un formulario
 * tapado por el velo. `Escape` entra en la lista para que no cierre a la vez el
 * adelanto que hubiera abierto detrás.
 */
const TECLAS_AISLADAS = new Set(['F2', 'F3', 'F4', 'F8', 'Escape']);

export function AsistenteMYN() {
    const [panelAbierto, setPanelAbierto] = useState(false);
    const [paletaAbierta, setPaletaAbierta] = useState(false);

    const hayAlgoAbierto = panelAbierto || paletaAbierta;

    const cerrarTodo = useCallback(() => {
        setPanelAbierto(false);
        setPaletaAbierta(false);
    }, []);

    /**
     * El aislamiento del teclado.
     *
     * Va en **fase de captura** sobre `window`, que es lo primero que se ejecuta
     * en todo el recorrido del evento, así que corta la tecla antes de que
     * llegue a ningún otro sitio. Como también corta el `Escape` que
     * `useDialogoModal` escucha en `document`, cerrar pasa a ser
     * responsabilidad de aquí: es un único punto y queda explícito.
     */
    useEffect(() => {
        if (!hayAlgoAbierto) return;

        const aislar = (e: KeyboardEvent) => {
            if (!TECLAS_AISLADAS.has(e.key)) return;

            e.stopPropagation();

            if (e.key === 'Escape') {
                cerrarTodo();
            } else {
                e.preventDefault();
            }
        };

        window.addEventListener('keydown', aislar, true);
        return () => window.removeEventListener('keydown', aislar, true);
    }, [hayAlgoAbierto, cerrarTodo]);

    /** `Ctrl+K` para el buscador. */
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (!(e.ctrlKey || e.metaKey) || e.altKey || e.repeat) return;
            if (e.key.toLowerCase() !== 'k') return;

            // Con un diálogo abierto no se interrumpe: quien está a mitad de un
            // cobro no quiere que le salte un buscador encima. Y de paso evita
            // que dos superficies se peleen por `document.body.style.overflow`.
            if (!hayAlgoAbierto && document.querySelector('[role="dialog"][aria-modal="true"]')) return;

            // Chrome y Firefox usan Ctrl+K para su barra de direcciones.
            e.preventDefault();

            setPanelAbierto(false);
            setPaletaAbierta((v) => !v);
        };

        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [hayAlgoAbierto]);

    return (
        <>
            <BotonFlotanteMYN abierto={hayAlgoAbierto} onAbrir={() => setPanelAbierto(true)} />

            {/*
              * `mode="wait"` y no el modo por defecto: al saltar del panel al
              * buscador, el modo normal deja los dos montados durante la
              * transición, y entonces se pisan. El que se va, al desmontarse,
              * devuelve el foco al botón flotante —robándoselo al buscador que
              * acaba de abrirse— y suelta el bloqueo del scroll de fondo que el
              * otro acababa de poner. Esperar a que uno termine cuesta un cuarto
              * de segundo y elimina las dos cosas.
              */}
            <AnimatePresence mode="wait">
                {panelAbierto && (
                    <PanelAyuda
                        key="panel"
                        onCerrar={() => setPanelAbierto(false)}
                        onAbrirBuscador={() => { setPanelAbierto(false); setPaletaAbierta(true); }}
                    />
                )}

                {paletaAbierta && (
                    <PaletaComandos
                        key="paleta"
                        onCerrar={() => setPaletaAbierta(false)}
                        onAbrirAyuda={() => { setPaletaAbierta(false); setPanelAbierto(true); }}
                    />
                )}
            </AnimatePresence>
        </>
    );
}
