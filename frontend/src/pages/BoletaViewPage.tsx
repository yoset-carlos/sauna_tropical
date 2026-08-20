// frontend/src/pages/BoletaViewPage.tsx
import { useParams } from 'react-router-dom';
import { ReciboVenta } from '../components/boletas/ReciboVenta';

/**
 * Página completa para ver/reimprimir una venta ya cobrada.
 *
 * Se abre desde el Historial, en pestaña aparte, para poder reimprimir algo
 * de hace días sin tocar la pantalla de caja. El cobro del día usa el mismo
 * contenido (`ReciboVenta`) pero dentro de un modal, sin salir de la pantalla
 * — ver `CheckoutModal`.
 */
export default function BoletaViewPage() {
    const { id } = useParams();

    return (
        <div className="fixed inset-0">
            <ReciboVenta
                boletaId={id!}
                onVolver={() => { window.history.length > 1 ? window.history.back() : window.close(); }}
            />
        </div>
    );
}
