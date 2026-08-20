# Instrucciones para IA

## Propósito

Evitar implementaciones basadas en patrones genéricos o inferencias no confirmadas. Este archivo no sustituye las fichas: define cómo utilizarlas.

## Antes de tocar código

1. Leer `README.md`.
2. Leer `00_alcance_y_principios.md` a `08_mapa_del_codigo_actual.md`.
3. Leer la ficha completa del módulo en `modulos/`.
4. Inspeccionar los archivos actuales indicados en el mapa.
5. Revisar cambios sin confirmar del repositorio y no sobrescribir trabajo ajeno.
6. Declarar el alcance exacto de la parte a modificar.
7. No empezar otro módulo por conveniencia técnica sin comunicarlo.

## Jerarquía de fuentes

En caso de contradicción:

1. Instrucción nueva y explícita del responsable.
2. Decisiones aprobadas en esta carpeta.
3. Reglas verificadas en el backend y pruebas.
4. Comportamiento actual del frontend.
5. Documentación histórica fuera de esta carpeta.

El comportamiento actual no prevalece automáticamente: puede ser precisamente lo que debe refactorizarse.

## Prohibiciones

- No inventar nuevos métodos de pago.
- No agregar Factura.
- No activar Reservas.
- No permitir a Cocina cobrar, devolver o corregir consumos antiguos.
- No convertir pago adelantado en salida automática.
- No calcular llaves según personas.
- No hacer obligatorio el DNI.
- No crear categorías hardcodeadas.
- No reintroducir solicitudes de ajuste para Recepción.
- No reemplazar fotografías del login.
- No copiar el morado de la referencia.
- No ocultar un problema de backend mediante estilos.
- No implementar permisos únicamente escondiendo controles.

## Cuando falte una decisión

1. Buscar primero en todos los documentos de esta carpeta.
2. Buscar la regla en controladores, rutas, esquema y pruebas.
3. Clasificar el punto:
   - Visual reversible: elegir una opción coherente y documentarla.
   - Negocio/dinero/permisos/datos: detener esa decisión y preguntar.
4. Registrar la respuesta en `07_decisiones_y_trazabilidad.md`.

## Contrato por componente

Antes de implementar una pantalla o componente importante, dejar claro:

```text
Actor:      quién lo utiliza
Objetivo:   qué operación completa
Foco:       acción o dato principal
Datos:      fuente y estado
Permisos:   quién puede ver y ejecutar
Estados:    carga, vacío, error, éxito, disabled
Riesgo:     dinero, stock, comprobante o concurrencia
Salida:     siguiente paso tras completar
```

## Reglas de implementación UI

- Usar componentes existentes cuando su comportamiento sea correcto; refactorizarlos si su estilo global contradice el sistema visual.
- Extraer patrones reutilizados; no copiar cadenas extensas de utilidades.
- Usar tokens semánticos, no hex dispersos.
- Una pantalla tiene un foco principal.
- Animaciones menores de 300 ms, únicamente cuando aporten orientación.
- No usar `transition-all`.
- Mantener controles de al menos 40 px, preferentemente 44 px.
- Números monetarios y temporizadores usan cifras tabulares.
- Diseñar escritorio y móvil en la misma parte de trabajo.

## Reglas de datos y permisos

- Refrescar el total inmediatamente antes del cobro.
- Proteger doble envío.
- Considerar concurrencia entre Cocina y Recepción.
- Derivar identidad del usuario autenticado, no confiar en un `usuario_id` editable.
- Toda corrección cerrada registra antes/después, motivo, fecha y administrador.
- Descuento y penalidad registran motivo y responsable.

## Validación por módulo

Antes de marcarlo terminado:

- Build/typecheck correctos.
- Pruebas del backend afectado.
- Flujo feliz y errores relevantes.
- Rol autorizado y rol no autorizado.
- Escritorio y móvil.
- Teclado y foco.
- Carga, vacío y error.
- Sin regresión del flujo anterior aprobado.
- Documentación actualizada si hubo una decisión nueva.

## Entrega

Indicar siempre:

- Qué parte se implementó.
- Qué reglas se conservaron.
- Qué deuda o bloqueo queda.
- Qué pruebas se ejecutaron.
- Qué debe revisar visualmente el responsable.

