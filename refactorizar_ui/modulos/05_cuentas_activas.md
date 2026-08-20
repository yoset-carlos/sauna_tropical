# Módulo 05 — Cuentas activas

## Objetivo

Ser el centro operativo de la visita. El usuario no debe ir a otros módulos para gestionar una cuenta.

## Lista

Cada tarjeta muestra únicamente información útil para identificar y actuar:

- Nombre o `Cliente general`.
- Código de ingreso.
- Hora/tiempo dentro.
- Personas.
- Llaves pendientes.
- Temporizadores críticos.
- Total, pago previo y saldo.
- Estado operativo.

## Acciones por rol

### Recepción

- Abrir detalle.
- Agregar consumo.
- Ajustar personas.
- Registrar devoluciones/pérdidas.
- Cobrar o finalizar salida.

### Cocina

- Abrir selector de consumos.
- Ver total aprobado.
- Iniciar/extender temporizadores.
- No mostrar las demás acciones.

### Administrador

- Todas las de Recepción.
- Anular ingreso por error desde una acción secundaria y peligrosa.

## Detalle unificado

Secciones:

- Resumen del grupo.
- Personas y acceso.
- Pagos realizados.
- Consumos.
- Servicios/temporizadores.
- Llaves y alquileres.
- Penalidades/descuentos aún no cobrados.
- Acción de salida según saldo y devoluciones.

## Rendimiento

- Tarjetas con datos suficientes para no abrir detalle por curiosidad.
- Carga estable y ligera.
- Refresco coordinado con Cocina.
- Hover breve mediante borde, tono y elevación máxima de 1–2 px.

## Criterios de aceptación

- Desde la cuenta se completa toda la visita.
- Cocina y Recepción ven actualizaciones concurrentes.
- El saldo se recalcula antes de cobrar.
- Cuenta pagada al inicio sigue visible hasta la salida.
- No se puede cobrar si faltan devoluciones.

