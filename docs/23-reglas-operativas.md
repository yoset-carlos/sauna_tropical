# Reglas operativas del sauna

El ingreso representa una visita. Los consumos y alquileres se cargan a esa visita. El pago registra el dinero recibido y se vincula a la caja que lo recibió. La salida confirma que la visita terminó y que los bienes prestados tienen un destino registrado.

## Casos y criterios de aceptación

| Prioridad | Caso | Regla y resultado esperado |
|---|---|---|
| Implementado | Un cajero registra S/ 0,001, un monto fuera de rango o un concepto vacío | Rechazar la operación antes de escribir. Mostrar el error específico. Un ingreso o egreso válido se registra con el usuario autenticado y la sesión abierta. |
| Alta | Dos terminales emiten al mismo tiempo, una por anticipo y otra por saldo | Asignar el correlativo mediante un único mecanismo transaccional por serie y local. Antes de agregar una restricción única, detectar duplicados históricos y cotejarlos con sus comprobantes. Probar ambos flujos en paralelo. |
| Alta | Se cobra o se retira efectivo mientras otro operador cierra la caja | Serializar el cierre y las escrituras del libro usando la misma sesión. Si se registra primero el movimiento, el cierre debe incluirlo o exigir un nuevo conteo. Si se cierra primero, la operación debe informar el cambio antes de registrar dinero en otro turno. Revisar cobros, anticipos, movimientos y correcciones en conjunto. |
| Alta | Se pierde la respuesta después de aceptar un cobro | Recuperar el resultado original con una clave de operación. El mismo intento devuelve el comprobante anterior. La misma clave con otro importe se rechaza. Aplicar también a anticipos y movimientos manuales. |
| Alta | El cliente abonó en otro turno, cambia el consumo y el saldo termina por debajo de cero | Conservar el anticipo con su turno y método. El saldo cero permite finalizar si se cumplen las reglas de devolución. Un saldo a favor inicia una devolución autorizada y deja constancia de monto, método y responsable. Definir con el negocio cómo se devuelve un pago mixto. |
| Alta | Dos cuentas intentan consumir la última unidad o se elimina un consumo histórico | Bloquear el producto al descontar. Una sola cuenta recibe la última unidad. Al revertir, reponer exactamente la cantidad descontada originalmente una sola vez. En registros antiguos sin evidencia del descuento, requerir revisión de inventario. |
| Media | Un grupo quiere salir y falta una llave o un alquiler | Mostrar el activo específico. Cerrar su asignación cuando se devuelve o cuando se registra la pérdida autorizada. Si el negocio permite cobrar mientras hay una devolución pendiente, recuperar el pago anterior al completar la salida. |
| Media | Extender un servicio invade el horario ya reservado o el cliente llega tarde | Aplicar la misma comprobación de capacidad al reservar, iniciar y extender. Definir minutos de tolerancia y política de adelantos para cancelaciones y ausencias. Registrar el motivo de cambios y excepciones. |
| Media | Se cambia el nombre o precio de una tarifa con visitas abiertas | Guardar categoría, cantidad y precio acordado en el detalle de la visita. Definir qué tarifa corresponde a personas que se incorporan más tarde. Probar el caso con un cambio de precio entre ingreso y salida. |
| Media | Se detecta un cobro equivocado después del arqueo | Mantener el historial del turno y registrar la corrección con referencia a la venta, motivo y responsable. Separar el efecto sobre el saldo, el movimiento real de dinero y el estado del comprobante para poder reconciliarlos. |

## Orden de implementación

1. Unificar correlativos y verificar unicidad con MariaDB. Los dos cálculos actuales consultan `MAX(numero)` en `BoletasController::processCheckout` e `IngresosController::emitirBoletaDeAnticipo`.
2. Coordinar cierre y escrituras de caja. `SesionCajaController::cerrar` comprueba la vigencia del conteo antes del cierre. La lectura del libro y el cierre todavía pueden intercalarse con una escritura concurrente.
3. Hacer recuperables los intentos de pago y registrar devoluciones. Probar un anticipo en un turno y un saldo en el siguiente, un pago mixto y un reintento tras perder la respuesta.
4. Unificar los cambios de inventario y probar la devolución de activos, las reservas y el historial de tarifas. El módulo de consumos ya realiza operaciones transaccionales. Hay que verificar el recorrido completo que incluye el ingreso, la anulación y el ajuste de ventas.

Las reglas de tolerancia en reservas, devoluciones y pérdidas requieren una decisión del negocio. Las pruebas de concurrencia necesitan dos conexiones a MariaDB sobre el mismo local.
