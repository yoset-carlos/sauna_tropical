# Módulo 13 — Reservas ocultas

## Decisión

Reservas se oculta de la navegación inicial porque no tiene uso real. No se elimina código, rutas, tablas ni datos.

## Implicaciones

- No dedicar espacio del menú principal.
- No incluir métricas de reservas en Inicio.
- No precargar endpoints de reservas desde navegación oculta.
- Conservar capacidad de reactivación futura.

## Si se reactiva

Debe realizarse una validación específica del negocio:

- Recursos realmente reservables.
- Capacidad por recurso.
- Duración.
- Adelanto.
- Estados PENDIENTE, CONFIRMADA, COMPLETADA, CANCELADA y NO_SHOW.
- Conversión de reserva en ingreso.
- Política de borrado: actualmente existe borrado físico y no debe asumirse correcto.

No reactivar el módulo solo porque la implementación ya existe.

