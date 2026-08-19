<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Support\Facturacion\AnuladorBoleta;
use App\Support\Facturacion\ClienteFacturacion;
use App\Support\Facturacion\EmisorBoleta;
use Illuminate\Console\Command;

/**
 * Emite las boletas que se quedaron atrás y sondea las que están en vuelo.
 *
 * Pensado para correr cada minuto desde el cron del hosting:
 *
 *   * * * * * cd ~/public_html/api && php artisan facturacion:pendientes >/dev/null 2>&1
 *
 * Es lo que hace que una caída de SUNAT no se traduzca en ventas sin
 * comprobante: el cobro nunca se bloquea, y esto recoge lo que quedó pendiente
 * en cuanto la API vuelve.
 *
 * Cada pasada tiene techo (`--limite`) para que un atasco de cientos de boletas
 * no deje al cron solapándose consigo mismo. Lo que no entre en una pasada
 * entra en la siguiente.
 */
final class FacturacionPendientes extends Command
{
    protected $signature = 'facturacion:pendientes
                            {--limite=50 : Máximo de boletas por pasada}
                            {--boleta= : Emite SOLO esta boleta interna, sin esperar a su turno}';

    protected $description = 'Emite las boletas electrónicas pendientes y actualiza el estado de las enviadas';

    public function handle(): int
    {
        if (!ClienteFacturacion::habilitada()) {
            // No es un error: en local y durante el harness está apagada a
            // propósito. Se dice y se sale con éxito, para no llenar de ruido
            // el log del cron.
            $this->comment('La facturación electrónica está desactivada. Nada que hacer.');

            return self::SUCCESS;
        }

        if ($this->option('boleta') !== null) {
            return $this->emitirUna((int) $this->option('boleta'));
        }

        $limite = (int) $this->option('limite');

        $resumen = (new EmisorBoleta())->procesarCola($limite);

        // Las anulaciones también viajan por ticket asíncrono: SUNAT acepta el
        // resumen primero y resuelve después.
        $anuladas = (new AnuladorBoleta())->refrescarAnulaciones($limite);

        $this->info(sprintf(
            'Emitidas: %d · Actualizadas: %d · Fallidas: %d · Anulaciones confirmadas: %d',
            $resumen['emitidas'],
            $resumen['refrescadas'],
            $resumen['fallidas'],
            $anuladas,
        ));

        return self::SUCCESS;
    }

    /**
     * Emite una boleta concreta y cuenta qué pasó.
     *
     * Sirve para dos cosas: la prueba de extremo a extremo tras configurar el
     * tenant, y reemitir desde consola cuando nadie puede entrar a la interfaz.
     *
     * Emite un documento fiscal DE VERDAD. Con `entorno: production` en el
     * tenant, lo que salga de aquí ya no se borra: se anula.
     */
    private function emitirUna(int $boletaId): int
    {
        $boleta = \App\Support\Db::one('SELECT id, serie, numero, total FROM boletas WHERE id = ?', [$boletaId]);

        if (!$boleta) {
            $this->error("No existe la boleta interna $boletaId.");

            return self::FAILURE;
        }

        $emisor = new EmisorBoleta();
        $emisor->registrar($boletaId);
        $emisor->intentar($boletaId);

        $fila = \App\Support\Db::one('SELECT * FROM boletas_sunat WHERE boleta_id = ?', [$boletaId]);

        if (!$fila) {
            $this->error('No se pudo construir el comprobante. Mira storage/logs/laravel.log.');

            return self::FAILURE;
        }

        $this->line(sprintf('Boleta interna %s-%s por S/ %s', $boleta['serie'], $boleta['numero'], $boleta['total']));
        $this->line('Estado          : ' . $fila['estado']);
        $this->line('Número SUNAT    : ' . ($fila['numero_completo'] ?? '—'));
        $this->line('Total declarado : S/ ' . $fila['total_enviado']);

        if ($fila['sunat_description']) {
            $this->line('SUNAT dice      : ' . $fila['sunat_description']);
        }

        if ($fila['ultimo_error']) {
            $this->warn('Último error    : ' . $fila['ultimo_error']);
        }

        return in_array($fila['estado'], ['EMITIDA', 'ACEPTADA'], true) ? self::SUCCESS : self::FAILURE;
    }
}
