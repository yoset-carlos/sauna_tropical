# Harness de contrato

Red de seguridad de la migración a Laravel. Compara el sistema **legacy** (lado A)
con el **nuevo** (lado B) endpoint por endpoint, mirando dos cosas:

1. la **respuesta HTTP** — estado, cabeceras y JSON, byte a byte tras normalizar;
2. los **efectos en base de datos** — volcado de las tablas que el endpoint toca.

El segundo punto es el que justifica todo el montaje. Un `DB::transaction()` que
confirma donde el legacy hacía rollback devuelve **exactamente el mismo JSON de
error**; solo el volcado delata que la base quedó sucia.

## Aislamiento

El harness restaura la base antes de cada caso, así que nunca toca tu entorno:

| | Base de datos | Servido en |
|---|---|---|
| Desarrollo (tuyo) | `sauna_tropical` | `/sistema_s/backend/public` |
| Harness (QA) | `sauna_qa` | `/sistema_s/backend_qa/public` |

`backend_qa/` es una copia del legacy cuyo único cambio es `DB_DATABASE=sauna_qa`.

## Uso

```bash
cd api/tools/contract

php snapshot.php --crear       # regenera snapshot.sql desde sauna_tropical (anonimizado)
php snapshot.php --restaurar   # restaura sauna_qa a mano

php ab.php --list              # lista los casos
php ab.php --capture           # congela los golden desde el legacy
php ab.php --all               # A/B completo
php ab.php --only='caja.*'     # A/B de un dominio
php ab.php --all --b=http://localhost/sistema_s/api/public   # contra Laravel
```

Coste: ~2,6 s por caso (dos restauraciones de 1,2 s). La suite completa ronda los
6 minutos, así que en el día a día se usa `--only`.

## El snapshot

`snapshot.sql` se genera desde la base de desarrollo y **se anonimiza** antes de
guardarse: nombres, DNIs, teléfonos, direcciones y correos pasan a valores
derivados del id, y las contraseñas y PIN a un hash conocido (`test1234`).
Afecta a `clientes`, `boletas` (que guarda los datos del cliente desnormalizados),
`reservas` y `usuarios`.

Conserva la suciedad histórica a propósito — columnas `cantidad_se_ores`,
métodos de pago fuera del ENUM, ingresos huérfanos — porque es justo lo que
tiene que sobrevivir a la migración.

## Anclas del manifiesto

Los casos referencian ids concretos del snapshot. Si regeneras el snapshot con
datos distintos, revísalos:

| Ancla | Valor |
|---|---|
| Ingresos ACTIVO | 2032, 2031, 2030 |
| Boleta / su ingreso | 2004 / 2024 (`B001-00001653`) |
| Producto VENTA / SERVICIO / ALQUILER | 1 / 25 / 9 |
| Tarifa · recurso · usuario · rol · categoría | 1 · 1 · 1 · 1 · 1 |
| Cliente (con DNI) | 241 (`10000241`) |
| Consumos | 5635, 5634 (del ingreso 2033) |
| Sesión de caja | 62 (CERRADA); ninguna abierta |
| Rango con boletas | 2026-02-24 … 2026-08-09 |

## Normalización

Sin esto el diff nunca sería cero ni comparando el legacy consigo mismo:

| Qué | Regla |
|---|---|
| `meta.timestamp`, `meta.requestId` | siempre enmascarados |
| Cuentas atrás de temporizadores | enmascaradas por caso (`volatile`) |
| `Date`, `Content-Length`, `X-Powered-By`, `Server` | descartadas |
| `Cache-Control` | comparado como **conjunto** de directivas |
| Fechas y horas en los volcados | `<DT>`, `<HORA>`, `<HOY>` |
| Correlativos `ING-` y `RES-` | comparados por formato |

**Desviación aceptada:** Symfony reserializa `Cache-Control` ordenado y no
reproduce el segundo header `post-check=0, pre-check=0` del legacy (un hack de
IE6). Por eso se compara como conjunto.

## Precondiciones

Algunos casos exigen cierto estado; se aplican tras restaurar. Todas usan **ids y
fechas fijos**: con los valores por defecto de `created_at` cada corrida daría un
diff distinto.

| Precondición | Qué monta | Para qué |
|---|---|---|
| `caja_abierta` | sesión de caja 9001, `ABIERTA` | todo lo que exige caja abierta: ingresos, checkout, movimientos |
| `hueco_en_correlativo` | borra `ING-2026-00500` | regresión de D-0: el `COUNT(*)+1` original chocaba con la UNIQUE |
| `reservas_sembradas` | reservas 9101–9106 del 2026-04-20 | la tabla está vacía en el snapshot; sin esto la detección de solapamiento no llega a ejecutarse |
| `servicios_sembrados` | consumos 9201–9204 y servicios 9301–9302 sobre el ingreso 2032 | los 123 servicios del snapshot son **todos** `FINALIZADO`: sin esto ningún temporizador se ejecuta |
| `caja_con_actividad` | sesión 9001 con boletas 9401–9403 y movimientos 9501–9502 | [D-6] con la caja vacía las tres fórmulas de efectivo esperado coinciden y no discriminan nada |
| `solicitud_pendiente` | solicitudes 9601 (PENDIENTE) y 9602 (APROBADA) | cubre aprobar/rechazar/duplicada y demuestra [D-14]: editar la boleta no la cierra |
| `usuarios_credenciales` | usuarios 9701 (activo, PIN 4721) y 9702 (inactivo) | ninguna contraseña del snapshot se conoce y ningún usuario tiene PIN: sin esto, login y login-pin solo cubrirían el camino de error |
| `boleta_en_caja_abierta` | mueve la boleta del ingreso 2024 a la sesión abierta 9002 | en el snapshot esa boleta está en una caja cerrada, así que editarla exige admin; esto monta el caso contrario y comprueba que el cajero sigue corrigiendo durante su turno |

`reservas_sembradas` se apoya en la capacidad de cada recurso, porque el conflicto
no es booleano sino por aforo: el recurso 3 (capacidad 2) queda **lleno**, el 1
(capacidad 6) con sitio, y el 10 (capacidad 2) lleno pero con estados que no
bloquean (`COMPLETADA` y `NO_SHOW`). Ese último cubre una asimetría real: las
listas de estados excluidos de `index`/`calendario` y de `existeConflicto` **no
son la misma**, así que una reserva `COMPLETADA` se lista pero no reserva plaza.

`caja_con_actividad` monta una sesión con Yape de por medio (efectivo real: 160)
para que el arqueo discrimine. Ojo con su historia: sembraba `monto_efectivo = 60`
para un total de 50, imitando un comentario del legacy que decía que ese campo
incluía el vuelto. **Los datos demostraron que el comentario era falso** —1.599 de
1.604 boletas cumplen `total = efectivo + digital`— y el fixture irreal hacía
parecer errónea la fórmula correcta. Si vuelves a tocarlo, que refleje datos
reales, no comentarios.

Los hashes bcrypt de `usuarios_credenciales` van **fijos en el fichero**, no
generados en cada corrida: bcrypt lleva sal aleatoria, así que regenerarlos haría
que el volcado de `usuarios` cambiara en cada ejecución y el diff de A contra B
nunca cuadraría.

Las respuestas de login llevan `access_token` marcado como volátil: el JWT incluye
`iat` y `exp` con el instante de la petición, así que A y B jamás acuñan la misma
cadena. Todo lo demás de la respuesta —usuario, roles, `expires_in`— sí se compara
byte a byte.

Los casos autenticados de solicitudes mandan el token en el **cuerpo** de la
petición (`TOKEN_QA`, definido arriba del manifiesto), que es uno de los cuatro
sitios donde el legacy lo busca. Está acuñado con caducidad en 2036 a propósito:
con una caducidad normal el harness dejaría de funcionar solo, y el fallo
parecería un problema del port. Si hay que rehacerlo, el comando está junto a la
constante — **y hay que reacuñarlo si se vuelve a rotar `JWT_SECRET`**.

`servicios_sembrados` cubre las dos ramas del cálculo de temporizadores con
fechas **fijas**, de modo que el resultado no depende del momento de la corrida y
no hace falta marcar los casos como volátiles: el servicio 9301 está `PENDIENTE`
(quedan los 90 minutos íntegros) y el 9302 está `EN_CURSO` con el final en el
pasado (todo a cero y `vencido`). El 9302 además no tiene recurso, lo que empuja
a `producto_nombre` a caer al nombre del producto en vez del recurso.

## Estructura de tablas

Por defecto el harness compara **datos**, no esquema: `volcarTablas()` usa
`mysqldump --no-create-info`. Eso deja un hueco en cuanto hay código que altera la
estructura en caliente, que es exactamente lo que hacen los tres endpoints de
escritura de `/tarifas`: añaden columnas a `ingresos` y reescriben la expresión
GENERATED de `total_personas`.

Un caso puede declarar `'esquema' => ['ingresos']` y entonces se compara además el
`SHOW CREATE TABLE` de esas tablas (descartando `AUTO_INCREMENT=`, que sube con
cada alta). El golden guarda el esquema **entero**, no un hash, porque documenta
qué expresión deja cada endpoint.

No lo pongas en todos los casos: `SHOW CREATE TABLE` cuesta, y solo unos pocos
endpoints tocan la estructura.

## Qué guarda cada golden

El contrato observable — estado, cabeceras normalizadas, JSON y avisos de PHP — más
una **huella SHA-256** del efecto en base de datos, no el volcado entero. Guardar los
volcados completos daba 74 MB para 130 casos, imposible de versionar.

El A/B **no lee los golden**: compara los volcados completos en memoria, así que la
red de seguridad no pierde nada. El hash existe para el test de regresión de PHPUnit
(fase 2 en adelante): detecta "esto cambió" y manda a mirar el A/B, donde está el
detalle.

## Criterio de aceptación de la fase A0

`php ab.php --all` **comparando el legacy contra sí mismo** debe dar **0
diferencias**. Es la prueba de que el normalizador elimina toda la volatilidad.
Mientras eso no se cumpla, cualquier comparación contra Laravel es ruido.
