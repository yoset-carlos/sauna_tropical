# Módulo 09 — Caja

## Objetivo

Gestionar una sola caja física diaria con trazabilidad y un cierre que no pueda copiar el valor esperado.

## Modelo aprobado

- No existen turnos.
- Se abre al comenzar el día.
- Se cierra al finalizar.
- No puede cerrarse con cuentas activas/clientes dentro.
- Cocina nunca opera caja.
- La sesión debe atribuirse al usuario autenticado; no al usuario fijo `1`.

## Apertura

- Monto inicial obligatorio, permite cero.
- Nota opcional.
- Si Recepción intenta cobrar sin caja, ofrecer apertura en contexto.
- No redirigir sin explicación.

## Estado abierto

- Indicador compacto persistente en Header de Recepción.
- Vista de caja con apertura, tiempo abierta y movimientos.
- Separar efectivo físico de Yape.
- Yape es informativo; no entra al efectivo esperado.

## Movimientos manuales

- Ingreso o egreso.
- Monto mayor que cero.
- Concepto/motivo obligatorio.
- Usuario y fecha automáticos.
- Corregir llamada actual de egreso para usar la ruta válida.

## Cierre a ciegas

1. Verificar que no haya cuentas activas.
2. Recepción cuenta efectivo sin ver esperado.
3. Registrar el monto contado una sola vez.
4. Revelar esperado y diferencia.
5. Confirmar cierre.

No mostrar la cifra esperada encima del campo de conteo.

## Error de digitación

- Administrador puede reabrir el conteo.
- Debe quedar registro de la reapertura.
- Recepción no puede cambiar silenciosamente el monto contado.

## Fórmula

```text
efectivo esperado = monto inicial
                  + ventas en efectivo
                  + ingresos manuales
                  - egresos
```

Yape no entra al cajón.

## Criterios de aceptación

- Caja pertenece al usuario real.
- No cierra con clientes.
- Conteo no revela esperado antes de guardar.
- Egresos afectan fórmula.
- Historial conserva cifras congeladas del cierre.

