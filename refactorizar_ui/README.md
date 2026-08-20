# Refactorización UI — Sauna Tropical

Esta carpeta es la fuente de verdad para el rediseño funcional y visual del sistema. Debe leerse antes de modificar cualquier pantalla relacionada con la refactorización.

## Regla para humanos e IA

1. No asumir reglas de negocio que no estén escritas aquí.
2. No convertir el rediseño en un cambio meramente visual.
3. Una operación debe comenzar, continuar y terminar en el mismo contexto siempre que sea posible.
4. Las funciones poco frecuentes no deben competir con las tareas diarias.
5. Los permisos deben aplicarse en frontend y backend; ocultar un botón no protege una operación.
6. No implementar todos los módulos a la vez. Se analiza, aprueba, implementa y verifica uno por uno.
7. Si el código actual contradice esta documentación, no conservar la contradicción por inercia: registrarla y resolverla en el módulo correspondiente.
8. No eliminar datos, migraciones, endpoints ni módulos ocultos sin aprobación explícita.

## Estado de las decisiones

Las reglas de negocio contenidas aquí fueron acordadas con el responsable el 20 de agosto de 2026. Las recomendaciones expresamente aceptadas se consideran decisiones aprobadas. Las dudas futuras deben añadirse a `07_decisiones_y_trazabilidad.md` antes de implementar una interpretación nueva.

## Orden de lectura

1. [00_alcance_y_principios.md](00_alcance_y_principios.md)
2. [01_flujo_de_negocio.md](01_flujo_de_negocio.md)
3. [02_roles_y_permisos.md](02_roles_y_permisos.md)
4. [03_arquitectura_de_informacion.md](03_arquitectura_de_informacion.md)
5. [04_sistema_visual.md](04_sistema_visual.md)
6. [05_estados_transversales.md](05_estados_transversales.md)
7. [06_plan_de_implementacion.md](06_plan_de_implementacion.md)
8. [07_decisiones_y_trazabilidad.md](07_decisiones_y_trazabilidad.md)
9. [08_mapa_del_codigo_actual.md](08_mapa_del_codigo_actual.md)
10. [INSTRUCCIONES_PARA_IA.md](INSTRUCCIONES_PARA_IA.md)
11. La ficha del módulo que se vaya a trabajar en `modulos/`.

## Módulos

| Orden | Documento | Estado funcional |
|---|---|---|
| 01 | [Acceso y login](modulos/01_acceso_y_login.md) | Mantener imágenes actuales |
| 02 | [Estructura global](modulos/02_estructura_global.md) | Rediseñar primero |
| 03 | [Inicio](modulos/03_inicio.md) | Simplificar |
| 04 | [Nuevo ingreso](modulos/04_nuevo_ingreso.md) | Flujo central |
| 05 | [Cuentas activas](modulos/05_cuentas_activas.md) | Flujo central |
| 06 | [Consumos y Cocina](modulos/06_consumos_y_cocina.md) | Vista por rol |
| 07 | [Cobro y salida](modulos/07_cobro_y_salida.md) | Flujo central |
| 08 | [Ventas y comprobantes](modulos/08_ventas_comprobantes_y_correcciones.md) | Unificar |
| 09 | [Caja](modulos/09_caja.md) | Una caja diaria |
| 10 | [Productos y pérdidas](modulos/10_productos_y_perdidas.md) | Mantener |
| 11 | [Reportes](modulos/11_reportes.md) | Mantener, reducir ruido |
| 12 | [Administración](modulos/12_administracion.md) | Solo administrador |
| 13 | [Reservas](modulos/13_reservas_ocultas.md) | Oculto, no eliminado |

## Referencia visual

La imagen entregada por el responsable está en [referencia/fula_dashboard_referencia.png](referencia/fula_dashboard_referencia.png).

La referencia sirve para estudiar proporciones, jerarquía, navegación y sobriedad. No autoriza a copiar marca, contenido, color morado ni estructura sin adaptarla al negocio del sauna.

## Fuentes de código revisadas

- `frontend/src/Router.tsx`
- `frontend/src/pages/ingresos/NewIngresoPage.tsx`
- `frontend/src/pages/ActiveAccountsPage.tsx`
- `frontend/src/components/cuentas/ConsumoModal.tsx`
- `frontend/src/components/cuentas/CheckoutModal.tsx`
- `frontend/src/pages/HistorialVentasPage.tsx`
- `frontend/src/pages/CajaPage.tsx`
- `api/routes/api.php`
- Controladores de ingresos, consumos, boletas, caja y reservas.
- Documentos existentes en `docs/`.
