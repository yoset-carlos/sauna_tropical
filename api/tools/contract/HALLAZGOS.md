# Hallazgos del congelado de contrato (fase A0)

> **Registro histórico.** Se escribió mientras existía el harness A/B, que
> comparaba el sistema anterior con la API nueva. Ese harness y la copia del
> legacy se retiraron cuando la migración quedó cerrada, así que los comandos
> que aparecen abajo (`ab.php`, `manifest.php`, `backend_qa/`) ya no existen.
>
> Se conserva porque lo que documenta —el comportamiento real del sistema
> anterior, medido y no supuesto— sigue explicando por qué la API hace lo que
> hace. Las conclusiones, en forma de lista, están en
> [`docs/10-divergencias-con-el-legacy.md`](../../../docs/10-divergencias-con-el-legacy.md).

Comportamientos reales del legacy que el harness observó y que **no** estaban en
el inventario previo, o que lo estaban solo como sospecha de lectura de código.
Ninguno se corrigió aquí: la fase A0 documentaba el contrato, no lo cambiaba.

---

## 1. Respuestas que no son JSON válido

Cinco endpoints emiten avisos de PHP **en HTML, antes del JSON**, porque
`backend/public/index.php` fuerza `display_errors=1` sin mirar `APP_DEBUG`.
El cuerpo queda así:

```
<br />
<b>Warning</b>:  Undefined array key "categoria_id" in <b>...ConsumosController.php</b> on line <b>341</b><br />
{"success":true,"meta":{...},"data":{...}}
```

`JSON.parse` falla sobre ese cuerpo. Axios devuelve entonces `response.data` como
**string**, así que `res.data.data` queda `undefined` en el frontend.

| Aviso | Origen | ¿Salta siempre? |
|---|---|---|
| `Undefined array key "categoria_id"` | `ConsumosController.php:341` | **Sí** |
| `Undefined array key "tipo"` | `ProductoController.php:104` | Si el cliente omite `tipo` |
| `Undefined array key "cliente_id"` | `ReservaController.php:54` | Si el cliente omite `cliente_id` |
| `Undefined array key "es_academia"` | `ClientesController.php:133` | Si el cliente omite `es_academia` |

**El primero es el grave.** `ConsumosController:341` filtra por
`$consumo['categoria_id']`, pero `$consumo` viene de `SELECT * FROM consumos` y esa
tabla **no tiene** columna `categoria_id` (confirmado contra el esquema vivo). El
aviso se emite en **toda** eliminación de consumo, y como `null != 4` es verdadero,
el stock se restaura siempre, también para artículos de alquiler. Es exactamente el
landmine D-4, ahora confirmado en ejecución y no solo por lectura de código.

Los otros tres no afectan hoy a la interfaz porque el frontend siempre manda esos
campos (`NewCustomerModal` envía `es_academia`, etc.). Pero cualquier cliente que
los omita recibe un cuerpo no parseable.

**Para la migración:** Laravel no imprime avisos en la salida, así que estos
endpoints devolverán JSON limpio.

> ### ✅ DESVIACIÓN ACEPTADA (aprobada por el dueño del proyecto)
>
> Los cinco endpoints pasarán a devolver **JSON válido sin el prefijo HTML**.
> No se reproducirán los avisos de PHP: sería trabajo deliberado para conservar
> un defecto, y hoy hacen que `res.data.data` quede `undefined` en el frontend.
>
> **Casos afectados** — el harness marcará diferencia en el campo `ruido` y hay
> que darla por buena al migrar cada uno:
>
> | Caso del manifiesto | Aviso que desaparece |
> |---|---|
> | `consumos.delete.*` (3 casos) | `categoria_id` · `ConsumosController:341` |
> | `productos.update.ok` | `tipo` · `ProductoController:104` |
> | `productos.update.inexistente` | `tipo` · `ProductoController:104` |
> | `reservas.store.*` (7 casos) | `cliente_id` · `ReservaController:54` |
> | `reservas.update.*` (2 casos con cuerpo) | `cliente_id` · `ReservaController:188` |
> | `clientes.store.*` (si se omite `es_academia`) | `es_academia` · `ClientesController:133` |
>
> En reservas el aviso salta en **cada alta y cada edición** que venga del
> frontend: `ReservaController` lee `$input['cliente_id']` sin `??` en dos sitios
> y el formulario no manda esa clave cuando el cliente es temporal. La cuenta viva
> de casos afectados es `grep -c AVISOS_PHP manifest.php`.
>
> **Lo que NO cambia:** el estado HTTP, el JSON en sí y los efectos en base de
> datos deben seguir siendo idénticos. En particular, la restauración indebida de
> stock que provoca `categoria_id` (landmine D-4) **se conserva**: se corrige el
> síntoma visible, no el comportamiento.

---

## 2. `POST /productos/update` no comprueba que el producto exista

Con `?id=999999` responde **200** y `"Producto actualizado correctamente"`, sin
tocar nada. No hay 404. Cualquier port que añada la comprobación de existencia
cambia el contrato.

## 3. Sí hay un endpoint que devuelve 201

`POST /clientes` responde **201**. El análisis previo concluyó que ningún endpoint
llegaba a 201 porque la rama de `Response::success()` parecía inalcanzable; el
harness demuestra que sí se alcanza cuando el controlador pasa el código explícito.
Corrige esa afirmación del inventario.

## 3b. Endpoints que no comprueban existencia

Varios responden éxito ante un id inexistente, en vez de 404:

| Endpoint | Con id inexistente |
|---|---|
| `POST /productos/update` | **200** "Producto actualizado correctamente" |
| `POST /tarifas/update` | **200** |
| `POST /tarifas/delete` | **200** |
| `POST /reservas/delete` | **200** |
| `POST /admin/users/update` | **200** |
| `POST /boletas/anular` | **200** |
| `POST /ingresos/anular` | **500** (error no controlado, no 404) |

El último es el peor: no es "no lo encontré", es una excepción que escapa.

## 3c. Nombres de campo que no coinciden con lo que sugiere el dominio

Descubierto al construir el manifiesto, y fácil de equivocar en el port:

| Endpoint | Espera | NO espera |
|---|---|---|
| `POST /boletas/anular` | `id` (que en realidad es el `ingreso_id`) | `ingreso_id` |
| `POST /boletas/cambiar-metodo` | `id`, `metodo` | `ingreso_id`, `metodo_pago` |
| `POST /boletas/cambiar-monto` | `id`, `monto` | `ingreso_id`, `nuevo_monto` |
| `POST /admin/users` | `roles` (array) | `rol_id` |

Mandar el nombre equivocado devuelve `422 ID requerido`, no un error de validación
que aclare qué falta. Mis primeros casos caían justo ahí y parecían cubrir el camino
feliz cuando en realidad no llegaban a ejecutarlo: cobertura falsa.

## 3d. `POST /ingresos` NO exige sesión de caja abierta

Asumí que la rechazaría. Responde **201** y crea el ingreso igualmente. La sesión de
caja se resuelve luego con el fallback de "cualquier sesión abierta"; si no hay
ninguna, el ingreso queda sin `sesion_caja_id`.

## 4. Precondiciones del propio harness

`sesiones_caja.created_at` tiene `DEFAULT CURRENT_TIMESTAMP`. Insertar la sesión de
precondición sin fijarlo hacía que las dos ejecuciones difirieran. Toda precondición
debe fijar explícitamente las columnas con default temporal.

## 5. La zona horaria también muerde al harness

El backend fija `America/Lima`; el PHP de consola usa el de `php.ini`, que aquí es
**UTC**. A partir de las 19:00 de Lima "hoy" ya no coincide, y la regla que enmascara
fechas recientes dejaba de aplicarse sin avisar. `config.php` fuerza ahora la zona.

Es una señal barata de lo caro que sale este landmine en la migración real: si
`config/app.php` queda en UTC, los temporizadores de sauna terminan 5 horas tarde.

## 5b. Laravel convierte los avisos de PHP en excepciones (fase A1)

El fallo más grave que ha detectado el harness hasta ahora, y no se habría visto
sin comparar efectos en base de datos.

`HandleExceptions` de Laravel registra un `set_error_handler` que transforma los
avisos de PHP en `ErrorException`. Bajo esa regla, el código legacy que hoy solo
emite un warning y continúa **pasa a lanzar**, el `catch` del controlador lo
traduce en 500 y la transacción hace rollback.

Medido en `consumos.delete`:

| | Legacy | Laravel sin corregir |
|---|---|---|
| Estado | 200 | **500** |
| Mensaje | "Consumo eliminado" | "Error al eliminar consumo" |
| Efecto en BD | el consumo **se elimina** | el consumo **sigue ahí** |

Afectaba a los 6 endpoints que emiten avisos. **Corregido en el puente**:
`LegacyBridgeController` llama a `set_error_handler(null)` antes de entrar al
legacy, devolviendo a PHP su manejador nativo.

Consecuencia buena e inesperada: como el aviso vuelve a imprimirse, la
**desviación aceptada del punto 1 no aplica a las rutas puenteadas**. Solo
aparecerá cuando cada endpoint se migre de verdad a un controlador Laravel.

## 5c. `GROUP_CONCAT` sin `ORDER BY`: contrato inestable

`AsistenciaController` construye el campo `cargo` con un `GROUP_CONCAT` de los
roles y sin `ORDER BY`. MySQL no garantiza el orden de concatenación, así que el
mismo usuario puede devolver `"COCINA, ADMINISTRADOR, RECEPCIONISTA"` o
`"ADMINISTRADOR, RECEPCIONISTA, COCINA"` en ejecuciones distintas.

No es una diferencia entre Laravel y el legacy —se reproduce comparando el legacy
consigo mismo—, sino un contrato que nunca fue determinista. El harness lo compara
como conjunto (`listas_sin_orden`).

Si en algún momento se añade `ORDER BY` a esa consulta, será un cambio de contrato
técnicamente invisible pero real: conviene hacerlo a propósito y anotarlo.

## 5d. Cabeceras de los endpoints migrados nativamente (fase A2)

Al migrar `/health` —el primer endpoint fuera del puente— aparecieron dos
diferencias de cabeceras. Solo afectan a rutas **nativas**: las puenteadas usan
`header()` y `exit`, saltándose la capa de respuesta de Symfony.

**1. CORS — corregido, no aceptado.** El legacy emite `Access-Control-Allow-Methods`
y `-Allow-Headers` en TODA respuesta (`front.php:23-25`). `HandleCors` de Laravel
sigue la especificación y solo las envía en el preflight. La diferencia es inocua
para un navegador, pero habría aparecido en cada endpoint migrado, así que se
replica el comportamiento legacy con `App\Http\Middleware\CabecerasCorsLegacy`.
Ese middleware también responde al preflight con **200 y cuerpo vacío**, como el
legacy, en vez del 204 de `HandleCors`.

**2. `Cache-Control: private` — desviación aceptada.**

| | |
|---|---|
| Legacy | `no-store, no-cache, must-revalidate, max-age=0` (+ un segundo header `post-check=0, pre-check=0`) |
| Laravel | lo mismo, reordenado, **más `private`** |

`ResponseHeaderBag::computeCacheControlValue()` de Symfony añade `private` cuando
el valor no incluye `public`, `private` ni `s-maxage`. No hay forma de emitir la
cadena exacta del legacy sin introducir otra directiva, así que se acepta:
`no-store` ya impide cualquier almacenamiento y `private` es redundante. Ningún
cliente puede observar diferencia de comportamiento.

El normalizador ignora exactamente esas tres directivas —`post-check=0`,
`pre-check=0` y `private`—, no una lista abierta.

## 5e. El harness es ciego a la concurrencia (fase A6)

Los 153 casos pasaban con 0 diferencias y la API **fallaba más de la mitad de las
veces** en cuanto se abría en el navegador. No es un fallo del port: es un hueco
estructural del método de verificación.

`ab.php` restaura la base de datos entre caso y caso, así que **tiene que**
ejecutarlos de uno en uno. Una página del frontend, en cambio, dispara media
docena de peticiones a la vez nada más cargar.

El fallo concreto: Laravel añade `PutenvAdapter` a los adaptadores de phpdotenv;
el legacy, que usa `Dotenv::createImmutable()` a secas, no. En un SAPI con hilos
—Apache mpm_winnt— `putenv()` escribe en el entorno del **proceso**, compartido
por todos los hilos. A mitad de la petición del hilo B, el repositorio inmutable
pregunta si `DB_DATABASE` ya existe, el adaptador putenv contesta que sí porque
lo puso el hilo A, y phpdotenv se salta la escritura en `$_ENV`. El hilo B se
queda sin entorno.

Para el puente legacy eso habría sido grave —lee `$_ENV` directamente, así que se
conectaría con root/`''` y firmaría los tokens con `'default_secret'`—, pero el
guardián de `AppServiceProvider` lo detiene con un 500 antes de llegar ahí. Fue
justamente ese guardián el que hizo el fallo visible en vez de silencioso.

Reproducción, con `/health`: 20 peticiones en serie dan 20 doscientos; 20 en
paralelo dan 13 quinientos.

**Arreglo:** `Env::disablePutenv()` en `bootstrap/app.php`, que deja a Laravel con
el mismo juego de adaptadores que el legacy.

**Consecuencia para el método:** se añade `tools/contract/concurrencia.php`, que
lanza N peticiones simultáneas por ruta y solo mira el estado HTTP. Se comprobó
que detecta el fallo volviendo a comentar la línea del arreglo. Conviene pasarlo
al cerrar cada fase; el diff A/B no lo sustituye.

## 5f. La rama de reservas de `POST /consumos` está muerta (fase A7)

`ConsumosController::store()` acepta `reserva_id` **como alternativa** a
`ingreso_id` en su validación de entrada. Pero el INSERT que viene después ni
guarda `reserva_id` ni tiene con qué rellenar `ingreso_id`, así que manda `NULL` a
una columna declarada `NOT NULL`:

```
SQLSTATE[23000]: Integrity constraint violation: 1048 Column 'ingreso_id' cannot be null
```

La transacción revierte y el endpoint responde **500** para cualquier tipo de
producto. Consecuencias en cadena:

- **No se puede registrar ningún consumo contra una reserva.** Ni venta, ni
  alquiler, ni servicio.
- `GET /consumos/reserva` siempre devuelve lista vacía, porque nunca hay filas con
  `consumos.reserva_id` puesto.
- El `UPDATE servicios_activos SET reserva_id = …` de `store()` es **código
  inalcanzable**. Si algún día se arreglara el INSERT, ese UPDATE fallaría a su
  vez: `servicios_activos` tampoco tiene columna `reserva_id`.

Verificado contra el esquema vivo y contra el legacy en ejecución. Se porta tal
cual; arreglarlo es una decisión de producto, no de la migración.

## 5g. `Db::mensajeDriver()`: Laravel filtraría la consulta al cliente (fase A7)

Varios endpoints devuelven `$e->getMessage()` dentro de `error.details`. El legacy
ponía ahí el mensaje crudo de PDO; Laravel envuelve las `PDOException` en
`QueryException` y le añade « (Connection: mysql, SQL: insert into …) ».

Son dos problemas en uno: rompe el contrato **y** vuelca la consulta completa,
con sus valores, a cualquiera que provoque un error. `Db::mensajeDriver()`
desenvuelve la excepción previa. Los casos `consumos.store.*_por_reserva_falla`
fijan ese texto byte a byte, así que si alguien quita el desenvolvedor el harness
lo detecta.

## 5h. Las cuatro reglas de stock, medidas (fase A7)

D-4 estaba documentado por lectura de código. Ahora está medido, con un caso del
manifiesto por regla y anclajes concretos del snapshot:

| Producto | Categoría | Stock | Validación | Descuento | Resultado observado |
|---|---|---|---|---|---|
| 405 «Tohalla» | 12 | 0 | **sí** | — | 422 «Stock insuficiente» |
| 509 «Salchipapa Clásica» | 3 | −174 | no | **sí** | 201, y el stock baja a −175 |
| 404 «Top» | 4 | 0 | no | no | 201, el stock no se mueve |

Las categorías 3, 13 y 1 están exentas de la validación pero **no** del descuento:
de ahí los stocks negativos de producción, que no son un error de datos sino el
comportamiento del código.

**El caso más caro es el borrado.** `destroy()` repone stock cuando
`$consumo['categoria_id'] != 4`, pero `consumos` **no tiene** esa columna, así que
la comparación es siempre `null != 4` → siempre cierta. El caso
`consumos.delete.repone_stock_fantasma` lo demuestra: el producto 404 pasa de
stock 0 a stock 2 al borrar un consumo al que jamás se le descontó nada.
**Inventario creado de la nada, idéntico en los dos lados.**

## 5i. Zona horaria: verificada por conexión, no por el reloj de la máquina (fase A7)

El criterio de aceptación de esta fase es que `hora_fin_estimada` coincida al
segundo entre legacy y Laravel. Medido: **0 s de desfase** en ambos lados.

Ese resultado por sí solo no prueba nada, porque la máquina de desarrollo está en
`-05:00` y todo coincidiría por accidente. Lo que sí lo prueba es leer la zona por
la conexión de cada aplicación:

```
legacy   tz=-05:00   (Database.php:32, `SET time_zone = '-05:00'`)
laravel  tz=-05:00   (config/database.php, 'timezone' => env('DB_TIMEZONE', '-05:00'))
php      America/Lima en ambos
```

Importa porque el servidor de producción **no** está en hora de Lima. Si alguna de
las dos dependiera del reloj del sistema, los temporizadores se desplazarían cinco
horas allí y aquí no se notaría.

> **Aviso sobre el método:** el normalizador enmascara las marcas de tiempo de hoy,
> así que un desfase de zona horaria **no** haría fallar al harness salvo que la
> corrida cayera justo sobre un cambio de día. Esta comprobación hay que hacerla a
> mano al tocar la configuración de fechas; el diff A/B no la cubre.

## 5j. El mapeo tarifa→columna, medido contra la base viva (fase A8)

D-2 decía que el sistema deduce la columna de destino con `strpos` sobre el texto
que el usuario escribe en el formulario de tarifas. Esto es lo que produce hoy,
tarifa por tarifa:

| id | Categoría | Columna | Por qué |
|---|---|---|---|
| 1 | `Niños` | `cantidad_ninos` | contiene `NI` y no `NIVEL` |
| 2 | `Adolecentes` | **`cantidad_adolecentes`** | *no* contiene `ADOLESC` (falta la S), cae al else |
| 3 | `Adulto` | `cantidad_adultos` | contiene `ADULTO`, no `MAYOR` |
| 5 | `Academia` | `cantidad_academia` | |
| 6 | `Señores` | **`cantidad_se_ores`** | los dos bytes de la ñ colapsan en un `_` |

Y como `syncIngresosColumns()` crea **siempre** una lista fija de nombres
«correctos» (`cantidad_adolescentes`, `cantidad_senores`) que nadie escribe, la
tabla acaba con las dos versiones de cada una. `total_personas` suma las ocho:

```sql
GENERATED ALWAYS AS (`cantidad_ninos` + `cantidad_adolescentes` + `cantidad_adultos`
  + `cantidad_adultos_mayores` + `cantidad_academia` + `cantidad_senores`
  + `cantidad_adolecentes` + `cantidad_se_ores`) STORED
```

Cuatro consecuencias, todas con caso en el manifiesto:

- **Renombrar una tarifa cambia su columna destino** y los datos anteriores dejan
  de recibir escrituras, en silencio (`tarifas.update.renombra_crea_columna`).
- **Borrar una tarifa no borra su columna**: `sincronizar()` solo añade. La
  estructura queda idéntica (`tarifas.delete.ok`).
- **Desactivar una tarifa tampoco**: `sincronizar()` lee todas, activas o no.
- Una categoría que ya tenga columna **no dispara ningún ALTER**, así que
  `total_personas` no se reescribe (`tarifas.store.categoria_conocida_no_altera`).

## 5k. `POST /tarifas` devuelve siempre `"id":"0"` (fase A8)

El endpoint responde `{"message":"Tarifa creada correctamente","id":"0"}` en
**todas** las altas, exista o no un ALTER de por medio.

El motivo es que el legacy lee `lastInsertId()` al final, después de
`syncIngresosColumns()`, y MySQL resetea `mysql_insert_id()` a cero en cuanto la
conexión ejecuta cualquier sentencia que no genere un AUTO_INCREMENT — el
`SELECT categoria FROM tarifas` de la sincronización basta.

Es la clase de defecto que un port «limpio» corrige sin enterarse: capturar el id
justo tras el INSERT devuelve el valor real y rompe el contrato. Se conserva
leyéndolo tarde, con `Db::ultimoId()`, que existe exactamente para esto. Tres
casos del manifiesto lo fijan.

## 5l. El harness solo comparaba DATOS, no ESTRUCTURA (fase A8)

Tercer punto ciego del método, y el más específico de esta fase.

`volcarTablas()` usa `mysqldump --no-create-info`: compara filas. Suficiente hasta
que aparece código que altera el esquema en caliente. Los tres endpoints de
escritura de `/tarifas` reescriben la expresión GENERATED de
`ingresos.total_personas`, y dos expresiones distintas —distinto orden de
sumandos, por ejemplo— dan **exactamente el mismo volcado de datos**.

El criterio de aceptación de la fase 8 es literalmente que `SHOW CREATE TABLE
ingresos` quede idéntico en ambos lados, y el harness no podía verificarlo.

**Arreglo:** clave `esquema` en el manifiesto y `HarnessDb::volcarEsquema()`. Los
casos que la declaran comparan además el `SHOW CREATE TABLE` (sin
`AUTO_INCREMENT=`, que sube con cada alta). El golden guarda el esquema entero, no
un hash: así documenta qué expresión deja cada endpoint.

Comprobado que detecta: ordenando los sumandos en el lado Laravel —expresión
funcionalmente idéntica— el caso `tarifas.store.categoria_nueva` pasa a fallar con
`estructura de tablas`.

## 5m. [D-6] Las tres fórmulas de efectivo esperado, con números (fase A9)

D-6 decía que había tres fórmulas distintas de efectivo esperado. Ahora están
medidas. La precondición `caja_con_actividad` monta una sesión con dinero elegido
para que las tres den resultados **distintos** —con la caja vacía las tres dan el
monto inicial y el harness no distinguiría un port que las hubiera unificado—:

```
monto_inicial                                   100
boleta  total 50, efectivo 60 (vuelto 10)   → efectivo real 50
boleta  total 30, todo por Yape             → efectivo real  0
boleta  total 20, ANULADA                   → no cuenta
movimiento manual +15   ·   movimiento manual −5
```

| Fórmula | Dónde | Resultado |
|---|---|---|
| `I + Σefectivo + Σyape + M+ − M−` | `cerrar()` y `saldo_teorico` de `sesion-detalle` | **200** |
| `I + (Σtotal − digital) + M+ − M−` | `neto_efectivo` de `sesion-actual` | **160** |
| `I + Σtotal + M+ − M−` | `monto_esperado`, en **esa misma respuesta** | **190** |

La segunda es la correcta: deriva el efectivo restando lo digital del total,
porque `monto_efectivo` guarda el billete que entregó el cliente e **incluye el
vuelto**. El comentario del propio legacy lo explica… y luego el cierre no la usa.

**Consecuencia medida:** cerrando la caja con los 160 que realmente hay en el
cajón, el sistema guarda `diferencia = −40.00`. Ese faltante no existe: son los 30
cobrados por Yape más los 10 de vuelto, que la fórmula del arqueo cuenta como
billetes. Cualquier sesión que cobre por Yape cierra con un descuadre
proporcional.

**Y hay una cuarta cifra, la del frontend.** Comprobado cerrando la caja desde la
pantalla real: el cajero introduce los 160 que hay en el cajón y

```
tarjeta «NETO ESPERADO»                      S/ 160.00   (fórmula 2)
modal «MONTO ESPERADO EN EFECTIVO»           S/ 190.00   (fórmula 3)
modal «Diferencia Detectada»                 S/ −30.00   (160 − 190, calculada en el navegador)
lo que se GUARDA en sesiones_caja.diferencia S/ −40.00   (160 − 200, fórmula 1)
```

Es decir: **la diferencia que el cajero ve al cerrar no es la que queda
registrada**. Firma un arqueo con −30 y en la base consta −40. Los dos números
son ficticios, además: el efectivo real cuadra exacto.

Se conserva íntegro. Elegir la fórmula buena es una decisión de contabilidad, y
hay que tomarla en los cuatro sitios a la vez —tres del backend y uno del
frontend—, no solo en `cerrar()`.

## 5n. Métodos de caja que no están enrutados (fase A9)

`CajaController` tiene cuatro métodos públicos y el router legacy solo llama a
dos. Los otros son código muerto, y conviene no «rescatarlos» al portar:

- **`getResumenDia()`** — no aparece en ninguna rama del router.
- **`registrarEgreso()`** [D-1] — tampoco, y además está roto: asigna
  `$data['tipo'] = 'EGRESO'` sobre una copia local y llama a
  `registrarMovimiento()`, que vuelve a leer `php://input` desde cero, así que el
  tipo se pierde. Los comentarios del propio autor lo reconocen.

El frontend **sí** llama a `POST /caja/egreso` y recibe un 404. Se conserva: al no
declarar la ruta en Laravel, la petición cae al puente y recibe el mismo 404. El
caso `caja.egreso.no_enrutado` lo fija.

## 5o. [D-11] El checkout nunca devuelve el número de boleta (fase A10)

`processCheckout()` arma el correlativo con formato…

```php
$numeroBoleta = "$serie-" . str_pad($numero, 8, '0', STR_PAD_LEFT);   // línea 130
...
$boletaId = null;
$numeroBoleta = null;                                                  // línea 158
```

…y treinta líneas más abajo lo pisa con `null` antes de usarlo. La respuesta
lleva `numero: null` **siempre**, incluso cuando la boleta se emitió bien.
Comprobado en los cinco casos de checkout que generan boleta: los cinco
devuelven `boleta_generada: true` y `numero: null`.

El número correcto sí queda guardado. En una llamada real:

```
respuesta   {"boleta_id":2007,"numero":null,"total":37,"boleta_generada":true}
en la base   B001-00001656
```

Es cosmético —`getBoletaDetail` lo reconstruye como `numero_boleta`— pero
explica por qué el frontend nunca ha podido enseñar el número tras cobrar.

## 5p. [D-12] Cobrar con tarjeta corrompe el método de pago, y luego lo convierte en efectivo

`boletas.metodo_pago` está declarada `enum('EFECTIVO','YAPE','MIXTO')`. El
checkout, en cambio, puede calcular `'PLIN'`, `'TRANSFERENCIA'` o `'TARJETA'`.
MySQL **no corre en modo estricto** en este servidor:

```
sql_mode = NO_ZERO_IN_DATE,NO_ZERO_DATE,NO_ENGINE_SUBSTITUTION
```

…así que el valor no da error: se trunca a **cadena vacía** con un warning que
nadie lee. Cobro real con tarjeta:

```
metodo_pago = []      monto_efectivo = 0.00     monto_tarjeta = 40.00
```

**Y ahí no acaba.** `cambiarMonto()` decide a qué columna mover el dinero con un
`match($metodo)`; con `''` cae al `default => 'monto_efectivo'`. Un simple ajuste
de importe sobre esa boleta:

```
antes    metodo=[]   efectivo= 0.00   tarjeta=40.00
después  metodo=[]   efectivo=37.00   tarjeta= 0.00
```

El cobro con tarjeta **pasa a contabilizarse como efectivo**. Y eso entra directo
en el arqueo de [D-6]: la caja pasa a esperar 37 en billetes que nunca entraron.

Los tres endpoints que hacen ese `match` —`cambiarMonto`, `updateAjusteItems` y
el propio checkout— comparten el problema. Se conserva íntegro: arreglarlo exige
decidir qué hacer con las boletas ya guardadas con el método en blanco.

## 5q. [D-13] El correlativo de boleta se toma sin bloqueo

```php
$maxNumero = $db->query("SELECT MAX(numero) FROM boletas WHERE serie = '$serie'")->fetchColumn();
$numero = $maxNumero ? ((int)$maxNumero + 1) : 1;
```

Va dentro de la transacción pero sin `FOR UPDATE`. Dos cobros simultáneos leen el
mismo máximo y emiten dos boletas con el mismo número. Se conserva.

## 5r. Los dos endpoints de ajuste discrepan sobre a qué boleta afectan

Un ingreso puede acumular varias boletas no anuladas (basta cobrarlo dos veces).
Cuando eso pasa, los dos endpoints hermanos hacen cosas distintas:

| | Lee | Escribe |
|---|---|---|
| `cambiarMetodo` | la primera con `anulada = 0` | **TODAS** las del ingreso, anuladas incluidas |
| `cambiarMonto` | la primera con `anulada = 0` | solo esa |

Es decir, cambiar el método toca boletas ya anuladas; cambiar el importe no. Se
conserva, pero conviene saberlo antes de tocar cualquiera de los dos.

## 5s. [D-14] Editar la boleta no cierra la solicitud: falta una «s»

Hay dos tablas casi homónimas en la base:

| Tabla | Papel |
|---|---|
| `solicitudes_ajustes` (plural) | la real: se crea, se lista, se aprueba, se rechaza; la lee el dashboard |
| `solicitudes_ajuste` (singular) | vestigial, esquema distinto, **siempre vacía** |

`BoletasController::markSolicitudAsCompleted()` hace `UPDATE solicitudes_ajuste`
—la singular—. Es la **única línea de todo el sistema** que la menciona; nadie
inserta jamás en ella. Los cuatro endpoints de edición de boleta (`anular`,
`cambiarMetodo`, `cambiarMonto`, `updateAjusteItems`) la llaman, y en los cuatro
el UPDATE no toca ninguna fila.

Comprobado de punta a punta: solicitud PENDIENTE sobre el ingreso 2024, se anula
su boleta (responde 200, la boleta queda anulada) y la solicitud sigue igual:

```
antes    id 9601   estado PENDIENTE   resuelto_at NULL
después  id 9601   estado PENDIENTE   resuelto_at NULL      (filas en la tabla singular: 0)
```

El flujo completo —cajero pide ajuste, admin aprueba, cajero corrige— nunca cierra
la solicitud. Se quedan acumuladas en la bandeja del admin y en el contador del
dashboard para siempre. El arreglo es una letra, pero al aplicarlo empezarían a
cerrarse solicitudes que llevan meses abiertas, así que es una decisión de negocio.

## 5t. La autenticación de Laravel llevaba rota desde A2 (descubierto en A10)

Los casos autenticados de solicitudes fueron los primeros de todo el proyecto en
ejercitar una ruta que necesita usuario, y destaparon esto:

`api/composer.json` **declaraba** `firebase/php-jwt` pero el paquete **nunca se
instaló**. `App\Utils\JWT::decode()` lanzaba `Error: Class "Firebase\JWT\JWT" not
found` dentro de Laravel, que `JwtGuard` recogía como «token inválido». Es decir,
el guard de la fase A2 no autenticó a nadie nunca; no se notó porque ninguna fase
anterior lo necesitaba.

Al instalarlo apareció lo de fondo: toda la rama `^6.0` está bajo aviso de
seguridad (`PKSA-y2cr-5h3j-g3ys`), y la `v7` —que no lo está— **rechazaba el
secreto configurado**:

```
JWT_SECRET = your-256-bit-secret-key-here     28 bytes (224 bits)
HS256 exige                                   32 bytes (256 bits)
```

Era el literal de ejemplo de un tutorial, nunca cambiado, y por debajo del mínimo
del algoritmo. La v7 no fallaba por capricho: rechazaba exactamente la debilidad
que motiva el aviso.

**Resuelto** (decisión del responsable del proyecto): secreto rotado a 64 bytes
aleatorios en los tres `.env` —`backend`, `backend_qa` y `api`— y `php-jwt v7.1.0`
instalado en Laravel. Copias de los ficheros originales en `*.env.bak-jwt`.

Las dos versiones interoperan, que es lo que permite migrar sin big-bang: un token
acuñado por la **v6 del legacy** lo valida la **v7 de Laravel** sin problema,
porque comparten secreto y algoritmo.

De regalo, la instalación destrabó una inconsistencia previa del lock:
`laravel/pint` estaba fijado en una versión que exige PHP ^8.3 mientras el
`config.platform` del proyecto declara 8.2. Bajó a v1.30.4, compatible.

> **Al desplegar esto, todas las sesiones abiertas quedan invalidadas.** El
> secreto cambió, así que los tokens que hoy viven en el `localStorage` de
> cajeros y administradores dejan de validar y hay que volver a entrar. Conviene
> hacerlo fuera de horario de caja.

## 5u. [D-15] El login por PIN no identifica al usuario: lo adivina

`loginWithPin()` no recibe nombre de usuario. Se trae **todos** los usuarios
activos que tengan PIN y va probando `password_verify` contra cada uno hasta que
uno casa:

```php
foreach ($users as $u) {
    if (password_verify($pin, $u['pin_code'])) { $user = $u; break; }
}
```

De ahí salen tres cosas:

1. El PIN son 4 dígitos: 10 000 combinaciones. Con suficientes empleados, los
   choques dejan de ser hipotéticos.
2. Si dos usuarios comparten PIN gana **el primero que devuelva la consulta**,
   que no lleva `ORDER BY`. El otro no puede entrar por PIN y no hay forma de que
   nadie sepa por qué.
3. Cada intento hace un bcrypt **por usuario con PIN**. Bcrypt es caro a
   propósito; aquí ese coste se multiplica por N en cada pulsación.

No hay límite de intentos ni bloqueo por fuerza bruta.

En el snapshot no hay ningún usuario con PIN, así que esa rama siempre devolvía
401 y nunca se había ejercitado. La precondición `usuarios_credenciales` siembra
uno (PIN 4721) para cubrirla.

Se conserva. Arreglarlo obliga a decidir cómo se identifica al usuario —¿se pide
también el nombre?— y a re-registrar los PIN que ya existan.

## 5v. [D-16] `GET /setup/fix-schema`: sin autenticar, y no solo toca el esquema

El endpoint hace lo que promete —`ALTER TABLE ... ADD COLUMN IF NOT EXISTS` sobre
`ingresos`, `boletas` y `servicios_activos`— y luego tres cosas que no promete:

```sql
UPDATE productos SET duracion_minutos = 20 WHERE nombre LIKE '%Ducha%' OR ... OR nombre LIKE '%Masa%'
UPDATE recursos  SET duracion_default = 20 WHERE ...
UPDATE reservas  SET duracion_minutos = 20,
                     hora_fin = DATE_FORMAT(DATE_ADD(CONCAT('2000-01-01 ', hora_inicio), INTERVAL 20 MINUTE), '%H:%i:%s')
                 WHERE estado = 'PENDIENTE' AND recurso_id IN (...)
```

Reescribe **datos de negocio** en cada llamada. El `LIKE '%Masa%'` alcanza a todos
los masajes. Cualquier duración ajustada a mano vuelve a 20 minutos, y las
reservas PENDIENTES se reprograman.

Y es un **GET sin autenticación**: basta abrir la URL. Un `<img src>`, un enlace o
un rastreador lo disparan.

Comprobado con una reserva pendiente de una hora:

```
antes    10:00:00 → 11:00:00   60 min
GET anónimo a /setup/fix-schema  → 200
después  10:00:00 → 10:20:00   20 min
```

La reserva de un cliente encogió 40 minutos sin que nadie iniciara sesión.

Se porta **tal cual**, y la razón importa: la ruta ya está viva hoy en el legacy,
así que portarla no añade exposición ninguna, y ponerle autenticación ahora
rompería a quien la esté llamando.

> **Recomendación:** retirar el endpoint, o cerrarlo con rol de administrador,
> antes de apagar el legacy. Un endpoint anónimo que reprograma reservas con una
> petición GET no debería sobrevivir a la migración. Es un cambio de dos líneas;
> lo que hay que decidir es si algo lo está llamando.

## 5w. Una clave repetida en el manifiesto descartaba casos en silencio

`manifest.php` es un array literal de casi 270 entradas. Si dos casos comparten
nombre, PHP **no avisa**: el segundo pisa al primero y el caso desaparece de la
corrida. Al añadir A11 había tres colisiones acumuladas de fases anteriores
(`auth.login.usuario_inexistente`, `auth.login_pin.longitud_invalida`,
`caja.sesion_detalle.inexistente`): 270 escritas, 267 ejecutadas.

Las tres resultaron equivalentes en intención, así que no se perdió cobertura
real, pero el único síntoma era un total más bajo de lo esperado — y nadie mira
el total cuando el resumen dice «todo OK».

`ab.php` ahora cuenta las claves escritas en el fichero, las compara con las que
PHP carga y **aborta antes de tocar la base** si no cuadran.

## 5x. La retirada del puente casi desactiva una guarda crítica (fase 12)

`AppServiceProvider` tenía una guarda que abortaba el arranque si `$_ENV` llegaba
vacío en una petición HTTP. Existía por el puente, que leía `$_ENV` directamente,
y empezaba así:

```php
if (!is_file(base_path('legacy/front.php'))) {
    return; // puente retirado: el código nuevo ya no depende de $_ENV
}
```

Es decir: **al borrar `front.php` la guarda se apagaba sola**.

Ese comentario dejó de ser cierto en la fase A11. `App\Utils\JWT` —la clase del
legacy que se conservó a propósito para no invalidar los tokens en circulación—
lee el secreto así:

```php
return $_ENV['JWT_SECRET'] ?? 'default_secret';
```

y hoy la usan `AuthController` (acuña), `JwtGuard` (valida) y
`SolicitudAjusteController`. Con `$_ENV` vacío la API firmaría y validaría con
`'default_secret'` sin decir nada, y **todos los usuarios quedarían
desconectados**: justo el desastre que la guarda evitaba.

La guarda se rebasó sobre la dependencia real (`verificarSecretoEnEntorno`): ya
no mira si existe el puente, comprueba siempre `$_ENV['JWT_SECRET']`.
`DB_DATABASE` salió de la comprobación porque la base sí va por `config()`, que
sobrevive al cacheo; el secreto no.

Verificado provocándolo: con `php artisan config:cache`, la API responde 500 con
el mensaje explicativo en vez de servir con el secreto por defecto.

## 5y. Por qué el puente NO se sustituyó por un `Route::fallback()`

El plan preveía cambiar el catch-all por:

```php
Route::fallback(fn () => Legacy::error('Recurso no encontrado', 404));
```

Resultó redundante, y por partida doble:

1. El 404 ya lo produce el manejador de excepciones de `bootstrap/app.php`, que
   traduce `NotFoundHttpException` **y** `MethodNotAllowedHttpException` al sobre
   del legacy. Esa segunda traducción es la que sostiene el contrato: el router
   legacy era una cadena de if/elseif que exigía URI **y** método, así que ante un
   verbo equivocado devolvía 404, no el 405 de Laravel.
2. `Route::fallback()` solo cubre GET/HEAD, así que habría dejado dos caminos
   distintos para el mismo resultado según el verbo.

Comprobado sin catch-all ni fallback, los cuatro casos siguen dando 404:

```
GET    /no-existe-en-absoluto   404      DELETE /productos   404
POST   /caja/egreso             404      PUT    /clientes    404
```

El caso `ruta.verbo_equivocado` del harness es el que protege esto: si alguien
quita el mapeo de `MethodNotAllowedHttpException`, salta.

## 5z. [D-16] `/setup/fix-schema` cerrado con rol de administrador

Primera y **única divergencia deliberada** respecto al legacy en todo el
proyecto. Decisión del responsable, tomada tras la fase 12.

Hasta entonces se había conservado abierto a propósito: la ruta seguía viva en el
legacy, así que cerrarla en Laravel no habría reducido la exposición —bastaba
llamar al sistema viejo—. Retirado el puente, cerrarla aquí sí sirve.

**Cómo quedó:**

| Quién llama | Respuesta |
|---|---|
| sin token | 401 «No autenticado» |
| con token, sin el rol | 403 «No autorizado» |
| con token de ADMINISTRADOR | 200, como antes |

El middleware es `App\Http\Middleware\RequiereRol`, parametrizable
(`RequiereRol::class . ':ADMINISTRADOR'`), y consulta el rol **en la base, no en
el token**. El motivo importa: el JWT lleva un claim `roles` con lo que el
usuario tenía al acuñarse, y `App\Utils\JWT` aplica un margen de un año, así que
en la práctica los tokens no caducan. A alguien a quien se le retire el rol le
seguiría valiendo su token viejo durante meses. Solo cuentan además los roles con
`activo = 1`, igual que hace `AuthController`: en los datos reales `GERENTE` está
dado de baja.

**Cómo se verifica.** El harness mide paridad con el legacy, y aquí la paridad se
rompió a propósito, así que los dos casos `setup.*` declaran la divergencia como
**desviación aprobada** en las tres dimensiones que cambian —estado, cuerpo y
efectos en BD— con su justificación escrita. El harness las informa al final de
cada corrida, de modo que nunca pasan inadvertidas. Se prefirió eso a retocar
`expect_status`: así queda constancia de que el legacy sigue abierto y de que la
diferencia es una decisión, no una regresión.

El comportamiento nuevo lo fija `tests/Feature/SetupProtegidoTest.php` (5 casos),
que prueba el middleware en aislamiento porque los tests corren sobre sqlite y el
controlador ejecuta DDL de MySQL. El 200 con administrador se comprobó además
sobre HTTP real contra MySQL.

Los dos casos del manifiesto se pueden borrar el día que se apague el legacy:
entonces no habrá con qué comparar y el test será la única fuente de verdad.

### De rebote: el mecanismo de desviaciones solo toleraba etiquetas fijas

`estado` se compone como `«estado: A=200 B=401»` para que el fallo se lea de un
vistazo, mientras que las demás dimensiones son etiquetas fijas (`cuerpo`,
`avisos php`…). El emparejamiento era literal, así que una desviación aprobada
sobre `estado` **nunca casaba** y el caso fallaba igual. No se había notado
porque las 15 desviaciones existentes son todas de `avisos php`.

`ab.php` empareja ahora por nombre de dimensión —recortando por el primer `:`—
y conserva el detalle para mostrarlo.

## 5aa. El arqueo de caja no estaba arqueando nada (y su corrección)

Este es el hallazgo con más consecuencias del proyecto, y salió de mirar los
datos, no el código.

### Lo que decían los datos

Las **50 sesiones cerradas** entre febrero y agosto de 2026 tenían todas
`diferencia = 0.00`. Las cincuenta, sin una excepción. La columna no tiene valor
por defecto, así que ese cero se calculó y se guardó cada vez.

Clasificando con qué cuadra el importe tecleado como «Monto Real en Caja
(Físico)»:

| Coincide con… | Sesiones |
|---|---|
| La fórmula del sistema, **Yape incluido** | 28 |
| Ninguna (boletas anuladas después del cierre) | 22 |
| **El efectivo físico del cajón** | **0** |

La prueba está en el Yape: la fórmula lo sumaba como si fuera efectivo, pero es
dinero que llega a un teléfono. Si el número saliera de contar billetes, jamás
podría incluirlo.

```
sesión 47   billetes en el cajón    888,70
            tecleado como «físico» 1.247,20   ← incluye 358,50 de Yape
sesión 45   billetes en el cajón  1.193,20
            tecleado como «físico» 1.473,90   ← incluye 280,70 de Yape
```

Y coincide **al céntimo**. Nadie cuenta monedas y le sale 1.473,90 exacto
veintiocho veces seguidas.

**Conclusión: el importe no se contaba, se copiaba de la pantalla.** El modal
mostraba «MONTO ESPERADO EN EFECTIVO» justo encima de la casilla. Es un problema
de diseño de interfaz, no de personas. Y significa que el arqueo no habría
detectado un faltante en seis meses.

### Lo que se cambió

Cuatro divergencias deliberadas respecto al legacy, decididas por el responsable:

1. **El Yape deja de contar como efectivo esperado.** La fórmula pasa a ser
   `inicial + Σmonto_efectivo + manuales − egresos`. Se usa `SUM(monto_efectivo)`
   y no `Σtotal − digital`: son equivalentes en 1.599 de 1.604 boletas, pero la
   primera es el efectivo realmente registrado.

2. **El arqueo se congela al cerrar.** Sin añadir columnas: `sesiones_caja` ya
   tenía `total_ingresos_efectivo`, `total_ingresos_yape` y `total_egresos`, que
   **ningún código rellenaba** (0.00 en las 50 sesiones). Ahora se escriben al
   cerrar y el esperado queda derivable sin recalcular. Hacía falta porque hay
   **50 boletas anuladas después** del cierre de su sesión, y cada una reescribía
   el pasado.

3. **`sesion-detalle` añade `arqueo_congelado`**, que distingue las cifras
   firmadas de las recalculadas. Las 50 sesiones históricas no se pueden
   reconstruir —nadie guardó qué boletas tenían al cerrar—, así que se marcan
   como no congeladas.

4. **Editar una boleta de una caja cerrada exige rol de ADMINISTRADOR.** Durante
   el turno el cajero sigue corrigiendo sin trabas.

Y en el frontend, el cambio que da sentido a los otros: **el cierre pasa a ser en
dos pasos**. Primero se teclea a ciegas —sin esperado, sin fondo, sin ventas—, y
solo después se revela el desglose y la diferencia, con el importe ya bloqueado.

> **Efecto secundario que hay que anticipar:** con la fórmula nueva, las 50
> sesiones históricas dejan de mostrar 0,00 y pasan a enseñar su descuadre real,
> que es exactamente el Yape de cada turno. La sesión 61, por ejemplo, pasa de
> `0,00` a `24,00`. No es una regresión: es el número que siempre debió verse.

### El recuento, anclado en el servidor

El cierre en dos pasos dejaba un hueco: cancelar en el segundo paso —ya sabiendo
el esperado— y volver a empezar con otra cifra. Se cerró con dos endpoints
nuevos, sin equivalente en el legacy:

| Endpoint | Qué hace |
|---|---|
| `POST /caja/contar` | graba el recuento **una sola vez**; llamarlo de nuevo devuelve el mismo número con `ya_registrado: true` |
| `POST /caja/reabrir-conteo` | lo libera. **Solo ADMINISTRADOR** |

Y `cerrar()` usa el recuento grabado **ignorando lo que le manden en el cuerpo**.
Comprobado de punta a punta:

```
contar 130          → esperado 150 · diferencia −20 · ya_registrado false
contar 150 (otra vez) → devuelve 130 · diferencia −20 · ya_registrado true
cerrar con monto_final 150 en el cuerpo → guarda 130 y −20
```

Sin cambio de esquema: el recuento vive en `sesiones_caja.monto_final`, que en
una sesión abierta siempre estaba a NULL porque `abrir()` no la escribe.

La válvula de escape importa tanto como el candado. Un cajero que teclea 1.500 en
vez de 150 quedaría atrapado con un descuadre falso **ya registrado**; con
`reabrir-conteo` se corrige, pero deja de ser algo que uno se hace a sí mismo en
silencio. Verificado: 401 sin token, 403 con rol insuficiente, 200 con
administrador, y después se puede recontar.

La secuencia completa la fija `tests/Feature/ConteoDeCajaTest.php` (8 casos), no
el harness: este restaura la base entre casos, así que el estado compartido entre
peticiones —que es justo lo que aquí se prueba— se pierde.

### Un fixture del propio harness que estaba mal

La precondición `caja_con_actividad` sembraba una boleta con `monto_efectivo = 60`
para un total de 50, imitando el comentario del legacy que afirmaba que ese campo
guardaba el billete entregado con el vuelto dentro. **Los datos demostraron que
el comentario era falso** (1.599 de 1.604 boletas cumplen
`total = efectivo + digital`), y el fixture irreal hacía parecer errónea la
fórmula correcta. Se corrigió a 50.

Lección: un fixture construido para reproducir lo que dice un comentario hereda
sus errores.

## 6. Fuentes de no-determinismo que hubo que normalizar

Todo esto difiere entre dos ejecuciones del **mismo** sistema. Si no se neutraliza,
el harness no sirve para nada:

| Fuente | Dónde | Tratamiento |
|---|---|---|
| `date('c')` / `uniqid()` | `meta.timestamp`, `meta.requestId` | enmascarado siempre |
| Marcas de tiempo de creación | `created_at`, `updated_at`, `fecha_cierre`… | enmascarado si la fecha es HOY |
| `uniqid()` del código de reserva | `reservas.codigo` | comparado por formato |
| Sal de bcrypt | `usuarios.password_hash`, `pin_code` | digest enmascarado, **algoritmo y coste se comparan** |
| Cuentas atrás | `segundos_restantes`, `alerta_*` | enmascarado por caso |

Dos decisiones deliberadas para no perder rigor:

- El correlativo **`ING-YYYY-NNNNN` se compara literal**. Es determinista sobre un
  snapshot restaurado, así que enmascararlo dejaría pasar una regresión en la
  numeración — justo el landmine D-0.
- Del hash bcrypt se conserva el prefijo `$2y$10$`. Si Laravel usa su coste 12 por
  defecto, el harness lo detecta.
