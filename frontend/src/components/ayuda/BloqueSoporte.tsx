// frontend/src/components/ayuda/BloqueSoporte.tsx
import { useState } from 'react';
import { MessageCircle, Copy } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '../ui';
import { TELEFONO_SOPORTE_LEGIBLE, urlWhatsApp } from './diagnostico';

/**
 * El pie del panel: escribir a soporte, con el diagnóstico ya redactado.
 *
 * El enlace es un `<a>` y no un `window.open` ni un `<Button>` a propósito: los
 * bloqueadores de ventanas emergentes no lo tocan, se puede abrir en otra
 * pestaña con el botón central y en táctil ofrece menú contextual. Como `Button`
 * renderiza un `<button>`, aquí se replican sus clases de `primary` en `lg`.
 */
export function BloqueSoporte({ mensaje }: { mensaje: string }) {
    // Cuando el portapapeles no está disponible, en vez de fallar en silencio se
    // enseña el texto para copiarlo a mano.
    const [textoALaVista, setTextoALaVista] = useState(false);

    const copiar = async () => {
        try {
            await navigator.clipboard.writeText(mensaje);
            toast.success('Diagnóstico copiado');
        } catch {
            // `navigator.clipboard` exige contexto seguro: funciona en localhost
            // y por HTTPS, pero no si se entra por la IP de la red local.
            setTextoALaVista(true);
            toast.error('No se pudo copiar solo; el texto está abajo');
        }
    };

    return (
        <div className="space-y-2">
            <a
                href={urlWhatsApp(mensaje)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center w-full min-h-11 px-6 py-2.5 gap-2.5
                           rounded-control font-semibold text-base
                           bg-sauna-green text-sauna-on-accent
                           transition-colors duration-150 ease-out hover:bg-sauna-green-hover
                           focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green
                           focus-visible:ring-offset-2 focus-visible:ring-offset-sauna-elevated"
            >
                <MessageCircle className="w-5 h-5 shrink-0" />
                Escribir a soporte
            </a>

            <Button variant="ghost" size="md" fullWidth icon={<Copy className="w-4 h-4" />} onClick={copiar}>
                Copiar diagnóstico
            </Button>

            {textoALaVista && (
                <pre className="max-h-40 overflow-auto custom-scrollbar select-all whitespace-pre-wrap
                                rounded-control border border-sauna-border bg-sauna-control
                                p-2 text-sm text-sauna-ink-secondary">
                    {mensaje}
                </pre>
            )}

            <p className="text-xs text-sauna-ink-muted text-center pt-1">
                Soporte MYN · {TELEFONO_SOPORTE_LEGIBLE}
            </p>
        </div>
    );
}
