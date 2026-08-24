// frontend/src/components/ayuda/BotonFlotanteMYN.tsx

/**
 * El botón de ayuda, flotando abajo a la derecha.
 *
 * Sobre el movimiento: el documento visual desaconseja el movimiento permanente
 * —quien usa esto está de pie una jornada entera y lo que se mueve en el borde
 * de la vista termina cansando—. Se implementa igual, como divergencia
 * deliberada, con la amplitud más pequeña que se percibe: 4 px cada 6 segundos,
 * el botón quieto mientras el panel está abierto, y nada de nada para quien haya
 * pedido menos movimiento en su sistema.
 *
 * La flotación es una animación CSS (`.flotar`, en `index.css`) y no de Motion,
 * porque es un bucle infinito: un `@keyframes` no consume nada, un
 * `requestAnimationFrame` eterno sí. Además así la anula sola el bloque de
 * `prefers-reduced-motion`.
 *
 * Son tres elementos anidados a propósito: el de fuera posiciona, el de en medio
 * flota y el botón escala al tocarlo. Si dos de ellos escribieran `transform` en
 * el mismo nodo, se pisarían y el hover no se vería.
 */
export function BotonFlotanteMYN({ abierto, onAbrir }: { abierto: boolean; onAbrir: () => void }) {
    return (
        <div
            className="fixed z-40 print:hidden right-4 lg:right-6
                       bottom-[calc(5rem+env(safe-area-inset-bottom))] lg:bottom-6"
        >
            <div className={abierto ? undefined : 'flotar'}>
                <button
                    type="button"
                    onClick={onAbrir}
                    aria-label="Ayuda y soporte"
                    aria-haspopup="dialog"
                    aria-expanded={abierto}
                    title="Ayuda y soporte"
                    className="flex items-center justify-center w-14 h-14 rounded-full
                               bg-sauna-elevated border border-sauna-border sombra-flotante
                               transition-[background-color,border-color,transform] duration-150 ease-out
                               hover:bg-sauna-control hover:border-sauna-green
                               hover:scale-105 active:scale-95
                               focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green
                               focus-visible:ring-offset-2 focus-visible:ring-offset-sauna-canvas"
                >
                    {/* La marca es azul y la paleta del producto es verde. Se
                        contiene por geometría, no por color: dentro de un disco
                        de superficie neutra, a 28 px, ocupa lo que un favicon. */}
                    <img
                        src="/logo-myn.png?v=1"
                        alt=""
                        aria-hidden="true"
                        width={28}
                        height={28}
                        className="w-7 h-7 object-contain select-none pointer-events-none"
                    />
                </button>
            </div>
        </div>
    );
}
