<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Support\Sunat\EmisorBoletas;
use Illuminate\Console\Command;

/**
 * Barrido de la facturación electrónica. Pensado para un cron cada minuto.
 *
 * El checkout ya intenta emitir en caliente, así que en un día normal este
 * comando no encuentra nada que hacer. Existe para los días que no son normales:
 * la API caída, el hosting sin salida a internet, el PHP que murió a mitad. En
 * esos casos la boleta se quedó marcada como `pendiente` y esto la recoge.
 *
 * En el hosting compartido no hay `queue:work` ni supervisor; hay cron. Por eso
 * la resiliencia vive en un comando y no en una cola:
 *
 *     * * * * * cd ~/public_html/api && php artisan sunat:emitir >> storage/logs/sunat.log 2>&1
 *
 * Es idempotente y se puede solapar sin peligro: `EmisorBoletas` reclama cada
 * fila con un UPDATE condicional antes de tocar la API.
 */
final class EmitirBoletasSunat extends Command
{
    protected $signature = 'sunat:emitir
                            {--limite=30 : Cuántas boletas procesar como máximo en esta pasada}';

    protected $description = 'Emite las boletas pendientes ante SUNAT y refresca el estado de las que están en vuelo';

    public function handle(EmisorBoletas $emisor): int
    {
        if (!$emisor->habilitada()) {
            $this->warn('La facturación electrónica está desactivada (FACTURACION_HABILITADO).');

            return self::SUCCESS;
        }

        $resumen = $emisor->barrer((int) $this->option('limite'));

        $this->info(sprintf(
            '[%s] emitidas=%d refrescadas=%d fallidas=%d revisar=%d atascadas=%d',
            date('Y-m-d H:i:s'),
            $resumen['emitidas'],
            $resumen['refrescadas'],
            $resumen['fallidas'],
            $resumen['revisar'],
            $resumen['atascadas'],
        ));

        /*
         * `revisar` es lo único que necesita una persona: son boletas donde no
         * sabemos si el comprobante llegó a crearse. Se avisa en cada pasada
         * para que no se queden enterradas en el log.
         */
        $aMano = $resumen['revisar'] + $resumen['atascadas'];

        if ($aMano > 0) {
            $this->error(
                $aMano . ' boleta(s) requieren revisión manual: comprueba en el panel de facturación si el '
                . 'comprobante existe antes de reintentarlas desde la pantalla de la boleta.'
            );
        }

        return self::SUCCESS;
    }
}
