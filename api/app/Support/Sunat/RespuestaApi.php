<?php

declare(strict_types=1);

namespace App\Support\Sunat;

/**
 * Resultado normalizado de una llamada a la API de facturación.
 *
 * La API responde SIEMPRE con el mismo sobre —`{estado, mensaje, datos}`— pero
 * los fallos llegan por cuatro caminos distintos: sin red, HTTP 5xx, HTTP 4xx
 * con cuerpo JSON, y HTTP 200 con `estado: "error"`. Esta clase los aplana a uno
 * solo para que quien la use no tenga que distinguirlos.
 *
 * `reintentable` es la distinción que de verdad importa: un fallo de red o un
 * 502 se reintenta; un 422 —el DNI mal, la serie que no existe— se reintentaría
 * eternamente con el mismo resultado, y cada intento gasta cuota del plan.
 */
final class RespuestaApi
{
    private function __construct(
        public readonly bool $ok,
        public readonly int $http,
        public readonly array $datos,
        public readonly string $mensaje,
        public readonly array $errores,
        public readonly ?string $codigoError,
        public readonly bool $reintentable,
    ) {}

    public static function exito(int $http, array $datos, string $mensaje): self
    {
        return new self(true, $http, $datos, $mensaje, [], null, false);
    }

    public static function fallo(
        int $http,
        string $mensaje,
        array $errores = [],
        ?string $codigoError = null,
        bool $reintentable = false,
    ): self {
        return new self(false, $http, [], $mensaje, $errores, $codigoError, $reintentable);
    }

    /**
     * Mensaje para guardar en `boletas.sunat_mensaje` y enseñar al cajero.
     *
     * Los errores de validación de la API vienen anidados por campo
     * (`{"cliente.tipo_doc": ["..."]}`); sin aplanarlos, la columna guardaría
     * «Error de validación» y no habría forma de saber qué campo falló.
     */
    public function detalle(): string
    {
        if ($this->errores === []) {
            return $this->mensaje;
        }

        $partes = [];
        foreach ($this->errores as $campo => $mensajes) {
            $texto = is_array($mensajes) ? implode(' ', $mensajes) : (string) $mensajes;
            $partes[] = is_string($campo) ? "$campo: $texto" : $texto;
        }

        return $this->mensaje . ' — ' . implode(' | ', $partes);
    }
}
