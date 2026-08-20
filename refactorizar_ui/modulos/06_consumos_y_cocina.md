# Módulo 06 — Consumos y Cocina

## Objetivo

Agregar consumos a una cuenta con el mínimo de pasos y sin otorgar a Cocina acciones financieras o de devolución.

## Catálogo visible

- Comidas.
- Bebidas.
- Productos generales.
- Alquileres.
- Duchas.
- Masajes.
- Sillones.
- Jacuzzi.
- Servicios configurados.

La visibilidad puede respetar ubicación/categoría del producto, pero el responsable aprobó que Cocina pueda agregar todos los tipos relacionados con consumo.

## Flujo

1. Buscar o seleccionar cuenta.
2. Abrir `Agregar consumo`.
3. Buscar por nombre o filtrar por categoría.
4. Tocar una tarjeta para agregar una unidad.
5. Repetir para aumentar cantidad.
6. Mostrar resumen inmediato de lo agregado.
7. Permitir deshacer lo agregado en la sesión actual.
8. Finalizar y volver a la cuenta.

## Deshacer

- Cocina puede deshacer únicamente lo recién agregado dentro del flujo actual.
- Al cerrar el panel, la corrección de consumos anteriores corresponde a Recepción o Administrador.
- No mostrar un icono de eliminar global a Cocina en el historial completo.
- El backend debe aplicar la misma regla o una política equivalente verificable.

## Tarjetas de productos

- Nombre completo legible.
- Precio visible.
- Stock cuando sea relevante.
- Tipo/categoría.
- Cantidad agregada.
- Estado sin stock no clicable y explicado.
- Hover breve en escritorio; feedback de presión en táctil.

## Servicios y temporizadores

- Al agregar un servicio temporizado, indicar duración antes de confirmar.
- Permitir iniciar y extender desde Cocina y Recepción.
- Distinguir `Pendiente de inicio`, `Activo`, `Por vencer`, `Vencido` y `Finalizado`.
- Extender debe mostrar duración añadida y costo antes de confirmar.

## Concurrencia

- Un consumo agregado por Cocina debe reflejarse en Recepción.
- El stock debe verificarse al confirmar, no solo al cargar catálogo.
- Evitar doble registro por doble clic.
- Si la cuenta ya se cerró, cancelar el agregado y mostrar explicación.

## Criterios de aceptación

- Cocina completa un agregado frecuente en pocos toques.
- Puede ver precios y total, pero no cobrar.
- No puede devolver, perder, descontar ni eliminar consumos antiguos.
- Los temporizadores se sincronizan en ambos equipos.

