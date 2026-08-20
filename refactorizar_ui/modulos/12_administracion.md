# Módulo 12 — Administración

## Objetivo

Concentrar configuraciones poco frecuentes y peligrosas lejos de la operación cotidiana.

## Acceso

Solo Administrador, en UI y API.

## Personal

- Crear, editar, activar y desactivar usuarios.
- Asignar roles.
- No borrar usuarios con historial; desactivar.
- No permitir autoeliminación.
- Explicar por qué un usuario no puede eliminarse.

## Categorías y tarifas

- Agregar, editar y desactivar categorías.
- Categorías habituales no se hardcodean en UI.
- Mostrar advertencia técnica antes de operaciones que alteren estructura actual.
- Preferir desactivar a eliminar.
- Conservar historial de precios/categorías cuando se implemente la mejora técnica.

## Configuración

- Agrupar por dominio: negocio, comprobantes, servicios y sistema.
- No exponer `fix-schema` como una acción cotidiana.
- Una acción que reescribe datos debe advertir impacto exacto.

## Correcciones

El acceso a correcciones de ventas nace en Ventas y comprobantes, no en una bandeja de solicitudes.

## Criterios de aceptación

- Ningún rol no administrador puede abrir rutas ni llamar escrituras.
- Acciones peligrosas explican impacto.
- Configuración no usa términos de base de datos como lenguaje principal.

