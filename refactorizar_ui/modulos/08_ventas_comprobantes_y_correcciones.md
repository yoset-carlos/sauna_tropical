# Módulo 08 — Ventas, comprobantes y correcciones

## Objetivo

Reunir en un solo lugar la consulta y todas las acciones sobre operaciones ya cerradas.

## Sustituye conceptualmente

- Historial.
- Reajuste como módulo separado.
- Reimpresión dispersa.
- Vista aislada de boleta.

## Lista

Columnas/datos principales:

- Fecha y hora.
- Cliente/código de ingreso.
- Total.
- Método: Efectivo, Yape o Mixto.
- Tipo/estado de comprobante.
- Estado de venta: válida, corregida o anulada.

Filtros:

- Fecha/rango.
- Cliente o código.
- Método de pago.
- Comprobante.
- Estado.

No mezclar visualmente tickets y boletas sin indicar claramente su tipo.

## Detalle de venta

Secciones:

1. Resumen de la visita.
2. Personas y acceso.
3. Productos, alquileres, servicios y penalidades.
4. Pago inicial y pago final.
5. Métodos de pago.
6. Descuento.
7. Comprobante interno/electrónico.
8. Historial de cambios.

## Acciones comunes

- Ver.
- Volver a imprimir ticket.
- Ver/imprimir boleta electrónica.
- Emitir boleta electrónica posteriormente cuando corresponda.

## Acciones administrativas

Solo Administrador:

- Corregir método.
- Corregir distribución Efectivo/Yape.
- Corregir importe.
- Corregir personas/tarifas.
- Corregir productos/servicios.
- Anular venta.
- Reemitir boleta rechazada cuando corresponda.

Todas viven en el detalle. No se obliga a navegar a otra pantalla.

## Corrección

- No existe solicitud de aprobación de Recepción.
- Administrador abre `Corregir venta`.
- Muestra valores anteriores y nuevos.
- Motivo obligatorio.
- Vista previa del impacto en caja, venta y comprobante.
- Confirmación reforzada.
- Registrar usuario, fecha, motivo y campos modificados.
- Si existe boleta SUNAT, advertir si requiere baja, reemisión o nota de crédito.

## Anulación

- Acción visualmente secundaria y peligrosa.
- Motivo obligatorio.
- Explicar impacto en stock, caja y SUNAT.
- No equiparar anulación interna con anulación fiscal.

## Casos complejos existentes

- Un ingreso puede tener comprobante de pago inicial y otro del saldo.
- Existen ingresos históricos con varias boletas activas.
- El detalle debe representar pagos de una visita sin asumir una relación uno a uno.
- Antes de cambiar backend, definir una regla técnica para seleccionar/relacionar los comprobantes correctos.

## Criterios de aceptación

- Reimpresión y corrección se encuentran desde la venta.
- Recepción no ve controles administrativos.
- Ticket y boleta tienen orden claro.
- Cambios quedan auditados.
- No se repite el cobro por confundir una emisión fallida.

