# Módulo 07 — Cobro y salida

## Objetivo

Cerrar una visita con seguridad, mostrando solo las decisiones necesarias para el estado real de la cuenta.

## Precondiciones

- La cuenta está activa.
- Los datos se refrescan antes de calcular.
- Todas las llaves fueron devueltas o marcadas como perdidas con penalidad.
- Todos los alquileres fueron devueltos o marcados como perdidos con penalidad.
- Existe caja abierta si hay saldo por cobrar.

## Resumen obligatorio

- Acceso por categorías.
- Consumos y servicios.
- Penalidades.
- Subtotal.
- Descuentos.
- Pago realizado al inicio.
- Saldo por cobrar.

El saldo es el punto focal. Los detalles pueden expandirse, pero no ocultarse por completo.

## Saldo cero

Si el pago inicial cubre todo y no existen consumos pendientes:

- No mostrar métodos de pago.
- Acción primaria: `Finalizar salida`.
- Confirmar devoluciones.
- Generar/mostrar resumen final.

## Saldo mayor a cero

### Métodos

- Efectivo.
- Yape.
- Mixto.

### Efectivo

- Campo `Recibido`.
- Mostrar vuelto en tiempo real.
- El vuelto no incrementa el total pagado.

### Yape

- Importe exacto por defecto.
- No mezclar visualmente con efectivo de caja.

### Mixto

- Campos Efectivo y Yape.
- Mostrar suma asignada, faltante o exceso.
- Impedir confirmación si el reparto no cuadra, salvo efectivo recibido con vuelto calculado de forma explícita.

## Descuento

- Recepción y Administrador.
- Importe manual.
- Motivo obligatorio.
- Mostrar responsable.
- Recalcular saldo antes de confirmar.

## Penalidad

- Recepción ingresa importe manual por pérdida.
- Concepto y motivo obligatorios.
- Se agrega como línea visible, no como total oculto.

## Comprobante

Sección profesional, no pregunta conversacional:

```text
Comprobante
[ Ticket ] [ Boleta electrónica ]
```

- Ticket predeterminado.
- Boleta electrónica muestra solo los datos requeridos.
- No existe Factura.

## Resultado

- Cobro exitoso.
- Total cobrado y distribución.
- Vuelto, si existe.
- Pago previo, si existe.
- Comprobante listo para imprimir.
- Acción `Volver a cuentas activas`.

## Fallos parciales

- Si cobro interno fue exitoso pero SUNAT falla, no repetir el cobro.
- Mostrar boleta como pendiente y permitir seguimiento/reintento administrativo.
- Nunca usar un mensaje ambiguo que invite a cobrar otra vez.

## Criterios de aceptación

- Pago inicial se resta siempre.
- No se cobra dos veces.
- No se finaliza con activos pendientes.
- Saldo cero no pide método.
- Solo aparecen métodos aprobados.
- Recibo se muestra dentro del flujo.

