# Módulo 04 — consumos, alquileres e inventario

## Cierre local aprobado por resultados de la fase 0

**M04 cerrado en QA local.** Rama `Sauna-tenant`, base `9da33cce8f0b8fdf8e29014ae9eaf7931e05f7e9` más cambios locales. Pasaron T01–T08 y las 22 regresiones M03/M03-A. El [informe de fase 0](18-fase-0-validacion-local.md) contiene los casos individuales, los comandos, las métricas y el ensayo de recuperación de las seis migraciones. La revisión de inventario, bloqueo de cuentas, importes, permisos, entrega física y capacidad de recursos cerró sin hallazgos críticos o altos en el alcance probado.

Carlos aceptó únicamente para QA los nueve saldos negativos heredados. La repetición en la copia temporal conservó exactamente esos saldos y confirmó cero movimientos duplicados. Conciliar inventario antes de migrar datos reales. Las reservas quedan fuera de V1, con historial, recursos y temporizadores preservados. Los cambios de rutas corresponden a M10.

## Registro histórico previo al cierre

Fecha de corte: 2026-12-09. **Estado: en desarrollo; no apto para integración.** El trabajo parte del commit `86e4e9fe22c9b01d5626d839e3bee3e91d46de77` en `codex/modulo-04` y conserva cambios previos sin confirmar. No existe SHA candidato: los cambios de esta sesión permanecen sin commit y las condiciones de cierre no se han satisfecho.

## Continuación en la carpeta principal

La rama de trabajo actual es `codex/sauna-tenant`, en `C:/laragon/www/sauna_tropical`, sobre `86e4e9fe22c9b01d5626d839e3bee3e91d46de77`. Carlos eligió confirmar la entrega física y registrar el alquiler en el mismo flujo. La implementación presenta una confirmación con cantidad en alta de cuenta y al agregar alquiler a una cuenta abierta. El registro y descuento existentes permanecen en la transacción del servidor. Los cambios están pendientes de auditoría y validación de navegador.

Pruebas ejecutadas en esta continuación sobre los cambios locales, sin SHA final:

- Feature en SQLite en memoria: 94 pruebas y 302 aserciones aprobadas. El sandbox declaró ilegible `vendor/autoload.php`; con ejecución autorizada fuera del sandbox arrancó correctamente.
- Temporizadores PHP en SQLite: 0/1/20/100, paridad y permisos aprobados; `node --test tests/timer-logic.test.mjs`: 5 aprobadas. Linter transaccional: 50 archivos, aprobado.
- MariaDB `sauna_m04_qa`, conexión local, migraciones M04 030–035 presentes: `modulo04_bloque_b.php` aprobó entrega, devolución, pérdida, histórico y lote con rollback. `modulo04_doble_devolucion.py` devolvió 200/200, stock 10 y una reposición; `modulo04_b_concurrencia.py` devolvió 200/409, estado DEVUELTO y stock 10, con ambas esperas observadas.
- `modulo04_ventas_concurrencia.py`: 422/201, stock cero, un consumo y una salida; `modulo04_rollback_movimiento.php`: rollback de stock, consumo, movimiento e importes aprobado. `modulo04_timer_concurrencia.py`: dos inicios y reintento 200, sin cambio de horarios, ambas esperas observadas.
- `npm run build` aprobado con aviso por chunks grandes; ESLint dirigido a `useDialogoModal.ts` aprobado. La ejecución anterior del lint completo terminó con 386 errores y 6 advertencias; permanece pendiente su análisis comparativo.
- Navegador Chrome y Vite aislado 5147, API simulada: para dos toallas en nueva entrada y cuenta abierta, ambas confirmaciones muestran cantidad 2; Escape cancela sin POST y Enter envía un POST. En cuenta abierta se comprobó además que el modal permanece abierto y el scroll continúa bloqueado. No equivale a un test HTTP de backend.
- Pruebas adicionales en QA: `modulo04_reversion.php` pasó para reversión secuencial con cambio de control; `modulo04_totales_qa.php` devolvió 0.10/2.00/10.00, 3 consultas incluyendo bloqueo, 20 muestras cada caso, p50 1.00/1.32/2.96 ms y p95 2.09/2.88/3.36 ms locales para 1/20/100. `modulo04_validaciones.php` rechazó cinco entradas e ID booleano sin efectos; `modulo04_ajuste_venta_concurrencia.py` respondió 201/200, stock 1 y ambas esperas. `modulo04_regresion_m03.php` imprimió los escenarios dirigidos de T01–T07 y regresiones de adelanto, reserva y cierre, sin cubrir íntegramente los 22 casos.
- La configuración de recursos presenta estado actual, fin de ocupación y próxima reserva futura. Consulta agregada por recurso con el reloj de base de datos y refresco cada 5 segundos en primer plano; errores de refresco advierten que el estado puede estar desactualizado. El GET administrativo exige usuario activo. En MariaDB QA una variante temporal de `modulo04_reserva_ocupacion.php` comprobó la transición OCUPADO→RESERVADO al vencer la sesión con reserva vigente y revirtió el fixture; `Modulo04PermisosTest` pasó 4 pruebas y 7 aserciones. El build pasó con aviso de tamaño. La consulta de datos existentes mostró recursos LIBRE e INACTIVO, sin fixture controlado que pruebe sus transiciones. Faltan la matriz completa de transiciones, pruebas de reserva futura y error de refresco, y la validación visual de esta pantalla en el estado final.

Estos resultados son evidencia dirigida para T01, T03 y T06. La matriz obligatoria completa, regresiones M03, navegador, recuperación y auditoría integral siguen pendientes. El informe histórico siguiente conserva la fecha y el estado que tenía al redactarse.

## Alcance y estado de hallazgos

| Hallazgo | Estado | Evidencia y pendientes |
|---|---|---|
| PERF-17 | Parcial | Dos ventas concurrentes por una unidad dieron 201/422, stock cero y una salida; rollback inyectado pasó en la regresión parcial. Falta auditoría integral y ejecución formal completa T01. |
| PERF-18 | Parcial | Servicio central con salida y reposición apoyada en salida original; movimientos registran actor, cantidad y saldos. Falta validar todas las rutas, reversión concurrente, vínculo explícito al movimiento y fallo de escritura de historial. Los históricos sin evidencia se rechazan. |
| PERF-19 | Parcial | Entrega, devolución idempotente, pérdida y lote confirmado cubiertos por script; carrera devolución frente a pérdida ejecutada en MariaDB. Faltan escenarios obligatorios completos y decisión operativa sobre el significado de entrega. |
| PERF-20 | Parcial | Agregación SQL por cuenta bajo bloqueo y clasificación inicial; medición 1/20/100 local completada, faltan comparación anterior, concurrencia de mutaciones y conciliación monetaria exhaustiva. |
| PERF-21 | Parcial | Activos y timers conservan sondeo compartido; ambos modales comparten consulta de consumos por cuenta con intervalo de 5 s mientras son visibles (nominalmente 12 GET/min). Dos sesiones de navegador durante 305,395 s reflejaron una devolución y registraron tráfico; falta probar las demás mutaciones y comparar con la línea base. |
| PERF-22 | Implementado sin validar integralmente | Inicio bajo bloqueo; dos inicios simultáneos y un reintento conservaron horarios en MariaDB QA. Faltan matriz de estados/permisos y auditoría integral. |
| PERF-23 | Parcial | Existen validaciones de cantidades, ID, estado, duración y productos activos; faltan pruebas directas de toda la matriz, validación completa de catálogo y relaciones. |

## Cambios y migración

Se aprovecha `InventarioService` y la migración `2026_12_09_030000_modulo04_inventario.php`: `stock_origen`, movimientos e incidencias. Las devoluciones requieren evidencia de salida; los alquileres antiguos sin ella requieren conciliación y no generan stock inferido. La migración rechaza rollback destructivo de la trazabilidad: recuperación mediante copia verificada y procedimiento probado fuera de producción, o corrección hacia adelante; no ejecutar `down` sobre datos reales.

Se modificaron controladores de consumos, ingresos, boletas y usuarios; rutas y middleware existentes; modal de cobro, detalle de ingreso y formulario de ingreso. Se rechazan productos inactivos, referencias de recurso inexistentes, ciertos ID inválidos y cobro con prendas pendientes; se impide editar destructivamente alquileres históricos. La clasificación de servicios iniciales usa el recálculo de consumos. Se preservaron los cambios previos y el script de regresión M03 se adaptó en un wrapper M04 para confirmar expresamente las prendas y activar dentro de la transacción el producto de fixture.

## Pruebas ejecutadas

- `php artisan test --testsuite=Feature`: 94 pruebas, 302 aserciones, aprobadas con SQLite en memoria. Incluye pruebas simuladas de facturación electrónica; no acredita por sí sola conciliación fiscal M04 integral ni emisión real.
- `php tools/contract/modulo04_bloque_b.php`: aprobado en `sauna_m04_qa`, con rollback; salida, devolución repetida, pérdida, producto sin control, histórico sin evidencia y lote confirmado.
- `python tools/contract/modulo04_ventas_concurrencia.py`: aprobado en MariaDB QA con dos procesos observados esperando, respuestas 201/422, stock 0, un consumo y una salida; fixtures limpiados. La regresión M03 inyecta excepción después del descuento y comprueba rollback de stock e ingreso.
- `php tools/contract/modulo04_totales_qa.php`: 20 muestras por tamaño; 1/20/100 consumos, subtotales exactos 0.10/2.00/10.00, 3 consultas incluyendo bloqueo. p50 locales 2.01/1.11/2.02 ms y p95 4.01/3.85/3.82 ms; no hay comparación anterior ni resultados de producción.
- `python tools/contract/modulo04_timer_concurrencia.py`: dos procesos concurrentes observados esperando respondieron 200, al igual que un reintento; inicio y fin permanecieron inmutables. Fixture limpiado en MariaDB QA.
- `node frontend/tests/modulo04_t05.cjs`: dos sesiones reales, escritorio 1440×1000 y móvil 390×844, durante 305,395 s; devolución reflejada en ambas. 119 GET activos, 119 timers, 118 consumos, 119 caja y 10 alertas; sin errores JS ni desborde horizontal móvil. Capturas y métricas en `docs/evidencias/modulo04/`. Esto no cubre todas las mutaciones ni compara línea base.
- `php tools/contract/modulo04_validaciones.php`: seis entradas de consumo inválidas y un ID booleano rechazados con 422 sin efectos sobre stock, consumos ni movimientos; matriz parcial en MariaDB QA.
- `php tools/contract/modulo04_rollback_movimiento.php`: fallo inyectado tras insertar movimiento revirtió stock, consumo, movimiento e importes en MariaDB QA.
- `php tools/contract/modulo04_reversion.php`: cambiar `controla_stock` después de la salida y eliminar dos veces repuso una sola vez y rechazó el segundo intento; transacción revertida en QA.
- `php tools/contract/modulo04_checkout_fiscal.php`: venta y alquiler controlados, devolución, checkout y armado de payload fiscal concilian subtotal, total y stock; facturación deshabilitada, sin emisión y con rollback QA. Es un caso dirigido, no cubre todas las pérdidas, penalidades ni anticipos.
- `php tools/contract/modulo04_postpago.php`: aprobado en QA con rollback; cierre sin caja, pago y conteo de boletas preservados, importe subcéntimo rechazado y llave pendiente reflejada en la respuesta.
- `python tools/contract/modulo04_ajuste_venta_concurrencia.py`: venta e ingreso manual de una unidad en paralelo, ambos observados esperando; respuestas 201/200, stock final 1, una venta y un movimiento de ajuste. Fixture y trazabilidad limpiados en QA.
- `python tools/contract/modulo04_doble_devolucion.py`: dos devoluciones simultáneas respondieron 200/200; ambas esperaron bloqueo, stock final 10 y una sola devolución registrada. Fixture limpiado en MariaDB QA.
- `python tools/contract/modulo04_b_concurrencia.py`: aprobado en MariaDB local, dos procesos observados esperando bloqueo. Resultados 200/409; en una ejecución devolución ganó con stock 10 y en otra pérdida ganó con stock 8. El script limpia sus fixtures.
- `php tools/contract/modulo04_regresion_m03.php`: completó los casos implementados de M03-T01 a T07, reserva, adelantos, caja y comprobante simulado; **no equivale a las 22 regresiones obligatorias**. La primera ejecución del caso heredado falló al carecer de confirmación física; se adaptó el fixture explícitamente y se repitió con éxito. El manejador CLI puede terminar con código 0 ante excepción: se comprobó la salida completa, no solo el código.
- `php tools/contract/timers_regresion.php`: aprobado en SQLite para 0/1/20/100, paridad y permisos; `node --test tests/timer-logic.test.mjs`: 5 aprobadas.
- `php tools/contract/lint_tx.php`: aprobado sobre 47 archivos; `npm run build`: aprobado con aviso de chunks mayores de 500 kB. `git diff --check`: sin errores de whitespace; avisos de fin de línea.

### Pruebas obligatorias pendientes

M04-T01 tiene evidencia de carrera y rollback, pero falta su validación integral; T02 y T04–T08 no tienen evidencia completa. T03 tiene evidencia parcial descrita arriba y no se declara aprobado integralmente. M03-T01–T07 tienen cobertura parcial en el script; M03-T08–T22 no fueron individualmente verificados en esta sesión. Falta la carrera de cierre/anulación; el ajuste concurrente cubre solo un ingreso manual frente a una venta, no todas las variantes; regresiones integrales de caja/checkout; pruebas aisladas específicas de importes M04 en comprobante; escritorio y móvil; recuperación/rollback; medición de rendimiento respecto a M03-A (consultas, peticiones, p50/p95 y tamaño). No se midieron ni extrapolan resultados de producción.

## Riesgos y auditoría — corte histórico del 9 de diciembre

Auditoría independiente selectiva señaló y se corrigieron guardas para checkout de cuentas anuladas, confirmación de prendas, IDs, duración, productos inactivos, edición destructiva de alquileres históricos, orden de bloqueo de boletas e inventario y rastro de empleados. Queda pendiente validar dichas correcciones mediante casos específicos y auditoría integral. El postpago usa el finalizador común sin caja ni modificar datos de cobro y tiene prueba dirigida; resta auditoría integral. Sigue sin resolverse el temporizador de servicios iniciales: el formulario no solicita recurso, no existe relación producto-recurso y agrupa unidades. El modal de consumo existente infiere IDs fijos por nombre; trasladar esa heurística no resuelve la cardinalidad. El usuario confirmó un temporizador por sesión y que N usos deben iniciarse por separado; también confirmó que la disponibilidad debe distinguir y bloquear el sauna concreto ocupado, y que puede haber varios saunas. Falta un diseño aprobado de asignación, ocupación y liberación de recursos. El borrador de recurso nullable se retiró sin aplicarlo: excluiría las sesiones de los controles de capacidad actuales. No se adivina la relación física ni se altera el esquema hasta resolver esa dependencia. La sincronización selectiva añade nominalmente 12 GET/min por cuenta visible; la medición real en dos sesiones y 305,395 s observó 118 GET de consumos, 119 de activos y 119 de timers, sin sondeos adicionales por modal a activos/timers. La devolución devuelve el estado de cuenta para cerrar el modal al finalizar. Una consulta exitosa de activos posterior al montaje también cierra el modal si la cuenta desaparece, salvo durante cobro local o visualización de boleta; falta probar ese flujo en dos sesiones y en pantalla. No se habilitó facturación nueva ni se emitieron comprobantes reales. No avanzar a integración, producción o módulo 05 hasta resolver riesgos, completar pruebas y recibir aprobación final.

## Dependencia de disponibilidad física — propuesta histórica del 9 de diciembre

En la implementación actual se crean sesiones pendientes individuales y se asigna un recurso compatible disponible al iniciar. Falta verificar integralmente estos cambios y mostrar la ocupación de cada recurso en configuración. El texto siguiente conserva la propuesta de la fecha indicada.

El usuario confirmó que cada uso tiene un temporizador de inicio manual independiente, que una cantidad N representa N sesiones, que varios saunas deben poder administrarse, y que el sauna concreto se libera automáticamente al terminar su tiempo. En el código actual, `servicios_activos.recurso_id` es obligatorio en el esquema QA y la selección existente en el modal infiere IDs por nombre; no hay una relación de catálogo producto-recurso fiable. La reserva y su conversión consultan recursos, pero los temporizadores de servicios iniciales no se crean. Asignar `NULL` o elegir un ID cualquiera ocultaría ocupación y no satisface el requisito. El borrador nullable fue retirado sin aplicar.

Diseño mínimo a decidir antes de implementar:

1. Administrar los recursos físicos y una asociación explícita de cada servicio con recursos compatibles, sin cambiar los nombres comerciales. Definir cómo se configura la asociación y cómo se tratan productos ambiguos o sin correspondencia.
2. Registrar cada uso como sesión pendiente sin iniciarla; al iniciar, resolver un recurso compatible disponible mediante asignación transaccional y bloqueo. El usuario indicó que no quiere seleccionar ambientes, por lo que se necesita acordar si la asignación automática es aceptable y cómo informar si no hay capacidad. Evitar una comprobación separada del bloqueo y cubrir dos inicios simultáneos sobre la última unidad de capacidad.
3. La ocupación debe considerar el fin efectivo usando el reloj de base de datos y liberar automáticamente al vencimiento, también tras reinicios; acordar la interacción con extensión, terminación anticipada, mantenimiento, reserva y recuperación. La liberación no debe depender de que una pantalla permanezca abierta.
4. Mantener trazabilidad entre sesión, consumo y recurso; confirmar que caja, comprobantes, dashboard, reservas y uso histórico permanecen consistentes. Evaluar el límite de N sesiones para evitar amplificación de escrituras sin introducir un límite comercial arbitrario.

Esta es una propuesta técnica, no una decisión aprobada ni una implementación. Se requiere revisión de alcance y pruebas de capacidad, competencia, vencimiento y recuperación antes de habilitarla.

## Registro de agentes

Coordinación Sol: planificación y seguimiento. Desarrollo: implementación, correcciones y pruebas descritas. Lectura/documentación: extracción de criterios de Notion. Auditoría independiente: hallazgos selectivos comunicados a desarrollo; auditoría integral aún incompleta. La asignación se registra por función; no se afirma que el modelo ejecutor fuera Terra o Luna si el entorno no lo confirmó.
