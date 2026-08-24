# Arquitectura

## Tres bases de código

| Carpeta | Qué es | Estado |
|---|---|---|
| `api/` | Laravel 12. **El único backend** | Sirve la API. Los 90 endpoints portados |
| `frontend/` | React + TypeScript + Vite + Tailwind | Único. Apunta a `api/` vía `VITE_API_URL` |

`backend/` (PHP vanilla, el sistema original) y `backend_qa/` (su copia para QA)
se eliminaron: la migración estaba cerrada y tener tres copias del mismo backend
en el repositorio solo servía para que alguien apuntara a la equivocada. Lo que
la comparación entre ambos dejó escrito está en
[10-divergencias-con-el-legacy.md](10-divergencias-con-el-legacy.md).

Bases de datos MySQL/MariaDB:

- **`sauna_tropical`** — la real, la que usa el desarrollo y el sistema vivo.
- **`sauna_qa`** — la de usar y tirar. Se restaura desde `snapshot.sql` antes de cada
  caso de prueba. Es una copia anonimizada de la real (nombres, DNIs, teléfonos y
  hashes sustituidos; **los importes y estados son reales**).

## Cómo viaja una petición

```
navegador → frontend (Vite)
          → VITE_API_URL  →  api/public/index.php  (Laravel)
                              └─ routes/api.php → controlador → App\Support\Db → MySQL
```

No hay prefijo `/api`: `apiPrefix` está puesto a `''` a propósito, porque el
frontend llama a `/caja/abrir`, no a `/api/caja/abrir`.

**El puente legacy ya no existe.** Hasta la fase 12 había un catch-all que
delegaba en `backend/` lo que no estuviera migrado. Se retiró. Hoy, lo que no
case con una ruta declarada recibe un 404 con el sobre del legacy, producido por
el manejador de excepciones de `bootstrap/app.php`.

> ⚠️ Ese manejador traduce **tanto** `NotFoundHttpException` **como**
> `MethodNotAllowedHttpException` a 404. No es un descuido: el router legacy era
> una cadena de `if/elseif` que exigía coincidencia de URI **y** método, así que
> un verbo equivocado devolvía 404, no 405. Si alguien quita ese mapeo, el caso
> `ruta.verbo_equivocado` del harness lo detecta.

## El sobre de respuesta

Contrato duro. El frontend lee `res.data.data` en unos ochenta sitios.

```json
{ "success": true,  "meta": {...}, "data": {...} }
{ "success": false, "meta": {...}, "error": { "code": "NOT_FOUND", "message": "..." } }
```

Lo produce `App\Support\Legacy`, réplica exacta de `App\Utils\Response` del
legacy. **No cambiar la forma sin cambiar el frontend.**

## Autenticación

`App\Auth\JwtGuard` valida los tokens que ya emitía el legacy, envolviendo la
clase `App\Utils\JWT` en vez de instalar Sanctum o tymon. El motivo: esas
librerías imponen sus propios claims, así que los tokens que viven en el
`localStorage` de los cajeros dejarían de valer y todos se desconectarían al
desplegar.

El token se busca en **cuatro sitios**, en este orden: cabecera `Authorization:
Bearer`, cabecera `X-Auth-Token`, campo `token` del cuerpo, y parámetro `?token=`.
Los cuatro son necesarios: el frontend manda las dos cabeceras porque Apache en
cPanel puede eliminar la primera.

> ⚠️ **`App\Utils\JWT` lee `$_ENV['JWT_SECRET']` directamente, no `config()`.**
> Si `$_ENV` llega vacío —por ejemplo con la configuración cacheada— firmaría con
> `'default_secret'` y desconectaría a todos sin decir nada.
> `AppServiceProvider::verificarSecretoEnEntorno()` aborta el arranque si eso
> pasa. **Por eso `php artisan config:cache` está prohibido en este proyecto.**

> ⚠️ El margen de expiración es de **un año** (`JWT::$leeway = 31536000`), heredado
> del legacy. En la práctica los tokens no caducan. Por eso los roles se
> consultan **en la base y no en el claim del token**: a alguien a quien se le
> retire un rol le seguiría valiendo su token viejo durante meses. Ver
> `App\Support\Rol`.

## El cierre de sesión automático

El interceptor de respuestas de `axios.config.ts` llama a `logout()` del store
cuando la API devuelve 401, y solo entonces redirige a `/login`.

> ⚠️ Ojo con el alcance: **casi ningún endpoint comprueba la sesión**, porque la
> identidad viaja en el cuerpo de la petición. Así que un token caducado no
> produce 401 en la mayoría de pantallas y el cierre automático no se dispara.
> Hoy solo lo hacen `/boletas/detalle`, `/setup/fix-schema`, `/caja/reabrir-conteo`
> y la edición de boletas de una caja cerrada. Se arreglará solo cuando se aborde
> el pendiente de la identidad (ver `06-deuda-y-pendientes.md`).

## Rendimiento del frontend: tres reglas

La pantalla de productos llegó a tardar casi un segundo por tecla en el buscador.
Las tres causas se repiten en cualquier lista larga, así que conviene tenerlas
presentes antes de añadir otra:

1. **`DataTable` elige la vista en JavaScript, no con CSS.** Ocultar la vista que
   no toca con `md:hidden` no evita que React la construya: solo evita que se
   pinte. Con 277 productos eran 14.681 nodos invisibles. Ahora decide
   `useIsTabletUp()`; **no vuelvas a poner las dos ramas a la vez**.

2. **El texto de un buscador no vive en la página.** Si el `value` del input es
   estado de la página, cada pulsación re-renderiza la lista entera. Medido en el
   Historial con 839 filas: **1,6 s de bloqueo por tecla**.

   Envuelve el input en `<BusquedaDiferida onBuscar={setX}>`, que guarda el texto
   dentro de sí mismo y solo avisa tras 250 ms sin escribir. Usa *render prop*,
   así que cada pantalla conserva su marcado. Ya lo usan Productos, Historial,
   `ConsumoModal`, `AjusteAdminModal` y `DetalleReservaModal`.

3. **No anules la caché de `App.tsx` con `staleTime: 0`.** Productos lo hacía y
   por eso recargaba 120 KB con spinner en cada visita. Lo que necesita frescura
   se pide con `refetchInterval`, y las mutaciones ya invalidan sus consultas.

4. **`DataTable` pagina si le pasas `pageSize`.** Está desactivado por defecto;
   solo Productos lo usa, con 50 filas. El filtrado ocurre **antes** de paginar,
   así que el buscador sigue mirando el catálogo entero. Si lo activas en una
   tabla con `footer`, recuerda que esos totales los calcula quien llama sobre
   todas las filas, no sobre la página visible.

5. **El menú precarga al pasar el ratón.** `api/prefetch.ts` mapea cada ruta a
   sus consultas y `Sidebar`/`MobileNav` las lanzan en `onMouseEnter`, `onFocus`
   y `onTouchStart`. Medido: la petición sale 2 ms después de apuntar y ~580 ms
   antes del clic, así que la pantalla aparece ya pintada.

   > ⚠️ **Las claves de `prefetch.ts` deben coincidir con las de la página.** Si
   > cambias un `queryKey` o el rango de fechas por defecto y no lo cambias aquí,
   > no se rompe nada —la pantalla vuelve a pedir los datos— pero la precarga
   > deja de servir en silencio.

## Cómo se verifica que nada se rompió

Tres capas:

**1. Tests** — `php artisan test` desde `api/`. 83 pruebas: el sobre de respuesta,
la autorización por rol y las secuencias de varias peticiones.

**2. Linter de transacciones** — `php tools/contract/lint_tx.php`. Comprueba que
ningún controlador devuelve una respuesta dentro de una transacción abierta, que
era la forma favorita del legacy de dejar la base a medias. Análisis estático, no
necesita ni base ni servidor.

**3. Concurrencia** — `concurrencia.php` y `doble_cobro.php`, en la misma carpeta.
Cubren lo que ninguna prueba en serie puede ver, y las dos nacieron de fallos
reales: phpdotenv filtrando variables entre hilos de Apache —más de la mitad de
las peticiones respondían 500, y en serie salían 20 doscientos seguidos—, y el
correlativo de boleta calculado sin bloqueo. Restauran `sauna_qa`, así que no
tocan tu entorno.

Hubo una cuarta capa, el **harness de contrato A/B**, que ejecutaba el sistema
anterior y el nuevo contra la misma base y comparaba respuesta y efectos en base
de datos, caso por caso. Se retiró con el legacy. Sus conclusiones están en
[10-divergencias-con-el-legacy.md](10-divergencias-con-el-legacy.md).

## Trampas del entorno

- **`Db` y `DB` colisionan.** PHP no distingue mayúsculas en los alias, así que
  `use App\Support\Db;` junto a `use Illuminate\Support\Facades\DB;` es un error
  fatal. Por eso los controladores escriben la fachada completa:
  `\Illuminate\Support\Facades\DB::transaction(...)`.
- **MySQL no está en modo estricto.** `sql_mode` = `NO_ZERO_IN_DATE,NO_ZERO_DATE,
  NO_ENGINE_SUBSTITUTION`. Un valor que no cabe en una columna **se trunca en
  silencio** con un warning que nadie lee. De ahí varios bugs de datos.
- **`legacy/src/Utils/JWT.php`** sigue vivo dentro de `api/`, y desde la
  limpieza de agosto de 2026 es lo **único** que queda en `api/legacy/`: la
  copia de referencia que lo acompañaba se borró. Ver `api/legacy/README.md`.
