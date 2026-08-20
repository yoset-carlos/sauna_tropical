# Módulo 10 — Productos y pérdidas

## Objetivo

Mantener catálogo, stock y mermas sin mezclarlos con el flujo de penalidades al cliente.

## Productos

- Lista paginada y buscable.
- Nombre, categoría, tipo, precio, stock y mínimo.
- Diferenciar VENTA, ALQUILER y SERVICIO.
- Servicios sin stock físico no deben aparentar inventario normal.
- Crear/editar y ajustar stock según permisos definidos.
- Alertas de stock accionables, no decorativas.

## Pérdidas de inventario

El módulo se mantiene.

- Registra merma o pérdida interna de inventario.
- Concepto, cantidad, motivo, usuario y fecha.
- Descuenta stock de forma coherente.
- No confundir con `artículo perdido por cliente`, que se gestiona en la cuenta y puede generar penalidad.

## Relación con Cocina

- Cocina puede consultar productos necesarios para agregar consumos.
- No debe ajustar stock ni administrar catálogo salvo decisión futura.

## Riesgo técnico

El código actual tiene reglas incompatibles de stock entre crear consumo, borrar, ajustar y editar una venta. La UI no debe ocultar esta deuda. Antes de declarar el módulo terminado debe existir una regla única y pruebas de concurrencia.

## Criterios de aceptación

- Búsqueda rápida con cientos de productos.
- No renderizar miles de nodos de una vez.
- Ajustes dejan historial.
- Pérdida interna y penalidad a cliente son conceptos separados.

