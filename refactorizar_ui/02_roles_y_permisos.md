# 02 — Roles y permisos

Los permisos descritos aquí deben verificarse en frontend y API.

## Matriz funcional

| Acción | Recepción | Cocina | Administrador |
|---|:---:|:---:|:---:|
| Ver cuentas activas | Sí | Sí | Sí |
| Crear ingreso | Sí | No | Sí |
| Identificar cliente | Sí | No | Sí |
| Cambiar personas/categorías en cuenta activa | Sí | No | Sí |
| Agregar consumos | Sí | Sí | Sí |
| Agregar alquileres y servicios | Sí | Sí | Sí |
| Iniciar/extender temporizadores | Sí | Sí | Sí |
| Deshacer consumo recién agregado | Sí | Sí | Sí |
| Corregir consumo antiguo en cuenta activa | Sí | No | Sí |
| Eliminar un ingreso | No | No | Sí |
| Registrar devolución de llave | Sí | No | Sí |
| Registrar devolución de alquiler | Sí | No | Sí |
| Marcar artículo perdido | Sí | No | Sí |
| Ingresar penalidad manual | Sí | No | Sí |
| Aplicar descuento | Sí | No | Sí |
| Cobrar/finalizar salida | Sí | No | Sí |
| Elegir/emitir comprobante | Sí | No | Sí |
| Abrir/cerrar caja | Sí | No | Sí |
| Registrar movimiento de caja | Sí | No | Sí |
| Ver historial financiero | Sí | No | Sí |
| Corregir venta cerrada | No | No | Sí |
| Anular venta | No | No | Sí |
| Administrar categorías/tarifas | No | No | Sí |
| Administrar personal/configuración | No | No | Sí |

## Recepción

### Navegación visible

- Inicio.
- Nueva entrada.
- Cuentas activas.
- Caja.
- Ventas y comprobantes.
- Productos y pérdidas, según acceso operativo acordado.
- Reportes si se conserva para este rol.
- Más.

### Restricciones

- No corrige ventas ya cerradas.
- No anula ingresos o ventas.
- No administra categorías, usuarios ni configuración estructural.

## Cocina

### Inicio recomendado

La primera pantalla de Cocina debe ser Cuentas activas o una variante enfocada en consumos, no un dashboard financiero.

### Información visible

- Nombre/código de la cuenta.
- Hora de ingreso.
- Personas, si ayuda a identificar al grupo.
- Productos y servicios disponibles.
- Precio unitario y total de la cuenta, aprobado por el responsable.
- Temporizadores.

### Acciones visibles

- Buscar cuenta.
- Agregar cualquier consumo permitido.
- Iniciar/extender temporizadores.
- Deshacer el consumo recién agregado antes de salir del flujo.

### Acciones que no deben existir en su UI

- Cobrar.
- Seleccionar método de pago.
- Emitir comprobantes.
- Modificar personas.
- Devolver llaves o alquileres.
- Marcar pérdidas.
- Aplicar descuentos o penalidades.
- Eliminar cuentas.
- Corregir consumos antiguos.
- Ver caja, historial financiero, reajustes o administración.

## Administrador

Tiene acceso a toda la operación y a las excepciones:

- Corregir ventas cerradas directamente.
- Anular ventas/ingresos con confirmación y motivo.
- Reabrir un conteo de caja si hubo error.
- Administrar categorías, tarifas, productos, usuarios y configuración.
- Consultar historial de cambios.

No existe flujo de solicitud de ajuste. Como solo el administrador puede corregir una venta cerrada, el circuito solicitud → aprobación → retorno del cajero se retira de la experiencia principal.

## Diferencias actuales que deben resolverse

- Cocina actualmente puede acceder a controles de devolución, pérdida y eliminación de consumos desde el detalle.
- Las rutas de consumos no aplican completamente la matriz de permisos.
- Cocina puede entrar a pantallas generales que no necesita.
- Caja utiliza internamente el usuario fijo `1`; debe atribuir acciones al usuario autenticado de Recepción.
- El identificador de usuario todavía viaja en varias peticiones; no debe aceptarse como autoridad cuando se endurezca cada módulo.

