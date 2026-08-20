# Módulo 01 — Acceso y login

## Objetivo

Permitir que el personal ingrese con claridad, conservando la identidad fotográfica actual.

## Decisiones inamovibles

- Conservar `sauna.webp`, `recepcion.webp` y `piscina.webp`.
- No reemplazar las fotografías por la referencia de Fula.
- No convertir el acceso en un dashboard.
- Mantener autenticación por usuario/contraseña.

## Flujo

1. Ingresar credenciales.
2. Si el usuario tiene un solo rol, entrar directamente a su espacio.
3. Si tiene varios roles, mostrar selección de rol con explicación breve.
4. Recepción entra al estado operativo/caja.
5. Cocina entra a cuentas activas enfocadas en consumos.

## UI

- Panel fotográfico preservado.
- Formulario con jerarquía sobria y verde como acción.
- Mensajes de error en el campo o bloque de formulario.
- Botón con estado cargando que evita doble envío.
- En móvil, priorizar formulario sin perder acceso a la imagen de marca.

## Criterios de aceptación

- Las imágenes siguen presentes y sin deformación.
- Error de credenciales no borra el usuario ingresado.
- La selección de rol no aparece si es innecesaria.
- El foco y autocompletado funcionan correctamente.

