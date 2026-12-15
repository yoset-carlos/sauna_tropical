<?php

namespace Tests\Unit;

use App\Support\CicloLocal;
use Carbon\CarbonImmutable;
use PHPUnit\Framework\TestCase;

final class CicloLocalTest extends TestCase
{
    private function local(): object
    {
        return (object) [
            'comercial' => 'Activo', 'plan' => 'Esencial', 'sesiones' => 3,
            'vence' => CarbonImmutable::parse('2026-12-10 08:15:00', 'America/Lima')->timestamp,
            'suspendido' => null, 'archivado' => null, 'bloqueo' => null,
        ];
    }

    public function test_tolerancia_solo_para_renovaciones(): void
    {
        $a = $this->local();
        self::assertSame([], CicloLocal::evaluar($a, $a->vence - 1));
        self::assertSame('En tolerancia', CicloLocal::evaluar($a, $a->vence)['comercial']);
        self::assertSame('En tolerancia', CicloLocal::evaluar($a, $a->vence + 172799)['comercial']);
        self::assertSame('Suspendido', CicloLocal::evaluar($a, $a->vence + 172800)['comercial']);
        $a->plan = null;
        $a->comercial = 'En prueba';
        self::assertSame('Suspendido', CicloLocal::evaluar($a, $a->vence)['comercial']);
    }

    public function test_archivado_solo_tras_noventa_dias_por_falta_de_pago(): void
    {
        $a = $this->local();
        $a->suspendido = $a->vence + 172800;
        $a->comercial = 'Suspendido';
        $a->bloqueo = 'Falta de pago';
        $cut = $a->suspendido + 90 * 86400;
        self::assertSame([], CicloLocal::evaluar($a, $cut - 1));
        $archive = CicloLocal::evaluar($a, $cut);
        self::assertSame('Archivado', $archive['comercial']);
        self::assertSame(4, $archive['sesiones']);
        self::assertSame($cut, $archive['archivado']);
        self::assertSame('2028-03-12', CarbonImmutable::createFromTimestamp($archive['revision_baja'], 'America/Lima')->toDateString());
        self::assertSame([], CicloLocal::evaluar((object) ($archive + (array) $a), $cut + 500 * 86400));
        foreach (['Seguridad', 'Solicitud del cliente'] as $reason) {
            $a->bloqueo = $reason;
            self::assertSame([], CicloLocal::evaluar($a, $cut + 1));
        }
    }
}
