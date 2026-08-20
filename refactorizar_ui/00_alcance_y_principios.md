# 00 — Alcance y principios

## Objetivo real

Refactorizar la experiencia completa para que Recepción y Cocina puedan realizar sus operaciones habituales sin memorizar rutas, interpretar términos técnicos ni atravesar procedimientos innecesarios.

El éxito no se mide por cuántas pantallas cambien de color. Se mide por:

- Menos decisiones visibles por tarea.
- Menos navegación entre módulos para completar una operación.
- Acciones frecuentes encontrables a simple vista.
- Errores prevenidos antes de afectar caja, stock o comprobantes.
- Interfaces distintas y enfocadas según el rol.
- Estados comprensibles sin capacitación técnica.

## Persona principal: Recepción

Trabaja en una computadora ubicada en recepción. Registra grupos, controla cuentas activas, recibe llaves y alquileres, cobra, emite comprobantes y opera una caja física. Necesita rapidez, exactitud y continuidad durante la atención presencial.

## Persona secundaria: Cocina

Trabaja desde una laptop. Consulta cuentas activas y agrega comidas, bebidas, productos, alquileres y servicios. Puede iniciar o extender temporizadores. No maneja dinero ni devoluciones.

## Sensación buscada

Operativa, tranquila y precisa: como un mostrador bien organizado. Debe sentirse estable durante el uso repetido, no espectacular. La interfaz no debe pedir atención sobre sí misma.

## Principios obligatorios

### Una tarea, un lugar

- Una cuenta activa concentra personas, consumos, servicios, pagos previos, llaves y alquileres.
- Una venta cerrada concentra comprobantes, reimpresión, correcciones e historial.
- Caja concentra apertura, movimientos, conteo, cierre e historial de caja.

### Divulgación progresiva

- Las acciones principales permanecen visibles.
- Las acciones excepcionales aparecen en el detalle o menú secundario.
- Las acciones peligrosas requieren confirmación y motivo.
- Las funciones ocultas no ocupan navegación principal.

### Lenguaje de negocio

Usar palabras que el personal utiliza:

- `Cuenta activa`, no entidades técnicas.
- `Corregir pago`, no `reajustar método` aislado.
- `Finalizar salida`, cuando el saldo ya es cero.
- `Volver a imprimir`, no `regenerar documento`.
- `Comprobante`, con opciones `Ticket` y `Boleta electrónica`.

### Prevención antes que explicación

- No permitir cerrar caja con clientes dentro.
- No permitir cobrar con llaves o alquileres pendientes.
- No permitir duplicar una cuenta activa del mismo cliente sin resolver la existente.
- No ofrecer métodos de pago no utilizados.
- No mostrar controles sin permiso.

## Fuera de alcance inicial

- Reemplazar las fotografías del login.
- Implementar factura electrónica.
- Activar Reservas.
- Crear turnos de caja múltiples.
- Separar consumos por persona o llave.
- Rediseñar el modelo de tarifas sin una fase técnica específica.
- Eliminar módulos o datos ocultos.

