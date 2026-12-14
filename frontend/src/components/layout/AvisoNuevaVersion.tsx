import { useState } from 'react';
import { CheckCircle, MessageCircle, Rocket } from 'lucide-react';
import { Modal } from '../ui/Modal';

const ENABLED = true;
const KEY = 'myn-new-version-pending';
const message = 'Hola, estoy interesado en conocer la nueva versión del sistema de gestión de saunas. Me gustaría recibir más información.';
const whatsapp = 'https://wa.me/51957038822?text=' + encodeURIComponent(message);

export function marcarAvisoNuevaVersion() {
    try { sessionStorage.setItem(KEY, '1'); } catch { /* El aviso no debe impedir el acceso. */ }
}

export function AvisoNuevaVersion() {
    const [open, setOpen] = useState(() => {
        try { return ENABLED && sessionStorage.getItem(KEY) === '1'; }
        catch { return false; }
    });
    const close = () => {
        try { sessionStorage.removeItem(KEY); } catch { /* Sin almacenamiento disponible. */ }
        setOpen(false);
    };
    return (
        <Modal isOpen={open} onClose={close} title="Nueva versión disponible" size="md">
            <div className="space-y-5 print:hidden">
                <div className="flex flex-col items-center gap-3 text-center">
                    <Rocket className="size-10 text-sauna-green" aria-hidden="true" />
                    <h3 className="text-xl font-semibold text-sauna-ink">¿Te gusta nuestro sistema? ¡Ahora es aún mejor!</h3>
                    <p className="text-sm text-sauna-ink-secondary">Hemos desarrollado una nueva versión pensando en ti, con grandes mejoras:</p>
                </div>
                <ul className="space-y-3 text-sm text-sauna-ink">
                    {['Diseño renovado y más intuitivo.', 'Mayor velocidad y rendimiento.', 'Nuevas funcionalidades.', 'Mejoras y actualizaciones cada mes.', 'Soporte técnico.'].map(item => (
                        <li key={item} className="flex items-center gap-2">
                            <CheckCircle className="size-5 shrink-0 text-sauna-green" aria-hidden="true" />
                            {item}
                        </li>
                    ))}
                </ul>
                <p className="text-center text-sm text-sauna-ink-secondary">¡Contáctanos por WhatsApp y descubre cómo acceder a esta nueva versión!</p>
                <a href={whatsapp} target="_blank" rel="noopener noreferrer" onClick={close} className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-sauna-green px-4 py-3 text-center font-semibold text-sauna-on-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sauna-green">
                    <MessageCircle className="size-5 shrink-0" aria-hidden="true" /> Conocer la nueva versión por WhatsApp
                </a>
                <button type="button" onClick={close} className="w-full rounded-xl p-3 text-sm font-medium text-sauna-ink-secondary hover:bg-sauna-control focus-visible:outline-2 focus-visible:outline-sauna-green">Continuar al sistema</button>
                <p className="text-center text-xs text-sauna-ink-muted">MYN Systems</p>
            </div>
        </Modal>
    );
}
