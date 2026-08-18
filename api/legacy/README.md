# `api/legacy/` — qué queda vivo aquí y qué no

Este directorio **no es código en ejecución**, con una excepción importante.

## Lo único vivo: `src/Utils/JWT.php`

Tres clases del código nuevo la usan:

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

> **Cuidado al tocarla.** Lee `$_ENV['JWT_SECRET']` directamente, no `config()`.
> Si `$_ENV` llega vacío —por ejemplo con la configuración cacheada— firmaría con
> `'default_secret'` y desconectaría a todos. `AppServiceProvider::verificarSecretoEnEntorno()`
> aborta el arranque antes de que eso pase; no lo quites.

## Lo demás: copia de referencia, no se ejecuta

`src/Controllers/`, el resto de `src/Utils/` y los `*.log` son una copia del
backend PHP vanilla que quedó aquí cuando existía el puente. **Nada de eso se
ejecuta desde la fase 12**, cuando se retiraron `front.php` y
`LegacyBridgeController`.

El original vivo sigue en `backend/src/`. Si necesitas consultar cómo hacía algo
el sistema viejo —para entender por qué un port es como es— mira allí, no aquí:
esta copia puede quedarse atrás sin que nadie se entere.

Los tres `.log` (`checkout_debug.log`, `anular_errors.log`, `producto_input.log`)
son depuración que el legacy escribía en cada cobro y en cada anulación. El
código migrado **no los escribe**: era ruido olvidado y ficheros que crecían sin
límite. Están congelados en su último estado.

## Se puede borrar

Todo salvo `src/Utils/JWT.php` puede eliminarse sin afectar a nada. No se hizo en
la fase 12 para no tocar ficheros más allá de lo que pedía la retirada del
puente; queda como limpieza pendiente cuando alguien lo decida.
