<?php

declare(strict_types=1);

namespace App\Support\Facturacion;

use App\Support\Db;
use Throwable;

/**
 * Anular ante SUNAT lo que el sauna anula en su base.
 *
 * ── Una boleta aceptada no se borra ───────────────────────────────────────
 *
 * Cuando alguien anula un ingreso o una boleta, aquí ya está todo hecho: se
 * marcó `boletas.anulada = 1`, se repuso el stock y se descuadró el arqueo. Lo
 * que falta es decírselo a SUNAT, y ahí no vale marcar una casilla: el
 * comprobante existe, está firmado y declarado.
 *
 * Hay tres caminos según en qué punto esté la boleta, y el plazo manda:
 *
 *   PENDIENTE       → todavía no ha salido. Se cancela y ya está.
 *   ACEPTADA ≤7 días → Resumen Diario en modo anulación (`POST /resumenes`).
 *   ACEPTADA >7 días → SUNAT ya no admite el resumen. Queda marcada como
 *                      REQUIERE_NOTA_CREDITO para emitirla a mano.
 *
 * Los 7 días los cuenta SUNAT desde la EMISIÓN, no desde la anulación. Es un
 * plazo duro: pasado ese día la única salida es la nota de crédito.
 *
 * Igual que el emisor, **esto no puede tumbar la anulación**. Si falla, la
 * boleta queda anulada en el sauna y marcada para revisar; lo que no puede
 * pasar es que el usuario vea un error sobre una operación que sí se hizo.
 */
final class AnuladorBoleta
{
    /** El plazo de SUNAT para anular una boleta por resumen diario. */
    private const DIAS_DE_PLAZO = 7;

    public function __construct(private readonly ClienteFacturacion $cliente = new ClienteFacturacion()) {}

    /**
     * Anula ante SUNAT todas las boletas electrónicas de un ingreso.
     *
     * Se llama con la transacción ya cerrada. Un ingreso puede tener varias
     * boletas no anuladas —hay seis casos así en los datos reales—, y
     * `boletas/anular` las marca todas, así que aquí se recorren todas.
     */
    public function paraIngreso(int $ingresoId, string $motivo): void
    {
        if (!ClienteFacturacion::habilitada()) {
            return;
        }

        try {
            $filas = Db::all('
                SELECT bs.*, b.created_at as emitida_en
                FROM boletas_sunat bs
                JOIN boletas b ON b.id = bs.boleta_id
                WHERE b.ingreso_id = ?
                  AND bs.estado NOT IN (?, ?, ?)
            ', [$ingresoId, 'ANULADA', 'ANULACION_EN_PROCESO', 'REQUIERE_NOTA_CREDITO']);

            foreach ($filas as $fila) {
                $this->anularUna($fila, $motivo);
            }
        } catch (Throwable $e) {
            report($e);
        }
    }

    /** Sondea las anulaciones en curso hasta que SUNAT las confirma. */
    public function refrescarAnulaciones(int $limite = 50): int
    {
        if (!ClienteFacturacion::habilitada()) {
            return 0;
        }

        $filas = Db::all('
            SELECT * FROM boletas_sunat
            WHERE estado = ? AND anulacion_resumen_id IS NOT NULL
            ORDER BY id
            LIMIT ' . (int) $limite,
            ['ANULACION_EN_PROCESO']
        );

        $confirmadas = 0;

        foreach ($filas as $fila) {
            $respuesta = $this->cliente->verResumen((int) $fila['anulacion_resumen_id']);

            if (!$respuesta->ok) {
                continue;
            }

            $estado = strtolower((string) ($respuesta->datos['estado_sunat'] ?? ''));

            if ($estado === 'aceptado') {
                $this->marcar((int) $fila['boleta_id'], 'ANULADA', 'Anulación aceptada por SUNAT.');
                $confirmadas++;
            } elseif ($estado === 'rechazado') {
                /*
                 * El resumen no coló. La boleta sigue VIVA ante SUNAT aunque en
                 * el sauna esté anulada, así que hay que decirlo con claridad:
                 * se vuelve a ACEPTADA y alguien tiene que emitir la nota de
                 * crédito. Dejarla en «anulándose» la escondería para siempre.
                 */
                $this->marcar(
                    (int) $fila['boleta_id'],
                    'REQUIERE_NOTA_CREDITO',
                    'SUNAT rechazó el resumen de anulación: '
                        . (string) ($respuesta->datos['descripcion_sunat'] ?? 'sin detalle')
                );
            }
        }

        return $confirmadas;
    }

    private function anularUna(array $fila, string $motivo): void
    {
        $boletaId = (int) $fila['boleta_id'];

        // Nunca salió: no hay nada que anular ante SUNAT.
        if ($fila['documento_id'] === null) {
            $this->marcar($boletaId, 'ANULADA', 'Anulada antes de emitirse.');

            return;
        }

        /*
         * Emitida pero aún sin respuesta de SUNAT. Se intenta borrarla en la
         * API —solo funciona si todavía no se envió— y si ya viajó, se deja que
         * el sondeo la lleve a ACEPTADA y se anule en la siguiente pasada.
         */
        if ($fila['estado'] === 'PENDIENTE' || $fila['estado'] === 'EMITIDA') {
            $borrada = $this->cliente->borrarBoleta((int) $fila['documento_id']);

            if ($borrada->ok) {
                $this->marcar($boletaId, 'ANULADA', 'Eliminada en la API antes de llegar a SUNAT.');
            } else {
                $this->marcar($boletaId, $fila['estado'], 'Anulada en el sauna; pendiente de anular en SUNAT.');
            }

            return;
        }

        if ($fila['estado'] !== 'ACEPTADA') {
            return;
        }

        $dias = $this->diasDesdeEmision((string) $fila['emitida_en']);

        if ($dias > self::DIAS_DE_PLAZO) {
            $this->marcar(
                $boletaId,
                'REQUIERE_NOTA_CREDITO',
                sprintf(
                    'Han pasado %d días desde la emisión y SUNAT solo admite el resumen dentro de %d. '
                        . 'Hay que emitir una nota de crédito.',
                    $dias,
                    self::DIAS_DE_PLAZO
                )
            );

            return;
        }

        $respuesta = $this->cliente->anularPorResumen(date('Y-m-d'), [[
            'id'             => (int) $fila['documento_id'],
            'motivo'         => mb_substr($motivo, 0, 255),
            'tipo_documento' => '03',
        ]]);

        if (!$respuesta->ok) {
            $this->marcar($boletaId, 'ACEPTADA', 'No se pudo anular en SUNAT: ' . (string) $respuesta->error);

            return;
        }

        Db::run('
            UPDATE boletas_sunat
            SET estado = ?, anulacion_resumen_id = ?, ultimo_error = NULL
            WHERE boleta_id = ?
        ', [
            'ANULACION_EN_PROCESO',
            $respuesta->datos['id_resumen'] ?? null,
            $boletaId,
        ]);
    }

    private function diasDesdeEmision(string $fecha): int
    {
        $emision = strtotime($fecha);

        if ($emision === false) {
            // Sin fecha creíble se asume lo peor: fuera de plazo. Equivocarse
            // hacia la nota de crédito es recuperable; hacia el resumen, no.
            return self::DIAS_DE_PLAZO + 1;
        }

        return (int) floor((time() - $emision) / 86400);
    }

    private function marcar(int $boletaId, string $estado, ?string $nota): void
    {
        Db::run('UPDATE boletas_sunat SET estado = ?, ultimo_error = ? WHERE boleta_id = ?', [
            $estado,
            $nota !== null ? mb_substr($nota, 0, 500) : null,
            $boletaId,
        ]);
    }
}
