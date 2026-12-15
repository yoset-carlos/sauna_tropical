import { createContext, useContext } from 'react';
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

export type Pedir = (peticion: PeticionConfirmacion) => Promise<RespuestaConfirmacion>;

export const Contexto = createContext<Pedir | null>(null);

export function useConfirmacion(): Pedir {
    const pedir = useContext(Contexto);
    if (!pedir) {
        throw new Error('useConfirmacion necesita <ProveedorConfirmacion> por encima');
    }
    return pedir;
}
