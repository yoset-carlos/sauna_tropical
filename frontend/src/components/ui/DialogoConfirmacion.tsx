// frontend/src/components/ui/DialogoConfirmacion.tsx
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './Button';
import { Textarea } from './Textarea';

/**
 * Confirmación de acciones, en la interfaz del sistema y no en la del navegador.
 *
 * Sustituye a los 17 `window.confirm` y los 5 `alert` que había repartidos por
 * el proyecto. Un diálogo nativo tiene tres problemas que no son estéticos:
 *
 * 1. No puede pedir un motivo. `00_alcance_y_principios.md` exige que las
 *    acciones peligrosas registren motivo y responsable, y con `confirm` la
 *    única salida era un `prompt` encadenado o no pedirlo. No se pedía.
 * 2. Bloquea el hilo entero. Mientras está abierto no llega ni el refresco de
 *    cuentas ni el aviso de un temporizador vencido.
 * 3. Enseña el dominio y el texto tal cual, con el «¿ESTÁS SEGURO?» en
 *    mayúsculas y los emojis que habían ido cayendo. En un mostrador, delante
 *    del cliente, eso no es el sistema hablando: es un error del sistema.
 *
 * Se usa de forma imperativa a propósito, para que la migración desde
 * `window.confirm` sea una línea y no un estado nuevo en cada pantalla:
 *
 *     const confirmar = useConfirmacion();
 *     const { ok, motivo } = await confirmar({
 *         titulo: 'Anular este ingreso',
 *         descripcion: 'La cuenta desaparece de cuentas activas.',
 *         tono: 'peligro',
 *         textoConfirmar: 'Anular ingreso',
 *         motivo: 'obligatorio',
 *     });
 *     if (!ok) return;
 *
 * Devuelve siempre la misma forma —`{ ok, motivo }`— aunque no se haya pedido
 * motivo. Una firma que cambia de tipo según las opciones obliga a cada punto
 * de llamada a comprobar qué le ha tocado.
 */

export interface PeticionConfirmacion {
    titulo: string;
    descripcion?: React.ReactNode;
    /** Texto del botón que ejecuta. Por defecto `Confirmar`. */
    textoConfirmar?: string;
    textoCancelar?: string;
    /**
     * `peligro` pinta el botón en rojo y añade el icono de aviso. Se reserva
     * para lo que descuadra caja, stock o un comprobante ya emitido.
     */
    tono?: 'neutro' | 'peligro';
    /**
     * `obligatorio` bloquea el botón de confirmar hasta que haya texto. El
     * motivo vuelve en la respuesta para que quien llama lo mande al servidor.
     */
    motivo?: 'obligatorio' | 'opcional';
    etiquetaMotivo?: string;
}

export interface RespuestaConfirmacion {
    ok: boolean;
    motivo: string;
}

type Pedir = (peticion: PeticionConfirmacion) => Promise<RespuestaConfirmacion>;

const Contexto = createContext<Pedir | null>(null);

export function ProveedorConfirmacion({ children }: { children: React.ReactNode }) {
    const [peticion, setPeticion] = useState<PeticionConfirmacion | null>(null);
    const [motivo, setMotivo] = useState('');
    const responder = useRef<((r: RespuestaConfirmacion) => void) | null>(null);
    const campoMotivo = useRef<HTMLTextAreaElement>(null);

    const pedir = useCallback<Pedir>((nueva) => {
        return new Promise<RespuestaConfirmacion>((resolver) => {
            // Si ya había uno abierto —dos clics muy seguidos en botones
            // distintos—, el anterior se resuelve como cancelado en lugar de
            // quedarse esperando para siempre.
            responder.current?.({ ok: false, motivo: '' });
            responder.current = resolver;
            setMotivo('');
            setPeticion(nueva);
        });
    }, []);

    const cerrar = (ok: boolean) => {
        responder.current?.({ ok, motivo: motivo.trim() });
        responder.current = null;
        setPeticion(null);
    };

    // El foco va al motivo cuando lo hay. Cuando no lo hay se queda donde lo
    // deja `Modal`, en el contenedor del diálogo: enfocar el botón de confirmar
    // convierte un `Enter` de inercia en una anulación.
    useEffect(() => {
        if (peticion?.motivo) campoMotivo.current?.focus();
    }, [peticion]);

    const peligro = peticion?.tono === 'peligro';
    const faltaMotivo = peticion?.motivo === 'obligatorio' && motivo.trim().length === 0;

    return (
        <Contexto.Provider value={pedir}>
            {children}

            <Modal
                isOpen={peticion !== null}
                onClose={() => cerrar(false)}
                title={peticion?.titulo}
                size="sm"
            >
                <div className="space-y-4">
                    <div className="flex gap-3">
                        {peligro && (
                            <AlertTriangle
                                className="w-5 h-5 shrink-0 mt-0.5 text-sauna-danger"
                                aria-hidden="true"
                            />
                        )}
                        {peticion?.descripcion && (
                            <div className="text-sm text-sauna-ink-secondary min-w-0">
                                {peticion.descripcion}
                            </div>
                        )}
                    </div>

                    {peticion?.motivo && (
                        <Textarea
                            ref={campoMotivo}
                            label={peticion.etiquetaMotivo ?? 'Motivo'}
                            value={motivo}
                            onChange={(e) => setMotivo(e.target.value)}
                            placeholder="Queda registrado junto a tu nombre y la fecha"
                            helperText={
                                peticion.motivo === 'obligatorio' ? 'Obligatorio' : 'Opcional'
                            }
                        />
                    )}

                    {/* El botón que ejecuta va a la derecha y el de cancelar a
                        su izquierda, igual que en el resto de los diálogos. En
                        móvil se apilan con el de ejecutar arriba, al alcance
                        del pulgar. */}
                    <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
                        <Button variant="secondary" onClick={() => cerrar(false)}>
                            {peticion?.textoCancelar ?? 'Cancelar'}
                        </Button>
                        <Button
                            variant={peligro ? 'danger' : 'primary'}
                            onClick={() => cerrar(true)}
                            disabled={faltaMotivo}
                        >
                            {peticion?.textoConfirmar ?? 'Confirmar'}
                        </Button>
                    </div>
                </div>
            </Modal>
        </Contexto.Provider>
    );
}

export function useConfirmacion(): Pedir {
    const pedir = useContext(Contexto);
    if (!pedir) {
        throw new Error('useConfirmacion necesita <ProveedorConfirmacion> por encima');
    }
    return pedir;
}
