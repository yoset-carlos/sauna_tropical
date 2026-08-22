# `api/legacy/` — solo queda `JWT.php`

Este directorio contiene **un único archivo**: `src/Utils/JWT.php`. No es un resto
olvidado, es código en ejecución.

## Por qué sigue aquí

Tres clases del código nuevo lo usan:

| Quién | Para qué |
|---|---|
| `App\Http\Controllers\AuthController` | acuñar el token en el login |
| `App\Auth\JwtGuard` | validarlo en cada petición |
| `App\Http\Controllers\SolicitudAjusteController` | leer el `sub` del token |

Se conservó **a propósito** en lugar de instalar `tymon/jwt-auth` o Sanctum: esas
librerías imponen sus propios claims, así que los tokens que ya viven en el
`localStorage` de los cajeros dejarían de validar y todo el mundo se
desconectaría el día del despliegue. Con la misma clase, el mismo secreto y el
mismo algoritmo, los tokens viejos siguen siendo válidos.

Ojo con el namespace: el archivo declara `namespace App\Utils`, no `App\Legacy`.
El autoload de `api/composer.json` mapea `App\` a **dos** carpetas —`app/` y
`legacy/src/`—, y es la segunda la que resuelve `App\Utils\JWT`. Si quitas
`legacy/src/` de ese array, las tres clases de arriba dejan de encontrarla.

> **Cuidado al tocarla.** Lee `$_ENV['JWT_SECRET']` directamente, no `config()`.
> Si `$_ENV` llega vacío —por ejemplo con la configuración cacheada— firmaría con
> `'default_secret'` y desconectaría a todos. `AppServiceProvider::verificarSecretoEnEntorno()`
> aborta el arranque antes de que eso pase; no lo quites.

## Lo que había antes y ya no está

Hasta la limpieza de agosto de 2026 convivían aquí 21 controladores, dos
servicios, `Database.php`, `Response.php` y tres `.log` congelados
(`checkout_debug.log`, `anular_errors.log`, `producto_input.log`): una copia del
backend PHP vanilla que quedó cuando existía el puente, y que no se ejecutaba
desde la fase 12 —cuando se retiraron `front.php` y `LegacyBridgeController`—.

Si necesitas consultar cómo hacía algo el sistema viejo, para entender por qué un
port es como es, **el original vivo está en `backend/src/`**. Aquella copia podía
quedarse atrás sin que nadie se enterase, que es justo la razón de borrarla.
