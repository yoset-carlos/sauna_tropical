# 06 — Plan de implementación por módulos

## Método obligatorio

Cada módulo sigue este ciclo:

1. Revisar ficha funcional y código actual.
2. Dibujar estructura/wireframe de escritorio y móvil.
3. Confirmar con el responsable si cambia una decisión costosa.
4. Implementar únicamente el módulo en alcance.
5. Aplicar permisos en frontend y API cuando corresponda.
6. Ejecutar typecheck/build/tests relevantes.
7. Verificar visualmente escritorio y móvil.
8. Probar roles Recepción, Cocina y Administrador.
9. Actualizar documentación si se aprueba una variación.

## Orden recomendado

### Fase 0 — Reglas técnicas que bloquean una UX correcta

- Identidad real del usuario en caja; retirar el usuario fijo `1`.
- Permisos reales de consumos, devoluciones, cobro y correcciones.
- Cargo real por pérdida manual.
- Registrar motivo/responsable de descuentos y penalidades.
- Corregir endpoint de egresos del frontend.
- Definir coherencia de boletas múltiples por adelanto y saldo.

No es necesario resolver toda la deuda técnica antes de dibujar, pero no se debe presentar una UI como terminada si su acción principal escribe datos incorrectos.

### Fase 1 — Fundamentos y estructura global

- Tokens.
- Tipografía.
- Botones, campos, badges, tarjetas, modal y tabla.
- Header, sidebar y drawer móvil.
- Navegación específica por rol.

### Fase 2 — Flujo principal de Recepción

1. Nuevo ingreso.
2. Cuentas activas.
3. Detalle unificado de cuenta.
4. Cobro y salida.
5. Resultado/comprobante.

### Fase 3 — Cocina

- Lista enfocada de cuentas.
- Selector rápido de consumo.
- Deshacer reciente.
- Temporizadores.
- Actualización concurrente.

### Fase 4 — Operaciones cerradas

- Ventas y comprobantes.
- Reimpresión.
- Emisión posterior de boleta.
- Corrección directa por administrador.
- Historial de cambios.

### Fase 5 — Caja

- Apertura diaria.
- Estado contextual.
- Movimientos.
- Conteo a ciegas.
- Bloqueo por clientes activos.
- Cierre e historial.

### Fase 6 — Gestión

- Productos y pérdidas.
- Reportes.
- Administración.
- Dashboard reducido.

### Fase 7 — Acceso

- Armonizar login sin reemplazar fotografías.
- Selección de rol solo si el usuario posee más de uno.

### Fase 8 — Limpieza y validación final

- Rutas/módulos ocultos.
- Estados vacíos, carga y error.
- Accesibilidad.
- Rendimiento.
- Pruebas E2E de los flujos centrales.

## Pruebas funcionales mínimas

- Recepción registra un grupo sin DNI y con nombre manual.
- DNI que no responde permite continuar.
- Cuenta pagada al inicio permanece activa.
- Cocina agrega consumo y Recepción lo ve sin recargar.
- Cocina deshace su último consumo, pero no elimina uno antiguo.
- Recepción registra una pérdida con cargo manual.
- Cobro resta correctamente el pago inicial.
- Saldo cero finaliza sin solicitar método.
- Pago mixto calcula efectivo/Yape y vuelto correctamente.
- Ticket y boleta electrónica se distinguen.
- Administrador corrige una venta desde el detalle.
- Cocina no puede cobrar por UI ni API.
- Caja no cierra con cuentas activas.
- Caja cierra con conteo a ciegas cuando no hay clientes.

