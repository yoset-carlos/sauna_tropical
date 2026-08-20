# 03 — Arquitectura de información

## Objetivo

Reducir la navegación a tareas reconocibles. No organizar el menú según tablas, controladores o historia del sistema.

## Navegación de Recepción

### Operación

- Inicio.
- Nueva entrada.
- Cuentas activas.
- Caja.

### Gestión

- Ventas y comprobantes.
- Productos y pérdidas.
- Reportes.

### Más

- Personal, solo administrador.
- Configuración, solo administrador.
- Reservas, oculto mientras no se active.

## Navegación de Cocina

- Cuentas activas.
- Temporizadores, integrado en cuentas o como vista operativa si el volumen lo justifica.
- Productos disponibles, solo si aporta a la operación.

No necesita una copia reducida del menú de Recepción. Necesita un espacio de trabajo propio para agregar consumos rápidamente.

## Reglas de agrupación

- `Historial / Reajuste` deja de ser un concepto del menú.
- Se usa `Ventas y comprobantes` como único lugar para operaciones cerradas.
- Ticket, boleta electrónica, reimpresión y correcciones viven dentro del detalle de una venta.
- Productos y Pérdidas pueden compartir grupo visual, pero conservan flujos independientes.
- Reservas se elimina de la navegación visible, no del código ni la base.
- La apertura de caja puede aparecer de forma contextual al intentar manejar dinero; el usuario no debe buscarla manualmente.

## Escritorio

- Header fijo de 64 px.
- Sidebar expandida cercana a 280 px; puede colapsar si se conserva legibilidad.
- Área principal con ancho fluido y separaciones de 24–32 px.
- Navegación agrupada con rótulos discretos.
- Opción activa con fondo verde suave y línea vertical verde.

## Móvil

- Barra superior compacta.
- Drawer lateral con navegación permitida por rol.
- Acción frecuente accesible sin recorrer todo el menú.
- El drawer se cierra al navegar.
- No duplicar todas las acciones en barra inferior y drawer sin una razón operativa.

## Regla de contexto

Cuando una acción dependa de una entidad, debe comenzar desde esa entidad:

- Agregar consumo → desde la cuenta.
- Devolver llave → desde la cuenta.
- Cobrar → desde la cuenta.
- Reimprimir → desde la venta.
- Corregir pago → desde la venta.
- Reabrir conteo → desde el detalle de caja.

