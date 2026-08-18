# Capa de compatibilidad (fase A2)

Cómo portar un controlador legacy a Laravel sin cambiar su comportamiento.

## Receta mecánica

| Legacy | Portado |
|---|---|
| `$db = Database::getInstance();` | *(se borra)* |
| `json_decode(file_get_contents('php://input'), true)` | `json_decode($request->getContent(), true) ?: []` |
| `$_GET['id'] ?? null` | `$request->query('id')` |
| `$stmt->execute($p); $stmt->fetchAll();` | `Db::all($sql, $p)` |
| `$db->query($sql)->fetch()` | `Db::one($sql)` |
| `$db->query($sql)->fetchColumn()` | `Db::col($sql)` |
| `$db->lastInsertId()` | valor de retorno de `Db::insert()` |
| `$db->exec($ddl)` | `Db::ddl($sql)` |
| `$input['usuario_id'] ?? 1` | `Actor::id($input)` |
| `Response::error('X', 422);` | `throw ApiException::make('X', 422);` |
| `Response::success($d);` | `return Legacy::success($d);` |
| `Response::error('X', 500, $e->getMessage())` | `throw ApiException::make('X', 500, Db::mensajeDriver($e))` |

**No uses `$request->all()`.** Fusiona query y cuerpo, y cambia las precedencias
que el legacy tenía al leer `php://input` y `$_GET` por separado.

## La regla de las transacciones

Dentro de un closure de `DB::transaction()` está **prohibido** `return Legacy::…`
o `return response(…)`. Todo camino de error sale por `throw`.

En el legacy, `Response::error()` hace `exit` y MySQL revierte al cerrar la
conexión. Con `return`, el closure retorna con normalidad y la transacción
**hace COMMIT**: las escrituras a medias se guardan y el cliente recibe el mismo
JSON de error de siempre. `tools/contract/lint_tx.php` lo verifica.

```php
try {
    $resultado = DB::transaction(function () use ($input) {
        $ingreso = Db::one('SELECT * FROM ingresos WHERE id = ?', [$input['ingreso_id']]);
        if (!$ingreso) {
            throw ApiException::make('Ingreso no encontrado', 404);   // rollback garantizado
        }
        // … 1:1 con el legacy …
        return ['boleta_id' => $boletaId];
    });                                    // $attempts = 1: reintentar duplicaría correlativos
} catch (ApiException $e) {
    throw $e;                              // que el handler lo convierta al sobre legacy
} catch (\Throwable $e) {
    report($e);
    throw ApiException::make('Error al procesar: ' . $e->getMessage(), 500);  // paridad exacta
}

return Legacy::success($resultado, 201);
```

El `catch (ApiException)` explícito va **antes** del genérico: sin él, un 404 de
negocio acabaría convertido en el mensaje de 500.

## La trampa de `Db` y `DB`

Los nombres de clase en PHP **no distinguen mayúsculas**, así que `App\Support\Db`
y `Illuminate\Support\Facades\DB` son el mismo nombre para el intérprete. En un
controlador que necesite ambos:

```php
use App\Support\Db;
use Illuminate\Support\Facades\DB;   // ← Fatal: "the name is already in use"
```

Usa el nombre completo para la fachada y no la importes:

```php
use App\Support\Db;
// …
\Illuminate\Support\Facades\DB::transaction(function () { … });
```

El error solo aparece al cargar la clase, así que ni `php -l` ni los tests que no
la toquen lo detectan. Ya mordió dos veces: al escribir `Db.php` y al escribir el
primer controlador con transacciones.

## La trampa del namespace en sombra

La raíz PSR-4 `App\` apunta a **dos** directorios: `app/` y `legacy/src/`. Crear
una clase cuyo nombre completo ya exista en el legacy la deja en sombra —el
autoloader resuelve una de las dos, en silencio, y no siempre la tuya—.

**Nunca crees `app/Controllers/`, `app/Utils/` ni `app/Services/`.** Los ports de
servicios van a `App\Support`: así están `FactilizaService` y `TimerService`.

Esto lo detectó un test unitario, no el harness: cuando el respaldo silencioso es
**el propio código legacy**, el diff A/B sale verde porque está comparando el
legacy consigo mismo. Es el segundo punto ciego estructural del harness, junto con
la concurrencia (ver `tools/contract/HALLAZGOS.md` §5e).

## El mensaje de error del driver

Laravel envuelve las `PDOException` en `QueryException` y le añade
« (Connection: mysql, SQL: insert into …) ». Cualquier endpoint que devuelva
`$e->getMessage()` al cliente cambiaría de contrato **y** empezaría a volcar la
consulta completa a quien provoque el error. Usa `Db::mensajeDriver($e)`, que
desenvuelve la excepción previa.

## Qué NO hacer

- **Nada de `$casts` numéricos** en modelos que sirvan payloads. MariaDB devuelve
  DECIMAL como string y el legacy lo emite así (`"total":"123.45"`). Un cast lo
  convierte en número y el frontend, que en unos sitios hace `parseFloat` y en
  otros concatena, renderiza distinto.
- **No listar columnas GENERATED** en INSERT ni UPDATE: `ingresos.total`,
  `ingresos.total_personas` y `consumos.total` dan error 3105.
- **No “arreglar” el SQL de paso.** `getBoletaDetail()` hace `SELECT b.*, …, i.*`
  y PDO deja que `i.*` pise a `b.*`; el ticket impreso depende de eso.
- **No cachear la configuración** mientras exista el puente: el legacy lee `$_ENV`
  directamente y con `config:cache` queda vacío. `AppServiceProvider` aborta el
  arranque si detecta ese estado.
- **No adelantar la lectura de `lastInsertId()`.** `Db::insert()` captura el id al
  instante, que es lo correcto casi siempre; pero hay endpoints que lo leen TARDE,
  cuando MySQL ya lo ha reseteado a 0, y devuelven `"id":"0"`. Reproduce la
  posición original con `Db::ultimoId()` (ver `POST /tarifas`).
- **Nada de DDL dentro de `DB::transaction()`.** En MySQL provoca un commit
  implícito: confirmaría en silencio todo lo escrito hasta ese punto.
  `TarifaColumnas::sincronizar()` va siempre fuera.

## Piezas

| Archivo | Para qué |
|---|---|
| `Legacy.php` | Sobre de respuesta idéntico al de `Utils\Response` |
| `Db.php` | Fachada PDO: mismo SQL, mismos tipos, misma semántica de colisión de columnas |
| `Actor.php` | Identidad del actor, con el interruptor `AUTH_ENFORCE` para activar la auth real más adelante |
| `TarifaColumnas.php` | Mapeo tarifa→columna por `strpos` y el DDL en caliente sobre `ingresos` (D-2) |
| `TimerService.php` | Temporizadores de sauna. En `Support` y no en `Services` para no quedar en sombra del legacy |
| `FactilizaService.php` | Consulta de DNI/RUC. Movido aquí por la misma razón |
| `../Exceptions/ApiException.php` | Error de negocio que el handler traduce al sobre |
| `../Auth/JwtGuard.php` | Valida los tokens YA emitidos: mismo secreto, mismos claims, mismo margen |
