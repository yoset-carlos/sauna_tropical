# 01 — Flujo de negocio aprobado

## Modelo operativo

Existen dos computadoras:

- Recepción: ingresos, devoluciones, cobros, comprobantes y caja.
- Cocina: consulta de cuentas y registro de consumos/servicios.

Existe una sola caja física y no hay turnos. Se abre al comenzar el día y se cierra al finalizar, únicamente cuando ya no existen clientes dentro.

## Flujo principal

```text
ABRIR CAJA DEL DÍA
        ↓
REGISTRAR INGRESO DEL GRUPO
        ↓
CUENTA ACTIVA COMPARTIDA
        ├── Recepción agrega personas, consumos y devoluciones
        └── Cocina agrega consumos y opera temporizadores
        ↓
DEVOLVER LLAVES Y ALQUILERES
        ↓
CALCULAR SALDO REAL
        ├── Saldo > 0 → cobrar diferencia
        └── Saldo = 0 → finalizar salida sin pedir método de pago
        ↓
COMPROBANTE
        ├── Ticket
        └── Boleta electrónica
        ↓
CUENTA FINALIZADA
        ↓
CERRAR CAJA CUANDO NO HAYA CLIENTES
```

## Registro de ingreso

### Datos

- Cliente por DNI: opcional.
- Nombre: se ingresa manualmente cuando no se usa DNI o el autocompletado falla, especialmente con menores.
- Categorías de acceso: dinámicas y administrables.
- Categorías habituales: Niño, Adolescente, Adulto y Señor.
- Llaves entregadas: cantidad manual. No se calcula por número de personas.
- Consumos iniciales: opcionales.
- Pago adelantado: opcional.

### Reglas

- Los consumos pertenecen al grupo completo.
- No se separan por persona, llave ni casillero.
- Las categorías pueden agregarse, editarse o desactivarse únicamente por el administrador.
- Una categoría utilizada históricamente se desactiva; no se debe borrar de manera destructiva desde la UI.
- Si el DNI ya tiene una cuenta activa, se debe impedir una duplicación accidental y ofrecer abrir la cuenta existente.

## Pago adelantado

Pagar al ingreso no finaliza la visita.

- El importe queda registrado como pagado.
- La cuenta permanece activa mientras el cliente conserve llaves/alquileres o siga dentro.
- Cocina y Recepción pueden seguir agregando consumos.
- Al devolver las llaves se recalcula el saldo.
- Si hay nuevos consumos, se cobra únicamente la diferencia.
- Si no hay saldo, se muestra `Finalizar salida` y no se solicitan métodos de pago.
- El resumen final debe mostrar total, pago previo, consumos posteriores y saldo.

## Consumos

Tipos admitidos:

- Comidas.
- Bebidas.
- Productos generales.
- Alquileres.
- Duchas.
- Masajes.
- Sillones.
- Jacuzzi.
- Otros servicios configurados en el catálogo.

Los servicios temporizados pueden iniciarse y extenderse desde Cocina o Recepción.

## Devoluciones y pérdidas

- Solo Recepción registra devolución de llaves y alquileres.
- No se permite finalizar la cuenta con devoluciones pendientes.
- Recepción puede marcar un artículo como perdido.
- La penalidad no tiene precio fijo: Recepción ingresa el importe manualmente.
- La penalidad debe mostrar concepto, importe, responsable y motivo en el resumen y comprobante.
- Marcar `PERDIDO` debe generar realmente el cargo; el código actual no lo hace automáticamente y debe corregirse en el módulo correspondiente.

## Descuentos

- Recepción y Administrador pueden aplicar descuentos.
- Deben registrarse importe, motivo y usuario responsable.
- El descuento debe verse en el resumen antes de confirmar y en el comprobante.

## Métodos de pago

Únicamente:

- Efectivo.
- Yape.
- Mixto: efectivo + Yape.

No mostrar Plin, transferencia ni tarjeta.

El vuelto solo corresponde a efectivo y no cuenta como dinero cobrado.

## Comprobantes

La interfaz usa una sección profesional llamada `Comprobante`:

```text
Comprobante
[ Ticket ] [ Boleta electrónica ]
```

- Ticket es la opción predeterminada.
- La boleta electrónica es la única alternativa fiscal.
- No existe factura.
- La venta conserva su registro interno independientemente de lo que se imprima.
- El comprobante puede volver a imprimirse desde el detalle de la venta.
- La boleta electrónica puede emitirse posteriormente desde la venta si no se eligió durante el cobro.
- No presentar textos conversacionales como `¿Desea emitir una boleta?`.

## Cuenta finalizada

Después de cobrar o finalizar sin saldo:

- La cuenta deja de aparecer como activa.
- Se muestra el resultado en el mismo flujo.
- El comprobante queda listo para imprimir.
- Debe existir una salida clara hacia Cuentas activas.
- La venta queda disponible en Ventas y comprobantes.

