// frontend/src/hooks/useEsAdmin.ts
import { useAuthStore } from '../store/useAuthStore';

/**
 * ¿El rol con el que se ha entrado es de administrador?
 *
 * La expresión estaba copiada palabra por palabra en `CajaPage` e
 * `HistorialVentasPage`, y `ActiveAccountsPage` —que también anula ingresos— no
 * la tenía: ahí RECEPCIONISTA veía la papelera y le funcionaba. Con la condición
 * en un solo sitio las tres pantallas no pueden volver a divergir.
 *
 * Los tres términos se conservan tal cual estaban:
 *   - `ADMIN` y `ADMINISTRADOR`, porque el nombre del rol no es estable;
 *   - `id === 1`, que es la fila del administrador en `roles`.
 *
 * ── Esto NO es la protección ────────────────────────────────────────────────
 *
 * Es una barrera de comodidad, igual que `SoloRoles` en `Router.tsx`: evita que
 * alguien se encuentre un botón que le va a responder 403. La restricción de
 * verdad vive en el servidor (`RequiereRol` sobre `POST /ingresos/anular`).
 *
 * Ojo a una diferencia deliberada: aquí se mira el rol ELEGIDO al iniciar
 * sesión, mientras que el servidor mira los roles ASIGNADOS en la base
 * (`App\Support\Rol::tiene()`). Para alguien con varios roles —`mari2010` es
 * ADMINISTRADOR + RECEPCIONISTA + COCINA— la interfaz queda más estricta que la
 * API si entra como recepcionista. Es el comportamiento que Caja e Historial ya
 * tenían y se mantiene a propósito.
 */
export function useEsAdmin(): boolean {
    const { currentRole } = useAuthStore();

    return currentRole?.nombre === 'ADMIN'
        || currentRole?.nombre === 'ADMINISTRADOR'
        || Number(currentRole?.id) === 1;
}
