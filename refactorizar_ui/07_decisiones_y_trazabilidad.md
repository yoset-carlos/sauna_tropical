# 07 — Decisiones y trazabilidad

## Decisiones cerradas

| Tema | Decisión |
|---|---|
| Equipos | Una computadora en Recepción y una laptop en Cocina |
| Caja física | Una sola, sin turnos |
| Cierre | Prohibido si hay clientes dentro |
| Identificación | DNI opcional; nombre manual si no hay resultado |
| Categorías | Dinámicas; solo Administrador gestiona |
| Llaves | Cantidad manual |
| Pago inicial | Opcional; no finaliza la cuenta |
| Cuenta | Grupal |
| Cocina | Agrega todo tipo de consumo y opera temporizadores |
| Cocina y errores | Solo deshace lo recién agregado |
| Devoluciones | Recepción |
| Penalidad | Importe manual ingresado por Recepción |
| Descuento | Recepción y Administrador |
| Pagos | Efectivo, Yape y mixto |
| Factura | No existe |
| Boleta electrónica | Sí, como tipo de comprobante |
| Corrección cerrada | Solo Administrador, directa |
| Solicitudes de ajuste | Retirar del flujo principal |
| Reservas | Ocultar, no eliminar |
| Pérdidas | Mantener |
| Login | Conservar fotografías actuales |
| Referencia | Fula adaptado a verde, sin copia literal |

## Reglas aprobadas a partir de recomendaciones

- Las funciones peligrosas registran motivo y responsable.
- Recepción corrige consumos mientras la cuenta está activa.
- Después del cobro, solo Administrador corrige.
- Un DNI con cuenta activa no crea un duplicado accidental.
- La boleta puede emitirse posteriormente desde la venta.
- Saldo cero usa `Finalizar salida` y no muestra métodos de pago.
- Categorías históricas se desactivan en lugar de borrarse desde UI.

## Puntos que una IA no debe reinterpretar

- `Ticket` y `Boleta electrónica` son opciones visibles de comprobante; internamente puede existir un registro obligatorio de venta.
- `Pago adelantado` no equivale a salida.
- `Cocina puede ver el total` no significa que pueda cobrar o modificarlo.
- `Penalidad manual` no significa texto libre sin trazabilidad: debe tener concepto, monto, motivo y usuario.
- `Reservas ocultas` no significa borrar rutas, tablas o código.
- `Sin turnos` no significa caja permanentemente abierta: se abre y cierra por día.

## Deuda del código relevante al rediseño

- Usuario de caja fijo en `1`.
- Cocina tiene controles indebidos en el detalle actual.
- Rutas de consumos carecen de autorización completa.
- Marcar alquiler perdido no genera cargo automático.
- El flujo de egreso del frontend llama una ruta inexistente.
- Existen inconsistencias históricas en stock y múltiples boletas por ingreso.
- Reservas y solicitudes de ajuste existen pero no tienen uso real.

## Cómo registrar cambios futuros

Añadir una fila:

```text
Fecha | Módulo | Decisión anterior | Nueva decisión | Motivo | Aprobado por
```

No editar silenciosamente una regla aprobada si ya existe implementación basada en ella.

