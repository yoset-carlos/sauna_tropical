# API de Sauna Tropical

Migración del backend PHP vanilla (`../backend/`) a Laravel 12 siguiendo un
patrón **strangler**. **La migración está completa**: los 90 endpoints del router
legacy corren en Laravel y el puente se retiró en la fase 12.

## Estado

```
petición  →  public/index.php (Laravel)  →  routes/api.php  →  controlador nuevo
                                            (90 rutas)
```

Ya no hay `LegacyBridgeController` ni `legacy/front.php`. Lo que no case con una
ruta declarada recibe un 404 con el sobre del legacy, producido por el manejador
de excepciones de `bootstrap/app.php` — que traduce tanto `NotFoundHttpException`
como **`MethodNotAllowedHttpException`**. Ese segundo mapeo no es opcional: el
router legacy exigía coincidencia de URI **y** método, así que un verbo
equivocado devolvía 404, no 405. El caso `ruta.verbo_equivocado` del harness lo
vigila.

Las URLs nunca cambiaron, así que **el frontend no se tocó ni se recompiló**.

De `legacy/` solo sigue vivo `src/Utils/JWT.php`; el resto es una copia de
referencia. Ver `legacy/README.md`.

### Rollback

Mientras existió el puente, comentar una línea devolvía ese endpoint al legacy.
Ese mecanismo ya no está: revertir hoy significa apuntar el frontend de nuevo a
`backend/public` cambiando `VITE_API_URL`. El backend viejo sigue en su sitio y
funcionando.

## La única divergencia deliberada: `/setup/fix-schema`

Todo lo demás es un port 1:1 del legacy, rarezas incluidas. Este endpoint no:
exige **rol de ADMINISTRADOR** desde la fase 12.

En el legacy es un GET anónimo que, además del DDL que anuncia, reescribe las
duraciones de productos y recursos y **reprograma las reservas PENDIENTES**. Se
comprobó: una reserva de 10:00 a 11:00 quedó en 10:00–10:20 tras una petición sin
autenticar.

```php
Route::get('/setup/fix-schema', [SetupController::class, 'fixSchema'])
    ->middleware(RequiereRol::class . ':ADMINISTRADOR');
```

`App\Http\Middleware\RequiereRol` consulta el rol **en la base, no en el token**:
el claim `roles` del JWT refleja el momento en que se acuñó, y con el margen de un
año de `App\Utils\JWT` los tokens no caducan en la práctica, así que un
administrador degradado conservaría el acceso durante meses. Solo cuentan los
roles con `activo = 1`.

Los dos casos `setup.*` del harness declaran la divergencia como desviación
aprobada; el comportamiento nuevo lo fija `tests/Feature/SetupProtegidoTest.php`.

> El cuerpo del controlador **no** cambió. Que el endpoint siga reescribiendo
> datos de negocio es otra decisión, aún pendiente.

## Convivencia de namespaces

`App\` tiene dos raíces PSR-4: `app/` (Laravel) y `legacy/src/` (heredado). No
colisionan porque los subdirectorios son disjuntos.

> **Regla dura:** nunca crear `app/Controllers/`, `app/Utils/` ni `app/Services/`.
> Los servicios nuevos van en `app/Support/` o `app/Domain/`.

La regla sigue vigente tras la fase 12: `legacy/src/` continúa en el autoload
porque `App\Utils\JWT` está vivo. Se podrá relajar el día que se borre el resto
de esa copia.

Cuidado aparte con **`Db` y `DB`**: PHP no distingue mayúsculas en los alias, así
que `use App\Support\Db;` junto a `use Illuminate\Support\Facades\DB;` es un
error fatal de compilación. Por eso los controladores escriben la fachada
completa, `\Illuminate\Support\Facades\DB::transaction(...)`.

## Configuración que no se puede tocar a la ligera

| Ajuste | Valor | Por qué |
|---|---|---|
| `app.timezone` | `America/Lima` | Con UTC los temporizadores terminan 5 h tarde. `AppServiceProvider` aborta si no coincide |
| `database.mysql.timezone` | `-05:00` | Equivale al `SET time_zone` del legacy |
| `database.mysql.modes` | `NO_ZERO_IN_DATE, NO_ZERO_DATE, NO_ENGINE_SUBSTITUTION` | Réplica del `sql_mode` real. Con el `strict` por defecto de Laravel se rompen 3 cosas conocidas |
| `cors.allowed_headers` | incluye `X-Auth-Token` | El frontend lo envía siempre como respaldo |
| `JWT_SECRET` | el mismo que el legacy | Si cambia, se desloguea a todos los cajeros |
| `apiPrefix` | `''` | Sin él, todas las URLs llevarían `/api` y el frontend dejaría de funcionar |

### Prohibido `config:cache`

Sigue prohibido **aunque el puente ya no exista**, y conviene entender por qué:
al retirarlo, esta regla parecía sobrar.

`LoadEnvironmentVariables` no lee el `.env` si hay configuración cacheada, y
`$_ENV` queda vacío. La base de datos no lo nota porque va por `config()`, que sí
sobrevive al cacheo. Pero `App\Utils\JWT` —la clase del legacy que se conserva
para no invalidar los tokens en circulación— lee `$_ENV['JWT_SECRET']`
directamente y cae a `'default_secret'` sin avisar. La API seguiría respondiendo
con normalidad mientras **desconecta a todos los usuarios**.

`AppServiceProvider::verificarSecretoEnEntorno()` aborta el arranque si detecta
ese estado. No lo quites pensando que es residuo del puente.

`route:cache` sí es seguro: el archivo generado es portable.

## Esquema de base de datos

`database/schema/baseline.sql` es el DDL real de producción, volcado con
`mysqldump --no-data` de la base **viva** — no del dump `base_datos_actualizada.sql`,
que está desfasado. Contiene 27 tablas y las **3 columnas GENERATED**
(`consumos.total`, `ingresos.total`, `ingresos.total_personas`), cuyas expresiones
incluyen nombres de columna corruptos (`cantidad_se_ores`) que deben conservarse
tal cual.

> **Regla de oro:** `ingresos.total`, `ingresos.total_personas` y `consumos.total`
> no aparecen nunca en un INSERT ni en un UPDATE. MySQL responde error 3105.

En producción la migración baseline **no se ejecuta**: se marca como aplicada.

```sql
INSERT INTO migrations (migration, batch)
VALUES ('0001_01_01_000000_baseline_schema', 1);
```

## Verificación

```bash
php artisan test                 # 83 pruebas
php tools/contract/lint_tx.php   # respuestas dentro de transacciones
```

Y, cuando el cambio toque algo que escriba bajo carga:

```bash
cd tools/contract
php snapshot.php --restaurar
php concurrencia.php
php doble_cobro.php
```

Ver [tools/contract/README.md](tools/contract/README.md) y
[tools/contract/HALLAZGOS.md](tools/contract/HALLAZGOS.md).
