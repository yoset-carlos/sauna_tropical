# Fase 0 — Validación local de Sauna Tropical

Inicio del 14 de diciembre de 2026 sobre `Sauna-tenant`, commit base `9da33cce8f0b8fdf8e29014ae9eaf7931e05f7e9`. El resultado vigente figura en el apartado final.

## Resultados observados

Comandos ejecutados desde `api` en entorno de pruebas.

| Comando | Entorno | Resultado |
| --- | --- | --- |
| `php artisan test --compact` | SQLite en memoria | 94 pruebas aprobadas y 302 aserciones. Incluye permisos de M04. |
| `php tools/contract/modulo04_regresion_m03.php` | MariaDB local, `sauna_m04_qa` | M03-T01 a T07 aprobados. Incluye tarifas, devoluciones, correlativos, reingreso y cierre con alquiler. |
| `php tools/contract/modulo04_reversion.php` | MariaDB local, `sauna_m04_qa` | Una reposición tras cambiar el control de stock. El segundo intento secuencial recibió 404. |

La ejecución general de PHPUnit fallaba porque `api/phpunit.xml` incluye el directorio ausente `tests/Unit`. Se conserva con `.gitkeep`. Las 94 pruebas corresponden a Feature. Los dos scripts de MariaDB usan transacciones con reversión y facturación desactivada.

## Segundo bloque — Llaves y concurrencia

Desde `api` con MariaDB local, entorno testing y conexión exclusiva a QA. Ejecutar con Python sin optimización para conservar las aserciones.

| Script en `tools/contract/` | Resultado observado |
| --- | --- |
| `modulo04_llaves.py` | M03-T08 a T22, 15 de 15 aprobados en una copia temporal de M04. Con T01 a T07 del primer bloque se completan los 22 casos. |
| `modulo04_doble_devolucion.py --eliminar` | Venta de dos unidades. Respuestas 200 y 409, consumo eliminado, una anulación y stock de 8 a 10. |
| `modulo04_doble_devolucion.py` | Alquiler devuelto dos veces. Respuestas 200 y 200, una devolución y stock de 8 a 10. |
| `modulo04_ventas_concurrencia.py` | Dos ventas de la última unidad. Respuestas 201 y 422, un consumo, una salida y stock cero. |
| `modulo04_ajuste_venta_concurrencia.py` | Ajuste y venta. Respuestas 200 y 201, una entrada, una salida y saldo de una unidad. |

En los cuatro cruces de inventario se observaron las dos conexiones esperando en InnoDB. La eliminación concurrente devuelve 409 porque la segunda operación ya había leído el consumo. El reintento secuencial devuelve 404. La primera ejecución con un alquiler en uso obtuvo dos rechazos 409, por lo que se corrigió el escenario de eliminación para utilizar una venta.

El script de llaves cambia estados de ingresos y caja en la copia. Tras finalizar se verificaron cero copias temporales, 1.709 ingresos y cero llaves en la base de QA original, igual que al inicio.

## Bloque 3 — Integridad de operaciones y servicios

Pruebas locales desde `api`, con MariaDB y facturación desactivada. Se invocaron controladores desde CLI. Los códigos corresponden a sus respuestas o excepciones. Falta validar la interfaz y la red.

`python tools/contract/modulo04_operaciones.py` crea una copia temporal de QA, abre caja en ella y verifica que ambas conexiones estén esperando en InnoDB antes de liberar cada bloqueo. Los seis cruces pasaron en dos ejecuciones. La segunda incluyó además la interrupción de PHP.

| Orden de las solicitudes | Resultado comprobado |
| --- | --- |
| Dos cobros de la misma cuenta | 201 y 400. Cuenta finalizada con un comprobante por el importe correcto. |
| Cobro y luego venta | 201 y 409. Sin consumo adicional ni descuento de stock. |
| Venta y luego cobro por el importe anterior | 201 y 422. Cuenta abierta con el total actualizado y sin comprobante. |
| Devolución y luego pérdida | 200 y 409. Stock 10, una reposición y ninguna incidencia. |
| Pérdida y luego devolución | 200 y 409. Stock 8, una incidencia y ninguna reposición. |
| Dos sesiones con dos saunas familiares | 200 y 200. Dos recursos distintos en uso. |
| Interrupción después del INSERT de boleta, antes del commit | Tras terminar el proceso PHP de prueba, la cuenta quedó activa sin boleta. El reintento devolvió 201 y dejó un único comprobante con el importe correcto. |

Otros scripts ejecutados desde `tools/contract` con resultado satisfactorio.

- `modulo04_capacidad_concurrencia.py` comprobó que solo una sesión ocupó el sauna disponible. La otra quedó pendiente y pudo iniciar al simular el vencimiento.
- `modulo04_timer_concurrencia.py` comprobó que dos inicios simultáneos y un reintento conservaron el horario original.
- `modulo04_vencimiento_real.php` comprobó el vencimiento por reloj y la reasignación sin alterar horarios previos.
- `modulo04_rollback_movimiento.php` inyectó un fallo tras insertar un movimiento. Se revirtieron stock, consumo, movimiento e importes.
- `modulo04_postpago.php` preservó el pago con caja cerrada y rechazó un importe inferior a un céntimo.
- `modulo04_totales_qa.php` registró subtotales de 0,10, 2,00 y 10,00 para 1, 20 y 100 consumos. Cada cálculo usó tres consultas incluido el bloqueo, con 20 muestras por tamaño.

Ejecutar el vencimiento real por separado. En el primer intento simultáneo, la preparación de capacidad y temporizador superó los 20 segundos. Se limpiaron los dos escenarios y ambas pruebas pasaron en serie. Al finalizar se verificaron 1.709 ingresos, cero productos de esos escenarios y cero copias temporales de operaciones.

## Bloque 4 — Navegador, tráfico y recuperación de migraciones

Las pruebas se ejecutaron en la rama `Sauna-tenant`, sobre el commit base indicado arriba y con los cambios locales de pruebas de la fase 0. Se usaron copias desechables de QA y facturación desactivada.

- El panel de saunas y recursos físicos se mostró en Chrome de escritorio (1440 × 1000) y móvil (390 × 844), sin desborde horizontal ni errores de JavaScript. El control de acceso respondió 401 sin sesión, 403 para cocina y 200 para lectura de administrador. La solicitud inválida del administrador recibió 422.
- `python tools/contract/modulo04_navegador.py` mantuvo dos sesiones en el modal de cobro durante 304,935 segundos. Ambas reflejaron la misma devolución. Registró 483 GET, sin errores de JavaScript ni respuestas GET de error observadas. Las latencias son tiempos hasta recibir cabeceras en el navegador, sobre PHP y Vite locales.
- Con `--reconexion` se confirmó la recepción de prendas desde la interfaz mientras el segundo navegador estaba sin red. La segunda sesión conservó el estado visible mientras estaba desconectada y lo actualizó al recuperar la conexión, sin recargar la página.
- `python tools/contract/modulo04_recuperacion.py` verificó la reanudación de M04 tras un fallo inyectado inmediatamente después de crear el índice único de lotes. MariaDB conservó el índice y Laravel dejó solo cinco de las seis migraciones registradas. Al reanudar quedaron las seis registradas y repetir el comando conservó los datos. Se recreó la copia y se restauró el respaldo. El volcado ordenado de esquema y datos de la restauración coincidió con el inicial.
- El ensayo parte de un QA con esquema M04. Se quitó el registro de las seis migraciones y solo se retiró físicamente el índice del caso inyectado. Queda para la auditoría final una aplicación completa desde una copia anterior a M04.
- La verificación final encontró 1.709 ingresos, cero llaves y cero copias temporales del bloque 4.

| Ruta GET | Peticiones durante la medición | Muestras completadas | p50, ms | p95, ms |
| --- | ---: | ---: | ---: | ---: |
| `/caja/sesion-actual` | 119 | 118 | 75,5 | 138,7 |
| `/ingresos/activos` | 118 | 118 | 71,3 | 139,5 |
| `/timers/operativos` | 118 | 118 | 71,3 | 158,9 |
| `/consumos` | 118 | 119 | 71,2 | 150,4 |
| `/productos/alertas` | 10 | 10 | 77,1 | 134,4 |

Las muestras incluyen respuestas capturadas en la preparación de los dos modales. Las peticiones se cuentan solo a partir del inicio de la medición.

## Bloque 5 — Auditoría final de M04

Primera revisión del bloque 5 en `Sauna-tenant`, con pruebas locales sin confirmar. Se identificaron las brechas siguientes.

Desde `api`, `python -B tools/contract/modulo04_desde_m03a.py` tomó un respaldo de `sauna_m03a_qa` con 1.731 ingresos y 4.653 consumos. La última migración era 020000. Se verificó la ausencia de las tablas y columnas nuevas. En una copia temporal se aplicaron 030000 a 035000. Se compararon las columnas originales de 40 tablas, excluyendo el registro de migraciones. La huella SHA-256 coincidió antes y después (`903d65059cd471745df63f1cf96893b0e14e871643af29b68afc73831166cd34`). Repetir el comando conservó el volcado completo. La restauración de M03-A en otra copia vacía reprodujo el esquema y datos iniciales.

| Caso | Evidencia acumulada y brechas |
| --- | --- |
| T01 | Última unidad y reversión tras fallo verificadas en bloques 2 y 3. |
| T02 | Doble eliminación tras desactivar control de stock, 200 y 409, saldo 10 y una anulación. Productos sin control conservaron saldo cero. |
| T03 | Doble devolución y devolución contra pérdida en ambos órdenes verificadas en bloques 2 y 3. Falta conciliar penalidades y descuentos en ambos modos de llaves. |
| T04 | Altas concurrentes de venta, servicio y alquiler con suma independiente. Bajas concurrentes de ventas y servicios. Pendiente cruce de alta contra baja de distintos tipos en la misma cuenta. |
| T05 | Dos sesiones, medición de cinco minutos y reconexión. Falta comparar tráfico con y sin modal y registrar el alta de consumo desde la segunda sesión. |
| T06 | Inicio concurrente y reintento conservaron horarios. Se comprobó capacidad y vencimiento real. |
| T07 | Nueve entradas inválidas e ID booleano rechazados sin cambios. Falta completar permisos por operación y variantes del catálogo. |
| T08 | Cobro primero dio 201 y anulación 409, comprobante vigente y stock cero. Anulación primero dio 200 y cobro 400, sin comprobante y stock uno. Pendiente conciliación integral de caja y ajuste contra eliminación. |

La prueba de anulación inicialmente esperaba 200 después del cobro. Se corrigió para exigir 409 y verificar el pago registrado y la ausencia de reposición conforme a la regla de pagos separados.

Se repitieron 94 pruebas de Laravel (302 aserciones), cinco de temporizadores, el análisis transaccional de 50 archivos PHP y la compilación. Pasaron con aviso de paquetes superiores a 500 kB. Las 22 regresiones M03 y M03-A corresponden a los bloques 1 y 2.

ESLint global falló con 386 errores y 5 advertencias. Los dos archivos de pruebas de frontend modificados dieron cero incidencias antes y después al compararlos con HEAD. El informe anterior registraba 386 errores y 6 advertencias. El cierre exige completar la matriz y resolver o aprobar las excepciones aplicables.

## Validación de las correcciones del bloque 5

**M04 cerrado en QA local.** Pasaron 8 de 8 casos y 22 de 22 regresiones. La ejecución final de `python -B tools/contract/modulo04_operaciones.py` confirmó saldos negativos idénticos antes y después y cero movimientos duplicados por consumo y tipo.

Las pruebas corresponden al árbol local de Sauna-tenant con los cambios de esta fase. Los comandos de PHP y Python se ejecutaron desde `api` y los de Node desde `frontend`. MariaDB local, entorno testing, facturación externa desactivada.

| Caso | Resultado observado | Prueba en tools/contract |
| --- | --- | --- |
| T01 | Última unidad vendida una vez. La inyección de fallo revirtió la operación. | modulo04_ventas_concurrencia.py y modulo04_rollback_movimiento.php |
| T02 | Al desactivar control tras la venta, dos eliminaciones produjeron una anulación. Sin control inicial el saldo permaneció en cero. | modulo04_doble_devolucion.py --eliminar y modulo04_operaciones.py |
| T03 | En cantidad y numeración, una prenda pendiente bloqueó el cobro. Devolver la llave antes o después de la prenda produjo un único comprobante. Conciliaron descuento de 1, recargo de 2 y penalidad de 7,50 al perder la llave numerada. | modulo04_llaves.py y modulo04_operaciones.py |
| T04 | Alta de servicio contra eliminación de venta y alta de alquiler contra eliminación de servicio dejaron un consumo y sumaron 2,75 y 3,25 respectivamente al acceso. | modulo04_operaciones.py y modulo04_totales_qa.php |
| T05 | Ambas sesiones reflejaron alta y devolución. En dos equipos, activos y temporizadores registraron cada uno 22 GET en 60 s sin modal y 120 en 311,268 s con modal. La cadencia se mantuvo en torno a una consulta por equipo cada cinco segundos. La reconexión actualizó el segundo equipo. | modulo04_navegador.py y variante --reconexion |
| T06 | Una sola sesión por recurso, dos sesiones con dos recursos, reintento sin cambiar horario y liberación al vencer. | modulo04_capacidad_concurrencia.py, modulo04_timer_concurrencia.py, modulo04_vencimiento_real.php y modulo04_operaciones.py |
| T07 | Entradas inválidas y productos inactivos o inexistentes rechazados sin cambios. Las diez rutas de escritura se probaron sin sesión y con cuatro identidades, incluidas cocina y administrador inactivo. | modulo04_validaciones.php y tests/Feature/Modulo04PermisosTest.php |
| T08 | Ajuste y eliminación devolvieron 200 y 200, saldo final 2 y una entrada manual. El listado de caja mostró un ingreso por el valor exacto al ganar el cobro y ninguno al ganar la anulación. | modulo04_operaciones.py |

El recálculo usó tres consultas incluido el bloqueo en 20 muestras por tamaño. Para 1, 20 y 100 consumos, los p50/p95 en ms fueron 4,68/7,89, 8,04/11,95 y 3,92/8,05 respectivamente. Los subtotales se mantuvieron en 0,10, 2,00 y 10,00. La medición local coincidió con otras pruebas en ejecución.

| Clientes HTTP | Muestras por ruta | Activos p50/p95 en ms | Temporizadores p50/p95 en ms |
| --- | ---: | ---: | ---: |
| 1 | 10 | 126/540 | 117/418 |
| 3 | 30 | 257/458 | 233/486 |
| 6 | 60 | 380/624 | 402/706 |

Los máximos de cuerpo HTTP fueron 10.013 bytes para activos y 103 para temporizadores. Estos clientes usaron la misma identidad QA en contextos independientes sobre el servidor PHP local. La prueba de reconexión posterior a los cambios de React tardó 4,688 s en reflejar la devolución en ambas sesiones.

Regresiones ejecutadas de nuevo con `php tools/contract/modulo04_regresion_m03.php` y `python -B tools/contract/modulo04_llaves.py` (7 + 15), `php artisan test --compact` (95 pruebas, 352 aserciones), `php tools/contract/lint_tx.php` (50 archivos), `node --test tests/timer-logic.test.mjs` (5 pruebas). Los scripts PHP modulo04_checkout_fiscal y modulo04_lotes_fiscal conciliaron importes y agrupación de sesiones contra el comprobante simulado.

ESLint pasó de 386 errores y 5 advertencias a cero con `node node_modules/eslint/bin/eslint.js . --max-warnings 0`. Pasaron `tsc -p tsconfig.app.json` y `npm run build`. Vite avisó por paquetes de 702 y 853 kB. Se mantuvo la configuración de ESLint.

Carlos confirmó que las reservas quedan fuera de V1. Se conservan historial, recursos y temporizadores. M10 gestionará las rutas.

La excepción aprobada se limita a nueve saldos de QA heredados de M03-A, idénticos en M04 y sin movimientos de inventario asociados. **Antes de migrar datos reales se exige conciliación de inventario.**

| ID de producto QA | 3 | 434 | 437 | 478 | 499 | 550 | 560 | 605 | 704 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Stock heredado | -3 | -3 | -1 | -5 | -28 | -30 | -8 | -2 | -1 |
