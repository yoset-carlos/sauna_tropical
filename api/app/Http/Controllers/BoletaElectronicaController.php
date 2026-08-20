<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Exceptions\ApiException;
use App\Support\Db;
use App\Support\Facturacion\ClienteFacturacion;
use App\Support\Facturacion\EmisorBoleta;
use App\Support\Legacy;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * La cara visible de la boleta electrónica: estado, PDF y reintento.
 *
 * Son rutas NUEVAS, no portadas: el legacy no sabe de facturación electrónica.
 * Por eso ninguna aparece en el manifiesto del harness y ninguna toca las
 * respuestas de los endpoints que sí están portados. El estado SUNAT se
 * consulta aparte precisamente para que la respuesta de `/checkout` siga siendo
 * la de siempre, byte a byte.
 */
final class BoletaElectronicaController extends Controller
{
    /**
     * GET /boletas/sunat?id=N — en qué punto está la boleta ante SUNAT.
     *
     * Lo consulta la pantalla del ticket para decidir si imprime el PDF oficial
     * o el ticket interno con el aviso de «pendiente».
     */
    public function estado(Request $request): JsonResponse
    {
        $fila = $this->filaDe($this->idPedido($request));

        if (!$fila) {
            /*
             * No es un error. Pasa en dos casos legítimos: las 1.654 boletas
             * anteriores a esta función, y cualquier cobro hecho con la
             * facturación apagada. La pantalla necesita distinguirlo de un
             * fallo, así que se responde 200 con el estado explícito.
             */
            return Legacy::success([
                'estado'    => 'SIN_EMITIR',
                'habilitada' => ClienteFacturacion::habilitada(),
                'mensaje'   => 'Esta boleta no tiene comprobante electrónico asociado.',
            ]);
        }

        return Legacy::success([
            'estado'            => $fila['estado'],
            'habilitada'        => ClienteFacturacion::habilitada(),
            'numero_completo'   => $fila['numero_completo'],
            'documento_id'      => $fila['documento_id'] !== null ? (int) $fila['documento_id'] : null,
            'total_enviado'     => $fila['total_enviado'],
            'sunat_code'        => $fila['sunat_code'],
            'sunat_description' => $fila['sunat_description'],
            'ultimo_error'      => $fila['ultimo_error'],
            'intentos'          => (int) $fila['intentos'],
            'emitida_at'        => $fila['emitida_at'],
            // El PDF solo existe cuando la API tiene el documento.
            'pdf_disponible'    => $fila['documento_id'] !== null,
        ]);
    }

    /**
     * GET /boletas/sunat/resumen?desde=&hasta= — el estado de todo un rango.
     *
     * Va aparte de `/reportes/detalle-movimientos` —que es quien alimenta el
     * historial— porque ese endpoint sí está portado y fijado por el harness.
     * El historial pide los dos y los cruza por `boleta_id`.
     *
     * Es la pantalla donde se ve de un vistazo si alguna venta se quedó sin
     * comprobante, que es justo lo que hay que mirar tras una caída de SUNAT.
     */
    public function resumen(Request $request): JsonResponse
    {
        if (!auth('api')->id()) {
            throw ApiException::make('No autenticado', 401);
        }

        $desde = (string) $request->query('desde', date('Y-m-d'));
        $hasta = (string) $request->query('hasta', date('Y-m-d'));

        $filas = Db::all('
            SELECT bs.boleta_id, bs.estado, bs.numero_completo, bs.sunat_description, bs.ultimo_error
            FROM boletas_sunat bs
            JOIN boletas b ON b.id = bs.boleta_id
            WHERE DATE(b.created_at) BETWEEN ? AND ?
        ', [$desde, $hasta]);

        $porBoleta = [];
        foreach ($filas as $fila) {
            $porBoleta[(int) $fila['boleta_id']] = [
                'estado'            => $fila['estado'],
                'numero_completo'   => $fila['numero_completo'],
                'sunat_description' => $fila['sunat_description'],
                'ultimo_error'      => $fila['ultimo_error'],
            ];
        }

        return Legacy::success([
            'habilitada' => ClienteFacturacion::habilitada(),
            // El cast importa: un array PHP vacío se serializa como `[]`, y el
            // frontend espera un mapa indexado por `boleta_id`. Con `{}` el
            // contrato es el mismo esté o no vacío.
            'boletas'    => (object) $porBoleta,
        ]);
    }

    /**
     * GET /boletas/pdf?id=N — el comprobante impreso, con su QR y su hash.
     *
     * Va por aquí y no directo desde el navegador por una razón sencilla: el
     * `api_secret` no puede salir del servidor. El frontend pide este endpoint
     * con su JWT y el servidor es quien habla con la API de facturación.
     */
    public function pdf(Request $request): Response
    {
        $fila = $this->filaDe($this->idPedido($request));

        if (!$fila || $fila['documento_id'] === null) {
            throw ApiException::make('Esta boleta todavía no tiene comprobante electrónico.', 404);
        }

        $formato = $request->query('formato') === 'a4' ? 'a4' : 'ticket-80';

        $pdf = (new ClienteFacturacion())->pdf((int) $fila['documento_id'], $formato);

        if ($pdf === null) {
            /*
             * 409 y no 500: el PDF se genera al firmar, y durante los primeros
             * segundos tras emitir puede no estar listo. Es un «todavía no»,
             * que es justo lo que el frontend tiene que saber para reintentar
             * en vez de dar el comprobante por perdido.
             */
            throw ApiException::make('El PDF todavía no está disponible. Inténtalo en unos segundos.', 409);
        }

        return response($pdf, 200, [
            'Content-Type'        => 'application/pdf',
            'Content-Disposition' => 'inline; filename="' . ($fila['numero_completo'] ?? 'boleta') . '.pdf"',
            'Cache-Control'       => 'no-store',
        ]);
    }

    /**
     * POST /boletas/reemitir — reintento manual. Solo ADMINISTRADOR.
     *
     * Para las que se quedaron `AGOTADA` tras agotar los reintentos, y para las
     * `RECHAZADA` una vez corregido lo que SUNAT objetó.
     *
     * Exige rol por lo mismo que `/ingresos/anular`: emite un documento fiscal
     * a nombre del negocio. Que un botón esté escondido no protege una ruta.
     */
    public function reemitir(Request $request): JsonResponse
    {
        return $this->dispararEmision($request);
    }

    /**
     * POST /boletas/emitir — «el cliente la pide en este momento».
     *
     * La boleta electrónica dejó de salir sola en el cobro: es un extra que
     * solo se emite si alguien lo pide, y el sitio natural para pedirlo es
     * justo después de pagar, con el ticket todavía en pantalla. Por eso esta
     * ruta NO exige rol de administrador —a diferencia de `/boletas/reemitir`,
     * pensado para corregir un rechazo, que sí es una decisión de gestión—:
     * cualquier cajero con sesión puede atender el pedido del cliente en el
     * mostrador, igual que ya puede cobrar o registrar un consumo.
     *
     * Misma lógica que `reemitir()` porque, vista desde el servidor, «pedirla
     * por primera vez» y «reintentarla» son la misma operación: construir el
     * payload si no existe, dejarla en PENDIENTE, e intentar emitir. Lo único
     * que cambia es quién puede pulsar el botón.
     */
    public function emitir(Request $request): JsonResponse
    {
        return $this->dispararEmision($request);
    }

    private function dispararEmision(Request $request): JsonResponse
    {
        $input = json_decode($request->getContent(), true) ?? [];
        $boletaId = (int) ($input['id'] ?? 0);

        if ($boletaId <= 0) {
            throw ApiException::make('ID de boleta requerido', 422);
        }

        if (!ClienteFacturacion::habilitada()) {
            throw ApiException::make('La facturación electrónica está desactivada.', 422);
        }

        if (!Db::one('SELECT id FROM boletas WHERE id = ?', [$boletaId])) {
            throw ApiException::make('Boleta no encontrada', 404);
        }

        $emisor = new EmisorBoleta();
        $fila = $this->filaDe($boletaId);

        // Una boleta que SUNAT ya aceptó no se reemite: se anula. Reemitirla
        // sería declarar dos veces la misma venta.
        if ($fila && in_array($fila['estado'], ['ACEPTADA', 'ANULADA', 'ANULACION_EN_PROCESO'], true)) {
            throw ApiException::make(
                'Esta boleta ya está ' . strtolower((string) $fila['estado']) . ' en SUNAT. Para corregirla, anúlala.',
                422
            );
        }

        if (!$fila) {
            /*
             * Primera vez que se pide esta boleta. Sin descuento: el que se
             * aplicó en el cobro —si lo hubo— nunca se persiste en ninguna
             * tabla, solo viajaba en la petición de `/checkout`. Pedida ahora,
             * minutos u horas después, esa cifra ya no está disponible.
             */
            $emisor->registrar($boletaId);
        } else {
            Db::run('
                UPDATE boletas_sunat
                SET estado = ?, intentos = 0, proximo_intento = ?, ultimo_error = NULL
                WHERE boleta_id = ?
            ', ['PENDIENTE', date('Y-m-d H:i:s'), $boletaId]);
        }

        $emisor->intentar($boletaId);

        $actualizada = $this->filaDe($boletaId);

        return Legacy::success([
            'estado'          => $actualizada['estado'] ?? 'SIN_EMITIR',
            'numero_completo' => $actualizada['numero_completo'] ?? null,
            'ultimo_error'    => $actualizada['ultimo_error'] ?? null,
        ]);
    }

    /**
     * Sesión obligatoria, por lo mismo que `getBoletaDetail` [D-18].
     *
     * El `id` es un correlativo, así que sin esto bastaría iterarlo para
     * llevarse los PDF de todas las boletas —con nombre, DNI e importes—. Ese
     * agujero ya estuvo abierto en producción una vez; no se reabre.
     */
    private function idPedido(Request $request): int
    {
        if (!auth('api')->id()) {
            throw ApiException::make('No autenticado', 401);
        }

        $id = (int) $request->query('id', '0');

        if ($id <= 0) {
            throw ApiException::make('ID de boleta requerido', 422);
        }

        return $id;
    }

    private function filaDe(int $boletaId): ?array
    {
        return Db::one('SELECT * FROM boletas_sunat WHERE boleta_id = ?', [$boletaId]);
    }
}
